import type { Rezept } from './types';

export interface Naehrwerte {
  kcal: number;
  eiweiss: number;
  fett: number;
  gesaettigt: number;
  kh: number;
  zucker: number;
  ballast: number;
  salz: number;
}

/** Werte je 100 g (roh bzw. wie gekauft) aus dem Bundeslebensmittelschlüssel 4.0. */
export interface ZutatNaehrwerte extends Naehrwerte {
  /** Schlüssel des BLS-Eintrags. */
  bls: string;
  /** Kein eigener BLS-Eintrag: Werte eines ähnlichen Lebensmittels. */
  ungefaehr?: boolean;
  /** Essbarer Anteil, wenn die Rezeptmenge Schale oder Knochen enthält. */
  essbar?: number;
}

const FELDER = ['kcal', 'eiweiss', 'fett', 'gesaettigt', 'kh', 'zucker', 'ballast', 'salz'] as const;

export function leereNaehrwerte(): Naehrwerte {
  return { kcal: 0, eiweiss: 0, fett: 0, gesaettigt: 0, kh: 0, zucker: 0, ballast: 0, salz: 0 };
}

export function summiere(liste: Naehrwerte[]): Naehrwerte {
  const s = leereNaehrwerte();
  for (const n of liste) for (const f of FELDER) s[f] += n[f];
  return s;
}

/** Nährwerte einer Portion: Summe der Pflichtzutaten (optionale zählen nicht). */
export function naehrwerteProPortion(rezept: Rezept, tabelle: Record<string, ZutatNaehrwerte>): Naehrwerte {
  const s = leereNaehrwerte();
  for (const z of rezept.zutaten) {
    const n = tabelle[z.id];
    if (z.optional || !n) continue;
    const faktor = (z.mengeG * (n.essbar ?? 1)) / 100 / rezept.portionen;
    for (const f of FELDER) s[f] += n[f] * faktor;
  }
  return s;
}

/** Zutaten ohne eigenen BLS-Wert, die in nennenswerter Menge (ab 5 g pro Portion) enthalten sind. */
export function ungefaehreZutaten(rezept: Rezept, tabelle: Record<string, ZutatNaehrwerte>): string[] {
  return rezept.zutaten.filter((z) => !z.optional && tabelle[z.id]?.ungefaehr && z.mengeG / rezept.portionen >= 5).map((z) => z.id);
}

export function gramm(g: number): string {
  return `${g.toLocaleString('de-DE', { maximumFractionDigits: g < 10 ? 1 : 0 })} g`;
}

/** „520 kcal · 32 g Eiweiß“ */
export function kurzText(n: Naehrwerte): string {
  return `${Math.round(n.kcal)} kcal · ${Math.round(n.eiweiss)} g Eiweiß`;
}
