import { naehrwerteProPortion, type ZutatNaehrwerte } from './naehrwerte';
import { bewerteRezeptZutaten } from './rating';
import type { Ausnahmen, Kriterien, Rezept, Zutat } from './types';

/** Was die Filter über ein Rezept wissen müssen. Optionale Zutaten zählen nicht. */
export interface RezeptInfo {
  rezept: Rezept;
  pflicht: Zutat[];
  stufe: number;
  kcal: number;
  eiweiss: number;
  /** Schon bewertet oder im Wochenplan als gekocht abgehakt. */
  gekocht: boolean;
}

export function rezeptInfo(
  rezept: Rezept,
  zutatById: Map<string, Zutat>,
  naehrwerte: Record<string, ZutatNaehrwerte>,
  ausnahmen: Ausnahmen,
  gekocht = false,
  kriterien?: Kriterien,
): RezeptInfo {
  const pflicht = rezept.zutaten.flatMap((z) => (z.optional ? [] : (zutatById.get(z.id) ?? [])));
  const { kcal, eiweiss } = naehrwerteProPortion(rezept, naehrwerte);
  return { rezept, pflicht, stufe: bewerteRezeptZutaten(rezept, zutatById, ausnahmen, kriterien).stufe, kcal, eiweiss, gekocht };
}

const FLEISCH_FISCH = new Set(['Fleisch', 'Fisch & Meeresfrüchte']);
const MILCH_EI = new Set(['Milchprodukte & Käse', 'Eier']);
/** Stehen bei den Milchprodukten, sind aber pflanzlich. */
const PFLANZLICH = new Set(['haferdrink', 'reisdrink', 'mandeldrink', 'sojadrink', 'hafersahne', 'veganer-kaese']);
/** Außerhalb der Fleisch- und Fischkategorien, enthalten aber meist Fleisch oder Fisch. */
const NICHT_VEGETARISCH = new Set(['gelatine', 'fleischbruehe', 'worcestersauce', 'currypaste']);
/** Enthalten Ei, Milch oder Honig – oder es hängt vom Produkt ab. */
const NICHT_SICHER_VEGAN = new Set([
  'eiernudeln', 'gnocchi', 'honig', 'butterschmalz', 'mayonnaise', 'vanilleeis', 'loeffelbiskuit', 'lebkuchen', 'schokolade', 'proteinpulver',
]);

/** Die Angabe am Rezept gilt; ohne Angabe (z. B. eigene Rezepte) entscheiden die Zutaten. */
export function istVegetarisch({ rezept, pflicht }: Pick<RezeptInfo, 'rezept' | 'pflicht'>): boolean {
  if (rezept.tags.includes('vegan') || rezept.tags.includes('vegetarisch')) return true;
  return pflicht.length > 0 && pflicht.every((z) => !FLEISCH_FISCH.has(z.kategorie) && !NICHT_VEGETARISCH.has(z.id));
}

export function istVegan(i: Pick<RezeptInfo, 'rezept' | 'pflicht'>): boolean {
  if (i.rezept.tags.includes('vegan')) return true;
  return (
    istVegetarisch(i) &&
    i.pflicht.every(
      (z) => !NICHT_VEGETARISCH.has(z.id) && !NICHT_SICHER_VEGAN.has(z.id) && (!MILCH_EI.has(z.kategorie) || PFLANZLICH.has(z.id)),
    )
  );
}

const ALKOHOL = new Set(['rotwein', 'weisswein', 'sekt', 'bier', 'spirituosen', 'mirin']);
const SCHARF = new Set(['chili', 'chilioel', 'sriracha', 'harissa', 'gochujang', 'currypaste']);

const hatTag = (...tags: string[]) => (i: RezeptInfo) => tags.some((t) => i.rezept.tags.includes(t));
const ohne = (tag: string, ids: Set<string>) => (i: RezeptInfo) => !hatTag(tag)(i) && !i.pflicht.some((z) => ids.has(z.id));

/** Tag am Rezept oder keine glutenhaltige Zutat dabei. */
const glutenfrei = (i: RezeptInfo) =>
  (hatTag('glutenfrei')(i) && !i.rezept.angepasst) || (i.pflicht.length > 0 && i.pflicht.every((z) => z.werte && !z.werte.gluten));

export interface Filteroption {
  id: string;
  text: string;
  passt: (i: RezeptInfo) => boolean;
}

export interface Filtergruppe {
  titel: string;
  /** Nur eine Option gleichzeitig (z. B. Kochdauer); sonst gelten alle gewählten zusammen. */
  einzeln?: boolean;
  optionen: Filteroption[];
}

const bis = (m: number): Filteroption => ({ id: `min-${m}`, text: `bis ${m} Min.`, passt: (i) => i.rezept.minuten <= m });

export const FILTER_GRUPPEN: Filtergruppe[] = [
  { titel: 'Kochdauer', einzeln: true, optionen: [bis(15), bis(30), bis(45), bis(60)] },
  {
    titel: 'Verträglichkeit',
    einzeln: true,
    optionen: [
      { id: 'stufe-0', text: 'nur Stufe 0', passt: (i) => i.stufe === 0 },
      { id: 'stufe-1', text: 'höchstens Stufe 1', passt: (i) => i.stufe <= 1 },
    ],
  },
  {
    titel: 'Ernährung',
    optionen: [
      { id: 'vegetarisch', text: 'vegetarisch', passt: istVegetarisch },
      { id: 'vegan', text: 'vegan', passt: istVegan },
      { id: 'glutenfrei', text: 'glutenfrei', passt: glutenfrei },
    ],
  },
  {
    titel: 'Pro Portion',
    optionen: [
      { id: 'eiweiss', text: 'ab 25 g Eiweiß', passt: (i) => i.eiweiss >= 25 },
      { id: 'leicht', text: 'bis 400 kcal', passt: (i) => i.kcal <= 400 },
    ],
  },
  {
    titel: 'Außerdem',
    optionen: [
      { id: 'neu', text: 'noch nie gekocht', passt: (i) => !i.gekocht },
      { id: 'vorkochen', text: 'gut vorzukochen', passt: hatTag('vorkochen') },
      { id: 'suess', text: 'Süßes & Backen', passt: hatTag('suess', 'backen') },
      { id: 'nicht-scharf', text: 'nicht scharf', passt: ohne('scharf', SCHARF) },
      { id: 'ohne-alkohol', text: 'ohne Alkohol', passt: ohne('alkohol', ALKOHOL) },
    ],
  },
];

export type Sortierung = 'empfohlen' | 'zeit' | 'eiweiss' | 'kcal';

export const SORTIERUNGEN: { id: Sortierung; text: string }[] = [
  { id: 'empfohlen', text: 'Empfohlen' },
  { id: 'zeit', text: 'Schnellste' },
  { id: 'eiweiss', text: 'Meistes Eiweiß' },
  { id: 'kcal', text: 'Wenigste Kalorien' },
];

/** Sortiert nach Wahl; bei Gleichstand (und bei „Empfohlen“) bleibt die bisherige Reihenfolge. */
export function sortiereNach<T>(liste: T[], art: Sortierung, info: (t: T) => Pick<RezeptInfo, 'rezept' | 'kcal' | 'eiweiss'>): T[] {
  if (art === 'empfohlen') return liste;
  const wert = (t: T) => {
    const i = info(t);
    return art === 'zeit' ? i.rezept.minuten : art === 'kcal' ? i.kcal : -i.eiweiss;
  };
  return liste
    .map((t) => ({ t, w: wert(t) }))
    .sort((a, b) => a.w - b.w)
    .map((x) => x.t);
}

const OPTIONEN = new Map(FILTER_GRUPPEN.flatMap((g) => g.optionen.map((o) => [o.id, o] as const)));

export function filterOptionen(aktiv: string[]): Filteroption[] {
  return [...OPTIONEN.values()].filter((o) => aktiv.includes(o.id));
}

/** Option an- oder abwählen; in Einzelgruppen ersetzt sie die bisherige Wahl. */
export function filterUmschalten(aktiv: string[], id: string): string[] {
  if (aktiv.includes(id)) return aktiv.filter((a) => a !== id);
  const gruppe = FILTER_GRUPPEN.find((g) => g.optionen.some((o) => o.id === id));
  const weg = gruppe?.einzeln ? gruppe.optionen.map((o) => o.id) : [];
  return [...aktiv.filter((a) => !weg.includes(a)), id];
}
