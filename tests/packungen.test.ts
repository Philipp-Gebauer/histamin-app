import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { aenderePackung, alsGekochtMerken, auftauen, aufEinkaufsliste, db, einfrieren, einkaufAbschliessen, entfernePackung, exportiere, importiere, packungenHinzufuegen, packungenVon, setzeMenge, vorratAbziehen, zumVorrat } from '../src/db/dexie';
import { gesamtMenge, haeltBis, neuDazu, packungSchluessel, setzeGesamt, verbrauche, type Packung } from '../src/domain/packungen';
import { empfehlungswert, kochverlauf, PAUSE_TAGE } from '../src/domain/vielfalt';

const TAG = 86400000;
const am = (m: number, t: number, j = 2026) => new Date(j, m - 1, t, 12).getTime();
const alt: Packung = { hinzugefuegtAm: am(12, 10), mengeG: 300, haltbarBis: am(12, 24) };
const neu: Packung = { hinzugefuegtAm: am(12, 23), mengeG: 600, haltbarBis: am(1, 7, 2027) };

describe('Packungen mit eigener Haltbarkeit', () => {
  it('5 alte und 10 neue Eier behalten ihr eigenes Datum', () => {
    const l = neuDazu([alt], neu, 14);
    expect(l.map((p) => [p.mengeG, haeltBis(p, 14)])).toEqual([[300, am(12, 24)], [600, am(1, 7, 2027)]]);
    expect(gesamtMenge(l)).toBe(900);
  });
  it('verbraucht zuerst die ältere Packung', () => {
    expect(verbrauche([alt, neu], 120)).toEqual([{ ...alt, mengeG: 180 }, neu]);
    expect(verbrauche([alt, neu], 420)).toEqual([{ ...neu, mengeG: 480 }]);
    expect(verbrauche([alt, neu], 2000)).toEqual([]);
    expect(verbrauche([alt, neu], 0)).toEqual([alt, neu]);
  });
  it('rechnet bei unbekannter Menge nicht weiter', () => {
    const offen = { hinzugefuegtAm: 1, haltbarBis: am(12, 30) };
    expect(gesamtMenge([alt, offen])).toBeUndefined();
    expect(verbrauche([alt, offen, neu], 420)).toEqual([offen, neu]);
    expect(verbrauche([alt, offen, neu], 420, true)).toEqual([neu]);
    expect(verbrauche([offen, neu], 60, true)).toEqual([neu]);
    expect(verbrauche([alt], 60, true)).toEqual([]);
  });
  it('fasst denselben Ablauftag zusammen und ersetzt nur Abgelaufenes ohne Menge', () => {
    expect(neuDazu([alt], { ...alt, hinzugefuegtAm: am(12, 11) }, 14)).toEqual([{ ...alt, mengeG: 600 }]);
    const ohneMenge = { hinzugefuegtAm: am(12, 1), haltbarBis: am(12, 5) };
    expect(neuDazu([ohneMenge], neu, 14)).toEqual([neu]);
    expect(neuDazu([{ ...ohneMenge, mengeG: 60 }], neu, 14)).toHaveLength(2);
  });
  it('− nimmt vom Ältesten, + kommt zum Neuesten', () => {
    expect(setzeGesamt([alt, neu], 840)).toEqual([{ ...alt, mengeG: 240 }, neu]);
    expect(setzeGesamt([alt, neu], 960)).toEqual([alt, { ...neu, mengeG: 660 }]);
    expect(setzeGesamt([alt], undefined)).toEqual([{ hinzugefuegtAm: alt.hinzugefuegtAm, haltbarBis: alt.haltbarBis }]);
    expect(setzeGesamt([], 5)).toEqual([]);
  });
});

describe('Packungen im Speicher', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.tables, async () => Promise.all(db.tables.map((t) => t.clear())));
  });
  const eier = async () => packungenVon(await db.vorrat.get('ei'));
  const inTagen = (n: number) => Date.now() + n * TAG;

  it('liest Einträge älterer App-Stände und überträgt alles beim Export', async () => {
    await db.vorrat.put({ zutatId: 'ei', hinzugefuegtAm: Date.now(), mengeG: 300, haltbarBis: inTagen(1) });
    await packungenHinzufuegen([{ zutatId: 'ei', mengeG: 600, haltbarBis: inTagen(15) }]);
    await alsGekochtMerken('pfannkuchen');
    const vorher = await eier();
    expect(vorher.map((p) => p.mengeG)).toEqual([300, 600]);
    const e = JSON.parse(JSON.stringify(await exportiere()));
    await db.vorrat.clear();
    await db.gekocht.clear();
    await importiere(e);
    expect(await eier()).toEqual(vorher);
    expect(await db.gekocht.count()).toBe(1);
  });
  it('Einkaufsliste, Kochen, Ändern und Entfernen treffen die richtige Packung', async () => {
    await packungenHinzufuegen([{ zutatId: 'ei', mengeG: 300, haltbarBis: inTagen(1) }]);
    await aufEinkaufsliste(['ei'], { ei: 600 });
    await db.einkauf.update('ei', { erledigt: true });
    await einkaufAbschliessen();
    expect(await vorratAbziehen([{ id: 'ei', g: 120, aufgebraucht: false }])).toBe(1);
    let l = await eier();
    expect(l.map((p) => p.mengeG)).toEqual([180, 600]);
    await aenderePackung('ei', packungSchluessel(l[1]), { mengeG: 540, haltbarBis: inTagen(20) });
    l = await eier();
    expect(l.map((p) => p.mengeG)).toEqual([180, 540]);
    await setzeMenge('ei', 660);
    expect((await eier()).map((p) => p.mengeG)).toEqual([120, 540]);
    await entfernePackung('ei', packungSchluessel(l[0]));
    expect((await eier()).map((p) => p.mengeG)).toEqual([540]);
    await entfernePackung('ei', packungSchluessel((await eier())[0]));
    expect(await db.vorrat.get('ei')).toBeUndefined();
  });
  it('friert nur eine Packung ein und taut sie als eigene wieder auf', async () => {
    await packungenHinzufuegen([{ zutatId: 'butter', mengeG: 250, haltbarBis: inTagen(5) }, { zutatId: 'butter', mengeG: 500, haltbarBis: inTagen(30) }]);
    const [a] = packungenVon(await db.vorrat.get('butter'));
    await einfrieren('butter', packungSchluessel(a));
    expect(packungenVon(await db.vorrat.get('butter')).map((p) => p.mengeG)).toEqual([500]);
    const t = (await db.tiefkuehl.toArray())[0];
    expect(t.mengeG).toBe(250);
    await auftauen(t.id!);
    expect(packungenVon(await db.vorrat.get('butter')).map((p) => p.mengeG)).toEqual([250, 500]);
  });
  it('doppeltes Hinzufügen ohne Menge bleibt ein Eintrag', async () => {
    await zumVorrat(['reis']);
    await zumVorrat(['reis']);
    expect(packungenVon(await db.vorrat.get('reis'))).toHaveLength(1);
  });
});

describe('Vielfalt', () => {
  const jetzt = am(12, 21);
  const wert = (id: string, teil: Partial<Parameters<typeof empfehlungswert>[1]>, t = jetzt) => empfehlungswert(id, { favorit: false, ...teil }, t);
  const mittel = (teil: Parameters<typeof wert>[1]) => Array.from({ length: 300 }, (_, i) => wert(`r${i}`, teil)).reduce((a, b) => a + b) / 300;
  const vor = (tage: number, anzahl = 1) => ({ anzahl, zuletzt: jetzt - tage * TAG });

  it('zählt Kochen und Bewerten am selben Tag einmal', () => {
    const v = kochverlauf([{ rezeptId: 'a', am: jetzt }, { rezeptId: 'a', am: jetzt + 3600000 }, { rezeptId: 'a', am: jetzt - 3 * TAG }]);
    expect(v.get('a')).toEqual({ anzahl: 2, zuletzt: jetzt + 3600000 });
  });
  it('stellt Beliebtes und Neues nach oben, gerade Gekochtes nach hinten', () => {
    const neuesRezept = mittel({});
    const beliebt = mittel({ persoenlich: 2, verlauf: vor(PAUSE_TAGE + 1, 2) });
    const geradeGekocht = mittel({ persoenlich: 2, verlauf: vor(1, 2) });
    const mittelmass = mittel({ persoenlich: 0, verlauf: vor(60) });
    expect(beliebt).toBeGreaterThan(neuesRezept);
    expect(neuesRezept).toBeGreaterThan(mittelmass);
    expect(mittelmass).toBeGreaterThan(geradeGekocht);
  });
  it('setzt schlecht Bewertetes immer ans Ende, auch als Favorit', () => {
    const schlecht = Math.max(...Array.from({ length: 300 }, (_, i) => wert(`r${i}`, { persoenlich: -0.5, favorit: true })));
    expect(schlecht).toBeLessThan(wert('x', { persoenlich: 0, verlauf: vor(0, 20) }));
  });
  it('mischt täglich neu, bleibt am selben Tag aber gleich', () => {
    const reihe = (t: number) => Array.from({ length: 50 }, (_, i) => `r${i}`).sort((a, b) => wert(b, {}, t) - wert(a, {}, t)).join();
    expect(reihe(jetzt)).toBe(reihe(jetzt + 3600000));
    expect(reihe(jetzt)).not.toBe(reihe(jetzt + TAG));
  });
});
