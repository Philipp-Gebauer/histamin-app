import { HANNAH_REZEPTE, NINA_REZEPTE, REZEPTE } from '../data';
import neuigkeitenJson from '../data/neuigkeiten.json';
import { alsBekannt, type Bekannt, type Stand } from '../domain/neuigkeiten';

/** Stand dieser (gerade laufenden) Version. */
export const DIESER_STAND: Stand = {
  eintraege: neuigkeitenJson,
  rezepte: REZEPTE.map((r) => r.id),
  ninaRezepte: NINA_REZEPTE.map((r) => r.id),
  hannahRezepte: HANNAH_REZEPTE.map((r) => r.id),
};

const SCHLUESSEL = 'histamin-zuletzt-gesehen';

/** Zuletzt gesehener Stand; undefined = noch nie gemerkt. */
export function zuletztGesehen(): Bekannt | undefined {
  try {
    const x = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? 'null') as Bekannt | null;
    return x && typeof x.nr === 'number' && Array.isArray(x.rezepte) && Array.isArray(x.ninaRezepte) ? x : undefined;
  } catch {
    return undefined;
  }
}

export function merkeStand(): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(alsBekannt(DIESER_STAND)));
  } catch {
    /* privater Modus: dann erscheint der Hinweis eben erneut */
  }
}
