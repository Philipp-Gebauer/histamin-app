/** Worauf die App achtet: fünf einzelne Schalter. Noah, Hannah und Nina sind nur fertige Kombinationen davon. */
import type { Kriterien, Kriterium, Modus } from './types';

export const KRITERIEN: { id: Kriterium; name: string; text: string }[] = [
  { id: 'histamin', name: 'Histamin', text: 'Zeigt nur histaminarme Rezepte und weist bei Fleisch und Fisch auf Frische hin.' },
  { id: 'fodmap', name: 'FODMAP', text: 'Für den Reizdarm: blendet Rezepte mit roter FODMAP-Ampel aus.' },
  { id: 'fructose', name: 'Fructose und Sorbit', text: 'Begrenzt Fruchtzucker und Sorbit pro Portion und tauscht Zucker und Honig, wo es nötig ist.' },
  { id: 'lactose', name: 'Lactose', text: 'Tauscht Milchprodukte in Rezepten gegen laktosefreie.' },
  { id: 'gluten', name: 'Gluten', text: 'Glutenarm: tauscht Mehl, Nudeln und Brot gegen glutenfreie.' },
];

const nur = (...an: Kriterium[]): Kriterien => ({
  histamin: an.includes('histamin'),
  fodmap: an.includes('fodmap'),
  fructose: an.includes('fructose'),
  lactose: an.includes('lactose'),
  gluten: an.includes('gluten'),
});

export const NUR_HISTAMIN = nur('histamin');

export const PRESETS: Record<Exclude<Modus, 'eigen'>, Kriterien> = {
  noah: nur('histamin', 'fodmap'),
  hannah: nur('fructose', 'lactose', 'gluten'),
  nina: nur(),
};

export const MODI: { id: Modus; name: string; text: string }[] = [
  { id: 'noah', name: 'Noah', text: 'Achtet auf Histamin und FODMAP.' },
  { id: 'hannah', name: 'Hannah', text: 'Wenig Fructose und Sorbit, laktosefrei und glutenarm. Rezepte werden automatisch angepasst.' },
  { id: 'nina', name: 'Nina', text: 'Ohne Einschränkungen: zeigt alle Rezepte. Die Histamin-Stufe steht nur zur Information dabei.' },
  { id: 'eigen', name: 'Eigene', text: 'Stell dir selbst zusammen, worauf die App achtet.' },
];

/** Fructose, Lactose oder Gluten: dann zählt die Menge pro Portion (hannah.ts). */
export const zaehltMengen = (k: Kriterien): boolean => k.fructose || k.lactose || k.gluten;
export const alleAus = (k: Kriterien): boolean => !k.histamin && !k.fodmap && !zaehltMengen(k);
/** Ist nichts gewählt, steht die Histamin-Stufe zur Information da; gefiltert wird dann nicht. */
export const zeigtHistamin = (k: Kriterien): boolean => k.histamin || alleAus(k);

/** So steht die Wahl im Profil. fodmapAn und ninaAn sind die beiden Schalter älterer App-Stände. */
export interface GespeicherteWahl {
  modus?: Modus;
  /** Letzte eigene Auswahl, gilt bei modus „eigen“. */
  kriterien?: Partial<Kriterien>;
  fodmapAn?: boolean;
  ninaAn?: boolean;
}

/** Liest die gespeicherte Wahl, auch aus älteren App-Ständen und Sicherungen. */
export function wahlVon(p: GespeicherteWahl): { modus: Modus; kriterien: Kriterien } {
  const modus = p.modus ?? (p.ninaAn ? 'nina' : 'noah');
  if (modus === 'eigen') return { modus, kriterien: nur(...KRITERIEN.map((k) => k.id).filter((id) => p.kriterien?.[id] === true)) };
  // Früher ließ sich FODMAP bei Noah abschalten: Das ist jetzt eine eigene Auswahl
  if (modus === 'noah' && !p.fodmapAn) return { modus: 'eigen', kriterien: NUR_HISTAMIN };
  return { modus, kriterien: PRESETS[modus] };
}

/** Preset antippen. Bei „Eigene“ kommt die letzte eigene Auswahl zurück, sonst geht es mit der aktuellen weiter. */
export function waehleModus(modus: Modus, aktuell: Kriterien, eigene?: Partial<Kriterien>): GespeicherteWahl & { modus: Modus; fodmapAn: boolean } {
  const k = modus === 'eigen' ? { ...nur(), ...(eigene ?? aktuell) } : PRESETS[modus];
  return { modus, ...(modus === 'eigen' && { kriterien: k }), fodmapAn: k.fodmap, ninaAn: alleAus(k) };
}

/** Einen Schalter umlegen: Aus einem Preset wird damit eine eigene Auswahl. */
export const schalteUm = (id: Kriterium, aktuell: Kriterien) => waehleModus('eigen', { ...aktuell, [id]: !aktuell[id] });
