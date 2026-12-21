/**
 * Haltbarkeit im Vorrat. Bewusst vorsichtige Richtwerte (Histamin entsteht beim Lagern, besonders bei
 * Fleisch, Fisch und Resten). Jeder Eintrag kann sein eigenes „hält bis“ bekommen, das gilt dann vorrangig.
 * Angaben in Tagen ab dem Hinzufügen; bei Milchprodukten gerechnet ab Kauf bzw. Öffnen.
 */
import type { Zutat } from './types';

export const TAG_MS = 24 * 60 * 60 * 1000;

const NACH_KATEGORIE: Record<string, number> = {
  Gemüse: 5,
  Obst: 5,
  'Getreide & Beilagen': 180,
  Fleisch: 1,
  'Fisch & Meeresfrüchte': 1,
  'Milchprodukte & Käse': 5,
  Eier: 14,
  Hülsenfrüchte: 365,
  'Nüsse & Samen': 120,
  'Kräuter & Gewürze': 365,
  'Öle & Fette': 180,
  Süßes: 365,
  Getränke: 180,
  'Würzmittel & Backzutaten': 180,
};

const NACH_ZUTAT: Record<string, number> = {
  // Fleisch & Fisch: frisch am Kauftag bzw. am Tag danach verarbeiten oder einfrieren
  rinderhack: 0,
  gefluegelhack: 0,
  haehnchenbrust: 1,
  haehnchenschenkel: 1,
  putenbrust: 1,
  kochschinken: 2,
  gefluegelaufschnitt: 2,
  fischstaebchen: 90,
  // Gemüse, das länger hält
  kartoffel: 21,
  suesskartoffel: 14,
  karotte: 14,
  pastinake: 14,
  knollensellerie: 14,
  'rote-bete': 14,
  weisskohl: 14,
  rotkohl: 14,
  spitzkohl: 10,
  kohlrabi: 7,
  hokkaido: 60,
  zwiebel: 30,
  knoblauch: 30,
  ingwer: 21,
  // empfindlich
  eisbergsalat: 4,
  kopfsalat: 3,
  feldsalat: 2,
  rucola: 2,
  spinat: 2,
  champignon: 3,
  austernpilz: 2,
  // Obst
  apfel: 21,
  birne: 7,
  zitrone: 14,
  limette: 14,
  heidelbeere: 4,
  johannisbeere: 3,
  brombeere: 2,
  weintraube: 5,
  apfelmus: 5,
  // frische Kräuter
  basilikum: 4,
  petersilie: 5,
  dill: 4,
  schnittlauch: 4,
  koriander: 4,
  minze: 4,
  // Milchprodukte (frisch bzw. geöffnet)
  milch: 3,
  'milch-laktosefrei': 7,
  sahne: 3,
  joghurt: 7,
  'joghurt-laktosefrei': 7,
  skyr: 7,
  quark: 7,
  huettenkaese: 5,
  frischkaese: 7,
  mozzarella: 3,
  ricotta: 3,
  mascarpone: 4,
  butter: 30,
  butterkaese: 14,
  haferdrink: 30,
  reisdrink: 30,
  mandeldrink: 30,
  sojadrink: 30,
  // Brot
  weissbrot: 3,
  'dinkel-sauerteigbrot': 4,
  roggenbrot: 5,
  tofu: 5,
  marmelade: 30,
  ei: 14,
  eigelb: 1,
  // Ergänzungen Dezember 2026
  petersilienwurzel: 14,
  steckrube: 21,
  butternut: 60,
  romanasalat: 4,
  chicoree: 5,
  kaki: 5,
  physalis: 7,
  stachelbeere: 3,
  maronen: 7,
  'sahne-laktosefrei': 5,
  'brot-glutenfrei': 5,
  'blaetterteig-glutenfrei': 14,
  'pizzateig-glutenfrei': 10,
  'gnocchi-glutenfrei': 14,
  'quark-laktosefrei': 7,
  'skyr-laktosefrei': 7,
  'frischkaese-laktosefrei': 7,
  'huettenkaese-laktosefrei': 5,
  'saure-sahne-laktosefrei': 7,
  'mascarpone-laktosefrei': 4,
  'ricotta-laktosefrei': 3,
  ziegenfrischkaese: 5,
  salbei: 5,
  kerbel: 3,
  liebstoeckel: 4,
  zitronenmelisse: 4,
  // Zutaten der Nina-Rezepte
  kasseler: 5,
  mettwurst: 14,
  raclettekaese: 14,
  schmelzkaese: 30,
  'veganer-kaese': 14,
  hafersahne: 30,
  'protein-pudding': 14,
  'joghurt-griechisch': 7,
  eiweiss: 1,
  tempeh: 7,
  seidentofu: 5,
  sojajoghurt: 7,
  'vegane-wurst': 7,
  'vegane-frikadellen': 5,
  edamame: 90,
  vanilleeis: 90,
  gnocchi: 14,
  blaetterteig: 14,
  pizzateig: 10,
  'tortilla-weizen': 30,
  'tortilla-mais': 30,
  laugengebaeck: 2,
  fleischbruehe: 2,
  'tomate-getrocknet': 180,
  'steinpilze-getrocknet': 365,
  nori: 365,
  palmherzen: 365,
  jackfruit: 365,
  'aprikose-getrocknet': 180,
  'cranberry-getrocknet': 180,
  sauerkirsche: 365,
  granatapfel: 14,
  sprossen: 2,
  wirsing: 10,
  kresse: 3,
  zitronengras: 14,
  meerrettich: 21,
};

/** Gekochte Reste: nach spätestens 24 Stunden essen oder einfrieren. */
export const RESTE_TAGE = 1;
/** Ab so vielen Tagen im Tiefkühler kommt der Hinweis „bald aufbrauchen“. */
export const TIEFKUEHL_HINWEIS_TAGE = 90;

export function haltbarkeitTage(zutat: Pick<Zutat, 'id' | 'kategorie'> | undefined): number {
  if (!zutat) return 7;
  return NACH_ZUTAT[zutat.id] ?? NACH_KATEGORIE[zutat.kategorie] ?? 7;
}

function tagesbeginn(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Ganze Kalendertage von heute bis zum Datum (negativ = vorbei). */
export function tageBis(bisMs: number, jetzt = Date.now()): number {
  return Math.round((tagesbeginn(bisMs) - tagesbeginn(jetzt)) / TAG_MS);
}

export type FrischeStufe = 'ok' | 'bald' | 'heute' | 'abgelaufen';

export interface Frische {
  bis: number;
  tage: number;
  stufe: FrischeStufe;
}

/** Wann ein Eintrag „bald“ ist, hängt von der Gesamthaltbarkeit ab: Frisches 1 Tag vorher, Lagerware früher. */
function vorwarnTage(gesamt: number): number {
  if (gesamt <= 7) return 1;
  if (gesamt <= 30) return 3;
  return 14;
}

export function frische(hinzugefuegtAm: number, gesamtTage: number, eigenesBis?: number, jetzt = Date.now()): Frische {
  const bis = eigenesBis ?? hinzugefuegtAm + gesamtTage * TAG_MS;
  const tage = tageBis(bis, jetzt);
  const gesamt = eigenesBis ? Math.max(1, tageBis(eigenesBis, hinzugefuegtAm)) : gesamtTage;
  const stufe: FrischeStufe = tage < 0 ? 'abgelaufen' : tage === 0 ? 'heute' : tage <= vorwarnTage(gesamt) ? 'bald' : 'ok';
  return { bis, tage, stufe };
}

export function frischeText(f: Frische): string {
  if (f.stufe === 'abgelaufen') return f.tage === -1 ? 'seit gestern drüber – prüfen' : `seit ${-f.tage} Tagen drüber – prüfen`;
  if (f.stufe === 'heute') return 'heute verbrauchen';
  if (f.tage === 1) return 'bis morgen verbrauchen';
  return `noch ${f.tage} Tage`;
}

/** Lässt sich gut einfrieren (für den Knopf „Einfrieren“)? Salat, Gurke, Eier im Ganzen und Joghurt eher nicht. */
const NICHT_EINFRIEREN = new Set(['eisbergsalat', 'kopfsalat', 'feldsalat', 'rucola', 'gurke', 'ei', 'joghurt', 'joghurt-laktosefrei', 'mozzarella', 'radieschen']);
export function einfrierbar(id: string): boolean {
  return !NICHT_EINFRIEREN.has(id);
}
