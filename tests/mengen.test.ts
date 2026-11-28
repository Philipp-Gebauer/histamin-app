import { describe, expect, it } from 'vitest';
import { mengeText, nachVerbrauch, schrittG, verbrauchFuer } from '../src/domain/mengen';
import type { Rezept } from '../src/domain/types';

describe('Mengen im Vorrat', () => {
  it('zeigt Stück, Gramm und Liter passend an', () => {
    expect(mengeText('ei', 600)).toBe('10 Stk.');
    expect(mengeText('ei', 90)).toBe('1,5 Stk.');
    expect(mengeText('reis', 250)).toBe('250 g');
    expect(mengeText('kartoffel', 1500)).toBe('1,5 kg');
    expect(mengeText('milch-laktosefrei', 1000)).toBe('1 l');
  });

  it('nutzt Stück als Schritt, sonst 100 g', () => {
    expect(schrittG('ei')).toBe(60);
    expect(schrittG('reis')).toBe(100);
  });

  const rezept: Rezept = {
    id: 'test',
    titel: 'Test',
    portionen: 2,
    minuten: 10,
    mahlzeit: 'mittag',
    zutaten: [
      { id: 'ei', mengeG: 120 },
      { id: 'salz', mengeG: 2 },
      { id: 'reis', mengeG: 150 },
      { id: 'schnittlauch', mengeG: 5, optional: true },
    ],
    schritte: ['x'],
    tags: [],
  };

  it('berechnet den Verbrauch für die gekochte Portionenzahl, ohne Grundvorrat und optionale', () => {
    expect(verbrauchFuer(rezept, 4, new Set(['reis']))).toEqual([{ id: 'ei', g: 240 }]);
    expect(verbrauchFuer(rezept, 2, new Set())).toEqual([
      { id: 'ei', g: 120 },
      { id: 'reis', g: 150 },
    ]);
  });

  it('zieht ab und entfernt Aufgebrauchtes', () => {
    expect(nachVerbrauch(600, 120, false)).toBe(480);
    expect(nachVerbrauch(100, 120, false)).toBeUndefined();
    expect(nachVerbrauch(600, 120, true)).toBeUndefined();
    expect(nachVerbrauch(undefined, 120, false)).toBe('unveraendert');
    expect(nachVerbrauch(undefined, 120, true)).toBeUndefined();
  });
});
