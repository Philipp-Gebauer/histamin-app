import type { Rezept } from './types';

/**
 * Private Rezeptdatei (z. B. aus gekauften Kochbüchern): wird von Hand weitergegeben und importiert,
 * weil App und Code öffentlich sind. Erscheint im Nina-Modus wie die eingebauten Nina-Rezepte;
 * als `histaminarm` markierte Rezepte sind immer sichtbar.
 */
export interface Rezeptpaket {
  app: 'histamin-app';
  art: 'rezepte';
  version: 1;
  /** Kennung: Eine neue Datei mit derselben Kennung ersetzt die alte. */
  paket: string;
  rezepte: Rezept[];
}

export interface PrivatesRezept extends Rezept {
  paket: string;
}

export function istRezeptpaket(x: unknown): x is Rezeptpaket {
  if (!x || typeof x !== 'object') return false;
  const p = x as Partial<Rezeptpaket>;
  return p.app === 'histamin-app' && p.art === 'rezepte' && p.version === 1 && !!p.paket && typeof p.paket === 'string' && Array.isArray(p.rezepte);
}

const MAHLZEITEN = ['fruehstueck', 'mittag', 'abend', 'snack'];

/** Vollständig genug, dass es angezeigt und gekocht werden kann. */
export function istRezept(x: unknown): x is Rezept {
  if (!x || typeof x !== 'object') return false;
  const r = x as Partial<Rezept>;
  const texte = (l: unknown) => Array.isArray(l) && l.every((t) => typeof t === 'string');
  return (
    typeof r.id === 'string' &&
    typeof r.titel === 'string' &&
    Number(r.portionen) > 0 &&
    Number(r.minuten) > 0 &&
    MAHLZEITEN.includes(r.mahlzeit as string) &&
    texte(r.schritte) &&
    r.schritte!.length > 0 &&
    texte(r.tags) &&
    Array.isArray(r.zutaten) &&
    r.zutaten.every((z) => z && typeof z.id === 'string' && z.mengeG > 0)
  );
}

/** Nimmt nur brauchbare Rezepte: vollständig, mit bekannten Zutaten und nicht schon fest in der App. */
export function lesePaket(
  p: Rezeptpaket,
  zutatBekannt: (id: string) => boolean,
  rezeptEingebaut: (id: string) => boolean,
): { rezepte: PrivatesRezept[]; ausgelassen: number } {
  const rezepte = p.rezepte
    .filter((r) => istRezept(r) && !rezeptEingebaut(r.id) && r.zutaten.every((z) => zutatBekannt(z.id)))
    .map((r) => ({ ...r, nina: r.histaminarm ? undefined : (true as const), paket: p.paket }));
  return { rezepte, ausgelassen: p.rezepte.length - rezepte.length };
}
