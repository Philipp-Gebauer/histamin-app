/**
 * Design („klassisch“ / „frisch“ / „zeitlinie“) und Hell/Dunkel. Die Wahl steht im Profil (Dexie) und zusätzlich
 * in localStorage, damit index.html sie schon vor dem ersten Zeichnen setzen kann (kein weißes Aufblitzen).
 */
export type Design = 'klassisch' | 'frisch' | 'zeitlinie';
export type Farbschema = 'system' | 'hell' | 'dunkel';

/** Farbe der Statusleiste: hell, dunkel. */
const LEISTE: Record<Design, [string, string]> = {
  klassisch: ['#0f766e', '#141312'],
  frisch: ['#0f6b62', '#101614'],
  zeitlinie: ['#f3f8ea', '#1b183b'],
};

const SCHLUESSEL = 'histamin-darstellung';
const systemDunkel = window.matchMedia('(prefers-color-scheme: dark)');
let aktuell: { design: Design; farbschema: Farbschema } = { design: 'klassisch', farbschema: 'system' };

function anwenden() {
  const dunkel = aktuell.farbschema === 'dunkel' || (aktuell.farbschema === 'system' && systemDunkel.matches);
  const html = document.documentElement;
  html.dataset.design = aktuell.design;
  html.dataset.dunkel = String(dunkel);
  const farbe = LEISTE[aktuell.design][dunkel ? 1 : 0];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', farbe);
}

systemDunkel.addEventListener('change', anwenden);

export function setzeDarstellung(design: Design = 'klassisch', farbschema: Farbschema = 'system'): void {
  aktuell = { design, farbschema };
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(aktuell));
  } catch {
    /* privater Modus: dann eben ohne Vorab-Wert */
  }
  anwenden();
}
