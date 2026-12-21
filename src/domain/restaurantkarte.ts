/** Karte zum Vorzeigen im Restaurant, deutsch und englisch. */
import { zutatAmpel } from './rating';
import type { Ausnahmen, Modus, Zutat } from './types';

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

/** Modus Hannah: Fructose, Lactose, Gluten. */
export const GRUPPEN_HANNAH: Kartengruppe[] = [
  { id: 'h-getreide', de: 'Weizen, Roggen, Gerste, Dinkel: Brot, Nudeln, Pizza, Kuchen, Paniertes', en: 'Wheat, rye, barley, spelt: bread, pasta, pizza, cake, breaded food', zutaten: ['weissbrot', 'nudeln', 'pizzateig', 'weizenmehl', 'paniermehl', 'couscous', 'bulgur', 'gnocchi'] },
  { id: 'h-sosse', de: 'Mit Mehl gebundene Soßen und Suppen', en: 'Sauces and soups thickened with flour', zutaten: ['weizenmehl'] },
  { id: 'h-milch', de: 'Milch, Sahne, Joghurt, Quark, Frischkäse, Eis', en: 'Milk, cream, yoghurt, quark, cream cheese, ice cream', zutaten: ['milch', 'sahne', 'joghurt', 'quark', 'frischkaese', 'saure-sahne', 'vanilleeis'] },
  { id: 'h-obst', de: 'Obst, besonders Apfel, Birne, Kirsche, Pflaume, Mango, und Trockenobst', en: 'Fruit, especially apple, pear, cherry, plum, mango, and dried fruit', zutaten: ['apfel', 'birne', 'kirsche', 'pflaume', 'mango', 'rosinen', 'datteln'] },
  { id: 'h-suess', de: 'Honig, Fruchtsaft, süße Soßen, Chutney, Ketchup, Softdrinks', en: 'Honey, fruit juice, sweet sauces, chutney, ketchup, soft drinks', zutaten: ['honig', 'apfelsaft', 'orangensaft', 'ketchup', 'bbq-sauce', 'marmelade'] },
  { id: 'h-sorbit', de: 'Süßstoffe Sorbit, Mannit, Xylit („zuckerfrei“)', en: 'Sweeteners sorbitol, mannitol, xylitol (“sugar-free”)', zutaten: [] },
  { id: 'h-zwiebel', de: 'Viel Zwiebel, Knoblauch oder Lauch', en: 'Large amounts of onion, garlic or leek', zutaten: ['zwiebel', 'knoblauch', 'lauch'] },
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

const TEXTE_HANNAH = {
  de: {
    ...TEXTE.de,
    titel: 'Meine Unverträglichkeiten',
    einleitung: 'Ich vertrage Fructose (Fruchtzucker) und Lactose (Milchzucker) schlecht und esse glutenarm. Das sind Unverträglichkeiten, keine Allergien. Bitte bereiten Sie mein Essen ohne diese Zutaten zu:',
    frisch: 'Fertigsoßen, Brühen und Dressings enthalten oft Mehl, Milchpulver oder Zucker. Bitte weglassen oder kurz auf der Packung nachsehen.',
  },
  en: {
    ...TEXTE.en,
    titel: 'My food intolerances',
    einleitung: 'I have trouble digesting fructose (fruit sugar) and lactose (milk sugar), and I eat a low-gluten diet. These are intolerances, not allergies. Please prepare my food without these ingredients:',
    frisch: 'Ready-made sauces, stocks and dressings often contain flour, milk powder or sugar. Please leave them out or check the label.',
  },
};

/** Modus Nina: nur, was selbst als „Vertrage ich nicht“ markiert ist. */
const TEXTE_NINA = {
  de: { ...TEXTE.de, einleitung: 'Einige Zutaten vertrage ich nicht. Bitte bereiten Sie mein Essen ohne sie zu.', ausserdem: 'Bitte ohne', frisch: '' },
  en: { ...TEXTE.en, einleitung: 'There are some ingredients I cannot tolerate. Please prepare my food without them.', ausserdem: 'Please leave out', frisch: '' },
};

const TEXTE_JE_MODUS = { noah: TEXTE, hannah: TEXTE_HANNAH, nina: TEXTE_NINA };
export const kartenTexte = (sprache: Sprache, modus: Modus = 'noah') => TEXTE_JE_MODUS[modus][sprache];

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
  modus?: Modus;
}): Restaurantkarte {
  const name = (id: string) => (k.sprache === 'en' ? k.englisch[id] : undefined) ?? (k.zutatById.get(id)?.name ?? id).replace(/ \(.*\)$/, '');
  // Ganz vertragene Gruppen entfallen von selbst
  const gruppen = (k.modus === 'nina' ? [] : k.modus === 'hannah' ? GRUPPEN_HANNAH : [...GRUPPEN, ...(k.fodmapAn ? [FODMAP] : [])])
    .filter((g) => !g.zutaten.length || !g.zutaten.every((id) => k.ausnahmen[id] === 'vertraegt'))
    .map((g) => ({ ...g, text: g[k.sprache], aus: k.ohne.includes(g.id) }));
  const genannt = new Set(gruppen.filter((g) => !g.aus).flatMap((g) => g.zutaten));
  const mit = (a: 'vertraegt' | 'vertraegt_nicht') => Object.keys(k.ausnahmen).filter((id) => k.ausnahmen[id] === a);
  return {
    gruppen: gruppen.map(({ id, text, aus }) => ({ id, text, aus })),
    ausserdem: mit('vertraegt_nicht').filter((id) => !genannt.has(id)).map(name),
    ausnahmen: mit('vertraegt').filter((id) => genannt.has(id)).map(name),
    geht: (k.modus === 'nina' ? [] : k.modus === 'hannah' ? GEHT_HANNAH : GEHT_MEIST).filter((id) => {
      const z = k.zutatById.get(id);
      return z && k.ausnahmen[id] !== 'vertraegt_nicht' && !k.abneigungen.has(id) && !(k.fodmapAn && zutatAmpel(z) === 'rot');
    }).map(name),
  };
}

export function karteAlsText(k: Restaurantkarte, sprache: Sprache, modus: Modus = 'noah'): string {
  const t = kartenTexte(sprache, modus);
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
