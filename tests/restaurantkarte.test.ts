import { describe, expect, it } from 'vitest';
import englisch from '../src/data/englisch.json';
import foods from '../src/data/foods.json';
import { GEHT_MEIST, GRUPPEN, karteAlsText, restaurantkarte } from '../src/domain/restaurantkarte';
import type { Zutat } from '../src/domain/types';

const zutatById = new Map((foods as unknown as Zutat[]).map((z) => [z.id, z]));
const basis = { sprache: 'de' as const, zutatById, englisch, ausnahmen: {}, abneigungen: new Set<string>(), fodmapAn: false, ohne: [] };

describe('restaurantkarte', () => {
  it('hat für jede Zutat einen englischen Namen und keinen zu viel', () => {
    expect(Object.keys(englisch).sort()).toEqual([...zutatById.keys()].sort());
    expect(Object.values(englisch).every((n) => n.trim())).toBe(true);
  });
  it('nennt in den Gruppen nur oft Unverträgliches und unter „geht meistens“ nur gut Verträgliches', () => {
    for (const g of GRUPPEN) for (const id of g.zutaten) expect(zutatById.get(id)?.histamin, id).toBeGreaterThanOrEqual(2);
    for (const id of GEHT_MEIST) expect(zutatById.get(id)?.histamin, id).toBeLessThanOrEqual(1);
  });
  it('ergänzt Persönliches, ohne Genanntes zu wiederholen', () => {
    const k = restaurantkarte({ ...basis, sprache: 'en', ausnahmen: { tomate: 'vertraegt_nicht', karotte: 'vertraegt_nicht', avocado: 'vertraegt' } });
    expect(k.ausserdem).toEqual(['carrots']);
    expect(k.ausnahmen).toEqual(['avocado']);
    expect(k.geht).not.toContain('carrots');
  });
  it('lässt ganz vertragene Gruppen weg und nennt Unverträgliches aus ausgeblendeten einzeln', () => {
    const k = restaurantkarte({ ...basis, ausnahmen: { schokolade: 'vertraegt', kakao: 'vertraegt', tomate: 'vertraegt_nicht' }, ohne: ['tomate'] });
    expect(k.gruppen.some((g) => g.id === 'schoko')).toBe(false);
    expect(k.gruppen.find((g) => g.id === 'tomate')?.aus).toBe(true);
    expect(k.ausserdem).toEqual(['Tomate']);
    expect(karteAlsText(k, 'de')).not.toContain('Tomatensoße');
  });
  it('nennt FODMAP nur, wenn es eingeschaltet ist', () => {
    expect(restaurantkarte(basis).gruppen.some((g) => g.id === 'fodmap')).toBe(false);
    const k = restaurantkarte({ ...basis, fodmapAn: true });
    expect(k.gruppen.some((g) => g.id === 'fodmap')).toBe(true);
    expect(k.geht).not.toContain('Nudeln');
  });
});
