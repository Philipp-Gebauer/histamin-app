import { zutatenSuche } from '../data';
import { erstelleRezeptSuche } from '../domain/search';
import { TAG_TEXT } from './bewertung';

/** Rezepte nach Titel, Zutat oder Art suchen (Reiter Rezepte und Wochenplan). */
export const sucheRezepte = erstelleRezeptSuche(zutatenSuche, (t) => TAG_TEXT[t] ?? t);
