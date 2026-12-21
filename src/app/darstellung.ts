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

const SCHLUESSEL = 'histamin-darstellung';
const systemDunkel = window.matchMedia('(prefers-color-scheme: dark)');
let reiter: Reiter = 'rezepte';
let motiv: string | undefined;
let aktuell: { design: Design; farbschema: Farbschema } = { design: 'klassisch', farbschema: 'system' };
try {
  // Letzte Wahl gleich übernehmen, sonst blitzt bis zum Laden des Profils das klassische Design auf
  aktuell = { ...aktuell, ...JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') };
} catch {
  /* privater Modus oder unlesbarer Wert */
}

let druckt = false;

function anwenden() {
  const dunkel = !druckt && (aktuell.farbschema === 'dunkel' || (aktuell.farbschema === 'system' && systemDunkel.matches));
  const html = document.documentElement;
  html.dataset.design = druckt ? 'klassisch' : aktuell.design;
  html.dataset.dunkel = String(dunkel);
  html.dataset.reiter = reiter;
  if (motiv) html.dataset.motiv = motiv;
  else delete html.dataset.motiv;
  let farbe = (LEISTE[aktuell.design] ?? LEISTE.klassisch)[dunkel ? 1 : 0];
  if (aktuell.design === 'fruit') {
    // Kopffarbe des Reiters bzw. Rezepts aus dem CSS; im Dunkeln ist sie beim Rezept gemischt, dann der Grundton
    const kopf = getComputedStyle(html).getPropertyValue(motiv && !dunkel ? '--m-kopf' : '--fleisch').trim();
    farbe = kopf.startsWith('#') ? kopf : dunkel ? '#1b1321' : farbe;
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', farbe);
}

systemDunkel.addEventListener('change', anwenden);
// Auf Papier immer hell und schlicht
for (const [ereignis, wert] of [['beforeprint', true], ['afterprint', false]] as const) {
  window.addEventListener(ereignis, () => {
    druckt = wert;
    anwenden();
  });
}

/** Aktiver Reiter und, auf Rezeptseiten und im Kochmodus, das Motiv des Rezepts (für das Design „Fruit“). */
export function setzeSeite(neu: Reiter, neuesMotiv?: string): void {
  reiter = neu;
  motiv = neuesMotiv;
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
