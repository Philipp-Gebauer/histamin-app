import { erstelleGerichteSuche, erstelleSuche, type Suchbegriffe } from '../domain/search';
import type { ZutatNaehrwerte } from '../domain/naehrwerte';
import type { Gericht, Quelle, Rezept, Zuckerwerte, Zutat } from '../domain/types';
import dishesJson from './dishes.json';
import foodsJson from './foods.json';
import naehrwerteJson from './naehrwerte.json';
import hannahJson from './hannah-rezepte.json';
import ninaJson from './nina-rezepte.json';
import recipesJson from './recipes.json';
import sourcesJson from './sources.json';
import suchbegriffeJson from './suchbegriffe.json';
import zuckerwerteJson from './zuckerwerte.json';

const ZUCKERWERTE = zuckerwerteJson as Record<string, Zuckerwerte>;
export const ZUTATEN: Zutat[] = (foodsJson as Zutat[]).map((z) => ({ ...z, werte: ZUCKERWERTE[z.id] }));
export const REZEPTE = recipesJson as Rezept[];
/** Rezepte ohne Histamin-Fokus, nur sichtbar, wenn „Histamin“ aus ist. */
export const NINA_REZEPTE: Rezept[] = (ninaJson as Rezept[]).map((r) => ({ ...r, nina: true }));
/** Eigens fructosearm umgebaute Rezepte, nur bei eingeschalteter Fructose sichtbar. */
export const HANNAH_REZEPTE: Rezept[] = (hannahJson as Rezept[]).map((r) => ({ ...r, hannah: true }));
export const NAEHRWERTE: Record<string, ZutatNaehrwerte> = naehrwerteJson;
export const GERICHTE = dishesJson as Gericht[];
export const QUELLEN = sourcesJson as Quelle[];

export const zutatById = new Map(ZUTATEN.map((z) => [z.id, z]));
export const gerichtById = new Map(GERICHTE.map((g) => [g.id, g]));
export const quelleById = new Map(QUELLEN.map((q) => [q.id, q]));

export const KATEGORIEN = [...new Set(ZUTATEN.map((z) => z.kategorie))];

const SUCHBEGRIFFE = suchbegriffeJson as Suchbegriffe;
export const suche = erstelleSuche(ZUTATEN, GERICHTE, SUCHBEGRIFFE);
export const zutatenSuche = erstelleSuche(ZUTATEN, [], SUCHBEGRIFFE);
export const gerichteSuche = erstelleGerichteSuche(GERICHTE, (id) => zutatById.get(id)?.name ?? id, zutatenSuche);

export function zutatName(id: string): string {
  return zutatById.get(id)?.name ?? id;
}
