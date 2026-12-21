import { GRUNDVORRAT_IMMER } from './pantry';
import { standardStufe } from './rating';
import { NUR_HISTAMIN } from './modus';
import type { Ausnahmen, Feedback, Kriterien, Zutat } from './types';

export interface RezeptStatistik {
  anzahl: number;
  geschmackSchnitt?: number;
  schlecht: number;
  gut: number;
}

export function statistik(feedbacks: Feedback[]): RezeptStatistik {
  const mitGeschmack = feedbacks.filter((f) => f.geschmack !== undefined);
  return {
    anzahl: feedbacks.length,
    geschmackSchnitt: mitGeschmack.length
      ? mitGeschmack.reduce((s, f) => s + (f.geschmack ?? 0), 0) / mitGeschmack.length
      : undefined,
    schlecht: feedbacks.filter((f) => f.vertraeglichkeit === 'schlecht').length,
    gut: feedbacks.filter((f) => f.vertraeglichkeit === 'gut').length,
  };
}

/**
 * Regel 2: persönliche Bewertung für die Sortierung.
 * Ohne Feedback 0; sonst (Geschmack − 3) minus 2 je Anteil schlecht vertragen.
 */
export function persoenlicheBewertung(feedbacks: Feedback[]): number {
  if (feedbacks.length === 0) return 0;
  const s = statistik(feedbacks);
  const geschmack = s.geschmackSchnitt !== undefined ? s.geschmackSchnitt - 3 : 0;
  return geschmack - 2 * (s.schlecht / s.anzahl);
}

export function gruppiereNachZiel(feedbacks: Feedback[]): Map<string, Feedback[]> {
  const m = new Map<string, Feedback[]>();
  for (const f of feedbacks) {
    const key = `${f.ziel}:${f.zielId}`;
    m.set(key, [...(m.get(key) ?? []), f]);
  }
  return m;
}

export interface ZutatErkenntnis {
  zutatId: string;
  schlecht: number;
  gut: number;
  gesamt: number;
}

/** Zählt je Zutat, wie oft sie in gut/schlecht vertragenen Mahlzeiten vorkam. */
export function zutatStatistik(
  feedbacks: Feedback[],
  zutatenVon: (f: Feedback) => string[],
): Map<string, ZutatErkenntnis> {
  const m = new Map<string, ZutatErkenntnis>();
  for (const f of feedbacks) {
    if (!f.vertraeglichkeit) continue;
    for (const id of new Set(zutatenVon(f))) {
      if (GRUNDVORRAT_IMMER.includes(id)) continue;
      const e = m.get(id) ?? { zutatId: id, schlecht: 0, gut: 0, gesamt: 0 };
      e.gesamt++;
      if (f.vertraeglichkeit === 'schlecht') e.schlecht++;
      if (f.vertraeglichkeit === 'gut') e.gut++;
      m.set(id, e);
    }
  }
  return m;
}

/** Regel 3: mögliche Auslöser (≥ 2-mal schlecht und ≥ 50 % der Bewertungen). */
export function moeglicheAusloeser(
  stat: Map<string, ZutatErkenntnis>,
  ausnahmen: Ausnahmen,
): ZutatErkenntnis[] {
  return [...stat.values()]
    .filter((e) => e.schlecht >= 2 && e.schlecht / e.gesamt >= 0.5 && ausnahmen[e.zutatId] !== 'vertraegt_nicht')
    .sort((a, b) => b.schlecht - a.schlecht || b.schlecht / b.gesamt - a.schlecht / a.gesamt);
}

/** Regel 4: gut vertragene Zutaten mit Stufe ≥ 1 (≥ 3-mal gut, nie schlecht). */
export function gutVertragen(
  stat: Map<string, ZutatErkenntnis>,
  zutatById: Map<string, Zutat>,
  ausnahmen: Ausnahmen,
  kriterien: Kriterien = NUR_HISTAMIN,
): ZutatErkenntnis[] {
  return [...stat.values()]
    .filter((e) => {
      const z = zutatById.get(e.zutatId);
      return z && standardStufe(z, kriterien) >= 1 && e.gut >= 3 && e.schlecht === 0 && ausnahmen[e.zutatId] !== 'vertraegt';
    })
    .sort((a, b) => b.gut - a.gut);
}

export interface KaufEintrag {
  zutatId: string;
  anzahl: number;
  zuletzt: number;
}

/** Regel 6: häufig gekaufte Zutaten, die gerade nicht im Vorrat sind. */
export function haeufigGekauft(historie: KaufEintrag[], vorrat: Set<string>, max = 8): string[] {
  return historie
    .filter((k) => !vorrat.has(k.zutatId) && k.anzahl >= 2)
    .sort((a, b) => b.anzahl - a.anzahl || b.zuletzt - a.zuletzt)
    .slice(0, max)
    .map((k) => k.zutatId);
}
