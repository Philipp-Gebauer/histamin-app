import type { Ausnahmen, HistaminStufe, Sicherheit, Warnmarke, Zutat } from './types';

const WARNMARKEN_REIHENFOLGE: Warnmarke[] = ['H', 'L', 'A', 'B'];

/** Stufe einer einzelnen Zutat, persönliche Ausnahmen berücksichtigt (Regel 4). */
export function zutatStufe(zutat: Zutat, ausnahmen: Ausnahmen = {}): HistaminStufe {
  const ausnahme = ausnahmen[zutat.id];
  if (ausnahme === 'vertraegt') return 0;
  if (ausnahme === 'vertraegt_nicht') return 3;
  return zutat.histamin;
}

export interface Bewertung {
  stufe: HistaminStufe;
  warnmarken: Warnmarke[];
  sicherheit: Sicherheit;
  quellen: string[];
}

/**
 * Bewertung einer Zutatenliste (Rezept oder Gericht).
 * Regel 1: Stufe = Maximum der Zutaten-Stufen.
 * Regel 2: Warnmarken werden vereinigt.
 * Regel 6: Sicherheit = 'uneinheitlich', sobald eine Zutat unsicher ist; Quellen vereinigt.
 */
export function bewerteZutaten(zutaten: Zutat[], ausnahmen: Ausnahmen = {}): Bewertung {
  let stufe: HistaminStufe = 0;
  const marken = new Set<Warnmarke>();
  const quellen = new Set<string>();
  let sicherheit: Sicherheit = 'gut_belegt';

  for (const z of zutaten) {
    const s = zutatStufe(z, ausnahmen);
    if (s > stufe) stufe = s;
    z.warnmarken.forEach((m) => marken.add(m));
    z.quellen.forEach((q) => quellen.add(q));
    if (z.sicherheit === 'uneinheitlich') sicherheit = 'uneinheitlich';
  }

  return {
    stufe,
    warnmarken: WARNMARKEN_REIHENFOLGE.filter((m) => marken.has(m)),
    sicherheit,
    quellen: [...quellen],
  };
}
