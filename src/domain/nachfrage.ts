/** „Wie ging es dir nach …?“ – fragt einige Stunden nach dem Kochen, weil Beschwerden oft erst später kommen. */
import type { Feedback } from './types';

const STUNDE = 3600000;
export const FRAGE_AB_STUNDEN = 3;
/** Danach weiß es niemand mehr genau. */
export const FRAGE_BIS_STUNDEN = 72;

export interface GekochteMahlzeit {
  id?: number;
  rezeptId: string;
  am: number;
  /** Schon beantwortet oder „nicht gegessen“. */
  nachgefragt?: boolean;
}

export interface Nachfrage {
  gekochtId: number;
  rezeptId: string;
  am: number;
  /** Bewertung direkt nach dem Kochen, bei der die Verträglichkeit noch fehlt: wird ergänzt. */
  feedbackId?: number;
}

/** Offene Fragen, neueste Mahlzeit zuerst, jedes Rezept höchstens einmal. */
export function offeneNachfragen(gekocht: GekochteMahlzeit[], feedback: Feedback[], jetzt = Date.now()): Nachfrage[] {
  const gesehen = new Set<string>();
  const offen: Nachfrage[] = [];
  for (const g of [...gekocht].sort((a, b) => b.am - a.am)) {
    if (gesehen.has(g.rezeptId)) continue;
    gesehen.add(g.rezeptId);
    const alter = jetzt - g.am;
    if (g.id === undefined || g.nachgefragt || alter < FRAGE_AB_STUNDEN * STUNDE || alter > FRAGE_BIS_STUNDEN * STUNDE) continue;
    const danach = feedback.filter((f) => f.ziel === 'rezept' && f.zielId === g.rezeptId && f.datum >= g.am);
    if (danach.some((f) => f.vertraeglichkeit)) continue;
    offen.push({ gekochtId: g.id, rezeptId: g.rezeptId, am: g.am, feedbackId: danach[0]?.id });
  }
  return offen;
}

/** „heute Mittag“, „gestern Abend“, „am Samstag“ */
export function wannText(am: number, jetzt = Date.now()): string {
  const d = new Date(am);
  const tage = Math.round((new Date(jetzt).setHours(0, 0, 0, 0) - new Date(am).setHours(0, 0, 0, 0)) / 86400000);
  if (tage > 1) return `am ${d.toLocaleDateString('de-DE', { weekday: 'long' })}`;
  const h = d.getHours();
  const zeit = h < 11 ? (tage === 0 ? 'früh' : 'Morgen') : h < 15 ? 'Mittag' : h < 18 ? 'Nachmittag' : 'Abend';
  return `${tage === 0 ? 'heute' : 'gestern'} ${zeit}`;
}
