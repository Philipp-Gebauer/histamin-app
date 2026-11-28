import { erstelleGerichteSuche, erstelleSuche } from '../domain/search';
import type { Gericht, Quelle, Rezept, Zutat } from '../domain/types';
import dishesJson from './dishes.json';
import foodsJson from './foods.json';
import recipesJson from './recipes.json';
import sourcesJson from './sources.json';

export const ZUTATEN = foodsJson as Zutat[];
export const REZEPTE = recipesJson as Rezept[];
export const GERICHTE = dishesJson as Gericht[];
export const QUELLEN = sourcesJson as Quelle[];

export const zutatById = new Map(ZUTATEN.map((z) => [z.id, z]));
export const gerichtById = new Map(GERICHTE.map((g) => [g.id, g]));
export const quelleById = new Map(QUELLEN.map((q) => [q.id, q]));

export const KATEGORIEN = [...new Set(ZUTATEN.map((z) => z.kategorie))];

export const suche = erstelleSuche(ZUTATEN, GERICHTE);
export const zutatenSuche = erstelleSuche(ZUTATEN);
export const gerichteSuche = erstelleGerichteSuche(GERICHTE, (id) => zutatById.get(id)?.name ?? id);

export function zutatName(id: string): string {
  return zutatById.get(id)?.name ?? id;
}
