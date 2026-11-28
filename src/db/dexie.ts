import Dexie, { type EntityTable } from 'dexie';
import type { KaufEintrag } from '../domain/learning';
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
}

export interface VorratEintrag {
  zutatId: string;
  hinzugefuegtAm: number;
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

export async function zumVorrat(ids: string[]): Promise<void> {
  const jetzt = Date.now();
  await db.vorrat.bulkPut(ids.map((zutatId) => ({ zutatId, hinzugefuegtAm: jetzt })));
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
  };
}

export async function allesLoeschen(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
