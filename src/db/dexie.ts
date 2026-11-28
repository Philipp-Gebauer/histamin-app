import Dexie, { type EntityTable } from 'dexie';
import type { KaufEintrag } from '../domain/learning';
import { nachVerbrauch } from '../domain/mengen';
import type { Ausnahme, EigenesRezept, Feedback } from '../domain/types';

export interface Profil {
  id: 'ich';
  name?: string;
  fodmapAn: boolean;
  /** Vom Nutzer gewählte Basics, die zusätzlich zu Salz/Öl/Wasser/Zucker als vorhanden gelten. */
  grundvorrat: string[];
  /** Zutaten, die die Person nicht mag (Rezepte damit werden ausgeblendet). */
  abneigungen: string[];
  /** Hinweis „ersetzt keine ärztliche Beratung“ bestätigt. */
  hinweisGelesen?: boolean;
  /** Aussehen der App. */
  design?: 'klassisch' | 'frisch';
  farbschema?: 'system' | 'hell' | 'dunkel';
}

export interface VorratEintrag {
  zutatId: string;
  hinzugefuegtAm: number;
  /** Menge in Gramm (Flüssigkeit ≈ ml); fehlt = Menge unbekannt. */
  mengeG?: number;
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
  }
}

export const db = new HistaminDB();

export const STANDARD_PROFIL: Profil = { id: 'ich', fodmapAn: false, grundvorrat: [], abneigungen: [] };

export async function speichereProfil(teil: Partial<Omit<Profil, 'id'>>): Promise<void> {
  await db.transaction('rw', db.profil, async () => {
    const aktuell = (await db.profil.get('ich')) ?? STANDARD_PROFIL;
    await db.profil.put({ ...STANDARD_PROFIL, ...aktuell, ...teil, id: 'ich' });
  });
}

/** Fügt Zutaten hinzu. Mit Menge wird sie zu einer vorhandenen Menge addiert, ohne Menge bleibt eine bekannte Menge stehen. */
export async function zumVorrat(ids: string[], mengen: Record<string, number | undefined> = {}): Promise<void> {
  const jetzt = Date.now();
  await db.transaction('rw', db.vorrat, async () => {
    for (const zutatId of ids) {
      const da = await db.vorrat.get(zutatId);
      const neu = mengen[zutatId];
      const mengeG = neu === undefined ? da?.mengeG : (da?.mengeG ?? 0) + neu;
      await db.vorrat.put({ zutatId, hinzugefuegtAm: jetzt, ...(mengeG !== undefined && { mengeG }) });
    }
  });
}

/** Setzt die Menge direkt (undefined = unbekannt). */
export async function setzeMenge(zutatId: string, mengeG: number | undefined): Promise<void> {
  const da = await db.vorrat.get(zutatId);
  if (!da) return;
  const eintrag: VorratEintrag = { zutatId, hinzugefuegtAm: da.hinzugefuegtAm };
  if (mengeG !== undefined && mengeG > 0) eintrag.mengeG = Math.round(mengeG);
  await db.vorrat.put(eintrag);
}

/** Nach dem Kochen: Mengen abziehen, Aufgebrauchtes entfernen. */
export async function vorratAbziehen(posten: { id: string; g: number; aufgebraucht: boolean }[]): Promise<number> {
  return db.transaction('rw', db.vorrat, async () => {
    let geaendert = 0;
    for (const p of posten) {
      const da = await db.vorrat.get(p.id);
      if (!da) continue;
      const neu = nachVerbrauch(da.mengeG, p.g, p.aufgebraucht);
      if (neu === 'unveraendert') continue;
      geaendert++;
      if (neu === undefined) await db.vorrat.delete(p.id);
      else await db.vorrat.put({ ...da, mengeG: Math.round(neu) });
    }
    return geaendert;
  });
}

export async function aufEinkaufsliste(ids: string[]): Promise<void> {
  const jetzt = Date.now();
  await db.transaction('rw', db.einkauf, async () => {
    for (const zutatId of ids) {
      const da = await db.einkauf.get(zutatId);
      if (!da || da.erledigt) await db.einkauf.put({ zutatId, erledigt: false, hinzugefuegtAm: jetzt });
    }
  });
}

/** Erledigte Einkäufe in den Vorrat übernehmen und den Kaufzähler erhöhen. */
export async function einkaufAbschliessen(): Promise<number> {
  return db.transaction('rw', [db.einkauf, db.vorrat, db.kaufHistorie], async () => {
    const erledigt = await db.einkauf.filter((e) => e.erledigt).toArray();
    const jetzt = Date.now();
    for (const e of erledigt) {
      // Gekaufte Menge ist unbekannt: Menge zurücksetzen, damit nichts Falsches dasteht
      await db.vorrat.put({ zutatId: e.zutatId, hinzugefuegtAm: jetzt });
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
    await db.profil.put({ ...STANDARD_PROFIL, ...d.profil, id: 'ich' });
    await db.ausnahmen.bulkPut(d.ausnahmen ?? []);
    await db.favoriten.bulkPut((d.favoriten ?? []).map((rezeptId) => ({ rezeptId })));
    await db.eigeneRezepte.bulkPut(d.eigeneRezepte ?? []);
    await db.vorrat.bulkPut(d.vorrat ?? []);
    await db.einkauf.bulkPut(d.einkauf ?? []);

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
      eigeneRezepte: d.eigeneRezepte?.length ?? 0,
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
