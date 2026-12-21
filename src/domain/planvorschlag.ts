/**
 * Wochenplan auf Knopfdruck. Schreibt in denselben Plan wie von Hand und füllt nur Tage ohne Mittag- oder Abendessen.
 * Vorgeschlagene Einträge tragen `vorschlag`, bis sie übernommen werden – so lassen sie sich gesammelt verwerfen.
 */
import { motivFuer } from './motiv';
import { GRUNDVORRAT_IMMER, istVorhanden, passtZumProfil, type VorratKontext } from './pantry';
import type { Rezept } from './types';
import type { PlanEintrag } from './wochenplan';

export interface VorschlagInfo {
  /** Tage der Planung in Reihenfolge, der erste ist heute. */
  tage: string[];
  plan: PlanEintrag[];
  rezepte: Rezept[];
  rezeptById: Map<string, Rezept>;
  kontext: VorratKontext;
  /** Vorratszutat → in wie vielen Tagen sie abläuft (0 = heute). */
  laeuftAb: Map<string, number>;
  /** Persönliche Empfehlung (vielfalt.ts); negativ = schlecht bewertet, wird nie vorgeschlagen. */
  wert: (id: string) => number;
  /** Ob ein Rezept als Hauptmahlzeit satt macht. */
  sattmacher: (r: Rezept) => boolean;
  portionen: number;
  /** Schon abgelehnte Rezepte. */
  ausser?: Set<string>;
}

const istHauptmahlzeit = (r: Rezept | undefined) => r?.mahlzeit === 'mittag' || r?.mahlzeit === 'abend';
const KEIN_HAUPTGERICHT = ['suess', 'getraenk'];

const BEILAGEN: [string, RegExp][] = [
  ['nudel', /nudel|tortellini|spaghetti|pasta|orzo|tagliatelle|cannelloni|lasagne|ravioli|farfalle|bolognese|ramen/],
  ['kartoffel', /kartoffel|gnocchi|rösti/],
  ['reis', /reis(?!e)|risotto/],
];
/** Nudeln, Kartoffeln oder Reis: aus dem Titel (auch selbstgemachte Tortellini), sonst aus den Zutaten. */
function beilage(r: Rezept): string | undefined {
  const finde = (text: string) => BEILAGEN.find(([, muster]) => muster.test(text))?.[0];
  const gross = r.zutaten.filter((z) => !z.optional).sort((a, b) => b.mengeG - a.mengeG);
  return finde(r.titel.toLowerCase()) ?? gross.map((z) => finde(z.id)).find(Boolean);
}
/** Was mengenmäßig prägt: ab 80 g je Portion. */
const hauptzutaten = (r: Rezept) => r.zutaten.filter((z) => !z.optional && z.mengeG / r.portionen >= 80 && z.id !== 'wasser').map((z) => z.id);

/** Tage, an denen noch kein Mittag- oder Abendessen steht. */
export function freieTage(tage: string[], plan: PlanEintrag[], rezeptById: Map<string, Rezept>): string[] {
  const belegt = new Set(plan.filter((p) => !rezeptById.has(p.rezeptId) || istHauptmahlzeit(rezeptById.get(p.rezeptId))).map((p) => p.datum));
  return tage.filter((t) => !belegt.has(t));
}

/** Schlägt für jeden freien Tag ein Gericht vor: bald Ablaufendes zuerst, abwechslungsreich, mit wenig Zukauf. */
export function schlageWocheVor(info: VorschlagInfo, nurTage = freieTage(info.tage, info.plan, info.rezeptById)): PlanEintrag[] {
  const { kontext: k } = info;
  const rest = new Map(info.laeuftAb);
  const pflicht = (r: Rezept) => r.zutaten.filter((z) => !z.optional && !GRUNDVORRAT_IMMER.includes(z.id));
  const gewaehlt = new Map<string, Rezept>();
  const merke = (datum: string, r: Rezept) => {
    gewaehlt.set(datum, r);
    for (const z of pflicht(r)) rest.delete(z.id);
  };
  const vergeben = new Set(info.plan.filter((p) => info.tage.includes(p.datum)).map((p) => p.rezeptId));
  for (const p of info.plan) {
    const r = info.rezeptById.get(p.rezeptId);
    if (r && info.tage.includes(p.datum) && istHauptmahlzeit(r)) merke(p.datum, r);
  }
  const auswahl = info.rezepte.filter(
    (r) =>
      istHauptmahlzeit(r) &&
      !r.tags.some((t) => KEIN_HAUPTGERICHT.includes(t)) &&
      !vergeben.has(r.id) &&
      !info.ausser?.has(r.id) &&
      info.sattmacher(r) &&
      info.wert(r.id) > -50 &&
      passtZumProfil(r, k),
  );

  const punkte = (r: Rezept, datum: string): number => {
    const i = info.tage.indexOf(datum);
    const zutaten = pflicht(r);
    const fehlt = zutaten.filter((z) => !istVorhanden(z.id, k));
    let p = info.wert(r.id) - (1.5 * fehlt.length) / Math.max(1, zutaten.length);
    // Was abläuft, muss vor seinem Datum in den Topf
    let ablauf = 0;
    for (const z of zutaten) {
      const tage = rest.get(z.id);
      if (tage !== undefined && tage >= i) ablauf += 4 / (1 + tage / 2);
    }
    p += Math.min(ablauf, 6);
    // Fehlendes Fleisch und Fisch lieber früh in der Woche: Es soll nicht im Kühlschrank liegen
    if (fehlt.some((z) => /^(Fleisch|Fisch)/.test(k.zutatById.get(z.id)?.kategorie ?? ''))) p -= 0.2 * Math.max(0, i - 1);
    if (r.tags.includes('festlich')) p -= 1;
    if (r.minuten > 60) p -= 0.7;
    const motiv = motivFuer(r);
    const seite = beilage(r);
    for (const [tag, anderes] of gewaehlt) {
      const abstand = Math.abs(info.tage.indexOf(tag) - i);
      if (motivFuer(anderes) === motiv) p -= abstand <= 2 ? 3 : 1.5;
      if (seite && beilage(anderes) === seite) p -= abstand === 1 ? 4 : 1;
      const gleich = hauptzutaten(anderes);
      p -= 0.8 * hauptzutaten(r).filter((id) => gleich.includes(id)).length;
    }
    return p;
  };

  const neu: PlanEintrag[] = [];
  for (const datum of nurTage) {
    let beste: Rezept | undefined;
    let hoechste = -Infinity;
    for (const r of auswahl) {
      if (vergeben.has(r.id)) continue;
      const p = punkte(r, datum);
      if (p > hoechste) [beste, hoechste] = [r, p];
    }
    if (!beste) break;
    vergeben.add(beste.id);
    merke(datum, beste);
    neu.push({ rezeptId: beste.id, datum, portionen: info.portionen, vorschlag: true });
  }
  return neu;
}
