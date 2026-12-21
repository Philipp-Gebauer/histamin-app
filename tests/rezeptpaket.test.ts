import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, exportiere, importiere, istExport, speichereProfil, speichereRezeptpaket } from '../src/db/dexie';
import { istRezeptpaket, lesePaket, type Rezeptpaket } from '../src/domain/rezeptpaket';
import type { Rezept } from '../src/domain/types';

const rezept = (id: string, teil: Partial<Rezept> = {}): Rezept => ({
  id,
  titel: id,
  portionen: 2,
  minuten: 20,
  mahlzeit: 'abend',
  zutaten: [{ id: 'reis', mengeG: 150 }],
  schritte: ['Kochen.'],
  tags: ['vegan'],
  ...teil,
});
const paket = (rezepte: unknown[]): Rezeptpaket => ({ app: 'histamin-app', art: 'rezepte', version: 1, paket: 'buch', rezepte: rezepte as Rezept[] });
const lese = (rezepte: unknown[]) => lesePaket(paket(rezepte), (id) => id === 'reis', (id) => id === 'eingebaut');

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => Promise.all(db.tables.map((t) => t.clear())));
});

describe('Rezeptpaket', () => {
  it('unterscheidet Rezeptdatei und Datensicherung', async () => {
    const sicherung = await exportiere();
    expect([istRezeptpaket(paket([])), istExport(paket([]))]).toEqual([true, false]);
    expect([istRezeptpaket(sicherung), istExport(sicherung)]).toEqual([false, true]);
    for (const x of [null, 1, [], {}]) expect(istRezeptpaket(x)).toBe(false);
  });

  it('zeigt nur als histaminarm markierte Rezepte auch ohne Nina-Modus', () => {
    const { rezepte } = lese([rezept('buch1'), rezept('buch2', { histaminarm: true, varianteVon: 'buch1' })]);
    expect(rezepte.map((r) => r.nina)).toEqual([true, undefined]);
    expect(rezepte[1].varianteVon).toBe('buch1');
  });

  it('lässt Eingebautes, Unbekanntes und Kaputtes aus', () => {
    const r = lese([
      rezept('gut'),
      rezept('eingebaut'),
      rezept('fremd', { zutaten: [{ id: 'mondstaub', mengeG: 1 }] }),
      rezept('leer', { portionen: 0 }),
      { id: 'kaputt' },
      null,
    ]);
    expect(r.rezepte.map((x) => x.id)).toEqual(['gut']);
    expect(r.rezepte[0]).toMatchObject({ nina: true, paket: 'buch' });
    expect(r.ausgelassen).toBe(5);
  });

  it('ersetzt einen früheren Stand und lässt das Profil in Ruhe', async () => {
    await speichereProfil({ fodmapAn: true });
    await speichereRezeptpaket('buch', lese([rezept('a'), rezept('b')]).rezepte);
    await speichereRezeptpaket('buch', lese([rezept('b'), rezept('c')]).rezepte);
    expect((await db.privateRezepte.toArray()).map((r) => r.id)).toEqual(['b', 'c']);
    expect(await db.profil.get('ich')).toMatchObject({ fodmapAn: true });
  });

  it('zieht mit der Datensicherung auf ein neues Handy um', async () => {
    await speichereRezeptpaket('buch', lese([rezept('a')]).rezepte);
    const sicherung = await exportiere();
    await db.privateRezepte.clear();
    await importiere(sicherung);
    expect(await db.privateRezepte.count()).toBe(1);
  });
});
