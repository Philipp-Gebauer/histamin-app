import type { Modus } from './types';

export const MODI: { id: Modus; name: string; kurz: string; text: string }[] = [
  { id: 'noah', name: 'Noah', kurz: 'Histamin und FODMAP', text: 'Achtet auf Histamin, auf Wunsch auch auf FODMAP (Reizdarm). Zeigt nur histaminarme Rezepte.' },
  { id: 'hannah', name: 'Hannah', kurz: 'Fructose, Lactose, Gluten', text: 'Wenig Fructose und Sorbit, laktosefrei und glutenarm. Rezepte werden automatisch angepasst.' },
  { id: 'nina', name: 'Nina', kurz: 'ohne Einschränkungen', text: 'Zeigt alle Rezepte. Die Histamin-Stufe steht nur zur Information dabei.' },
];

/** Ältere App-Stände kannten nur den Nina-Schalter. */
export function modusVon(p: { modus?: Modus; ninaAn?: boolean }): Modus {
  return p.modus ?? (p.ninaAn ? 'nina' : 'noah');
}

/** Was beim Wechsel mitgespeichert wird. Wer „Noah“ wählt, bekommt FODMAP dazu (danach einzeln abschaltbar). */
export function modusWahl(modus: Modus) {
  return { modus, ninaAn: modus === 'nina', ...(modus === 'noah' ? { fodmapAn: true } : {}) };
}
