/**
 * Mengen im Vorrat. Intern immer in Gramm (wie die Rezepte, Flüssigkeiten 1 ml ≈ 1 g).
 * Angezeigt wird je nach Zutat in Stück, ml oder g. Ohne Menge gilt eine Zutat einfach als „vorhanden“.
 */
import { GRUNDVORRAT_IMMER } from './pantry';
import type { Rezept } from './types';

/** Typisches Gewicht eines Stücks, für Zutaten, die man zählt. */
export const STUECK_G: Record<string, number> = {
  ei: 60,
  apfel: 150,
  birne: 170,
  karotte: 80,
  zucchini: 250,
  gurke: 400,
  'paprika-rot': 160,
  'paprika-gruen': 160,
  zitrone: 100,
  limette: 60,
  kohlrabi: 300,
  fenchel: 250,
  brokkoli: 400,
  blumenkohl: 700,
  hokkaido: 1200,
  suesskartoffel: 300,
  zwiebel: 80,
  knoblauch: 5,
  pfirsich: 150,
  nektarine: 150,
  mango: 350,
  eisbergsalat: 500,
  kopfsalat: 300,
  mozzarella: 125,
  'haehnchenbrust': 150,
  'haehnchenschenkel': 250,
};

const FLUESSIG = new Set([
  'milch',
  'milch-laktosefrei',
  'haferdrink',
  'reisdrink',
  'mandeldrink',
  'sojadrink',
  'sahne',
  'buttermilch',
  'apfelsaft',
  'rapsoel',
  'olivenoel',
  'sonnenblumenoel',
]);

export type Einheit = { art: 'stk'; g: number } | { art: 'ml' } | { art: 'g' };

export function einheitFuer(id: string): Einheit {
  if (STUECK_G[id]) return { art: 'stk', g: STUECK_G[id] };
  return FLUESSIG.has(id) ? { art: 'ml' } : { art: 'g' };
}

/** Schrittweite für die +/−-Knöpfe: ein Stück, sonst 100 g bzw. 100 ml. */
export function schrittG(id: string): number {
  const e = einheitFuer(id);
  return e.art === 'stk' ? e.g : 100;
}

/** „10 Stk.“, „1,5 kg“, „250 ml“ – gerundet, wie man es im Alltag sagt. */
export function mengeText(id: string, g: number): string {
  const e = einheitFuer(id);
  if (e.art === 'stk') {
    const n = Math.round((g / e.g) * 2) / 2;
    return `${String(n).replace('.', ',')} Stk.`;
  }
  const einheit = e.art === 'ml' ? ['ml', 'l'] : ['g', 'kg'];
  if (g >= 1000) return `${String(Math.round(g / 100) / 10).replace('.', ',')} ${einheit[1]}`;
  return `${Math.round(g)} ${einheit[0]}`;
}

export interface Verbrauch {
  id: string;
  g: number;
}

/** Was ein Rezept bei der gekochten Portionenzahl aus dem Vorrat verbraucht (ohne Grundvorrat, ohne optionale). */
export function verbrauchFuer(rezept: Rezept, portionen: number, grundvorrat: Set<string>): Verbrauch[] {
  const faktor = portionen / rezept.portionen;
  return rezept.zutaten
    .filter((z) => !z.optional && !GRUNDVORRAT_IMMER.includes(z.id) && !grundvorrat.has(z.id))
    .map((z) => ({ id: z.id, g: z.mengeG * faktor }));
}

/** Neue Menge nach dem Kochen; `undefined` = Eintrag entfernen (aufgebraucht). */
export function nachVerbrauch(altG: number | undefined, verbrauchtG: number, aufgebraucht: boolean): number | undefined | 'unveraendert' {
  if (altG === undefined) return aufgebraucht ? undefined : 'unveraendert';
  const rest = altG - verbrauchtG;
  return rest <= 0.5 || aufgebraucht ? undefined : rest;
}
