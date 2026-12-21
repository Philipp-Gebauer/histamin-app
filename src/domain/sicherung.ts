/** Datensicherung: Alles liegt nur auf dem Handy, deshalb erinnert die App ab und zu ans Sichern. */
export const SICHERUNG_TAGE = 30;
/** Neue Nutzer werden erst erinnert, wenn sich etwas angesammelt hat. */
export const SCHONFRIST_TAGE = 7;
export const SPAETER_TAGE = 7;
const TAG = 86400000;

export interface SicherungStand {
  /** Letzte Sicherung auf diesem Gerät. */
  gesichertAm?: number;
  /** „Später“ getippt: bis dahin Ruhe. */
  spaeterBis?: number;
  /** Wann der älteste eigene Eintrag entstand; undefined = es gibt nichts zu verlieren. */
  ersterEintrag?: number;
}

export function sicherungFaellig({ gesichertAm, spaeterBis, ersterEintrag }: SicherungStand, jetzt = Date.now()): boolean {
  if (ersterEintrag === undefined || (spaeterBis ?? 0) > jetzt) return false;
  return gesichertAm ? jetzt - gesichertAm >= SICHERUNG_TAGE * TAG : jetzt - ersterEintrag >= SCHONFRIST_TAGE * TAG;
}

/** „heute“, „gestern“, „vor 12 Tagen“ */
export function vorTagen(ms: number, jetzt = Date.now()): string {
  const mitternacht = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const tage = Math.max(0, Math.round((mitternacht(jetzt) - mitternacht(ms)) / TAG));
  return tage === 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`;
}
