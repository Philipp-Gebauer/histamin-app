import { hannahQuellen, hannahSicherheit, lastMarken, lastStufe, rezeptLast, zutatLast } from './hannah';
import { NUR_HISTAMIN, zaehltMengen, zeigtHistamin } from './modus';
import type { Ampel, Ausnahmen, HistaminStufe, Kriterien, Rezept, Sicherheit, Warnmarke, Zutat } from './types';

const WARNMARKEN_REIHENFOLGE: Warnmarke[] = ['H', 'L', 'A', 'B', 'F', 'S', 'M', 'G', 'K'];
const AMPEL_RANG: Record<Ampel, number> = { gruen: 0, gelb: 1, rot: 2 };
const FRISCHE_KATEGORIEN = new Set(['Fleisch', 'Fisch & Meeresfrüchte']);

const AMPEL_STUFE: Record<Ampel, HistaminStufe> = { gruen: 0, gelb: 1, rot: 2 };
/** Achtet die App nur auf FODMAP, folgt die Stufe der Ampel. */
const nurFodmap = (k: Kriterien) => k.fodmap && !k.histamin && !zaehltMengen(k);
const hoechste = (...s: HistaminStufe[]) => Math.max(0, ...s) as HistaminStufe;

/**
 * Stufe einer einzelnen Zutat, persönliche Ausnahmen berücksichtigt (Regel 4).
 * Bei Fructose, Lactose und Gluten für die angegebene Menge, sonst für eine übliche Portion.
 */
export function zutatStufe(zutat: Zutat, ausnahmen: Ausnahmen = {}, k: Kriterien = NUR_HISTAMIN, mengeG?: number): HistaminStufe {
  const ausnahme = ausnahmen[zutat.id];
  if (ausnahme === 'vertraegt') return 0;
  if (ausnahme === 'vertraegt_nicht') return 3;
  return standardStufe(zutat, k, mengeG);
}

/** Die schlechteste Stufe aus allem, was eingeschaltet ist. */
export function standardStufe(zutat: Zutat, k: Kriterien, mengeG?: number): HistaminStufe {
  if (nurFodmap(k)) return AMPEL_STUFE[zutatAmpel(zutat, mengeG)];
  return hoechste(zeigtHistamin(k) ? zutat.histamin : 0, zaehltMengen(k) ? lastStufe(zutatLast(zutat, mengeG), k) : 0);
}

export function markenVon(zutat: Zutat, k: Kriterien = NUR_HISTAMIN): Warnmarke[] {
  return [...(zeigtHistamin(k) ? zutat.warnmarken : []), ...(zaehltMengen(k) ? lastMarken(zutatLast(zutat), k) : [])];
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
export function bewerteZutaten(zutaten: Zutat[], ausnahmen: Ausnahmen = {}, k: Kriterien = NUR_HISTAMIN): Bewertung {
  return zusammen(zutaten, hoechste(...zutaten.map((z) => zutatStufe(z, ausnahmen, k))), new Set(zutaten.flatMap((z) => markenVon(z, k))), k);
}

/** Sicherheit und Quellen passend zu dem, was eingeschaltet ist. */
function zusammen(zutaten: Zutat[], stufe: HistaminStufe, marken: Set<Warnmarke>, k: Kriterien): Bewertung {
  const warnmarken = WARNMARKEN_REIHENFOLGE.filter((m) => marken.has(m));
  const mengen = zaehltMengen(k);
  // Die Quellen an den Zutaten gelten für Histamin und FODMAP
  const ausZutaten = zeigtHistamin(k) || k.fodmap;
  const unsicher = (ausZutaten && zutaten.some((z) => z.sicherheit === 'uneinheitlich')) || (mengen && hannahSicherheit(zutaten) === 'uneinheitlich');
  return {
    stufe,
    warnmarken,
    sicherheit: unsicher ? 'uneinheitlich' : 'gut_belegt',
    quellen: [...new Set([...(ausZutaten ? zutaten.flatMap((z) => z.quellen) : []), ...(mengen ? hannahQuellen(warnmarken) : [])])],
  };
}

/** Bewertung eines Rezepts aus den Pflichtzutaten. Bei Fructose, Lactose und Gluten zählt die Summe einer Portion statt der schlechtesten Zutat. */
export function bewerteRezeptZutaten(
  rezept: Pick<Rezept, 'zutaten' | 'portionen'>,
  zutatById: Map<string, Zutat>,
  ausnahmen: Ausnahmen = {},
  k: Kriterien = NUR_HISTAMIN,
): Bewertung {
  const posten = rezept.zutaten.flatMap((z) => {
    const zutat = zutatById.get(z.id);
    return zutat && !z.optional ? [{ zutat, mengeG: z.mengeG / rezept.portionen }] : [];
  });
  const zutaten = posten.map((p) => p.zutat);
  if (!zaehltMengen(k)) {
    return { ...bewerteZutaten(zutaten, ausnahmen, k), stufe: hoechste(...posten.map((p) => zutatStufe(p.zutat, ausnahmen, k, p.mengeG))) };
  }
  const last = rezeptLast(rezept, zutatById, ausnahmen);
  // Ohne Histamin zählt eine einzelne Zutat nur, wenn die Person sie nachweislich nicht verträgt
  const einzeln = zutaten.map((z): HistaminStufe => (k.histamin ? zutatStufe(z, ausnahmen) : ausnahmen[z.id] === 'vertraegt_nicht' ? 3 : 0));
  const marken = new Set([...(k.histamin ? zutaten.flatMap((z) => z.warnmarken) : []), ...lastMarken(last, k)]);
  return zusammen(zutaten, hoechste(lastStufe(last, k), ...einzeln), marken, k);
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
