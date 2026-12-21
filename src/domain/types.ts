/** 0 gut verträglich · 1 in üblichen Mengen meist ok · 2 oft unverträglich · 3 meiden */
export type HistaminStufe = 0 | 1 | 2 | 3;

/** H histaminreich/verderblich · L Liberator · A andere biogene Amine · B DAO-Hemmer */
export type Warnmarke = 'H' | 'L' | 'A' | 'B';

export type Ampel = 'gruen' | 'gelb' | 'rot';

export type Sicherheit = 'gut_belegt' | 'uneinheitlich';

export interface Zutat {
  id: string;
  name: string;
  synonyme: string[];
  kategorie: string;
  histamin: HistaminStufe;
  warnmarken: Warnmarke[];
  fodmap: { ampel: Ampel; gruenBisG?: number; rotAbG?: number };
  sicherheit: Sicherheit;
  notiz?: string;
  ersatzgruppe?: string;
  quellen: string[];
}

/** Fertigprodukt oder Restaurantgericht */
export interface Gericht {
  id: string;
  name: string;
  art: 'fertigprodukt' | 'restaurant';
  zutaten: string[];
  bestelltipps: string[];
  alternativen: string[];
}

export interface Rezept {
  id: string;
  titel: string;
  portionen: number;
  minuten: number;
  mahlzeit: 'fruehstueck' | 'mittag' | 'abend' | 'snack';
  zutaten: { id: string; mengeG: number; optional?: boolean }[];
  schritte: string[];
  tags: string[];
  /** Nur im Nina-Modus sichtbar: nicht auf Histamin ausgerichtet. */
  nina?: true;
  /** Aus Ninas Sammlung, aber histaminarm: für alle sichtbar, erscheint auch unter „Nur Nina“. */
  histaminarm?: true;
  /** ID des Rezepts, von dem dies eine histaminarme Variante ist. */
  varianteVon?: string;
  /** Woher die Idee stammt, z. B. „ZEITmagazin“. */
  vorlage?: string;
}

export interface Quelle {
  id: string;
  autoren: string;
  jahr: number;
  titel: string;
  zeitschrift: string;
  link: string;
}

/** Persönliche Ausnahme, überschreibt die Standardstufe einer Zutat. */
export type Ausnahme = 'vertraegt' | 'vertraegt_nicht';
export type Ausnahmen = Record<string, Ausnahme>;

export type Mahlzeit = Rezept['mahlzeit'];

export type Vertraeglichkeit = 'gut' | 'mittel' | 'schlecht';

/** Bewertung einer gegessenen Mahlzeit (Rezept oder Gericht). */
export interface Feedback {
  id?: number;
  ziel: 'rezept' | 'gericht';
  zielId: string;
  datum: number;
  geschmack?: 1 | 2 | 3 | 4 | 5;
  vertraeglichkeit?: Vertraeglichkeit;
  notiz?: string;
}

/** Vom Nutzer angelegtes Rezept, gleiche Form wie Rezept. */
export interface EigenesRezept extends Rezept {
  eigenes: true;
  erstelltAm: number;
}
