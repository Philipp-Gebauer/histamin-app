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
  planHinzufuegen,
  planVorschlagSpeichern,
  planVorschlagUebernehmen,
  planVorschlagVerwerfen,
  setzeMenge,
  speichereProfil,
  toggleFavorit,
  verbindungSichern,
  zumVorrat, nachfrageBeantworten } from '../src/db/dexie';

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

describe('nachfrageBeantworten', () => {
  it('ergänzt eine vorhandene Bewertung, sonst legt es eine zum Zeitpunkt der Mahlzeit an', async () => {
    await db.feedback.clear();
    await db.gekocht.clear();
    const am = Date.now() - 5 * 3600000;
    const g1 = (await db.gekocht.add({ rezeptId: 'a', am })) as number;
    const g2 = (await db.gekocht.add({ rezeptId: 'b', am })) as number;
    const f = (await db.feedback.add({ ziel: 'rezept', zielId: 'a', datum: am + 1000, geschmack: 5 })) as number;
    await nachfrageBeantworten({ gekochtId: g1, rezeptId: 'a', am, feedbackId: f }, 'gut');
    await nachfrageBeantworten({ gekochtId: g2, rezeptId: 'b', am }, 'schlecht');
    const alle = await db.feedback.toArray();
    expect(alle).toHaveLength(2);
    expect(alle[0]).toMatchObject({ geschmack: 5, vertraeglichkeit: 'gut' });
    expect(alle[1]).toMatchObject({ zielId: 'b', datum: am, vertraeglichkeit: 'schlecht' });
    expect((await db.gekocht.toArray()).every((g) => g.nachgefragt)).toBe(true);
  });
  it('legt bei „nicht gegessen“ keine Bewertung an', async () => {
    await db.feedback.clear();
    const id = (await db.gekocht.add({ rezeptId: 'c', am: 1 })) as number;
    await nachfrageBeantworten({ gekochtId: id, rezeptId: 'c', am: 1 }, null);
    expect(await db.feedback.count()).toBe(0);
    expect((await db.gekocht.get(id))?.nachgefragt).toBe(true);
  });
});

describe('Wochenvorschlag im Plan', () => {
  it('verwerfen und tauschen lassen von Hand Geplantes und Gekochtes stehen', async () => {
    await planHinzufuegen('hand', '2026-12-21', 2);
    await planVorschlagSpeichern([
      { rezeptId: 'v1', datum: '2026-12-22', portionen: 2, vorschlag: true },
      { rezeptId: 'v2', datum: '2026-12-23', portionen: 2, vorschlag: true },
    ]);
    const v1 = (await db.plan.where('rezeptId').equals('v1').first())!;
    await db.plan.update(v1.id!, { gekocht: true });
    await planVorschlagVerwerfen();
    expect((await db.plan.toArray()).map((p) => p.rezeptId)).toEqual(['hand', 'v1']);
  });
  it('übernehmen macht aus dem Vorschlag normale Einträge', async () => {
    await planVorschlagSpeichern([{ rezeptId: 'v1', datum: '2026-12-22', portionen: 2, vorschlag: true }]);
    await planVorschlagUebernehmen();
    await planVorschlagVerwerfen();
    const p = await db.plan.toArray();
    expect(p).toHaveLength(1);
    expect(p[0].vorschlag).toBeUndefined();
  });
});
