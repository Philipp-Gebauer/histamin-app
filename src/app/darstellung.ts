/**
 * Design („klassisch“ / „frisch“) und Hell/Dunkel. Die Wahl steht im Profil (Dexie) und zusätzlich
 * in localStorage, damit index.html sie schon vor dem ersten Zeichnen setzen kann (kein weißes Aufblitzen).
 */
export type Design = 'klassisch' | 'frisch';
export type Farbschema = 'system' | 'hell' | 'dunkel';

const SCHLUESSEL = 'histamin-darstellung';
const systemDunkel = window.matchMedia('(prefers-color-scheme: dark)');
let aktuell: { design: Design; farbschema: Farbschema } = { design: 'klassisch', farbschema: 'system' };

function anwenden() {
  const dunkel = aktuell.farbschema === 'dunkel' || (aktuell.farbschema === 'system' && systemDunkel.matches);
  const html = document.documentElement;
  html.dataset.design = aktuell.design;
  html.dataset.dunkel = String(dunkel);
  const farbe = dunkel ? (aktuell.design === 'frisch' ? '#101614' : '#141312') : aktuell.design === 'frisch' ? '#0f6b62' : '#0f766e';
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
