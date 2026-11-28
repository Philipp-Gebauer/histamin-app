import Dexie, { type EntityTable } from 'dexie';
import type { Ausnahme } from '../domain/types';

export interface Profil {
  id: 'ich';
  fodmapAn: boolean;
  /** Vom Nutzer gewählte Basics, die zusätzlich zu Salz/Öl/Wasser/Zucker als vorhanden gelten. */
  grundvorrat: string[];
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

export class HistaminDB extends Dexie {
  profil!: EntityTable<Profil, 'id'>;
  vorrat!: EntityTable<VorratEintrag, 'zutatId'>;
  favoriten!: EntityTable<Favorit, 'rezeptId'>;
  ausnahmen!: EntityTable<AusnahmeEintrag, 'zutatId'>;

  constructor() {
    super('histamin-app');
    this.version(1).stores({
      profil: 'id',
      vorrat: 'zutatId',
      favoriten: 'rezeptId',
      ausnahmen: 'zutatId',
    });
  }
}

export const db = new HistaminDB();

export const STANDARD_PROFIL: Profil = { id: 'ich', fodmapAn: false, grundvorrat: [] };

export async function ladeProfil(): Promise<Profil> {
  return (await db.profil.get('ich')) ?? STANDARD_PROFIL;
}
