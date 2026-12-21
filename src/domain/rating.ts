import { hannahQuellen, hannahSicherheit, lastMarken, lastStufe, rezeptLast, zutatLast } from './hannah';
import type { Ampel, Ausnahmen, HistaminStufe, Modus, Rezept, Sicherheit, Warnmarke, Zutat } from './types';

const WARNMARKEN_REIHENFOLGE: Warnmarke[] = ['H', 'L', 'A', 'B', 'F', 'S', 'M', 'G', 'K'];
const AMPEL_RANG: Record<Ampel, number> = { gruen: 0, gelb: 1, rot: 2 };
const FRISCHE_KATEGORIEN = new Set(['Fleisch', 'Fisch & Meeresfrüchte']);

/**
 * Stufe einer einzelnen Zutat, persönliche Ausnahmen berücksichtigt (Regel 4).
 * Im Modus Hannah für die angegebene Menge, sonst für eine übliche Portion.
 */
export function zutatStufe(zutat: Zutat, ausnahmen: Ausnahmen = {}, modus: Modus = 'noah', mengeG?: number): HistaminStufe {
  const ausnahme = ausnahmen[zutat.id];
  if (ausnahme === 'vertraegt') return 0;
  if (ausnahme === 'vertraegt_nicht') return 3;
  return standardStufe(zutat, modus, mengeG);
}

export function standardStufe(zutat: Zutat, modus: Modus, mengeG?: number): HistaminStufe {
  return modus === 'hannah' ? lastStufe(zutatLast(zutat, mengeG)) : zutat.histamin;
}

export function markenVon(zutat: Zutat, modus: Modus = 'noah'): Warnmarke[] {
  return modus === 'hannah' ? lastMarken(zutatLast(zutat)) : zutat.warnmarken;
}

export interface Bewertung {
  stufe: HistaminStufe;
  warnmarken: Warnmarke[];
  sicherheit: Sicherheit;
  quellen: string[];
}

/**
 * Bewertung einer Zutatenliste (Rezept oder Gericht).
 * Regel 1: Stufe = Maximum der Zutaten-Stufen.
 * Regel 2: Warnmarken werden vereinigt.
 * Regel 6: Sicherheit = 'uneinheitlich', sobald eine Zutat unsicher ist; Quellen vereinigt.
 */
export function bewerteZutaten(zutaten: Zutat[], ausnahmen: Ausnahmen = {}, modus: Modus = 'noah'): Bewertung {
  let stufe: HistaminStufe = 0;
  const marken = new Set<Warnmarke>();
  const quellen = new Set<string>();
  let sicherheit: Sicherheit = 'gut_belegt';

  for (const z of zutaten) {
    const s = zutatStufe(z, ausnahmen, modus);
    if (s > stufe) stufe = s;
    markenVon(z, modus).forEach((m) => marken.add(m));
    z.quellen.forEach((q) => quellen.add(q));
    if (z.sicherheit === 'uneinheitlich') sicherheit = 'uneinheitlich';
  }

  const warnmarken = WARNMARKEN_REIHENFOLGE.filter((m) => marken.has(m));
  if (modus === 'hannah') return { stufe, warnmarken, sicherheit: hannahSicherheit(zutaten), quellen: hannahQuellen(warnmarken) };
  return { stufe, warnmarken, sicherheit, quellen: [...quellen] };
}

/** Bewertung eines Rezepts aus den Pflichtzutaten. Im Modus Hannah zählt die Summe einer Portion statt der schlechtesten Zutat. */
export function bewerteRezeptZutaten(
  rezept: Pick<Rezept, 'zutaten' | 'portionen'>,
  zutatById: Map<string, Zutat>,
  ausnahmen: Ausnahmen = {},
  modus: Modus = 'noah',
): Bewertung {
  const zutaten = rezept.zutaten.flatMap((z) => (z.optional ? [] : (zutatById.get(z.id) ?? [])));
  if (modus !== 'hannah') return bewerteZutaten(zutaten, ausnahmen, modus);
  const last = rezeptLast(rezept, zutatById, ausnahmen);
  const warnmarken = lastMarken(last);
  const unvertraeglich = zutaten.some((z) => ausnahmen[z.id] === 'vertraegt_nicht');
  return { stufe: unvertraeglich ? 3 : lastStufe(last), warnmarken, sicherheit: hannahSicherheit(zutaten), quellen: hannahQuellen(warnmarken) };
}

/** Ampel einer Zutat bei einer bestimmten Menge (Gramm-Grenzen, falls gepflegt). */
export function zutatAmpel(zutat: Zutat, mengeG?: number): Ampel {
  const { ampel, gruenBisG, rotAbG } = zutat.fodmap;
  if (mengeG === undefined) return ampel;
  if (rotAbG !== undefined && mengeG >= rotAbG) return 'rot';
  if (gruenBisG !== undefined && mengeG <= gruenBisG) return 'gruen';
  return ampel;
}

export function schlechtereAmpel(a: Ampel, b: Ampel): Ampel {
  return AMPEL_RANG[a] >= AMPEL_RANG[b] ? a : b;
}

/** Regel 3: schlechteste Ampel bei Rezeptmenge pro Portion (nur Pflichtzutaten). */
export function rezeptAmpel(rezept: Rezept, zutatById: Map<string, Zutat>): Ampel {
  let ergebnis: Ampel = 'gruen';
  for (const z of rezept.zutaten) {
    if (z.optional) continue;
    const zutat = zutatById.get(z.id);
    if (!zutat) continue;
    ergebnis = schlechtereAmpel(ergebnis, zutatAmpel(zutat, z.mengeG / rezept.portionen));
  }
  return ergebnis;
}

/** Regel 5: Rezepte mit Fleisch oder Fisch bekommen einen Frische-Hinweis. */
export function brauchtFrischeHinweis(zutaten: Zutat[]): boolean {
  return zutaten.some((z) => FRISCHE_KATEGORIEN.has(z.kategorie));
}

export const FRISCHE_HINWEIS =
  'Fleisch und Fisch frisch kaufen und am selben Tag garen. Reste sofort abkühlen und einfrieren, nicht im Kühlschrank aufbewahren.';
