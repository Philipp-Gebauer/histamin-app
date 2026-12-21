/** Karte zum Vorzeigen im Restaurant, deutsch und englisch. */
import { zutatAmpel } from './rating';
import type { Ausnahmen, Zutat } from './types';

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

/** Einfache Zutaten, die es fast überall gibt. */
export const GEHT_MEIST = ['reis', 'kartoffel', 'nudeln', 'haehnchenbrust', 'zucchini', 'karotte', 'brokkoli', 'butter', 'olivenoel'];

export const TEXTE = {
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
}): Restaurantkarte {
  const name = (id: string) => (k.sprache === 'en' ? k.englisch[id] : undefined) ?? (k.zutatById.get(id)?.name ?? id).replace(/ \(.*\)$/, '');
  // Ganz vertragene Gruppen entfallen von selbst
  const gruppen = [...GRUPPEN, ...(k.fodmapAn ? [FODMAP] : [])]
    .filter((g) => !g.zutaten.every((id) => k.ausnahmen[id] === 'vertraegt'))
    .map((g) => ({ ...g, text: g[k.sprache], aus: k.ohne.includes(g.id) }));
  const genannt = new Set(gruppen.filter((g) => !g.aus).flatMap((g) => g.zutaten));
  const mit = (a: 'vertraegt' | 'vertraegt_nicht') => Object.keys(k.ausnahmen).filter((id) => k.ausnahmen[id] === a);
  return {
    gruppen: gruppen.map(({ id, text, aus }) => ({ id, text, aus })),
    ausserdem: mit('vertraegt_nicht').filter((id) => !genannt.has(id)).map(name),
    ausnahmen: mit('vertraegt').filter((id) => genannt.has(id)).map(name),
    geht: GEHT_MEIST.filter((id) => {
      const z = k.zutatById.get(id);
      return z && k.ausnahmen[id] !== 'vertraegt_nicht' && !k.abneigungen.has(id) && !(k.fodmapAn && zutatAmpel(z) === 'rot');
    }).map(name),
  };
}

export function karteAlsText(k: Restaurantkarte, sprache: Sprache): string {
  const t = TEXTE[sprache];
  return [
    t.einleitung,
    ...k.gruppen.filter((g) => !g.aus).map((g) => `- ${g.text}`),
    ...(k.ausserdem.length > 0 ? [`${t.ausserdem}: ${k.ausserdem.join(', ')}`] : []),
    ...(k.ausnahmen.length > 0 ? [`${t.ausnahmen}: ${k.ausnahmen.join(', ')}`] : []),
    '',
    t.frisch,
    ...(k.geht.length > 0 ? [`${t.geht}: ${k.geht.join(', ')}`] : []),
    t.danke,
  ].join('\n');
}
