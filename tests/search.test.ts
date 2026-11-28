import { describe, expect, it } from 'vitest';
import dishes from '../src/data/dishes.json';
import foods from '../src/data/foods.json';
import { erkenneZutat, erstelleGerichteSuche, erstelleSuche, zerlegeZutatenliste } from '../src/domain/search';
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

describe('Gerichtesuche', () => {
  const namen = new Map((foods as Zutat[]).map((z) => [z.id, z.name]));
  const sucheGericht = erstelleGerichteSuche(dishes as Gericht[], (id) => namen.get(id) ?? id);
  it('findet nach Namen, auch mit Tippfehler', () => {
    expect(sucheGericht('Tortelini').map((g) => g.id).slice(0, 3)).toEqual(
      expect.arrayContaining([expect.stringContaining('tortellini')]),
    );
    expect(sucheGericht('Pizza')[0].name).toContain('Pizza');
  });
  it('findet nach typischen Zutaten', () => {
    const ids = sucheGericht('Parmesan').map((g) => g.id);
    expect(ids).toContain('spaghetti-carbonara');
  });
  it('liefert bei Unsinn nichts', () => {
    expect(sucheGericht('xyzqw')).toEqual([]);
  });
});

describe('erkenneZutat (Verpackung)', () => {
  const nurZutaten = erstelleSuche(foods as Zutat[]);
  it('versucht einzelne Wörter, wenn der ganze Begriff nicht passt', () => {
    expect(erkenneZutat(nurZutaten, 'fettarmer Kakao')?.id).toBe('schokolade');
  });
  it('ordnet Soja den Sojabohnen zu, nicht der Sojasauce', () => {
    expect(erkenneZutat(nurZutaten, 'Soja')?.id).toBe('sojabohnen');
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
