/** „Was mache ich mit …?“: Rezepte, die möglichst viele der gewählten Zutaten verbrauchen. */
import { gleicheAb, passtZumProfil, type RezeptAbgleich, type VorratKontext } from './pantry';
import type { Rezept } from './types';

export interface AufbrauchTreffer {
  abgleich: RezeptAbgleich;
  /** Welche der gewählten Zutaten das Rezept verwendet. */
  treffer: string[];
}

export function rezepteZumAufbrauchen(rezepte: Rezept[], ids: string[], k: VorratKontext): AufbrauchTreffer[] {
  const gesucht = new Set(ids);
  const rang = { kochbar: 0, fast: 1, fehlt: 2 } as const;
  return rezepte
    .filter((r) => passtZumProfil(r, k))
    .map((r) => ({ abgleich: gleicheAb(r, k), treffer: r.zutaten.filter((z) => gesucht.has(z.id)).map((z) => z.id) }))
    .filter((t) => t.treffer.length > 0)
    .sort(
      (a, b) =>
        b.treffer.length - a.treffer.length ||
        rang[a.abgleich.status] - rang[b.abgleich.status] ||
        a.abgleich.fehlend.length - b.abgleich.fehlend.length ||
        a.abgleich.rezept.minuten - b.abgleich.rezept.minuten,
    );
}
