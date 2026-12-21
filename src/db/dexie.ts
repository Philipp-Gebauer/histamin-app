import Dexie, { type EntityTable } from 'dexie';
import type { KaufEintrag } from '../domain/learning';
import { zutatById } from '../data';
import { haltbarkeitTage, TAG_MS } from '../domain/frische';
import { neuDazu, ordnePackungen, packungSchluessel, setzeGesamt, verbrauche, type Packung } from '../domain/packungen';
import { datumSchluessel, type PlanEintrag } from '../domain/wochenplan';
import { istRezept, type PrivatesRezept } from '../domain/rezeptpaket';
import type { Nachfrage } from '../domain/nachfrage';
import type { Ausnahme, EigenesRezept, Feedback, Kriterien, Modus, Vertraeglichkeit } from '../domain/types';

export interface Profil {
  id: 'ich';
  name?: string;
  fodmapAn: boolean;
  /** Für wen die App rechnet; fehlt bei älteren Ständen, dann entscheidet ninaAn (modus.ts). */
  modus?: Modus;
  /** Letzte eigene Auswahl, gilt bei modus „eigen“ (modus.ts). */
  kriterien?: Partial<Kriterien>;
  /** Nina-Modus älterer App-Stände, wird mit modus mitgeführt. */
  ninaAn?: boolean;
  /** Vom Nutzer gewählte Basics, die zusätzlich zu Salz/Öl/Wasser/Zucker als vorhanden gelten. */
  grundvorrat: string[];
  /** Zutaten, die die Person nicht mag (Rezepte damit werden ausgeblendet). */
  abneigungen: string[];
  /** Hinweis „ersetzt keine ärztliche Beratung“ bestätigt. */
  hinweisGelesen?: boolean;
  /** Aussehen der App. */
  design?: 'klassisch' | 'frisch' | 'zeitlinie' | 'fruit';
  farbschema?: 'system' | 'hell' | 'dunkel';
  /** Letzte Datensicherung und wie lange die Erinnerung daran ruht. */
  gesichertAm?: number;
  sicherungSpaeterBis?: number;
  /** Nicht nach der Verträglichkeit gekochter Rezepte fragen. */
  nachfrageAus?: boolean;
  /** Personen für den Wochenvorschlag. */
  planPersonen?: number;
  /** Gruppen, die nicht auf der Restaurantkarte stehen sollen. */
  karteOhne?: string[];
}

/** Die Felder selbst beschreiben die Packung, die zuerst abläuft; ältere App-Stände kennen nur diese eine. */
export interface VorratEintrag extends Packung {
  zutatId: string;
  /** Weitere Packungen derselben Zutat mit eigener Haltbarkeit. */
  weitere?: Packung[];
}

/** Ein Rezept wurde gekocht (Knopf „Gekocht!“). */
export interface GekochtEintrag {
  id?: number;
  rezeptId: string;
  am: number;
  /** Frage „Wie ging es dir danach?“ ist erledigt. */
  nachgefragt?: boolean;
}

/** Gekochte Reste im Kühlschrank (nach 1 Tag essen oder einfrieren). */
export interface Rest {
  id?: number;
  rezeptId: string;
  portionen: number;
  erstelltAm: number;
}

/** Tiefkühler: Zutat oder eingefrorene Reste eines Rezepts. */
export interface TiefkuehlEintrag {
  id?: number;
  zutatId?: string;
  rezeptId?: string;
  mengeG?: number;
  portionen?: number;
  eingefrorenAm: number;
}

export interface Favorit {
  rezeptId: string;
}

export interface AusnahmeEintrag {
  zutatId: string;
  ausnahme: Ausnahme;
}

export interface EinkaufEintrag {
  zutatId: string;
  erledigt: boolean;
  hinzugefuegtAm: number;
  /** Zu kaufende Menge in Gramm; fehlt = egal/unbekannt. */
  mengeG?: number;
}

export interface Rezeptwunsch {
  id?: number;
  text: string;
  datum: number;
}

export class HistaminDB extends Dexie {
  profil!: EntityTable<Profil, 'id'>;
  vorrat!: EntityTable<VorratEintrag, 'zutatId'>;
  favoriten!: EntityTable<Favorit, 'rezeptId'>;
  ausnahmen!: EntityTable<AusnahmeEintrag, 'zutatId'>;
  feedback!: EntityTable<Feedback, 'id'>;
  einkauf!: EntityTable<EinkaufEintrag, 'zutatId'>;
  kaufHistorie!: EntityTable<KaufEintrag, 'zutatId'>;
  eigeneRezepte!: EntityTable<EigenesRezept, 'id'>;
  wuensche!: EntityTable<Rezeptwunsch, 'id'>;
  reste!: EntityTable<Rest, 'id'>;
  tiefkuehl!: EntityTable<TiefkuehlEintrag, 'id'>;
  plan!: EntityTable<PlanEintrag, 'id'>;
  privateRezepte!: EntityTable<PrivatesRezept, 'id'>;
  gekocht!: EntityTable<GekochtEintrag, 'id'>;

  constructor(name = 'histamin-app') {
    super(name);
    this.version(1).stores({
      profil: 'id',
      vorrat: 'zutatId',
      favoriten: 'rezeptId',
      ausnahmen: 'zutatId',
    });
    this.version(2).stores({
      feedback: '++id, [ziel+zielId], datum',
      einkauf: 'zutatId',
      kaufHistorie: 'zutatId',
      eigeneRezepte: 'id',
      wuensche: '++id',
    });
    this.version(3).stores({
      reste: '++id, erstelltAm',
      tiefkuehl: '++id, eingefrorenAm',
      plan: '++id, datum, rezeptId',
    });
    this.version(4).stores({ privateRezepte: 'id, paket' });
    this.version(5).stores({ gekocht: '++id, rezeptId' });
  }
}

export const db = new HistaminDB();

/** Prüft die Verbindung zum Speicher und baut sie neu auf (das iPhone trennt sie manchmal, wenn die App im Hintergrund lag). */
export async function verbindungSichern(): Promise<boolean> {
  try {
    await db.profil.get('ich');
    return false;
  } catch {
    db.close();
    await db.open();
    return true;
  }
}

export const STANDARD_PROFIL: Profil = { id: 'ich', fodmapAn: false, grundvorrat: [], abneigungen: [] };

export async function speichereProfil(teil: Partial<Omit<Profil, 'id'>>): Promise<void> {
  await db.transaction('rw', db.profil, async () => {
    const aktuell = (await db.profil.get('ich')) ?? STANDARD_PROFIL;
    await db.profil.put({ ...STANDARD_PROFIL, ...aktuell, ...teil, id: 'ich' });
  });
}

const richtwert = (zutatId: string) => haltbarkeitTage(zutatById.get(zutatId));

/** Alle Packungen eines Eintrags, was zuerst abläuft zuerst. */
export function packungenVon(e: VorratEintrag | undefined): Packung[] {
  if (!e) return [];
  return ordnePackungen([e, ...(Array.isArray(e.weitere) ? e.weitere : [])], richtwert(e.zutatId));
}

/** Speichert die Packungen einer Zutat; ohne Packung verschwindet sie aus dem Vorrat. */
async function speicherePackungen(zutatId: string, liste: Packung[]): Promise<void> {
  const [erste, ...weitere] = ordnePackungen(liste, richtwert(zutatId));
  if (!erste) await db.vorrat.delete(zutatId);
  else await db.vorrat.put({ zutatId, ...erste, ...(weitere.length > 0 && { weitere }) });
}

async function aenderePackungen(zutatId: string, f: (liste: Packung[]) => Packung[]): Promise<void> {
  await db.transaction('rw', db.vorrat, async () => {
    const da = await db.vorrat.get(zutatId);
    if (da) await speicherePackungen(zutatId, f(packungenVon(da)));
  });
}

/** Neu Gekauftes in den Vorrat legen. Was schon da ist, behält sein eigenes Haltbarkeitsdatum. */
export async function packungenHinzufuegen(neu: { zutatId: string; mengeG?: number; haltbarBis?: number }[]): Promise<void> {
  const jetzt = Date.now();
  await db.transaction('rw', db.vorrat, async () => {
    for (const { zutatId, mengeG, haltbarBis } of neu) {
      const da = packungenVon(await db.vorrat.get(zutatId));
      await speicherePackungen(zutatId, neuDazu(da, { hinzugefuegtAm: jetzt, mengeG, haltbarBis }, richtwert(zutatId)));
    }
  });
}

export async function zumVorrat(ids: string[], mengen: Record<string, number | undefined> = {}): Promise<void> {
  await packungenHinzufuegen(ids.map((zutatId) => ({ zutatId, mengeG: mengen[zutatId] })));
}

/** Setzt die Gesamtmenge (undefined = unbekannt). Weniger geht von der ältesten Packung ab, mehr kommt zur neuesten. */
export async function setzeMenge(zutatId: string, mengeG: number | undefined): Promise<void> {
  await aenderePackungen(zutatId, (l) => setzeGesamt(l, mengeG));
}

/** Menge und Datum einer einzelnen Packung ändern. */
export async function aenderePackung(zutatId: string, schluessel: string, neu: { mengeG?: number; haltbarBis?: number }): Promise<void> {
  await aenderePackungen(zutatId, (l) =>
    l.map((p) => (packungSchluessel(p) === schluessel ? { hinzugefuegtAm: p.hinzugefuegtAm, ...neu } : p)),
  );
}

export async function entfernePackung(zutatId: string, schluessel: string): Promise<void> {
  await aenderePackungen(zutatId, (l) => l.filter((p) => packungSchluessel(p) !== schluessel));
}

/** Nach dem Kochen: Mengen abziehen (älteste Packung zuerst), Aufgebrauchtes entfernen. */
export async function vorratAbziehen(posten: { id: string; g: number; aufgebraucht: boolean }[]): Promise<number> {
  return db.transaction('rw', db.vorrat, async () => {
    let geaendert = 0;
    for (const p of posten) {
      const da = packungenVon(await db.vorrat.get(p.id));
      const neu = verbrauche(da, p.g, p.aufgebraucht);
      if (JSON.stringify(neu) === JSON.stringify(da)) continue;
      geaendert++;
      await speicherePackungen(p.id, neu);
    }
    return geaendert;
  });
}

/** Setzt Zutaten auf die Liste. Mit Menge: zu einer offenen Menge addieren (z. B. aus Wochenplan und Rezept). */
export async function aufEinkaufsliste(ids: string[], mengen: Record<string, number | undefined> = {}): Promise<void> {
  const jetzt = Date.now();
  await db.transaction('rw', db.einkauf, async () => {
    for (const zutatId of ids) {
      const da = await db.einkauf.get(zutatId);
      const neu = mengen[zutatId] !== undefined ? Math.round(mengen[zutatId]!) : undefined;
      if (!da || da.erledigt) {
        await db.einkauf.put({ zutatId, erledigt: false, hinzugefuegtAm: jetzt, ...(neu !== undefined && { mengeG: neu }) });
      } else if (neu !== undefined) {
        await db.einkauf.put({ ...da, mengeG: (da.mengeG ?? 0) + neu });
      }
    }
  });
}

export async function setzeEinkaufMenge(zutatId: string, mengeG: number | undefined): Promise<void> {
  const da = await db.einkauf.get(zutatId);
  if (!da) return;
  const eintrag: EinkaufEintrag = { zutatId, erledigt: da.erledigt, hinzugefuegtAm: da.hinzugefuegtAm };
  if (mengeG !== undefined && mengeG > 0) eintrag.mengeG = Math.round(mengeG);
  await db.einkauf.put(eintrag);
}

/** Eine Packung aus dem Vorrat in den Tiefkühler. */
export async function einfrieren(zutatId: string, schluessel: string): Promise<void> {
  await db.transaction('rw', db.vorrat, db.tiefkuehl, async () => {
    const p = packungenVon(await db.vorrat.get(zutatId)).find((x) => packungSchluessel(x) === schluessel);
    if (!p) return;
    await db.tiefkuehl.add({ zutatId, eingefrorenAm: Date.now(), ...(p.mengeG !== undefined && { mengeG: p.mengeG }) });
    await entfernePackung(zutatId, schluessel);
  });
}

export async function resteSpeichern(rezeptId: string, portionen: number, gleichEinfrieren: boolean): Promise<void> {
  if (portionen <= 0) return;
  if (gleichEinfrieren) await db.tiefkuehl.add({ rezeptId, portionen, eingefrorenAm: Date.now() });
  else await db.reste.add({ rezeptId, portionen, erstelltAm: Date.now() });
}

export async function resteEinfrieren(restId: number): Promise<void> {
  await db.transaction('rw', db.reste, db.tiefkuehl, async () => {
    const r = await db.reste.get(restId);
    if (!r) return;
    await db.tiefkuehl.add({ rezeptId: r.rezeptId, portionen: r.portionen, eingefrorenAm: Date.now() });
    await db.reste.delete(restId);
  });
}

/** Auftauen: Zutaten zurück in den Vorrat (nur noch 1 Tag haltbar), Reste zurück in den Kühlschrank. */
export async function auftauen(id: number): Promise<void> {
  await db.transaction('rw', db.tiefkuehl, db.vorrat, db.reste, async () => {
    const t = await db.tiefkuehl.get(id);
    if (!t) return;
    const jetzt = Date.now();
    if (t.zutatId) {
      await packungenHinzufuegen([{ zutatId: t.zutatId, mengeG: t.mengeG, haltbarBis: jetzt + TAG_MS }]);
    } else if (t.rezeptId) {
      await db.reste.add({ rezeptId: t.rezeptId, portionen: t.portionen ?? 1, erstelltAm: jetzt });
    }
    await db.tiefkuehl.delete(id);
  });
}

export async function planHinzufuegen(rezeptId: string, datum: string, portionen: number): Promise<void> {
  await db.plan.add({ rezeptId, datum, portionen });
}

export async function planVorschlagSpeichern(eintraege: PlanEintrag[]): Promise<void> {
  await db.plan.bulkAdd(eintraege);
}

const offenerVorschlag = (p: PlanEintrag) => !!p.vorschlag && !p.gekocht;

/** Entfernt nur Vorgeschlagenes; von Hand Geplantes und Gekochtes bleibt. */
export async function planVorschlagVerwerfen(): Promise<void> {
  await db.plan.filter(offenerVorschlag).delete();
}

export async function planVorschlagUebernehmen(): Promise<void> {
  await db.plan.filter((p) => !!p.vorschlag).modify((p) => {
    delete p.vorschlag;
  });
}

/** Einen vorgeschlagenen Tag gegen ein anderes Rezept tauschen. */
export async function planTauschen(id: number, rezeptId: string): Promise<void> {
  await db.plan.update(id, { rezeptId });
}

/** Nach „Gekocht!“: merken (für Abwechslung bei den Vorschlägen) und den frühesten offenen Planeintrag bis heute abhaken. */
export async function alsGekochtMerken(rezeptId: string): Promise<void> {
  await db.gekocht.add({ rezeptId, am: Date.now() });
  const heute = datumSchluessel(new Date());
  const offen = (await db.plan.where('rezeptId').equals(rezeptId).toArray())
    .filter((p) => !p.gekocht && p.datum <= heute)
    .sort((a, b) => a.datum.localeCompare(b.datum))[0];
  if (offen?.id !== undefined) await db.plan.update(offen.id, { gekocht: true });
}

/** Antwort auf „Wie ging es dir danach?“; null = nicht gegessen oder unklar. */
export async function nachfrageBeantworten(n: Nachfrage, wert: Vertraeglichkeit | null): Promise<void> {
  await db.transaction('rw', db.feedback, db.gekocht, async () => {
    await db.gekocht.update(n.gekochtId, { nachgefragt: true });
    if (!wert) return;
    // Ergänzen statt doppelt zählen; neu mit der Zeit der Mahlzeit, damit sie als ein Kochtag gilt
    const ergaenzt = n.feedbackId !== undefined && (await db.feedback.update(n.feedbackId, { vertraeglichkeit: wert }));
    if (!ergaenzt) await db.feedback.add({ ziel: 'rezept', zielId: n.rezeptId, datum: n.am, vertraeglichkeit: wert });
  });
}

/** Erledigte Einkäufe in den Vorrat übernehmen und den Kaufzähler erhöhen. */
export async function einkaufAbschliessen(): Promise<number> {
  return db.transaction('rw', [db.einkauf, db.vorrat, db.kaufHistorie], async () => {
    const erledigt = await db.einkauf.filter((e) => e.erledigt).toArray();
    const jetzt = Date.now();
    for (const e of erledigt) {
      await packungenHinzufuegen([{ zutatId: e.zutatId, mengeG: e.mengeG }]);
      const h = await db.kaufHistorie.get(e.zutatId);
      await db.kaufHistorie.put({ zutatId: e.zutatId, anzahl: (h?.anzahl ?? 0) + 1, zuletzt: jetzt });
    }
    await db.einkauf.bulkDelete(erledigt.map((e) => e.zutatId));
    return erledigt.length;
  });
}

export async function setzeAusnahme(zutatId: string, ausnahme: Ausnahme | null): Promise<void> {
  if (ausnahme) await db.ausnahmen.put({ zutatId, ausnahme });
  else await db.ausnahmen.delete(zutatId);
}

export async function toggleFavorit(rezeptId: string): Promise<void> {
  if (await db.favoriten.get(rezeptId)) await db.favoriten.delete(rezeptId);
  else await db.favoriten.put({ rezeptId });
}

/** Speichert eine private Rezeptdatei; ein früherer Stand derselben Datei wird ersetzt. */
export async function speichereRezeptpaket(paket: string, rezepte: PrivatesRezept[]): Promise<void> {
  await db.transaction('rw', db.privateRezepte, async () => {
    await db.privateRezepte.where('paket').equals(paket).delete();
    await db.privateRezepte.bulkPut(rezepte);
  });
}

export interface ExportDaten {
  app: 'histamin-app';
  version: 1;
  exportiertAm: string;
  profil: Profil;
  ausnahmen: AusnahmeEintrag[];
  favoriten: string[];
  feedback: Feedback[];
  eigeneRezepte: EigenesRezept[];
  wuensche: Rezeptwunsch[];
  kaufHistorie: KaufEintrag[];
  /** Ab App-Stand mit Import enthalten; ältere Exporte haben diese Felder nicht. */
  vorrat?: VorratEintrag[];
  einkauf?: EinkaufEintrag[];
  reste?: Rest[];
  tiefkuehl?: TiefkuehlEintrag[];
  plan?: PlanEintrag[];
  privateRezepte?: PrivatesRezept[];
  gekocht?: GekochtEintrag[];
}

export async function exportiere(): Promise<ExportDaten> {
  return {
    app: 'histamin-app',
    version: 1,
    exportiertAm: new Date().toISOString(),
    profil: (await db.profil.get('ich')) ?? STANDARD_PROFIL,
    ausnahmen: await db.ausnahmen.toArray(),
    favoriten: (await db.favoriten.toArray()).map((f) => f.rezeptId),
    feedback: await db.feedback.toArray(),
    eigeneRezepte: await db.eigeneRezepte.toArray(),
    wuensche: await db.wuensche.toArray(),
    kaufHistorie: await db.kaufHistorie.toArray(),
    vorrat: await db.vorrat.toArray(),
    einkauf: await db.einkauf.toArray(),
    reste: await db.reste.toArray(),
    tiefkuehl: await db.tiefkuehl.toArray(),
    plan: await db.plan.toArray(),
    privateRezepte: await db.privateRezepte.toArray(),
    gekocht: await db.gekocht.toArray(),
  };
}

export interface ImportErgebnis {
  feedback: number;
  eigeneRezepte: number;
  wuensche: number;
  vorrat: number;
}

/** Entfernt die automatisch vergebene ID, damit beim Import eine neue vergeben wird. */
function ohneId<T extends { id?: number }>(x: T): T {
  const kopie = { ...x };
  delete kopie.id;
  return kopie;
}

/** Prüft, ob eine eingelesene Datei ein Export dieser App ist. */
export function istExport(x: unknown): x is ExportDaten {
  if (!x || typeof x !== 'object') return false;
  const d = x as Partial<ExportDaten>;
  return d.app === 'histamin-app' && d.version === 1 && Array.isArray(d.feedback) && typeof d.profil === 'object';
}

/**
 * Führt einen Export mit den vorhandenen Daten zusammen (z. B. nach Handywechsel).
 * Doppelte Bewertungen und Wünsche werden übersprungen, das Profil wird übernommen.
 */
export async function importiere(d: ExportDaten): Promise<ImportErgebnis> {
  return db.transaction('rw', db.tables, async () => {
    // Die Datei selbst ist eine Sicherung
    const gesichertAm = Date.parse(d.exportiertAm) || undefined;
    await db.profil.put({ ...STANDARD_PROFIL, ...d.profil, ...(gesichertAm && { gesichertAm }), id: 'ich' });
    await db.ausnahmen.bulkPut(d.ausnahmen ?? []);
    await db.favoriten.bulkPut((d.favoriten ?? []).map((rezeptId) => ({ rezeptId })));
    const eigene = (d.eigeneRezepte ?? []).filter(istRezept);
    await db.eigeneRezepte.bulkPut(eigene);
    await db.privateRezepte.bulkPut((d.privateRezepte ?? []).filter(istRezept));
    await db.vorrat.bulkPut(d.vorrat ?? []);
    await db.einkauf.bulkPut(d.einkauf ?? []);
    // Reste, Tiefkühler und Plan: auf dem neuen Gerät übernehmen, wenn dort noch leer
    if ((await db.reste.count()) === 0) await db.reste.bulkAdd((d.reste ?? []).map(ohneId));
    if ((await db.tiefkuehl.count()) === 0) await db.tiefkuehl.bulkAdd((d.tiefkuehl ?? []).map(ohneId));
    if ((await db.gekocht.count()) === 0) await db.gekocht.bulkAdd((d.gekocht ?? []).map(ohneId));
    if ((await db.plan.count()) === 0) await db.plan.bulkAdd((d.plan ?? []).map(ohneId));

    const fbSchluessel = (f: Feedback) => `${f.ziel}|${f.zielId}|${f.datum}`;
    const vorhandenFb = new Set((await db.feedback.toArray()).map(fbSchluessel));
    const neueFb = (d.feedback ?? []).filter((f) => !vorhandenFb.has(fbSchluessel(f))).map(ohneId);
    await db.feedback.bulkAdd(neueFb);

    const wSchluessel = (w: Rezeptwunsch) => `${w.datum}|${w.text}`;
    const vorhandenW = new Set((await db.wuensche.toArray()).map(wSchluessel));
    const neueW = (d.wuensche ?? []).filter((w) => !vorhandenW.has(wSchluessel(w))).map(ohneId);
    await db.wuensche.bulkAdd(neueW);

    for (const k of d.kaufHistorie ?? []) {
      const da = await db.kaufHistorie.get(k.zutatId);
      await db.kaufHistorie.put(
        da ? { zutatId: k.zutatId, anzahl: Math.max(da.anzahl, k.anzahl), zuletzt: Math.max(da.zuletzt, k.zuletzt) } : k,
      );
    }
    return {
      feedback: neueFb.length,
      eigeneRezepte: eigene.length,
      wuensche: neueW.length,
      vorrat: d.vorrat?.length ?? 0,
    };
  });
}

export async function allesLoeschen(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
