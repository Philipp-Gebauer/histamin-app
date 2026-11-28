import { describe, expect, it } from 'vitest';
import dishes from '../src/data/dishes.json';
import foods from '../src/data/foods.json';
import { erstelleSuche, zerlegeZutatenliste } from '../src/domain/search';
import type { Gericht, Zutat } from '../src/domain/types';

const suche = erstelleSuche(foods as Zutat[], dishes as Gericht[]);
const ersteId = (q: string) => {
  const t = suche.suche(q)[0];
  return t?.art === 'zutat' ? t.zutat.id : t?.gericht.id;
};

describe('Suche', () => {
  it('findet über Synonyme', () => {
    expect(ersteId('Möhre')).toBe('karotte');
    expect(ersteId('Topfen')).toBe('quark');
  });
  it('verzeiht Tippfehler und fehlende Umlaute', () => {
    expect(ersteId('Kartofel')).toBe('kartoffel');
    expect(ersteId('Hahnchenbrust')).toBe('haehnchenbrust');
  });
  it('findet Gerichte', () => {
    expect(ersteId('Carbonara')).toBe('spaghetti-carbonara');
  });
});

describe('zerlegeZutatenliste', () => {
  it('trennt eine Verpackungsliste in Begriffe', () => {
    expect(zerlegeZutatenliste('Zutaten: Weizenmehl, Tomaten (23 %), Salz und Hefeextrakt.')).toEqual([
      'Weizenmehl',
      'Tomaten',
      'Salz',
      'Hefeextrakt',
    ]);
  });
});
