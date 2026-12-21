/**
 * Reihenfolge „Empfohlen“: Beliebtes und selten Gekochtes nach oben, gerade Gekochtes macht Pause,
 * schlecht Bewertetes steht am Ende. Eine kleine tägliche Mischung sorgt für Abwechslung.
 */
import { datumSchluessel } from './wochenplan';

export interface Kochverlauf {
  /** An wie vielen Tagen gekocht (oder bewertet). */
  anzahl: number;
  zuletzt: number;
}

/** Nach so vielen Tagen Pause zählt ein Rezept wieder voll. */
export const PAUSE_TAGE = 21;

/** Fasst alle Hinweise auf „gekocht“ zusammen; mehrere am selben Tag zählen einmal. */
export function kochverlauf(ereignisse: { rezeptId: string; am: number }[]): Map<string, Kochverlauf> {
  const tage = new Map<string, Map<string, number>>();
  for (const { rezeptId, am } of ereignisse) {
    const t = tage.get(rezeptId) ?? new Map<string, number>();
    const tag = datumSchluessel(new Date(am));
    t.set(tag, Math.max(am, t.get(tag) ?? 0));
    tage.set(rezeptId, t);
  }
  return new Map([...tage].map(([id, t]) => [id, { anzahl: t.size, zuletzt: Math.max(...t.values()) }]));
}

/** Zufallszahl 0–1, die für Rezept und Tag immer gleich ist: Die Liste springt nicht, wechselt aber täglich. */
function tagesMischung(id: string, tag: string): number {
  let h = 2166136261;
  for (const z of tag + id) h = Math.imul(h ^ z.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export interface VielfaltInfo {
  favorit: boolean;
  /** Persönliche Bewertung (−4 bis +2, 0 = drei Sterne); undefined = nie bewertet. */
  persoenlich?: number;
  verlauf?: Kochverlauf;
}

/** Höher = weiter oben. */
export function empfehlungswert(id: string, info: VielfaltInfo, jetzt = Date.now()): number {
  const mischung = tagesMischung(id, datumSchluessel(new Date(jetzt)));
  // Unter drei Sternen oder schlecht vertragen: immer hinter allen anderen
  if ((info.persoenlich ?? 0) < 0) return -100 + info.persoenlich! * 10 + mischung;
  const basis = info.persoenlich ?? 1; // Unbekanntes startet auf Höhe von vier Sternen
  const v = info.verlauf;
  const pause = v ? Math.max(0, 1 - (jetzt - v.zuletzt) / (PAUSE_TAGE * 86400000)) : 0;
  return basis + (info.favorit ? 0.7 : 0) - Math.min(v?.anzahl ?? 0, 8) * 0.1 - pause * 4 + mischung;
}
