/** Wochenplan: geplante Rezepte je Tag und was dafür eingekauft werden muss. */
import { einheitFuer } from './mengen';
import { GRUNDVORRAT_IMMER } from './pantry';
import type { Rezept } from './types';

export interface PlanEintrag {
  id?: number;
  rezeptId: string;
  /** Kalendertag als 'JJJJ-MM-TT'. */
  datum: string;
  portionen: number;
  gekocht?: boolean;
  /** Von der App vorgeschlagen und noch nicht übernommen. */
  vorschlag?: true;
}

export function datumSchluessel(d: Date): string {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

/** Die nächsten n Tage ab heute als Schlüssel. */
export function naechsteTage(n: number, heute = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(heute);
    d.setDate(d.getDate() + i);
    return datumSchluessel(d);
  });
}

const WOCHENTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export function tagText(schluessel: string, heute = new Date()): string {
  const [j, m, t] = schluessel.split('-').map(Number);
  const d = new Date(j, m - 1, t);
  if (schluessel === datumSchluessel(heute)) return 'Heute';
  const morgen = new Date(heute);
  morgen.setDate(morgen.getDate() + 1);
  if (schluessel === datumSchluessel(morgen)) return 'Morgen';
  return `${WOCHENTAG[d.getDay()]}, ${t}.${m}.`;
}

export interface Bedarf {
  id: string;
  benoetigtG: number;
  /** Bekannte Menge im Vorrat; undefined = nicht im Vorrat oder Menge unbekannt. */
  imVorratG?: number;
  /** Was gekauft werden muss; 0 = reicht vermutlich. */
  kaufenG: number;
  /** Im Vorrat, aber ohne eingetragene Menge – ob es reicht, ist unklar. */
  unsicher: boolean;
}

/** Summiert den Bedarf aller noch nicht gekochten Planeinträge und zieht den Vorrat ab. */
export function wochenBedarf(
  plan: PlanEintrag[],
  rezeptById: Map<string, Rezept>,
  k: { vorrat: Set<string>; mengen: Map<string, number>; grundvorrat: Set<string> },
): Bedarf[] {
  const summe = new Map<string, number>();
  for (const p of plan) {
    if (p.gekocht) continue;
    const r = rezeptById.get(p.rezeptId);
    if (!r) continue;
    const faktor = p.portionen / r.portionen;
    for (const z of r.zutaten) {
      if (z.optional || GRUNDVORRAT_IMMER.includes(z.id) || k.grundvorrat.has(z.id)) continue;
      summe.set(z.id, (summe.get(z.id) ?? 0) + z.mengeG * faktor);
    }
  }
  const ergebnis: Bedarf[] = [];
  for (const [id, benoetigtG] of summe) {
    const da = k.vorrat.has(id);
    const imVorratG = da ? k.mengen.get(id) : undefined;
    const unsicher = da && imVorratG === undefined;
    let kaufenG = !da ? benoetigtG : imVorratG === undefined ? 0 : Math.max(0, benoetigtG - imVorratG);
    // Stückware wird in ganzen Stück gekauft (keine halbe Gurke)
    const e = einheitFuer(id);
    if (e.art === 'stk' && kaufenG > 0.5) kaufenG = Math.ceil(kaufenG / e.g - 0.05) * e.g;
    if (kaufenG > 0.5 || unsicher) ergebnis.push({ id, benoetigtG, imVorratG, kaufenG: Math.round(kaufenG), unsicher });
  }
  return ergebnis.sort((a, b) => Number(a.unsicher) - Number(b.unsicher));
}
