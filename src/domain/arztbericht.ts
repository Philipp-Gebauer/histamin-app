/** Zusammenfassung des Essens-Tagebuchs für den Arzttermin. Zählt nur, deutet nichts. */
import { gutVertragen, moeglicheAusloeser, statistik, zutatStatistik } from './learning';
import { NUR_HISTAMIN, zeigtHistamin } from './modus';
import { markenVon, standardStufe } from './rating';
import type { Ausnahmen, Feedback, Kriterien, Vertraeglichkeit, Zutat } from './types';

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
  kriterien?: Kriterien;
  /** Zeitraum in Tagen; undefined = alles. */
  tage?: number;
  jetzt?: number;
}): Arztbericht {
  const kriterien = k.kriterien ?? NUR_HISTAMIN;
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
            return !!z && (standardStufe(z, kriterien) >= 1 || markenVon(z, kriterien).length > 0);
          })
          .map(name),
      })),
    // Auch schon als „vertrage ich nicht“ Markiertes: Hier zählt, was das Tagebuch zeigt
    ausloeser: moeglicheAusloeser(stat, {}).map((e) => ({ name: name(e.zutatId), schlecht: e.schlecht, gesamt: e.gesamt })),
    vertraegt: mit('vertraegt'),
    vertraegtNicht: mit('vertraegt_nicht'),
    gutVertragen: gutVertragen(stat, k.zutatById, {}, kriterien).map((e) => ({ name: name(e.zutatId), gut: e.gut })),
  };
}

export function berichtTexte(k: Kriterien): { titel: string; trotzdem: string; darin: string } {
  const teile = [
    ...(zeigtHistamin(k) ? ['Histamin'] : []),
    ...(k.fodmap ? ['FODMAP'] : []),
    ...(k.fructose ? ['Fructose'] : []),
    ...(k.lactose ? ['Lactose'] : []),
    ...(k.gluten ? ['Gluten'] : []),
  ];
  const liste = (wort: string) => (teile.length > 1 ? `${teile.slice(0, -1).join(', ')} ${wort} ${teile[teile.length - 1]}` : teile[0]);
  return {
    titel: `Essens-Tagebuch zu ${liste('und')}`,
    trotzdem: `Trotz ${liste('oder')} gut vertragen`,
    darin: `„Darin“ nennt Zutaten, die bei ${liste('oder')} eine Rolle spielen können.`,
  };
}

const tag = (ms: number) => new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Als Text zum Verschicken oder Einfügen. */
export function berichtAlsText(b: Arztbericht, kriterien: Kriterien = NUR_HISTAMIN): string {
  const block = (titel: string, zeilen: string[]) => (zeilen.length > 0 ? `\n${titel}\n${zeilen.map((z) => `- ${z}`).join('\n')}\n` : '');
  return (
    `Essens-Tagebuch ${tag(b.von)} bis ${tag(b.bis)}\n` +
    `${b.anzahl} bewertete Mahlzeiten: ${b.gut} gut vertragen, ${b.mittel} mit leichten Beschwerden, ${b.schlecht} mit Beschwerden\n` +
    block('Nach eigener Angabe unverträglich', b.vertraegtNicht) +
    block('Auffällig oft bei Beschwerden dabei', b.ausloeser.map((a) => `${a.name}: ${a.schlecht} von ${a.gesamt} Mahlzeiten`)) +
    block(berichtTexte(kriterien).trotzdem, b.gutVertragen.map((g) => `${g.name}: ${g.gut}-mal`)) +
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
