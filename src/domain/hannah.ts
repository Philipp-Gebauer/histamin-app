/**
 * Fructose, Sorbit, Lactose und Gluten (Preset „Hannah“, jeder Teil einzeln schaltbar).
 * Anders als beim Histamin zählt die Menge: Aus den Werten je 100 g wird die Last einer Portion,
 * und bei Rezepten wird über alle Zutaten summiert. Die Grenzen sind eigene, vorsichtige Richtwerte
 * für Fructosemalabsorption – NICHT für die angeborene hereditäre Fructoseintoleranz.
 */
import type { Ausnahmen, HistaminStufe, Kriterien, Rezept, Sicherheit, Warnmarke, Zutat } from './types';

/** Inhalt einer Mahlzeit in Gramm. */
export interface Last {
  /** Fructose insgesamt: freie Fructose und die Hälfte des Haushaltszuckers. */
  fructose: number;
  /** Freie Fructose, der keine Glucose gegenübersteht (wird schlechter aufgenommen). */
  ueberschuss: number;
  sorbit: number;
  mannit: number;
  lactose: number;
  /** Glutenhaltiges Getreide. */
  gluten: number;
  spuren: boolean;
  /** Lebensmittel mit Fruktanen oder Galactanen (Zwiebel, Hülsenfrüchte …). */
  fruktane: number;
}

export function lastVon(posten: { zutat: Zutat; mengeG: number }[]): Last {
  const l: Last = { fructose: 0, ueberschuss: 0, sorbit: 0, mannit: 0, lactose: 0, gluten: 0, spuren: false, fruktane: 0 };
  let glucose = 0;
  let frei = 0;
  for (const { zutat, mengeG } of posten) {
    const w = zutat.werte;
    if (!w) continue;
    const f = mengeG / 100;
    frei += f * (w.fru ?? 0);
    glucose += f * (w.glu ?? 0);
    l.fructose += f * ((w.fru ?? 0) + (w.suc ?? 0) / 2);
    l.sorbit += f * (w.sorb ?? 0);
    l.mannit += f * (w.mann ?? 0);
    l.lactose += f * (w.lac ?? 0);
    l.gluten += mengeG * (w.gluten ?? 0);
    if (w.spuren) l.spuren = true;
    if (w.fruktane) l.fruktane += mengeG;
  }
  l.ueberschuss = Math.max(0, frei - glucose);
  return l;
}

const stufeBis = (wert: number, [null_, eins, zwei]: [number, number, number]): HistaminStufe =>
  wert <= null_ ? 0 : wert <= eins ? 1 : wert <= zwei ? 2 : 3;

export interface Teilstufen {
  fructose: HistaminStufe;
  lactose: HistaminStufe;
  gluten: HistaminStufe;
}

export function teilstufen(l: Last): Teilstufen {
  const max = (...s: HistaminStufe[]) => Math.max(...s) as HistaminStufe;
  return {
    fructose: max(
      stufeBis(l.fructose, [2, 6, 10]),
      stufeBis(l.ueberschuss, [0.3, 1, 2]),
      stufeBis(l.sorbit, [0.3, 0.8, 1.5]),
    ),
    // Vertragen werden meist bis 12 g auf einmal (EFSA 2010); hier bewusst deutlich darunter
    lactose: stufeBis(l.lactose, [0.5, 2, 5]),
    // Glutenarm: ein Löffel Mehl zum Binden ist noch drin, Brot, Nudeln und Teig nicht
    gluten: l.gluten < 0.5 ? 0 : l.gluten <= 5 ? 1 : 3,
  };
}

type Mengenkriterien = Pick<Kriterien, 'fructose' | 'lactose' | 'gluten'>;
const ALLE: Mengenkriterien = { fructose: true, lactose: true, gluten: true };

/** Welche Marke zu welchem Schalter gehört. Fruktane spüren viele bei Fructose, und oft stecken sie hinter „Gluten“. */
function markeZaehlt(m: Warnmarke, k: Mengenkriterien): boolean {
  if (m === 'F' || m === 'S') return k.fructose;
  if (m === 'M') return k.lactose;
  if (m === 'G') return k.gluten;
  return m === 'K' && (k.fructose || k.gluten);
}

export function lastStufe(l: Last, k: Mengenkriterien = ALLE): HistaminStufe {
  const t = teilstufen(l);
  // Mannit und Fruktane sind nur ein Hinweis (Stufe 1), nie ein Ausschluss
  const hinweis = (k.fructose && l.mannit >= 0.5) || ((k.fructose || k.gluten) && l.fruktane >= 5);
  return Math.max(k.fructose ? t.fructose : 0, k.lactose ? t.lactose : 0, k.gluten ? t.gluten : 0, hinweis ? 1 : 0) as HistaminStufe;
}

export function lastMarken(l: Last, k: Mengenkriterien = ALLE): Warnmarke[] {
  const t = teilstufen(l);
  const marken: [Warnmarke, boolean][] = [
    ['F', l.fructose > 2 || l.ueberschuss > 0.3],
    ['S', l.sorbit > 0.3 || l.mannit >= 0.5],
    ['M', t.lactose > 0],
    ['G', t.gluten > 0 || l.spuren],
    ['K', l.fruktane >= 5],
  ];
  return marken.filter(([m, an]) => an && markeZaehlt(m, k)).map(([m]) => m);
}

const QUELLEN_JE_MARKE: Partial<Record<Warnmarke, string[]>> = {
  F: ['gibson2007', 'fedewa2014', 'benardout2022'],
  S: ['fedewa2014'],
  M: ['misselwitz2019', 'efsa2010'],
  G: ['altoma2019'],
  K: ['skodje2018', 'muir2007'],
};

export function hannahQuellen(marken: Warnmarke[]): string[] {
  return [...new Set(['bls2025', ...marken.flatMap((m) => QUELLEN_JE_MARKE[m] ?? [])])];
}

/** Eine Zutat in ihrer üblichen Portion. */
export function zutatLast(zutat: Zutat, mengeG = zutat.werte?.portion ?? 100): Last {
  return lastVon([{ zutat, mengeG }]);
}

export function hannahSicherheit(zutaten: Zutat[]): Sicherheit {
  return zutaten.some((z) => !z.werte || z.werte.geschaetzt) ? 'uneinheitlich' : 'gut_belegt';
}

/** Last einer Portion aus den Pflichtzutaten; was die Person nachweislich verträgt, zählt nicht. */
export function rezeptLast(rezept: Pick<Rezept, 'zutaten' | 'portionen'>, zutatById: Map<string, Zutat>, ausnahmen: Ausnahmen = {}): Last {
  return lastVon(
    rezept.zutaten.flatMap((z) => {
      const zutat = zutatById.get(z.id);
      return zutat && !z.optional && ausnahmen[z.id] !== 'vertraegt' ? [{ zutat, mengeG: z.mengeG / rezept.portionen }] : [];
    }),
  );
}

// ---------- Rezepte anpassen ----------

/** Laktosefreie Entsprechungen: gleiche Menge, gleiche Zubereitung. */
const LAKTOSEFREI: Record<string, string> = {
  milch: 'milch-laktosefrei',
  sahne: 'sahne-laktosefrei',
  joghurt: 'joghurt-laktosefrei',
  'joghurt-griechisch': 'joghurt-laktosefrei',
  buttermilch: 'joghurt-laktosefrei',
  'saure-sahne': 'saure-sahne-laktosefrei',
  'creme-fraiche': 'saure-sahne-laktosefrei',
  quark: 'quark-laktosefrei',
  skyr: 'skyr-laktosefrei',
  huettenkaese: 'huettenkaese-laktosefrei',
  frischkaese: 'frischkaese-laktosefrei',
  ricotta: 'ricotta-laktosefrei',
  mascarpone: 'mascarpone-laktosefrei',
  schmelzkaese: 'frischkaese-laktosefrei',
  burrata: 'mozzarella',
  'protein-pudding': 'skyr-laktosefrei',
};

const GLUTENFREI: Record<string, string> = {
  nudeln: 'nudeln-glutenfrei',
  'nudeln-vollkorn': 'nudeln-glutenfrei',
  eiernudeln: 'nudeln-glutenfrei',
  'ramen-nudeln': 'reisnudeln',
  'udon-nudeln': 'reisnudeln',
  couscous: 'hirse',
  bulgur: 'quinoa',
  griess: 'polenta',
  dinkelkorn: 'naturreis',
  weizenmehl: 'mehl-glutenfrei',
  dinkelmehl: 'mehl-glutenfrei',
  weissbrot: 'brot-glutenfrei',
  roggenbrot: 'brot-glutenfrei',
  'dinkel-sauerteigbrot': 'brot-glutenfrei',
  laugengebaeck: 'brot-glutenfrei',
  knaeckebrot: 'reiswaffeln',
  muesli: 'haferflocken',
  paniermehl: 'paniermehl-glutenfrei',
  blaetterteig: 'blaetterteig-glutenfrei',
  pizzateig: 'pizzateig-glutenfrei',
  gnocchi: 'gnocchi-glutenfrei',
  'tortilla-weizen': 'tortilla-mais',
  loeffelbiskuit: 'loeffelbiskuit-glutenfrei',
};

/** Erst die Sirupe, dann der Haushaltszucker – nur so weit, wie es nötig ist. */
const SUESSE: Record<string, string>[] = [{ honig: 'reissirup', ahornsirup: 'reissirup' }, { zucker: 'traubenzucker' }];

type Zutaten = Rezept['zutaten'];

/** Kommt der Ersatz schon im Rezept vor, werden die Mengen zusammengezählt. */
function tausche(zutaten: Zutaten, tabelle: Record<string, string>, ausnahmen: Ausnahmen): Zutaten {
  const neu: Zutaten = [];
  for (const z of zutaten) {
    const id = ausnahmen[z.id] === 'vertraegt' ? z.id : (tabelle[z.id] ?? z.id);
    const da = neu.find((n) => n.id === id);
    if (!da) neu.push({ ...z, id });
    else Object.assign(da, { mengeG: da.mengeG + z.mengeG, optional: da.optional && z.optional });
  }
  return neu;
}

/** Tauscht Milchprodukte, Getreide und Süßes gegen Verträgliches. Was schon passt, bleibt unverändert. */
export function passeAn<R extends Rezept>(rezept: R, zutatById: Map<string, Zutat>, ausnahmen: Ausnahmen = {}, k: Mengenkriterien = ALLE): R {
  let zutaten = rezept.zutaten;
  // Auch optionale Zutaten sollen passen, deshalb hier mitgezählt
  const stand = () => teilstufen(rezeptLast({ portionen: rezept.portionen, zutaten: zutaten.map((z) => ({ ...z, optional: false })) }, zutatById, ausnahmen));
  if (k.lactose && stand().lactose >= 1) zutaten = tausche(zutaten, LAKTOSEFREI, ausnahmen);
  if (k.gluten && stand().gluten >= 1) zutaten = tausche(zutaten, GLUTENFREI, ausnahmen);
  for (const tabelle of SUESSE) if (k.fructose && stand().fructose >= 2) zutaten = tausche(zutaten, tabelle, ausnahmen);
  const alle = Object.assign({}, LAKTOSEFREI, GLUTENFREI, ...SUESSE) as Record<string, string>;
  const angepasst = rezept.zutaten.filter((z) => !zutaten.some((n) => n.id === z.id)).map((z) => ({ von: z.id, zu: alle[z.id] }));
  return angepasst.length > 0 ? { ...rezept, zutaten, angepasst } : rezept;
}

/** Was beim Kochen mit den getauschten Zutaten anders läuft. */
export function anpassungsTipps(rezept: Rezept): string[] {
  const zu = new Set(rezept.angepasst?.map((a) => a.zu));
  const menge = (id: string) => (rezept.zutaten.find((z) => z.id === id)?.mengeG ?? 0) / rezept.portionen;
  return [
    ...(zu.has('nudeln-glutenfrei') ? ['Glutenfreie Nudeln in viel Wasser kochen, Zeit von der Packung nehmen und gleich servieren.'] : []),
    ...(zu.has('mehl-glutenfrei') && menge('mehl-glutenfrei') >= 20
      ? ['Glutenfreier Teig braucht oft 1–2 Esslöffel mehr Flüssigkeit und 15 Minuten Ruhe. Hefeteig bleibt weich: in einer Form backen statt formen.']
      : []),
    ...(zu.has('traubenzucker') ? ['Traubenzucker süßt weniger und bräunt schneller: beim Backen 10 °C weniger und früher nachsehen.'] : []),
  ];
}

// ---------- Zutatenlisten von Verpackungen ----------

const STICHWORTE: { muster: RegExp; stufe: HistaminStufe; marke: Warnmarke }[] = [
  { muster: /glu[ck]ose-?fru[ck]to|fru[ck]to(se|oligo)|fruchtzucker|fruchts(ü|u)ße|isoglu[ck]ose|invertzucker|agaven|dicksaft|fruchtsaftkonzentrat|fruchtsüße|apfelfaser/i, stufe: 3, marke: 'F' },
  { muster: /sorbit|e ?420|maltit|e ?965|isomalt|e ?953|xylit|e ?967|mannit|e ?421|la[ck]tit|e ?966|erythrit|e ?968/i, stufe: 3, marke: 'S' },
  { muster: /inulin|oligofru|zichorienfaser|chicor(é|e)e?faser|topinambur/i, stufe: 2, marke: 'K' },
  { muster: /milchzucker|la[ck]tose(?!frei)|magermilch|milchpulver|molke|süßmolke/i, stufe: 2, marke: 'M' },
  { muster: /weizen|gerste|roggen|dinkel|grünkern|emmer|einkorn|kamut|seitan|gluten(?!frei)|malzextrakt/i, stufe: 3, marke: 'G' },
];

/** Verstecktes auf Zutatenlisten, das keine eigene Zutat der App ist. */
export function pruefeBegriff(begriff: string, k: Mengenkriterien = ALLE): { stufe: HistaminStufe; marken: Warnmarke[] } | undefined {
  if (/glutenfrei|la[ck]tosefrei/i.test(begriff)) return undefined;
  const text = begriff.replace(/buchweizen/gi, '');
  const treffer = STICHWORTE.filter((s) => markeZaehlt(s.marke, k) && s.muster.test(text));
  if (treffer.length === 0) return undefined;
  return { stufe: Math.max(...treffer.map((t) => t.stufe)) as HistaminStufe, marken: treffer.map((t) => t.marke) };
}

/** Bestellhilfe für Restaurantgerichte und Fertigprodukte, passend zu dem, was drin ist. */
export function bestelltippsFuer(marken: Warnmarke[], restaurant: boolean): string[] {
  const tipps: [Warnmarke, string, string][] = [
    ['G', 'nach einer glutenfreien Variante fragen (Nudeln, Teig, Brot); Soßen sind oft mit Mehl gebunden', 'auf „glutenfrei“ achten'],
    ['M', 'ohne Sahne, Frischkäse und Milch bestellen; gereifter Käse und etwas Butter enthalten kaum Milchzucker', 'laktosefreie Variante nehmen oder ein Laktase-Präparat dazu'],
    ['F', 'ohne süße Soße, Honig, Chutney, Obst und Ketchup bestellen; Softdrinks und Saft meiden', 'auf Fructose, Glukose-Fruktose-Sirup und Fruchtsaftkonzentrat in der Zutatenliste achten'],
    ['S', 'Beilage ohne Pilze und Blumenkohl wählen', 'Sorte ohne Sorbit, Mannit und andere Zuckeralkohole wählen'],
    ['K', 'Zwiebeln, Knoblauch und Hülsenfrüchte weglassen oder reduzieren lassen', 'Sorte ohne Zwiebel- und Knoblauchpulver wählen'],
  ];
  return tipps.filter(([m]) => marken.includes(m)).map(([, r, p]) => (restaurant ? r : p));
}
