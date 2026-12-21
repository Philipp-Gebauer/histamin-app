import Fuse from 'fuse.js';
import type { Gericht, Rezept, Zutat } from './types';

export type Treffer = { art: 'zutat'; zutat: Zutat } | { art: 'gericht'; gericht: Gericht };

/** Alltagsbegriffe zusätzlich zu den Synonymen (suchbegriffe.json). */
export interface Suchbegriffe {
  /** Zutat-ID → weitere Namen, die dasselbe meinen („Pellkartoffel“). */
  begriffe: Record<string, string[]>;
  /** Oberbegriff → passende Zutaten, die üblichsten zuerst („Nüsse“). */
  gruppen: Record<string, string[]>;
}

/** Normalisiert für die Suche: Kleinbuchstaben, Umlaute ausgeschrieben, ohne Akzente. */
export function normalisiere(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Wörter ohne Bedeutung für die Zutat („frische Bio-Eier“ → „eier“). */
const FUELLWOERTER = new Set(
  'frisch frische frischer frisches bio tk tiefgekuehlt tiefgekuehlte gekocht gekochte gekochter gekochtes roh rohe klein kleine grosse gross vom von aus der die das mit ohne im in etwas ein eine und oder natur dose glas'.split(' '),
);

const WORTTRENNER = /[^a-z0-9%]+/;

/**
 * Vergleichsform eines Wortes: Schreibweisen und Mehrzahl fallen zusammen
 * (Äpfel/Apfel, Eier/Ei, Brokoli/Brokkoli, Soße/Sauce, Jogurt/Joghurt).
 */
export function wortform(wort: string): string {
  const w = wort
    .replace(/sau?cen?$|sossen?$|sosen?$/, 'sose')
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/(?<![aeq])ue/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/([gtkr])h/g, '$1')
    .replace(/ck/g, 'k')
    .replace(/c(?!h)/g, 'k')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1');
  if (w === 'eier') return 'ei';
  if (w === 'krauter') return w; // nicht dasselbe wie Kraut (Kohl)
  // Mehrzahl: nur abtrennen, wenn ein brauchbarer Stamm bleibt
  for (const endung of ['en', 'er', 'n', 'e', 's']) if (w.endsWith(endung) && w.length - endung.length >= 3 && !w.endsWith('is')) return w.slice(0, -endung.length);
  return w;
}

interface Form {
  text: string;
  worte: string[];
  /** Wortformen ohne Füllwörter, zusammengeschrieben */
  form: string;
  formen: string[];
}

function formVon(text: string): Form {
  const n = normalisiere(text);
  const alle = n.split(WORTTRENNER).filter(Boolean);
  const ohne = alle.filter((w) => !FUELLWOERTER.has(w));
  const worte = ohne.length ? ohne : alle;
  const formen = worte.map(wortform);
  return { text: worte.join(' '), worte, form: formen.join(''), formen };
}

/** Wie gut passt ein Name zur Eingabe? 0 = genau, größer = schlechter, undefined = gar nicht. */
function rang(q: Form, n: Form): number | undefined {
  if (!q.form || !n.form) return undefined;
  if (q.form === n.form || q.text === n.text) return 0;
  // Bei Unterschied gewinnt der kürzere Name (Kartoffel vor Kartoffelstärke)
  const naehe = Math.min(0.9, Math.abs(n.text.length - q.text.length) / 20);
  if (n.formen.includes(q.form)) return 1 + naehe;
  if (n.text.startsWith(q.text)) return 2 + naehe;
  if (n.worte.some((w) => w.startsWith(q.text)) || (q.form.length >= 3 && n.formen.some((w) => w.startsWith(q.form)))) return 3 + naehe;
  if (q.formen.length > 1 && q.formen.every((f) => n.formen.some((w) => w.startsWith(f)))) return 3 + naehe;
  // Wortende vor Wortmitte: „hack“ → Rinderhack
  if (q.form.length >= 3 && n.formen.some((w) => w.endsWith(q.form))) return 4 + naehe;
  if (q.form.length >= 4 && n.form.includes(q.form)) return 5 + naehe;
  return undefined;
}

/** Zusammengesetzte Eingabe, deren Teil eine Zutat ist: „Weidemilch“ → Milch, „Hähnchenbrustfilet“ → Hähnchenbrust. */
function rangZusammengesetzt(q: Form, n: Form): number | undefined {
  if (n.formen.length !== 1 || n.form.length < 4 || q.form.length <= n.form.length) return undefined;
  const laenge = Math.min(0.9, n.form.length / 20);
  if (q.formen.includes(n.form)) return 6 - laenge;
  if (q.formen.some((f) => f.endsWith(n.form))) return 7 - laenge;
  if (q.formen.some((f) => f.startsWith(n.form))) return 8 - laenge;
  return undefined;
}

interface Eintrag {
  name: string;
  synonyme: string[];
  treffer: Treffer;
  formen: Form[];
  gruppen: { form: Form; platz: number }[];
}

/** Bevorzugt bei ähnlichem Score Namen, deren Länge näher am Suchbegriff liegt (Kartoffel vor Kartoffelstärke). */
function rangiere<T extends { item: Eintrag; score?: number }>(ergebnisse: T[], q: string): T[] {
  const naehe = (e: Eintrag) =>
    Math.min(...[e.name, ...e.synonyme].map((n) => Math.abs(n.length - q.length))) / Math.max(q.length, 1);
  return [...ergebnisse].sort((a, b) => (a.score ?? 1) + 0.3 * naehe(a.item) - ((b.score ?? 1) + 0.3 * naehe(b.item)));
}

export function erstelleSuche(zutaten: Zutat[], gerichte: Gericht[] = [], extra: Suchbegriffe = { begriffe: {}, gruppen: {} }) {
  const gruppen = Object.entries(extra.gruppen).map(([name, ids]) => ({ form: formVon(name), ids }));
  const eintraege: Eintrag[] = [
    ...zutaten.map((z) => {
      const namen = [z.name, ...z.synonyme, ...(extra.begriffe[z.id] ?? [])];
      return {
        name: normalisiere(z.name),
        synonyme: namen.slice(1).map(normalisiere),
        treffer: { art: 'zutat', zutat: z } as Treffer,
        formen: namen.map(formVon),
        gruppen: gruppen.flatMap((g) => {
          const platz = g.ids.indexOf(z.id);
          return platz < 0 ? [] : [{ form: g.form, platz }];
        }),
      };
    }),
    ...gerichte.map((g) => ({
      name: normalisiere(g.name),
      synonyme: [],
      treffer: { art: 'gericht', gericht: g } as Treffer,
      formen: [formVon(g.name)],
      gruppen: [],
    })),
  ];
  const einstellung = {
    keys: [
      { name: 'name', weight: 2 },
      { name: 'synonyme', weight: 1 },
    ],
    threshold: 0.35,
    ignoreLocation: true,
    includeScore: true,
  };
  const fuse = new Fuse(eintraege, einstellung);
  // Beim Erkennen von Verpackungstext vorsichtiger: ungenau nur über Namen und echte Synonyme
  const fuseErkennen = new Fuse(
    eintraege.map((e) => (e.treffer.art === 'zutat' ? { ...e, synonyme: e.treffer.zutat.synonyme.map(normalisiere) } : e)),
    einstellung,
  );

  /** Treffer ohne Raten: Name, anderer Name, Oberbegriff oder Teil davon. */
  function sicher(text: string): { e: Eintrag; rang: number }[] {
    const q = formVon(text);
    if (q.text.length < 2) return [];
    const liste = eintraege.flatMap((e) => {
      const raenge = e.formen.flatMap((n, i) => {
        const r = rang(q, n);
        // Hauptname vor anderem Namen, Zutat vor Gericht
        // Zwei Buchstaben: bei anderen Namen nur ganze Wörter, sonst passt fast alles
        return r === undefined || (i > 0 && r >= 2 && q.text.length < 3) ? [] : [r + (i > 0 ? 0.05 : 0) + (e.treffer.art === 'gericht' ? 0.1 : 0)];
      });
      for (const g of e.gruppen) if (g.form.form === q.form) raenge.push(0.1 + g.platz / 100);
      return raenge.length ? [{ e, rang: Math.min(...raenge) }] : [];
    });
    if (liste.length === 0)
      for (const e of eintraege) {
        const raenge = e.formen.flatMap((n) => rangZusammengesetzt(q, n) ?? []);
        if (raenge.length) liste.push({ e, rang: Math.min(...raenge) });
      }
    return liste.sort((a, b) => a.rang - b.rang);
  }

  return {
    suche(text: string, max = 20): Treffer[] {
      const q = normalisiere(text);
      if (q.length < 2) return [];
      const treffer = sicher(text).map((s) => s.e);
      // Tippfehler: nur wenn die sichere Suche wenig findet, sonst stehen dort unpassende Treffer
      if (treffer.length < 3 && q.length >= 3) {
        for (const r of rangiere(fuse.search(q, { limit: max * 2 }), q)) if (!treffer.includes(r.item)) treffer.push(r.item);
      }
      return treffer.slice(0, max).map((e) => e.treffer);
    },
    /** Genau dieses Wort als Name oder anderer Name einer Zutat. */
    genau(text: string): Treffer | undefined {
      const q = formVon(text);
      return q.form.length < 2 ? undefined : eintraege.find((e) => e.formen.some((n) => n.form === q.form))?.treffer;
    },
    /** Zutaten, die eindeutig gemeint sind (für die Rezeptsuche): „Ei“ → Ei, aber nicht Reis. */
    gemeinte(text: string): Set<string> {
      const treffer = sicher(text);
      // Gibt es die Zutat genau so, zählt nur sie („Kartoffel“ meint nicht Kartoffelstärke)
      const grenze = (treffer[0]?.rang ?? 9) < 2 ? 2 : 5;
      return new Set(treffer.flatMap((s) => (s.rang < grenze && s.e.treffer.art === 'zutat' ? [s.e.treffer.zutat.id] : [])));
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
      const r = rangiere(fuseErkennen.search(q, { limit: 5 }), q)[0];
      return r ? { treffer: r.item.treffer, score: r.score ?? 1 } : undefined;
    },
  };
}

export type Zutatensuche = ReturnType<typeof erstelleSuche>;

/**
 * Suche nur über Restaurantgerichte und Fertigprodukte: nach Name und nach typischen Zutaten
 * („Eier“ findet Gerichte mit Ei), Tippfehler nur, wenn sonst nichts passt.
 */
export function erstelleGerichteSuche(gerichte: Gericht[], zutatName: (id: string) => string, zutatensuche?: Zutatensuche) {
  const eintraege = gerichte.map((g) => ({
    name: normalisiere(g.name),
    form: formVon(g.name),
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
    const form = formVon(text);
    const ids = zutatensuche?.gemeinte(text) ?? new Set<string>();
    const sicher = eintraege
      .map((e) => ({ g: e.gericht, r: rang(form, e.form) ?? (e.gericht.zutaten.some((id) => ids.has(id)) ? 9 : 99) }))
      .filter((e) => e.r < 99)
      .sort((a, b) => a.r - b.r)
      .map((e) => e.g);
    return sicher.length > 0 ? sicher : fuse.search(q).map((r) => r.item.gericht);
  };
}

/** Rezepte nach Titel, Art oder Zutat; bei mehreren Wörtern muss jedes passen („Reis Huhn“). */
export function erstelleRezeptSuche(zutatensuche: Zutatensuche, tagText: (tag: string) => string) {
  const titel = new Map<string, Form>();
  const titelForm = (t: string) => {
    let f = titel.get(t);
    if (!f) titel.set(t, (f = formVon(t)));
    return f;
  };
  return (rezepte: Rezept[], text: string): Rezept[] => {
    if (!normalisiere(text)) return rezepte;
    const ganz = formVon(text);
    const passtTeil = (q: Form) => {
      const ids = zutatensuche.gemeinte(q.text);
      return (r: Rezept) =>
        // Wortteile im Titel erst ab 3 Zeichen: „Ei“ soll nicht jeden Reis finden
        (rang(q, titelForm(r.titel)) ?? 9) < (q.form.length < 4 ? 4 : 9) ||
        r.tags.some((t) => normalisiere(tagText(t)).startsWith(q.text)) ||
        r.zutaten.some((z) => ids.has(z.id));
    };
    const alsGanzes = passtTeil(ganz);
    const teile = ganz.worte.map((w) => passtTeil(formVon(w)));
    const treffer = rezepte.filter((r) => alsGanzes(r) || teile.every((t) => t(r)));
    if (treffer.length > 0 || ganz.text.length < 4) return treffer;
    // Nichts gefunden: Tippfehler erlauben
    const ungefaehr = new Fuse(rezepte.map((r) => ({ r, titel: normalisiere(r.titel) })), { keys: ['titel'], threshold: 0.35, ignoreLocation: true });
    const vielleicht = zutatensuche.suche(text, 1)[0];
    const id = vielleicht?.art === 'zutat' ? vielleicht.zutat.id : undefined;
    const gefunden = new Set(ungefaehr.search(normalisiere(text)).map((t) => t.item.r));
    return rezepte.filter((r) => gefunden.has(r) || r.zutaten.some((z) => z.id === id));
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
  const genau = suche.genau(begriff);
  if (genau?.art === 'zutat') return genau.zutat;
  // „Aroma“ sagt nichts über die Zutat und ähnelt sonst „Romanasalat“
  if (/\baroma\b|\baromen\b/i.test(begriff)) return undefined;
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
