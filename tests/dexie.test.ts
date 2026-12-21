import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  aufEinkaufsliste,
  db,
  einkaufAbschliessen,
  exportiere,
  importiere,
  istExport,
  packungenHinzufuegen,
  setzeMenge,
  speichereProfil,
  toggleFavorit,
  verbindungSichern,
  zumVorrat,
} from '../src/db/dexie';

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => Promise.all(db.tables.map((t) => t.clear())));
});

describe('Dexie-Speicher', () => {
  it('ergänzt das Profil, statt es zu überschreiben', async () => {
    await speichereProfil({ fodmapAn: true });
    await speichereProfil({ grundvorrat: ['reis'] });
    expect(await db.profil.get('ich')).toMatchObject({ fodmapAn: true, grundvorrat: ['reis'], abneigungen: [] });
  });

  it('übernimmt erledigte Einkäufe in den Vorrat und zählt Käufe', async () => {
    await aufEinkaufsliste(['reis', 'karotte']);
    await db.einkauf.update('reis', { erledigt: true });
    expect(await einkaufAbschliessen()).toBe(1);
    expect(await db.vorrat.get('reis')).toBeDefined();
    expect(await db.einkauf.get('reis')).toBeUndefined();
    expect(await db.einkauf.get('karotte')).toMatchObject({ erledigt: false });
    expect((await db.kaufHistorie.get('reis'))?.anzahl).toBe(1);
  });

  it('schaltet Favoriten um und exportiert sie', async () => {
    await toggleFavorit('porridge-heidelbeeren');
    expect((await exportiere()).favoriten).toEqual(['porridge-heidelbeeren']);
    await toggleFavorit('porridge-heidelbeeren');
    expect((await exportiere()).favoriten).toEqual([]);
  });
});

describe('Import', () => {
  it('überträgt einen Export auf ein leeres Gerät und überspringt Doppeltes', async () => {
    await speichereProfil({ fodmapAn: true, grundvorrat: ['reis'] });
    await db.feedback.add({ ziel: 'rezept', zielId: 'pfannkuchen', datum: 1, geschmack: 5 });
    await db.wuensche.add({ text: 'Curry ohne Tomate', datum: 2 });
    await db.vorrat.put({ zutatId: 'karotte', hinzugefuegtAm: 3 });
    const exp = await exportiere();
    expect(istExport(exp)).toBe(true);
    expect(istExport({ app: 'andere' })).toBe(false);

    await db.transaction('rw', db.tables, async () => Promise.all(db.tables.map((t) => t.clear())));
    expect(await importiere(exp)).toEqual({ feedback: 1, eigeneRezepte: 0, wuensche: 1, vorrat: 1 });
    expect(await db.profil.get('ich')).toMatchObject({ fodmapAn: true, grundvorrat: ['reis'] });
    expect(await db.vorrat.get('karotte')).toBeDefined();

    // zweiter Import derselben Datei legt nichts doppelt an
    expect((await importiere(exp)).feedback).toBe(0);
    expect(await db.feedback.count()).toBe(1);
    expect(await db.wuensche.count()).toBe(1);
  });
});

describe('Stabilität', () => {
  it('behält das eigene Haltbarkeitsdatum beim Ändern der Menge', async () => {
    await packungenHinzufuegen([{ zutatId: 'milch', mengeG: 500, haltbarBis: 1234 }]);
    await setzeMenge('milch', 300);
    expect(await db.vorrat.get('milch')).toMatchObject({ mengeG: 300, haltbarBis: 1234 });
    await setzeMenge('milch', undefined);
    expect(await db.vorrat.get('milch')).not.toHaveProperty('mengeG');
  });

  it('stellt eine getrennte Verbindung wieder her', async () => {
    await zumVorrat(['reis']);
    db.close();
    expect(await verbindungSichern()).toBe(true);
    expect(await verbindungSichern()).toBe(false);
    expect(await db.vorrat.get('reis')).toBeDefined();
  });

  it('übernimmt beim Import keine kaputten eigenen Rezepte', async () => {
    const e = await exportiere();
    const r = await importiere({ ...e, eigeneRezepte: [{ id: 'x', titel: 'halb' }, null] as never });
    expect(r.eigeneRezepte).toBe(0);
    expect(await db.eigeneRezepte.count()).toBe(0);
  });
});
