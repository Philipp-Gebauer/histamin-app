import { describe, expect, it } from 'vitest';
import { brauchtFrischeHinweis, bewerteZutaten, rezeptAmpel, zutatAmpel, zutatStufe } from '../src/domain/rating';
import type { Zutat } from '../src/domain/types';
import { rezept } from './helpers';

import { zutat as basis } from './helpers';

const zutat = (t: Partial<Zutat> & Pick<Zutat, 'id' | 'histamin'>) => basis({ quellen: [], ...t });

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

describe('FODMAP-Ampel', () => {
  const lauch = zutat({ id: 'lauch', histamin: 0, fodmap: { ampel: 'gelb', gruenBisG: 20, rotAbG: 80 } });
  const apfel = zutat({ id: 'apfel', histamin: 0, fodmap: { ampel: 'rot' } });

  it('nutzt Gramm-Grenzen, wenn vorhanden', () => {
    expect(zutatAmpel(lauch, 10)).toBe('gruen');
    expect(zutatAmpel(lauch, 50)).toBe('gelb');
    expect(zutatAmpel(lauch, 100)).toBe('rot');
    expect(zutatAmpel(apfel, 1)).toBe('rot');
  });

  it('rechnet pro Portion und ignoriert optionale Zutaten', () => {
    const map = new Map([lauch, apfel, reis].map((z) => [z.id, z]));
    // 60 g Lauch auf 4 Portionen = 15 g → grün
    expect(rezeptAmpel(rezept('r', [{ id: 'lauch', mengeG: 60 }, { id: 'reis', mengeG: 100 }], { portionen: 4 }), map)).toBe('gruen');
    expect(rezeptAmpel(rezept('r', [{ id: 'lauch', mengeG: 60 }], { portionen: 1 }), map)).toBe('gelb');
    expect(rezeptAmpel(rezept('r', [{ id: 'reis', mengeG: 100 }, { id: 'apfel', mengeG: 50, optional: true }]), map)).toBe('gruen');
  });
});

describe('Frische-Hinweis', () => {
  it('gilt für Fleisch und Fisch', () => {
    expect(brauchtFrischeHinweis([reis, zutat({ id: 'h', histamin: 0, kategorie: 'Fleisch' })])).toBe(true);
    expect(brauchtFrischeHinweis([reis])).toBe(false);
  });
});
