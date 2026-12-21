/** Einkaufsliste nach Supermarkt-Gängen sortieren, in der üblichen Laufrichtung. */
import type { Zutat } from './types';

export const GAENGE = [
  'Obst & Gemüse',
  'Brot & Backwaren',
  'Kühlregal',
  'Fleisch & Fisch',
  'Tiefkühl',
  'Trockenware',
  'Gewürze, Öle & Backen',
  'Getränke',
  'Sonstiges',
] as const;
export type Gang = (typeof GAENGE)[number];

const NACH_KATEGORIE: Record<string, Gang> = {
  Gemüse: 'Obst & Gemüse',
  Obst: 'Obst & Gemüse',
  'Milchprodukte & Käse': 'Kühlregal',
  Eier: 'Kühlregal',
  Fleisch: 'Fleisch & Fisch',
  'Fisch & Meeresfrüchte': 'Fleisch & Fisch',
  'Getreide & Beilagen': 'Trockenware',
  Hülsenfrüchte: 'Trockenware',
  'Nüsse & Samen': 'Trockenware',
  Süßes: 'Trockenware',
  'Kräuter & Gewürze': 'Gewürze, Öle & Backen',
  'Öle & Fette': 'Gewürze, Öle & Backen',
  'Würzmittel & Backzutaten': 'Gewürze, Öle & Backen',
  Getränke: 'Getränke',
};

const NACH_ZUTAT: Record<string, Gang> = {
  weissbrot: 'Brot & Backwaren',
  'dinkel-sauerteigbrot': 'Brot & Backwaren',
  roggenbrot: 'Brot & Backwaren',
  tofu: 'Kühlregal',
  kochschinken: 'Kühlregal',
  gefluegelaufschnitt: 'Kühlregal',
  margarine: 'Kühlregal',
  fischstaebchen: 'Tiefkühl',
  basilikum: 'Obst & Gemüse',
  petersilie: 'Obst & Gemüse',
  dill: 'Obst & Gemüse',
  schnittlauch: 'Obst & Gemüse',
  koriander: 'Obst & Gemüse',
  minze: 'Obst & Gemüse',
  ingwer: 'Obst & Gemüse',
  'milch-laktosefrei': 'Kühlregal',
  passata: 'Trockenware',
  salbei: 'Obst & Gemüse',
  kerbel: 'Obst & Gemüse',
  liebstoeckel: 'Obst & Gemüse',
  zitronenmelisse: 'Obst & Gemüse',
  maronen: 'Obst & Gemüse',
  'sahne-laktosefrei': 'Kühlregal',
  'brot-glutenfrei': 'Brot & Backwaren',
  'blaetterteig-glutenfrei': 'Kühlregal',
  'pizzateig-glutenfrei': 'Kühlregal',
  'gnocchi-glutenfrei': 'Kühlregal',
  butterschmalz: 'Kühlregal',
  tomatenmark: 'Trockenware',
  'tomate-getrocknet': 'Trockenware',
  'steinpilze-getrocknet': 'Trockenware',
  nori: 'Trockenware',
  palmherzen: 'Trockenware',
  jackfruit: 'Trockenware',
  'aprikose-getrocknet': 'Trockenware',
  'cranberry-getrocknet': 'Trockenware',
  sauerkirsche: 'Trockenware',
  hafersahne: 'Trockenware',
  tempeh: 'Kühlregal',
  seidentofu: 'Kühlregal',
  sojajoghurt: 'Kühlregal',
  'vegane-wurst': 'Kühlregal',
  'vegane-frikadellen': 'Kühlregal',
  gnocchi: 'Kühlregal',
  blaetterteig: 'Kühlregal',
  pizzateig: 'Kühlregal',
  edamame: 'Tiefkühl',
  vanilleeis: 'Tiefkühl',
  'tortilla-weizen': 'Brot & Backwaren',
  'tortilla-mais': 'Brot & Backwaren',
  laugengebaeck: 'Brot & Backwaren',
  knaeckebrot: 'Brot & Backwaren',
  meerrettich: 'Obst & Gemüse',
  zitronengras: 'Obst & Gemüse',
  kresse: 'Obst & Gemüse',
};

export function gangFuer(zutat: Pick<Zutat, 'id' | 'kategorie'> | undefined): Gang {
  if (!zutat) return 'Sonstiges';
  return NACH_ZUTAT[zutat.id] ?? NACH_KATEGORIE[zutat.kategorie] ?? 'Sonstiges';
}

/** Gruppiert Einträge nach Gang, Gänge in Laufrichtung, leere Gänge fallen weg. */
export function nachGaengen<T>(eintraege: T[], zutatVon: (e: T) => Pick<Zutat, 'id' | 'kategorie'> | undefined): { gang: Gang; eintraege: T[] }[] {
  return GAENGE.map((gang) => ({ gang, eintraege: eintraege.filter((e) => gangFuer(zutatVon(e)) === gang) })).filter(
    (g) => g.eintraege.length > 0,
  );
}
