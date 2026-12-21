import { describe, expect, it } from 'vitest';
import neuigkeiten from '../src/data/neuigkeiten.json';
import nina from '../src/data/nina-rezepte.json';
import recipes from '../src/data/recipes.json';
import { alsBekannt, istStand, wasIstNeu, type Stand } from '../src/domain/neuigkeiten';

const alt: Stand = { eintraege: [{ nr: 1, datum: '2026-01-01', punkte: ['alt'] }], rezepte: ['a'], ninaRezepte: [] };
const neu: Stand = {
  eintraege: [
    { nr: 3, datum: '2026-01-03', punkte: ['drei'] },
    { nr: 2, datum: '2026-01-02', punkte: ['zwei'] },
    ...alt.eintraege,
  ],
  rezepte: ['a', 'b', 'c'],
  ninaRezepte: ['n'],
};

describe('wasIstNeu', () => {
  it('zählt neue Rezepte und nennt die Punkte aller übersprungenen Versionen', () => {
    expect(wasIstNeu(alsBekannt(alt), neu, { nina: false, fructose: false })).toEqual(['2 neue Rezepte', 'drei', 'zwei']);
  });
  it('erwähnt Nina-Rezepte nur im Nina-Modus', () => {
    expect(wasIstNeu(alsBekannt(alt), neu, { nina: true, fructose: false })).toContain('1 neues Rezept im Nina-Modus');
  });
  it('zählt ein umgebautes Nina-Rezept nur für die als neu, die es noch nicht sehen konnten', () => {
    const vorher = { nr: 3, rezepte: ['a'], ninaRezepte: ['b'] };
    const nachher = { ...neu, rezepte: ['a', 'b'], ninaRezepte: [] };
    expect(wasIstNeu(vorher, nachher, { nina: true, fructose: false })).toEqual([]);
    expect(wasIstNeu(vorher, nachher, { nina: false, fructose: false })).toEqual(['1 neues Rezept']);
  });
  it('meldet beim gleichen Stand nichts', () => {
    expect(wasIstNeu(alsBekannt(neu), neu, { nina: true, fructose: false })).toEqual([]);
  });
});

describe('Daten', () => {
  it('neuigkeiten.json: fortlaufende Nummern, neueste zuerst', () => {
    const nr = neuigkeiten.map((e) => e.nr);
    expect(nr).toEqual(nr.map((_, i) => nr.length - i));
    for (const e of neuigkeiten) expect(e.punkte.length).toBeGreaterThan(0);
  });
  it('Nina-Rezepte haben eigene IDs', () => {
    const ids = [...recipes, ...(nina as { id: string }[])].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('erkennt ungültige Antworten', () => {
    expect(istStand(null)).toBe(false);
    expect(istStand({ eintraege: [] })).toBe(false);
    expect(istStand(neu)).toBe(true);
  });
});
