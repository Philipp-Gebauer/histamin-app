/**
 * Design („klassisch“ / „frisch“ / „zeitlinie“ / „fruit“) und Hell/Dunkel. Die Wahl steht im Profil (Dexie) und zusätzlich
 * in localStorage, damit index.html sie schon vor dem ersten Zeichnen setzen kann (kein weißes Aufblitzen).
 */
import type { Reiter } from '../components/BottomNav';

export type Design = 'klassisch' | 'frisch' | 'zeitlinie' | 'fruit';
export type Farbschema = 'system' | 'hell' | 'dunkel';

/** Farbe der Statusleiste: hell, dunkel. */
const LEISTE: Record<Design, [string, string]> = {
  klassisch: ['#0f766e', '#141312'],
  frisch: ['#0f6b62', '#101614'],
  zeitlinie: ['#f3f8ea', '#1b183b'],
  fruit: ['#ff7a8c', '#9c2741'],
};

/** Im Design „Fruit“ hat jeder Reiter die Farbe seiner Frucht (gleiche Werte wie --fleisch in index.css). */
const FRUCHT: Record<Reiter, [string, string]> = {
  rezepte: ['#ff7a8c', '#9c2741'],
  check: ['#bfe35a', '#4b6b16'],
  vorrat: ['#9aa6ff', '#39419a'],
  profil: ['#ffab5c', '#93450f'],
  wissen: ['#ffdc58', '#7a5f06'],
};

const SCHLUESSEL = 'histamin-darstellung';
const systemDunkel = window.matchMedia('(prefers-color-scheme: dark)');
let reiter: Reiter = 'rezepte';
let aktuell: { design: Design; farbschema: Farbschema } = { design: 'klassisch', farbschema: 'system' };
try {
  // Letzte Wahl gleich übernehmen, sonst blitzt bis zum Laden des Profils das klassische Design auf
  aktuell = { ...aktuell, ...JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') };
} catch {
  /* privater Modus oder unlesbarer Wert */
}

function anwenden() {
  const dunkel = aktuell.farbschema === 'dunkel' || (aktuell.farbschema === 'system' && systemDunkel.matches);
  const html = document.documentElement;
  html.dataset.design = aktuell.design;
  html.dataset.dunkel = String(dunkel);
  html.dataset.reiter = reiter;
  const farbe = (aktuell.design === 'fruit' ? FRUCHT[reiter] : (LEISTE[aktuell.design] ?? LEISTE.klassisch))[dunkel ? 1 : 0];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', farbe);
}

systemDunkel.addEventListener('change', anwenden);

/** Aktiver Reiter, für die Fruchtfarben. */
export function setzeReiter(neu: Reiter): void {
  reiter = neu;
  anwenden();
}

export function setzeDarstellung(design: Design = 'klassisch', farbschema: Farbschema = 'system'): void {
  aktuell = { design, farbschema };
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(aktuell));
  } catch {
    /* privater Modus: dann eben ohne Vorab-Wert */
  }
  anwenden();
}
