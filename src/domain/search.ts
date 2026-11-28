import Fuse from 'fuse.js';
import type { Gericht, Zutat } from './types';

export type Treffer = { art: 'zutat'; zutat: Zutat } | { art: 'gericht'; gericht: Gericht };

interface Eintrag {
  name: string;
  synonyme: string[];
  treffer: Treffer;
}

/** Normalisiert für die Suche: Kleinbuchstaben, Umlaute ausgeschrieben. */
export function normalisiere(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .trim();
}

/** Bevorzugt bei ähnlichem Score Namen, deren Länge näher am Suchbegriff liegt (Kartoffel vor Kartoffelstärke). */
function rangiere<T extends { item: Eintrag; score?: number }>(ergebnisse: T[], q: string): T[] {
  const naehe = (e: Eintrag) =>
    Math.min(...[e.name, ...e.synonyme].map((n) => Math.abs(n.length - q.length))) / Math.max(q.length, 1);
  return [...ergebnisse].sort((a, b) => (a.score ?? 1) + 0.3 * naehe(a.item) - ((b.score ?? 1) + 0.3 * naehe(b.item)));
}

export function erstelleSuche(zutaten: Zutat[], gerichte: Gericht[] = []) {
  const eintraege: Eintrag[] = [
    ...zutaten.map((z) => ({
      name: normalisiere(z.name),
      synonyme: z.synonyme.map(normalisiere),
      treffer: { art: 'zutat', zutat: z } as Treffer,
    })),
    ...gerichte.map((g) => ({
      name: normalisiere(g.name),
      synonyme: [],
      treffer: { art: 'gericht', gericht: g } as Treffer,
    })),
  ];
  const fuse = new Fuse(eintraege, {
    keys: [
      { name: 'name', weight: 2 },
      { name: 'synonyme', weight: 1 },
    ],
    threshold: 0.35,
    ignoreLocation: true,
    includeScore: true,
  });
  return {
    suche(text: string, max = 20): Treffer[] {
      const q = normalisiere(text);
      if (q.length < 2) return [];
      return rangiere(fuse.search(q, { limit: max * 2 }), q)
        .slice(0, max)
        .map((r) => r.item.treffer);
    },
    /** Längster Name (ab 5 Zeichen), mit dem der Text beginnt: „Hähnchenbrustfilet“ → Hähnchenbrust. */
    praefix(text: string): Treffer | undefined {
      const q = normalisiere(text).replace(/\s+/g, '');
      let bester: { n: number; t: Treffer } | undefined;
      for (const e of eintraege)
        for (const n of [e.name, ...e.synonyme]) {
          const kurz = n.replace(/\s+/g, '');
          if (kurz.length >= 5 && q.startsWith(kurz) && (!bester || kurz.length > bester.n)) bester = { n: kurz.length, t: e.treffer };
        }
      return bester?.t;
    },
    /** Bester Treffer mit Score, für das Zerlegen von Zutatenlisten. */
    besterTreffer(text: string): { treffer: Treffer; score: number } | undefined {
      const q = normalisiere(text);
      if (q.length < 2) return undefined;
      const r = rangiere(fuse.search(q, { limit: 5 }), q)[0];
      return r ? { treffer: r.item.treffer, score: r.score ?? 1 } : undefined;
    },
  };
}

/**
 * Suche nur über Restaurantgerichte und Fertigprodukte: nach Name (stark gewichtet)
 * und nach typischen Zutaten (z. B. „Parmesan“ findet Gerichte, die ihn enthalten).
 */
export function erstelleGerichteSuche(gerichte: Gericht[], zutatName: (id: string) => string) {
  const eintraege = gerichte.map((g) => ({
    name: normalisiere(g.name),
    zutaten: g.zutaten.map((id) => normalisiere(zutatName(id))),
    gericht: g,
  }));
  const fuse = new Fuse(eintraege, {
    keys: [
      { name: 'name', weight: 3 },
      { name: 'zutaten', weight: 1 },
    ],
    threshold: 0.3,
    ignoreLocation: true,
    includeScore: true,
  });
  return (text: string): Gericht[] => {
    const q = normalisiere(text);
    if (q.length < 2) return [];
    return fuse.search(q).map((r) => r.item.gericht);
  };
}

/**
 * Ordnet einen Begriff von der Verpackung einer Zutat zu. Klappt der ganze Begriff nicht
 * („fettarmer Kakao“), werden die einzelnen Wörter versucht, längste zuerst.
 */
export function erkenneZutat(
  suche: ReturnType<typeof erstelleSuche>,
  begriff: string,
  grenze = 0.4,
): Zutat | undefined {
  const passend = (text: string) => {
    const t = suche.besterTreffer(text);
    return t && t.score < grenze && t.treffer.art === 'zutat' ? t.treffer.zutat : undefined;
  };
  const ganz = passend(begriff);
  if (ganz) return ganz;
  const vorne = suche.praefix(begriff);
  if (vorne?.art === 'zutat') return vorne.zutat;
  const woerter = begriff
    .split(/[\s/-]+/)
    .filter((w) => w.length >= 4)
    .sort((a, b) => b.length - a.length);
  if (woerter.length < 2) return undefined;
  for (const w of woerter) {
    const z = passend(w);
    if (z) return z;
  }
  return undefined;
}

/** Zerlegt eine Zutatenliste von der Verpackung in einzelne Begriffe. */
export function zerlegeZutatenliste(text: string): string[] {
  return text
    .replace(/\([^)]*\)/g, (m) => `,${m.slice(1, -1)},`)
    .split(/[,;:\n]|\bund\b/)
    .map((t) => t.replace(/\d+([.,]\d+)?\s*%/g, '').replace(/[*.]/g, '').trim())
    .filter((t) => t.length >= 2 && !/^zutaten$/i.test(t));
}
