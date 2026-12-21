import { NUR_HISTAMIN, zaehltMengen } from './modus';
import { bewerteRezeptZutaten, rezeptAmpel, zutatStufe } from './rating';
import type { Ausnahmen, Kriterien, Rezept, Zutat } from './types';
import { empfehlungswert, type Kochverlauf } from './vielfalt';

/** Regel 1: gilt immer als vorhanden. */
export const GRUNDVORRAT_IMMER = ['salz', 'wasser', 'zucker', 'rapsoel', 'olivenoel', 'sonnenblumenoel'];

export interface VorratKontext {
  zutatById: Map<string, Zutat>;
  vorrat: Set<string>;
  grundvorrat: Set<string>;
  ausnahmen: Ausnahmen;
  fodmapAn: boolean;
  /** Fehlt = nur Histamin. FODMAP steht in fodmapAn. */
  kriterien?: Kriterien;
  abneigungen: Set<string>;
  /** Bekannte Mengen im Vorrat in Gramm. Fehlt eine Zutat hier, gilt ihre Menge als unbekannt (= reicht). */
  mengen?: Map<string, number>;
}

export function istVorhanden(id: string, k: Pick<VorratKontext, 'vorrat' | 'grundvorrat'>): boolean {
  return GRUNDVORRAT_IMMER.includes(id) || k.grundvorrat.has(id) || k.vorrat.has(id);
}

/**
 * Regel 2: Rezept passt zum Profil (Stufe < 2, keine Unverträglichkeit, keine Abneigung, FODMAP).
 * Ist nichts eingeschaltet, gilt nur Persönliches. Bei Nina-Rezepten zählt Histamin nicht.
 */
export function passtZumProfil(rezept: Rezept, k: VorratKontext): boolean {
  for (const z of rezept.zutaten) {
    const zutat = k.zutatById.get(z.id);
    if (!zutat) return false;
    if (z.optional) continue;
    if (k.ausnahmen[z.id] === 'vertraegt_nicht') return false;
    if (k.abneigungen.has(z.id)) return false;
  }
  const an = k.kriterien ?? NUR_HISTAMIN;
  const zaehlt = rezept.nina ? { ...an, histamin: false } : an;
  if ((zaehlt.histamin || zaehltMengen(zaehlt)) && bewerteRezeptZutaten(rezept, k.zutatById, k.ausnahmen, zaehlt).stufe >= 2) return false;
  if (k.fodmapAn && rezeptAmpel(rezept, k.zutatById) === 'rot') return false;
  return true;
}

export interface Ersatz {
  fuer: string;
  durch: string;
}

export interface RezeptAbgleich {
  rezept: Rezept;
  pflicht: number;
  vorhanden: number;
  /** Regel 3: Anteil vorhandener Pflichtzutaten (0–1). */
  abdeckung: number;
  fehlend: string[];
  /** Regel 7: Ersatz aus gleicher Ersatzgruppe. */
  ersatz: Ersatz[];
  /** Pflichtzutaten aus dem eigenen Vorrat (ohne Grundvorrat). */
  verbrauchterVorrat: number;
  /** Im Vorrat, aber laut eingetragener Menge zu wenig (zählt auch als fehlend). */
  zuWenig: string[];
  status: 'kochbar' | 'fast' | 'fehlt';
}

function findeErsatz(zutat: Zutat, k: VorratKontext): string | undefined {
  if (!zutat.ersatzgruppe) return undefined;
  for (const kandidat of k.zutatById.values()) {
    if (kandidat.id === zutat.id || kandidat.ersatzgruppe !== zutat.ersatzgruppe) continue;
    if (!istVorhanden(kandidat.id, k)) continue;
    if (zutatStufe(kandidat, k.ausnahmen, k.kriterien) >= 2 || k.abneigungen.has(kandidat.id)) continue;
    return kandidat.id;
  }
  return undefined;
}

export function gleicheAb(rezept: Rezept, k: VorratKontext): RezeptAbgleich {
  const pflichtZutaten = rezept.zutaten.filter((z) => !z.optional);
  const fehlend: string[] = [];
  const ersatz: Ersatz[] = [];
  const zuWenig: string[] = [];
  let vorhanden = 0;
  let verbrauchterVorrat = 0;

  for (const z of pflichtZutaten) {
    const menge = k.vorrat.has(z.id) ? k.mengen?.get(z.id) : undefined;
    if (menge !== undefined && menge < z.mengeG * 0.9) {
      zuWenig.push(z.id);
      fehlend.push(z.id);
      continue;
    }
    if (istVorhanden(z.id, k)) {
      vorhanden++;
      if (k.vorrat.has(z.id)) verbrauchterVorrat++;
      continue;
    }
    const zutat = k.zutatById.get(z.id);
    const durch = zutat ? findeErsatz(zutat, k) : undefined;
    if (durch) {
      vorhanden++;
      ersatz.push({ fuer: z.id, durch });
      if (k.vorrat.has(durch)) verbrauchterVorrat++;
    } else {
      fehlend.push(z.id);
    }
  }

  const pflicht = pflichtZutaten.length;
  const status = fehlend.length === 0 ? 'kochbar' : fehlend.length <= 2 ? 'fast' : 'fehlt';
  return {
    rezept,
    pflicht,
    vorhanden,
    abdeckung: pflicht === 0 ? 1 : vorhanden / pflicht,
    fehlend,
    ersatz,
    verbrauchterVorrat,
    zuWenig,
    status,
  };
}

export interface SortierInfo {
  favoriten: Set<string>;
  /** Persönliche Bewertung je Rezept (höher = besser), siehe learning.ts. */
  persoenlich: Map<string, number>;
  /** Wie oft und wann zuletzt gekocht, siehe vielfalt.ts. */
  verlauf: Map<string, Kochverlauf>;
}

/** Regel 4: Beliebtes und selten Gekochtes zuerst, gerade Gekochtes macht Pause, schlecht Bewertetes ans Ende. */
export function sortiereAbgleiche(liste: RezeptAbgleich[], info: SortierInfo, jetzt = Date.now()): RezeptAbgleich[] {
  return liste
    .map((a) => {
      const id = a.rezept.id;
      return {
        a,
        wert: empfehlungswert(id, { favorit: info.favoriten.has(id), persoenlich: info.persoenlich.get(id), verlauf: info.verlauf.get(id) }, jetzt),
      };
    })
    .sort((x, y) => y.wert - x.wert)
    .map((x) => x.a);
}

export interface Einkaufstipp {
  zutatId: string;
  /** Rezepte, die mit dieser Zutat komplett kochbar werden. */
  freigeschaltet: string[];
  /** Fast kochbare Rezepte, in denen die Zutat fehlt. */
  inRezepten: number;
}

/** Regel 6: pro fehlender Zutat zählen, wie viele Rezepte sie freischaltet. */
export function einkaufstipps(abgleiche: RezeptAbgleich[]): Einkaufstipp[] {
  const tipps = new Map<string, Einkaufstipp>();
  for (const a of abgleiche) {
    if (a.status !== 'fast') continue;
    for (const id of a.fehlend) {
      const t = tipps.get(id) ?? { zutatId: id, freigeschaltet: [], inRezepten: 0 };
      t.inRezepten++;
      if (a.fehlend.length === 1) t.freigeschaltet.push(a.rezept.id);
      tipps.set(id, t);
    }
  }
  return [...tipps.values()].sort(
    (a, b) => b.freigeschaltet.length - a.freigeschaltet.length || b.inRezepten - a.inRezepten,
  );
}
