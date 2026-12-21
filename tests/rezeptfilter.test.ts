import { describe, expect, it } from 'vitest';
import foodsJson from '../src/data/foods.json';
import naehrwerteJson from '../src/data/naehrwerte.json';
import ninaJson from '../src/data/nina-rezepte.json';
import recipesJson from '../src/data/recipes.json';
import { FILTER_GRUPPEN, filterOptionen, filterUmschalten, rezeptInfo, sortiereNach } from '../src/domain/rezeptfilter';
import type { Rezept, Zutat } from '../src/domain/types';

const zutatById = new Map((foodsJson as Zutat[]).map((z) => [z.id, z]));
const alle = [...(recipesJson as Rezept[]), ...(ninaJson as Rezept[])];
const finde = (...ids: string[]) =>
  alle.filter((r) => filterOptionen(ids).every((o) => o.passt(rezeptInfo(r, zutatById, naehrwerteJson, {}))));
const eigenes = (...ids: string[]): Rezept => ({
  id: 'x', titel: 'x', portionen: 2, minuten: 20, mahlzeit: 'abend', schritte: [], tags: ['eigenes'],
  zutaten: ids.map((id) => ({ id, mengeG: 100 })),
});
const passt = (filter: string, r: Rezept) => filterOptionen([filter])[0].passt(rezeptInfo(r, zutatById, naehrwerteJson, {}));

describe('Rezeptfilter', () => {
  it('jede Option findet etwas, aber nicht alles', () => {
    for (const o of FILTER_GRUPPEN.flatMap((g) => g.optionen).filter((o) => o.id !== 'neu')) {
      expect(finde(o.id).length, o.id).toBeGreaterThan(0);
      expect(finde(o.id).length, o.id).toBeLessThan(alle.length);
    }
  });

  it('verbindet mehrere Filter mit „und“', () => {
    for (const r of finde('min-30', 'vegan')) expect(r.minuten).toBeLessThanOrEqual(30);
    expect(finde('min-30', 'vegan').length).toBeLessThan(finde('vegan').length);
  });

  it('ersetzt in Einzelgruppen die Wahl und schaltet wieder aus', () => {
    expect(filterUmschalten(['min-15', 'vegan'], 'min-30')).toEqual(['vegan', 'min-30']);
    expect(filterUmschalten(['vegan'], 'glutenfrei')).toEqual(['vegan', 'glutenfrei']);
    expect(filterUmschalten(['vegan'], 'vegan')).toEqual([]);
  });

  it('erkennt vegetarisch und vegan auch bei eigenen Rezepten', () => {
    expect([passt('vegetarisch', eigenes('reis', 'haehnchenbrust')), passt('vegetarisch', eigenes('reis', 'gelatine'))]).toEqual([false, false]);
    expect([passt('vegetarisch', eigenes('reis', 'butter')), passt('vegan', eigenes('reis', 'butter'))]).toEqual([true, false]);
    expect(passt('vegan', eigenes('reis', 'haferdrink'))).toBe(true);
    expect(passt('vegan', eigenes('reis', 'honig'))).toBe(false);
  });

  it('achtet auf Zutaten, nicht nur auf die Angabe am Rezept', () => {
    expect(passt('nicht-scharf', eigenes('reis', 'chili'))).toBe(false);
    expect(passt('ohne-alkohol', eigenes('reis', 'weisswein'))).toBe(false);
  });
});

describe('Sortieren und „noch nie gekocht“', () => {
  const info = (r: Rezept) => rezeptInfo(r, zutatById, naehrwerteJson, {});
  it('sortiert nach Dauer, Eiweiß und Kalorien', () => {
    const zeit = sortiereNach(alle, 'zeit', info).map((r) => r.minuten);
    expect(zeit).toEqual([...zeit].sort((a, b) => a - b));
    const eiweiss = sortiereNach(alle, 'eiweiss', info).map((r) => info(r).eiweiss);
    expect(eiweiss[0]).toBe(Math.max(...eiweiss));
    const kcal = sortiereNach(alle, 'kcal', info).map((r) => info(r).kcal);
    expect(kcal[0]).toBe(Math.min(...kcal));
    expect(sortiereNach(alle, 'empfohlen', info)).toBe(alle);
  });
  it('blendet Gekochtes aus', () => {
    const [neu] = filterOptionen(['neu']);
    expect(neu.passt(rezeptInfo(alle[0], zutatById, naehrwerteJson, {}, true))).toBe(false);
    expect(neu.passt(info(alle[0]))).toBe(true);
  });
});
