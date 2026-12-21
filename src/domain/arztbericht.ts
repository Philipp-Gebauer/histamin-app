/** Zusammenfassung des Essens-Tagebuchs für den Arzttermin. Zählt nur, deutet nichts. */
import { gutVertragen, moeglicheAusloeser, statistik, zutatStatistik } from './learning';
import { markenVon, standardStufe } from './rating';
import type { Ausnahmen, Feedback, Modus, Vertraeglichkeit, Zutat } from './types';

export interface BerichtMahlzeit {
  datum: number;
  titel: string;
  vertraeglichkeit: Vertraeglichkeit;
  notiz?: string;
  /** Zutaten mit Histaminstufe ab 1 oder Warnmarke. */
  auffaellig: string[];
}

export interface Arztbericht {
  von: number;
  bis: number;
  anzahl: number;
  gut: number;
  mittel: number;
  schlecht: number;
  beschwerden: BerichtMahlzeit[];
  ausloeser: { name: string; schlecht: number; gesamt: number }[];
  vertraegt: string[];
  vertraegtNicht: string[];
  gutVertragen: { name: string; gut: number }[];
}

export function arztbericht(k: {
  feedback: Feedback[];
  ausnahmen: Ausnahmen;
  zutatById: Map<string, Zutat>;
  zutatenVon: (f: Feedback) => string[];
  titelVon: (f: Feedback) => string;
  modus?: Modus;
  /** Zeitraum in Tagen; undefined = alles. */
  tage?: number;
  jetzt?: number;
}): Arztbericht {
  const modus = k.modus ?? 'noah';
  const bis = k.jetzt ?? Date.now();
  const ab = k.tage === undefined ? -Infinity : bis - k.tage * 86400000;
  const liste = k.feedback.filter((f) => f.vertraeglichkeit && f.datum >= ab && f.datum <= bis).sort((a, b) => b.datum - a.datum);
  const name = (id: string) => k.zutatById.get(id)?.name ?? id;
  const stat = zutatStatistik(liste, k.zutatenVon);
  const s = statistik(liste);
  const mit = (a: 'vertraegt' | 'vertraegt_nicht') =>
    Object.entries(k.ausnahmen)
      .filter(([, x]) => x === a)
      .map(([id]) => name(id))
      .sort((x, y) => x.localeCompare(y, 'de'));
  return {
    von: k.tage === undefined ? (liste.at(-1)?.datum ?? bis) : ab,
    bis,
    anzahl: liste.length,
    gut: s.gut,
    mittel: liste.length - s.gut - s.schlecht,
    schlecht: s.schlecht,
    beschwerden: liste
      .filter((f) => f.vertraeglichkeit !== 'gut')
      .map((f) => ({
        datum: f.datum,
        titel: k.titelVon(f),
        vertraeglichkeit: f.vertraeglichkeit!,
        notiz: f.notiz,
        auffaellig: k
          .zutatenVon(f)
          .filter((id) => {
            const z = k.zutatById.get(id);
            return !!z && (standardStufe(z, modus) >= 1 || markenVon(z, modus).length > 0);
          })
          .map(name),
      })),
    // Auch schon als „vertrage ich nicht“ Markiertes: Hier zählt, was das Tagebuch zeigt
    ausloeser: moeglicheAusloeser(stat, {}).map((e) => ({ name: name(e.zutatId), schlecht: e.schlecht, gesamt: e.gesamt })),
    vertraegt: mit('vertraegt'),
    vertraegtNicht: mit('vertraegt_nicht'),
    gutVertragen: gutVertragen(stat, k.zutatById, {}, modus).map((e) => ({ name: name(e.zutatId), gut: e.gut })),
  };
}

const HISTAMIN = {
  titel: 'Essens-Tagebuch zur Histaminverträglichkeit',
  trotzdem: 'Trotz Histamin gut vertragen',
  darin: '„Darin“ nennt Zutaten, die Histamin enthalten oder den Abbau stören können.',
};
export const BERICHT_TEXT: Record<Modus, typeof HISTAMIN> = {
  noah: HISTAMIN,
  nina: HISTAMIN,
  hannah: {
    titel: 'Essens-Tagebuch zu Fructose, Lactose und Gluten',
    trotzdem: 'Trotz Fructose, Lactose oder Gluten gut vertragen',
    darin: '„Darin“ nennt Zutaten mit Fructose, Sorbit, Lactose, Gluten oder Fruktanen.',
  },
};

const tag = (ms: number) => new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Als Text zum Verschicken oder Einfügen. */
export function berichtAlsText(b: Arztbericht, modus: Modus = 'noah'): string {
  const block = (titel: string, zeilen: string[]) => (zeilen.length > 0 ? `\n${titel}\n${zeilen.map((z) => `- ${z}`).join('\n')}\n` : '');
  return (
    `Essens-Tagebuch ${tag(b.von)} bis ${tag(b.bis)}\n` +
    `${b.anzahl} bewertete Mahlzeiten: ${b.gut} gut vertragen, ${b.mittel} mit leichten Beschwerden, ${b.schlecht} mit Beschwerden\n` +
    block('Nach eigener Angabe unverträglich', b.vertraegtNicht) +
    block('Auffällig oft bei Beschwerden dabei', b.ausloeser.map((a) => `${a.name}: ${a.schlecht} von ${a.gesamt} Mahlzeiten`)) +
    block(BERICHT_TEXT[modus].trotzdem, b.gutVertragen.map((g) => `${g.name}: ${g.gut}-mal`)) +
    block(
      'Mahlzeiten mit Beschwerden',
      b.beschwerden.map(
        (m) =>
          `${tag(m.datum)} ${m.titel} (${m.vertraeglichkeit === 'schlecht' ? 'Beschwerden' : 'leichte Beschwerden'})` +
          (m.auffaellig.length > 0 ? `; darin: ${m.auffaellig.join(', ')}` : '') +
          (m.notiz ? `; Notiz: ${m.notiz}` : ''),
      ),
    ) +
    '\nEigene Aufzeichnung aus der Histamin-App, keine Diagnose.'
  );
}
