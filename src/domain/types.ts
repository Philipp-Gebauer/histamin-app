/** 0 gut verträglich · 1 in üblichen Mengen meist ok · 2 oft unverträglich · 3 meiden */
export type HistaminStufe = 0 | 1 | 2 | 3;

/** H histaminreich/verderblich · L Liberator · A andere biogene Amine · B DAO-Hemmer */
/** Im Modus Hannah: F Fructose · S Sorbit/Mannit · M Milchzucker · G Gluten · K Fruktane/Galactane */
export type Warnmarke = 'H' | 'L' | 'A' | 'B' | 'F' | 'S' | 'M' | 'G' | 'K';

/** Für wen die App gerade rechnet: noah = Histamin (+ FODMAP), hannah = Fructose/Lactose/Gluten, nina = ohne Einschränkungen. */
export type Modus = 'noah' | 'hannah' | 'nina';

/** Werte je 100 g für den Modus Hannah (zuckerwerte.json, aus BLS 4.0). Fehlendes ist 0. */
export interface Zuckerwerte {
  fru?: number;
  glu?: number;
  /** Haushaltszucker (Saccharose) */
  suc?: number;
  sorb?: number;
  mann?: number;
  lac?: number;
  /** Anteil glutenhaltigen Getreides (0–1). */
  gluten?: number;
  /** Kann Gluten in Spuren enthalten: auf „glutenfrei“ achten. */
  spuren?: boolean;
  /** Reich an Fruktanen oder Galactanen. */
  fruktane?: boolean;
  /** Übliche Portion in Gramm, Grundlage der Stufe einer einzelnen Zutat. */
  portion: number;
  /** Kein eigener Messwert: ähnliches Lebensmittel oder Schätzung. */
  geschaetzt?: boolean;
}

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
  werte?: Zuckerwerte;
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
  /** Eigenes Rezept für den Modus Hannah, nur dort sichtbar. */
  hannah?: true;
  /** Im Modus Hannah getauschte Zutaten (wird berechnet, nie gespeichert). */
  angepasst?: { von: string; zu: string }[];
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
