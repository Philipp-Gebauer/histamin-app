import { describe, expect, it } from 'vitest';
import { bewerteZutaten, zutatStufe } from '../src/domain/rating';
import type { Zutat } from '../src/domain/types';

function zutat(teil: Partial<Zutat> & Pick<Zutat, 'id' | 'histamin'>): Zutat {
  return {
    name: teil.id,
    synonyme: [],
    kategorie: 'Test',
    warnmarken: [],
    fodmap: { ampel: 'gruen' },
    sicherheit: 'gut_belegt',
    quellen: [],
    ...teil,
  };
}

const reis = zutat({ id: 'reis', histamin: 0, quellen: ['reese2017'] });
const tomate = zutat({ id: 'tomate', histamin: 2, warnmarken: ['L', 'H'], quellen: ['maintz2007'] });
const spinat = zutat({ id: 'spinat', histamin: 3, warnmarken: ['H'], sicherheit: 'uneinheitlich' });

describe('zutatStufe', () => {
  it('liefert die Standardstufe ohne Ausnahme', () => {
    expect(zutatStufe(tomate)).toBe(2);
  });
  it('vertraegt überschreibt auf 0, vertraegt_nicht auf 3', () => {
    expect(zutatStufe(tomate, { tomate: 'vertraegt' })).toBe(0);
    expect(zutatStufe(reis, { reis: 'vertraegt_nicht' })).toBe(3);
  });
});

describe('bewerteZutaten', () => {
  it('nimmt das Maximum, nicht den Durchschnitt', () => {
    expect(bewerteZutaten([reis, reis, reis, tomate]).stufe).toBe(2);
  });
  it('vereinigt Warnmarken in fester Reihenfolge', () => {
    expect(bewerteZutaten([tomate, spinat]).warnmarken).toEqual(['H', 'L']);
  });
  it('wird uneinheitlich, sobald eine Zutat unsicher ist', () => {
    expect(bewerteZutaten([reis]).sicherheit).toBe('gut_belegt');
    expect(bewerteZutaten([reis, spinat]).sicherheit).toBe('uneinheitlich');
  });
  it('vereinigt Quellen ohne Duplikate', () => {
    expect(bewerteZutaten([reis, reis, tomate]).quellen).toEqual(['reese2017', 'maintz2007']);
  });
  it('leere Liste ist Stufe 0', () => {
    expect(bewerteZutaten([]).stufe).toBe(0);
  });
});
