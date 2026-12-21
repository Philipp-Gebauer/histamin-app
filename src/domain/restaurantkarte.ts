/** Karte zum Vorzeigen im Restaurant, deutsch und englisch. */
import { alleAus, NUR_HISTAMIN, zaehltMengen } from './modus';
import { zutatAmpel } from './rating';
import type { Ausnahmen, Kriterien, Zutat } from './types';

export type Sprache = 'de' | 'en';

export interface Kartengruppe {
  id: string;
  de: string;
  en: string;
  zutaten: string[];
}

/** Was bei Histaminunverträglichkeit im Restaurant am häufigsten Ärger macht (Stufe 2–3). */
export const GRUPPEN: Kartengruppe[] = [
  { id: 'kaese', de: 'Gereifter Käse (Parmesan, Emmentaler, Blauschimmel, Feta)', en: 'Aged cheese (Parmesan, Emmental, blue cheese, feta)', zutaten: ['parmesan', 'emmentaler', 'blauschimmelkaese', 'camembert', 'gouda-alt', 'raclettekaese', 'feta'] },
  { id: 'wurst', de: 'Salami, Schinken, Speck, Wurst und Geräuchertes', en: 'Salami, cured ham, bacon, sausages and smoked meat', zutaten: ['salami', 'rohschinken', 'speck', 'bruehwurst', 'mettwurst', 'bratwurst', 'kasseler', 'leberpastete'] },
  { id: 'fisch', de: 'Fisch aus der Dose, geräuchert oder eingelegt, Meeresfrüchte', en: 'Canned, smoked or pickled fish, seafood', zutaten: ['thunfisch-dose', 'raeucherfisch', 'sardellen', 'hering', 'garnelen', 'muscheln'] },
  { id: 'tomate', de: 'Tomaten, Tomatensoße, Ketchup', en: 'Tomatoes, tomato sauce, ketchup', zutaten: ['tomate', 'passata', 'tomatenmark', 'tomate-getrocknet', 'ketchup'] },
  { id: 'gemuese', de: 'Spinat, Auberginen, Avocado', en: 'Spinach, aubergine (eggplant), avocado', zutaten: ['spinat', 'aubergine', 'avocado'] },
  { id: 'eingelegt', de: 'Eingelegtes: Sauerkraut, Essiggurken, Oliven, Kapern', en: 'Pickled food: sauerkraut, gherkins, olives, capers', zutaten: ['sauerkraut', 'essiggurke', 'oliven', 'kapern'] },
  { id: 'soja', de: 'Sojasoße, Miso, Hefeextrakt, Fertigbrühe', en: 'Soy sauce, miso, yeast extract, instant stock', zutaten: ['sojasauce', 'misopaste', 'hefeextrakt', 'worcestersauce', 'gemuesebruehe', 'fleischbruehe'] },
  { id: 'essig', de: 'Essig und Senf, auch im Dressing', en: 'Vinegar and mustard, also in dressings', zutaten: ['weinessig', 'apfelessig', 'reisessig', 'senf'] },
  { id: 'alkohol', de: 'Alkohol, auch in Soßen (Wein, Bier)', en: 'Alcohol, also in sauces (wine, beer)', zutaten: ['rotwein', 'weisswein', 'sekt', 'bier', 'spirituosen'] },
  { id: 'scharf', de: 'Scharfe Gewürze (Chili, Curry)', en: 'Hot spices (chilli, curry)', zutaten: ['chili', 'curry', 'sriracha', 'currypaste', 'harissa'] },
  { id: 'nuesse', de: 'Nüsse (Walnüsse, Haselnüsse, Cashews, Erdnüsse)', en: 'Nuts (walnuts, hazelnuts, cashews, peanuts)', zutaten: ['walnuss', 'haselnuss', 'cashew', 'erdnuss', 'pistazie'] },
  { id: 'obst', de: 'Erdbeeren, Himbeeren, Zitrusfrüchte, Ananas, Kiwi, Banane', en: 'Strawberries, raspberries, citrus fruit, pineapple, kiwi, banana', zutaten: ['erdbeere', 'himbeere', 'orange', 'mandarine', 'grapefruit', 'ananas', 'kiwi', 'papaya', 'banane'] },
  { id: 'schoko', de: 'Schokolade und Kakao', en: 'Chocolate and cocoa', zutaten: ['schokolade', 'kakao'] },
];

const FODMAP: Kartengruppe = {
  id: 'fodmap',
  de: 'Zwiebeln, Knoblauch, Hülsenfrüchte, viel Weizen',
  en: 'Onions, garlic, beans and lentils, large amounts of wheat',
  zutaten: ['zwiebel', 'knoblauch', 'linsen', 'kidneybohnen'],
};

/** Fructose, Lactose und Gluten, je Schalter. */
const GRUPPEN_MENGE: (Kartengruppe & { fuer: ('fructose' | 'lactose' | 'gluten')[] })[] = [
  { id: 'h-getreide', fuer: ['gluten'], de: 'Weizen, Roggen, Gerste, Dinkel: Brot, Nudeln, Pizza, Kuchen, Paniertes', en: 'Wheat, rye, barley, spelt: bread, pasta, pizza, cake, breaded food', zutaten: ['weissbrot', 'nudeln', 'pizzateig', 'weizenmehl', 'paniermehl', 'couscous', 'bulgur', 'gnocchi'] },
  { id: 'h-sosse', fuer: ['gluten'], de: 'Mit Mehl gebundene Soßen und Suppen', en: 'Sauces and soups thickened with flour', zutaten: ['weizenmehl'] },
  { id: 'h-milch', fuer: ['lactose'], de: 'Milch, Sahne, Joghurt, Quark, Frischkäse, Eis', en: 'Milk, cream, yoghurt, quark, cream cheese, ice cream', zutaten: ['milch', 'sahne', 'joghurt', 'quark', 'frischkaese', 'saure-sahne', 'vanilleeis'] },
  { id: 'h-obst', fuer: ['fructose'], de: 'Obst, besonders Apfel, Birne, Kirsche, Pflaume, Mango, und Trockenobst', en: 'Fruit, especially apple, pear, cherry, plum, mango, and dried fruit', zutaten: ['apfel', 'birne', 'kirsche', 'pflaume', 'mango', 'rosinen', 'datteln'] },
  { id: 'h-suess', fuer: ['fructose'], de: 'Honig, Fruchtsaft, süße Soßen, Chutney, Ketchup, Softdrinks', en: 'Honey, fruit juice, sweet sauces, chutney, ketchup, soft drinks', zutaten: ['honig', 'apfelsaft', 'orangensaft', 'ketchup', 'bbq-sauce', 'marmelade'] },
  { id: 'h-sorbit', fuer: ['fructose'], de: 'Süßstoffe Sorbit, Mannit, Xylit („zuckerfrei“)', en: 'Sweeteners sorbitol, mannitol, xylitol (“sugar-free”)', zutaten: [] },
  { id: 'h-zwiebel', fuer: ['fructose', 'gluten'], de: 'Viel Zwiebel, Knoblauch oder Lauch', en: 'Large amounts of onion, garlic or leek', zutaten: ['zwiebel', 'knoblauch', 'lauch'] },
];

/** Einfache Zutaten, die es fast überall gibt. */
export const GEHT_MEIST = ['reis', 'kartoffel', 'nudeln', 'haehnchenbrust', 'zucchini', 'karotte', 'brokkoli', 'butter', 'olivenoel'];

const GEHT_HANNAH = ['reis', 'kartoffel', 'haehnchenbrust', 'rindfleisch', 'weissfisch', 'ei', 'zucchini', 'kopfsalat', 'olivenoel'];

const TEXTE = {
  de: {
    titel: 'Meine Unverträglichkeit',
    einleitung: 'Ich vertrage kein Histamin. Das ist eine Unverträglichkeit, keine Allergie. Bitte bereiten Sie mein Essen ohne diese Zutaten zu:',
    ausserdem: 'Außerdem vertrage ich nicht',
    ausnahmen: 'Davon vertrage ich trotzdem',
    frisch: 'Bitte frisch zubereiten: nichts Aufgewärmtes oder lange Warmgehaltenes, Fleisch und Fisch ganz frisch.',
    geht: 'Gut geht meistens',
    danke: 'Vielen Dank für Ihre Hilfe!',
  },
  en: {
    titel: 'My food intolerance',
    einleitung: 'I cannot tolerate histamine. This is an intolerance, not an allergy. Please prepare my food without these ingredients:',
    ausserdem: 'I also cannot tolerate',
    ausnahmen: 'Of these, I can still eat',
    frisch: 'Please cook it fresh: nothing reheated or kept warm for long, and only very fresh meat and fish.',
    geht: 'These are usually fine',
    danke: 'Thank you very much for your help!',
  },
} as const;

const STOFFE = {
  de: { histamin: 'Histamin', fructose: 'Fructose (Fruchtzucker)', lactose: 'Lactose (Milchzucker)', und: ' und ' },
  en: { histamin: 'histamine', fructose: 'fructose (fruit sugar)', lactose: 'lactose (milk sugar)', und: ' and ' },
};

/** Die Einleitung nennt genau das, was eingeschaltet ist. */
function einleitung(sprache: Sprache, k: Kriterien): string {
  const s = STOFFE[sprache];
  const stoffe = (['histamin', 'fructose', 'lactose'] as const).filter((x) => k[x]).map((x) => s[x]);
  const liste = [stoffe.slice(0, -1).join(', '), stoffe[stoffe.length - 1]].filter(Boolean).join(s.und);
  if (sprache === 'en') {
    const saetze = [
      ...(liste ? [`I do not tolerate ${liste} well.`] : []),
      ...(k.fodmap ? ['I have an irritable bowel.'] : []),
      ...(k.gluten ? ['I eat a low-gluten diet.'] : []),
    ];
    return `${saetze.join(' ')} These are intolerances, not allergies. Please prepare my food without these ingredients:`;
  }
  const saetze = [
    ...(liste ? [`Ich vertrage ${liste} schlecht.`] : []),
    ...(k.fodmap ? ['Ich habe einen Reizdarm.'] : []),
    ...(k.gluten ? ['Ich esse glutenarm.'] : []),
  ];
  return `${saetze.join(' ')} Das sind Unverträglichkeiten, keine Allergien. Bitte bereiten Sie mein Essen ohne diese Zutaten zu:`;
}

const FERTIG = {
  de: 'Fertigsoßen, Brühen und Dressings enthalten oft Mehl, Milchpulver oder Zucker. Bitte weglassen oder kurz auf der Packung nachsehen.',
  en: 'Ready-made sauces, stocks and dressings often contain flour, milk powder or sugar. Please leave them out or check the label.',
};

/** Nichts eingeschaltet: nur, was selbst als „Vertrage ich nicht“ markiert ist. */
const NUR_EIGENES = {
  de: { einleitung: 'Einige Zutaten vertrage ich nicht. Bitte bereiten Sie mein Essen ohne sie zu.', ausserdem: 'Bitte ohne', frisch: '' },
  en: { einleitung: 'There are some ingredients I cannot tolerate. Please prepare my food without them.', ausserdem: 'Please leave out', frisch: '' },
};

export function kartenTexte(sprache: Sprache, k: Kriterien = NUR_HISTAMIN) {
  const t = TEXTE[sprache];
  if (alleAus(k)) return { ...t, ...NUR_EIGENES[sprache] };
  if (k.histamin && !zaehltMengen(k)) return t;
  return {
    ...t,
    titel: sprache === 'de' ? 'Meine Unverträglichkeiten' : 'My food intolerances',
    einleitung: einleitung(sprache, k),
    frisch: [...(k.histamin ? [t.frisch] : []), ...(zaehltMengen(k) ? [FERTIG[sprache]] : [])].join(' '),
  };
}

export interface Restaurantkarte {
  /** Alle Gruppen, die infrage kommen; ausgeblendete bleiben zum Wiedereinblenden dabei. */
  gruppen: { id: string; text: string; aus: boolean }[];
  ausserdem: string[];
  ausnahmen: string[];
  geht: string[];
}

export function restaurantkarte(k: {
  sprache: Sprache;
  zutatById: Map<string, Zutat>;
  englisch: Record<string, string>;
  ausnahmen: Ausnahmen;
  abneigungen: Set<string>;
  fodmapAn: boolean;
  ohne: string[];
  /** Fehlt = nur Histamin. */
  kriterien?: Kriterien;
}): Restaurantkarte {
  const name = (id: string) => (k.sprache === 'en' ? k.englisch[id] : undefined) ?? (k.zutatById.get(id)?.name ?? id).replace(/ \(.*\)$/, '');
  const an = k.kriterien ?? NUR_HISTAMIN;
  const fuerMenge = GRUPPEN_MENGE.filter((g) => g.fuer.some((f) => an[f]) && !(k.fodmapAn && g.id === 'h-zwiebel'));
  // Ganz vertragene Gruppen entfallen von selbst
  const gruppen = [...(an.histamin ? GRUPPEN : []), ...(k.fodmapAn ? [FODMAP] : []), ...fuerMenge]
    .filter((g) => !g.zutaten.length || !g.zutaten.every((id) => k.ausnahmen[id] === 'vertraegt'))
    .map((g) => ({ ...g, text: g[k.sprache], aus: k.ohne.includes(g.id) }));
  const genannt = new Set(gruppen.filter((g) => !g.aus).flatMap((g) => g.zutaten));
  const mit = (a: 'vertraegt' | 'vertraegt_nicht') => Object.keys(k.ausnahmen).filter((id) => k.ausnahmen[id] === a);
  return {
    gruppen: gruppen.map(({ id, text, aus }) => ({ id, text, aus })),
    ausserdem: mit('vertraegt_nicht').filter((id) => !genannt.has(id)).map(name),
    ausnahmen: mit('vertraegt').filter((id) => genannt.has(id)).map(name),
    geht: (alleAus(an) && !k.fodmapAn ? [] : zaehltMengen(an) ? GEHT_HANNAH : GEHT_MEIST).filter((id) => {
      const z = k.zutatById.get(id);
      return z && !(an.histamin && z.histamin >= 2) && k.ausnahmen[id] !== 'vertraegt_nicht' && !k.abneigungen.has(id) && !(k.fodmapAn && zutatAmpel(z) === 'rot');
    }).map(name),
  };
}

export function karteAlsText(k: Restaurantkarte, sprache: Sprache, kriterien: Kriterien = NUR_HISTAMIN): string {
  const t = kartenTexte(sprache, kriterien);
  return [
    t.einleitung,
    ...k.gruppen.filter((g) => !g.aus).map((g) => `- ${g.text}`),
    ...(k.ausserdem.length > 0 ? [`${t.ausserdem}: ${k.ausserdem.join(', ')}`] : []),
    ...(k.ausnahmen.length > 0 ? [`${t.ausnahmen}: ${k.ausnahmen.join(', ')}`] : []),
    '',
    ...(t.frisch ? [t.frisch] : []),
    ...(k.geht.length > 0 ? [`${t.geht}: ${k.geht.join(', ')}`] : []),
    t.danke,
  ].join('\n');
}
