/** Was ist neu? Vergleicht den installierten (oder zuletzt gesehenen) Stand mit einem anderen. */

export interface Neuigkeit {
  /** Fortlaufend, neueste zuerst in der Datei. */
  nr: number;
  datum: string;
  punkte: string[];
}

/** Liegt als neuigkeiten.json neben der App (siehe vite.config.ts), damit die alte Version die neue beschreiben kann. */
export interface Stand {
  eintraege: Neuigkeit[];
  rezepte: string[];
  ninaRezepte: string[];
}

export interface Bekannt {
  nr: number;
  rezepte: string[];
  ninaRezepte: string[];
}

export function alsBekannt(s: Stand): Bekannt {
  return { nr: Math.max(0, ...s.eintraege.map((e) => e.nr)), rezepte: s.rezepte, ninaRezepte: s.ninaRezepte };
}

export function istStand(x: unknown): x is Stand {
  const s = x as Partial<Stand> | null;
  return !!s && Array.isArray(s.eintraege) && Array.isArray(s.rezepte) && Array.isArray(s.ninaRezepte);
}

const anzahl = (n: number, ein: string, mehr: string) => (n === 1 ? `1 ${ein}` : `${n} ${mehr}`);

/** Neue Rezepte werden gezählt (Nina-Rezepte nur im Nina-Modus), dazu die Punkte aller übersprungenen Versionen. */
export function wasIstNeu(alt: Bekannt, neu: Stand, ninaAn: boolean): string[] {
  // Wird ein Nina-Rezept histaminarm umgebaut, ist es ohne Nina-Modus wirklich neu
  const kannte = new Set([...alt.rezepte, ...(ninaAn ? alt.ninaRezepte : [])]);
  const rezepte = neu.rezepte.filter((id) => !kannte.has(id)).length;
  const nina = neu.ninaRezepte.filter((id) => !kannte.has(id)).length;
  return [
    ...(rezepte > 0 ? [anzahl(rezepte, 'neues Rezept', 'neue Rezepte')] : []),
    ...(ninaAn && nina > 0 ? [anzahl(nina, 'neues Rezept im Nina-Modus', 'neue Rezepte im Nina-Modus')] : []),
    ...neu.eintraege.filter((e) => e.nr > alt.nr).flatMap((e) => e.punkte),
  ];
}
