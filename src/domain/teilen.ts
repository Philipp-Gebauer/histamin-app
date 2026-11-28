/**
 * Vorrat oder Einkaufsliste per Link teilen – ohne Server: die Zutat-IDs stehen im Link selbst
 * (#/teilen/einkauf/reis,karotte). Wer den Link öffnet, übernimmt sie nach Bestätigung.
 */

export type TeilArt = 'einkauf' | 'vorrat';

export function teilLink(basisUrl: string, art: TeilArt, ids: string[]): string {
  const basis = basisUrl.replace(/#.*$/, '');
  return `${basis}#/teilen/${art}/${[...new Set(ids)].join(',')}`;
}

/** Liest die IDs aus dem Link-Teil und behält nur bekannte Zutaten (Schutz vor kaputten oder fremden Links). */
export function leseGeteilt(art: string | undefined, liste: string | undefined, bekannt: (id: string) => boolean) {
  if (art !== 'einkauf' && art !== 'vorrat') return undefined;
  const ids = [...new Set((liste ?? '').split(',').map((s) => s.trim()))].filter((id) => id && bekannt(id));
  return { art: art as TeilArt, ids };
}
