import { describe, expect, it } from 'vitest';
import foods from '../src/data/foods.json';
import tabelleJson from '../src/data/naehrwerte.json';
import nina from '../src/data/nina-rezepte.json';
import recipes from '../src/data/recipes.json';
import { kurzText, naehrwerteProPortion, summiere, ungefaehreZutaten, type ZutatNaehrwerte } from '../src/domain/naehrwerte';
import type { Rezept } from '../src/domain/types';
import { rezept } from './helpers';

const tabelle: Record<string, ZutatNaehrwerte> = tabelleJson;
const alle = [...recipes, ...nina] as Rezept[];
const ALKOHOL = new Set(['rotwein', 'weisswein', 'sekt', 'bier', 'spirituosen', 'mirin']);

describe('naehrwerte.json', () => {
  it('hat Werte für genau die Zutaten aus foods.json', () => {
    expect(Object.keys(tabelle).sort()).toEqual(foods.map((z) => z.id).sort());
  });

  it('ist je Zutat in sich stimmig', () => {
    for (const [id, n] of Object.entries(tabelle)) {
      expect(n.bls, id).toMatch(/^[A-Z][A-Z0-9]{6}$/);
      expect(n.eiweiss + n.fett + n.kh, id).toBeLessThanOrEqual(101);
      expect(n.gesaettigt, id).toBeLessThanOrEqual(n.fett + 0.1);
      expect(n.zucker, id).toBeLessThanOrEqual(n.kh + 0.1);
      if (ALKOHOL.has(id)) continue;
      const berechnet = 4 * n.eiweiss + 9 * n.fett + 4 * n.kh + 2 * n.ballast;
      expect(Math.abs(berechnet - n.kcal), id).toBeLessThanOrEqual(25 + 0.08 * n.kcal);
    }
  });

  it('ergibt für jedes Rezept realistische Kalorien pro Portion', () => {
    for (const r of alle) {
      const { kcal } = naehrwerteProPortion(r, tabelle);
      expect(kcal, r.id).toBeGreaterThan(30);
      expect(kcal, r.id).toBeLessThan(1500);
    }
  });
});

describe('naehrwerteProPortion', () => {
  const basis = { eiweiss: 10, fett: 0, gesaettigt: 0, kh: 0, zucker: 0, ballast: 0, salz: 0 };
  const t: Record<string, ZutatNaehrwerte> = {
    a: { bls: 'A000000', kcal: 100, ...basis },
    b: { bls: 'B000000', kcal: 200, ...basis, essbar: 0.5, ungefaehr: true },
  };

  it('teilt durch die Portionen, beachtet den essbaren Anteil und lässt Optionales weg', () => {
    const r = rezept('r', [
      { id: 'a', mengeG: 200 },
      { id: 'b', mengeG: 100 },
    ]);
    const n = naehrwerteProPortion(r, t);
    expect(n.kcal).toBeCloseTo(150);
    expect(n.eiweiss).toBeCloseTo(12.5);
    const optional = rezept('o', [{ id: 'a', mengeG: 200 }, { id: 'b', mengeG: 100, optional: true }]);
    expect(naehrwerteProPortion(optional, t).kcal).toBeCloseTo(100);
  });

  it('nennt geschätzte Zutaten erst ab 5 g pro Portion', () => {
    expect(ungefaehreZutaten(rezept('r', [{ id: 'b', mengeG: 100 }]), t)).toEqual(['b']);
    expect(ungefaehreZutaten(rezept('r', [{ id: 'b', mengeG: 4 }]), t)).toEqual([]);
  });

  it('summiert mehrere Mahlzeiten', () => {
    expect(kurzText(summiere([t.a, t.b]))).toBe('300 kcal · 20 g Eiweiß');
  });
});
