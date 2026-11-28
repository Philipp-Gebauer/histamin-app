/** Feedback zur App: Text zusammenstellen, den die Person per Teilen-Menü (WhatsApp, Mail …) verschickt. */

export const ARTEN = ['Fehler', 'Idee', 'Rezept', 'Daten falsch', 'Sonstiges'] as const;
export type Art = (typeof ARTEN)[number];

export const BEREICHE = ['Allgemein', 'Rezepte', 'Check', 'Vorrat', 'Einkaufsliste', 'Profil', 'Wissen'] as const;
export type Bereich = (typeof BEREICHE)[number];

/** Grobe Geräteangabe, damit Fehler nachvollziehbar sind – ohne genaue Kennung. */
export function geraetKurz(userAgent: string): string {
  const android = userAgent.match(/Android (\d+)/);
  if (android) return `Android ${android[1]}`;
  const ios = userAgent.match(/(iPhone|iPad).*? OS (\d+)/);
  if (ios) return `${ios[1]} iOS ${ios[2]}`;
  if (/Windows/.test(userAgent)) return 'Windows';
  if (/Mac OS X/.test(userAgent)) return 'Mac';
  return 'unbekannt';
}

export interface RueckmeldungDaten {
  art: Art;
  bereich: Bereich;
  text: string;
  stand: string;
  geraet: string;
  installiert: boolean;
}

export function rueckmeldungsText(d: RueckmeldungDaten): string {
  return [
    `An Philipp: Histamin-App – Feedback (${d.art})`,
    `Bereich: ${d.bereich}`,
    '',
    d.text.trim(),
    '',
    `— App-Stand ${d.stand} · ${d.geraet}${d.installiert ? ' · installiert' : ' · im Browser'}`,
  ].join('\n');
}
