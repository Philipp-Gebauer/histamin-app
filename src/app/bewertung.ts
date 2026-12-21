import { zutatById } from '../data';
import { bewerteRezeptZutaten, bewerteZutaten, rezeptAmpel, type Bewertung } from '../domain/rating';
import type { Ampel, Ausnahmen, Gericht, Kriterien, Rezept, Zutat } from '../domain/types';

export function zutatenAus(ids: string[]): Zutat[] {
  return ids.flatMap((id) => {
    const z = zutatById.get(id);
    return z ? [z] : [];
  });
}

export interface RezeptBewertung extends Bewertung {
  ampel: Ampel;
}

/** Bewertung eines Rezepts: Pflichtzutaten zählen für die Stufe, optionale werden einzeln markiert. */
export function bewerteRezept(rezept: Rezept, ausnahmen: Ausnahmen, kriterien: Kriterien): RezeptBewertung {
  return { ...bewerteRezeptZutaten(rezept, zutatById, ausnahmen, kriterien), ampel: rezeptAmpel(rezept, zutatById) };
}

export function bewerteGericht(gericht: Gericht, ausnahmen: Ausnahmen, kriterien: Kriterien): Bewertung {
  return bewerteZutaten(zutatenAus(gericht.zutaten), ausnahmen, kriterien);
}

export const MAHLZEIT_TEXT: Record<Rezept['mahlzeit'], string> = {
  fruehstueck: 'Frühstück',
  mittag: 'Mittagessen',
  abend: 'Abendessen',
  snack: 'Snack',
};

export const TAG_TEXT: Record<string, string> = {
  mild: 'mild',
  schnell: 'schnell',
  lieblingsgericht: 'Lieblingsgericht',
  vegetarisch: 'vegetarisch',
  glutenfrei: 'glutenfrei',
  vorkochen: 'gut vorzukochen',
  resteverwertung: 'Resteverwertung',
  suess: 'süß',
  'ohne-fertigfuellung': 'ohne Fertigfüllung',
  vegan: 'vegan',
  proteinreich: 'proteinreich',
  scharf: 'scharf',
  getraenk: 'Getränk',
  alkohol: 'mit Alkohol',
  festlich: 'festlich',
  backen: 'Backen',
  eigenes: 'eigenes Rezept',
};

/** Gramm lesbar: 1500 g → 1,5 kg, kleine Mengen mit einer Nachkommastelle. */
export function menge(g: number): string {
  if (g < 10) return `${g.toLocaleString('de-DE', { maximumFractionDigits: 1 })} g`;
  if (g >= 1000) return `${(g / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} kg`;
  return `${Math.round(g)} g`;
}
