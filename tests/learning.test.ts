import { describe, expect, it } from 'vitest';
import {
  gutVertragen,
  haeufigGekauft,
  moeglicheAusloeser,
  persoenlicheBewertung,
  zutatStatistik,
} from '../src/domain/learning';
import type { Feedback } from '../src/domain/types';
import { zutat } from './helpers';

const zutatenVon: Record<string, string[]> = {
  a: ['reis', 'haehnchen', 'salz'],
  b: ['nudeln', 'haehnchen'],
  c: ['reis', 'ei'],
};
const fb = (zielId: string, v: Feedback['vertraeglichkeit'], g?: Feedback['geschmack']): Feedback => ({
  ziel: 'rezept',
  zielId,
  datum: 0,
  vertraeglichkeit: v,
  geschmack: g,
});

describe('persoenlicheBewertung', () => {
  it('ist ohne Feedback neutral', () => {
    expect(persoenlicheBewertung([])).toBe(0);
  });
  it('steigt mit gutem Geschmack und sinkt bei schlechter Verträglichkeit', () => {
    expect(persoenlicheBewertung([fb('a', 'gut', 5)])).toBe(2);
    expect(persoenlicheBewertung([fb('a', 'schlecht', 5)])).toBe(0);
  });
});

describe('Auslöser und gut Vertragenes', () => {
  const feedbacks = [fb('a', 'schlecht'), fb('b', 'schlecht'), fb('c', 'gut'), fb('c', 'gut'), fb('c', 'gut')];
  const stat = zutatStatistik(feedbacks, (f) => zutatenVon[f.zielId]);

  it('ignoriert den Grundvorrat', () => {
    expect(stat.has('salz')).toBe(false);
  });
  it('findet Zutaten, die in mindestens 2 schlechten Mahlzeiten und 50 % der Fälle vorkamen', () => {
    expect(moeglicheAusloeser(stat, {}).map((e) => e.zutatId)).toEqual(['haehnchen']);
  });
  it('schlägt nichts vor, was schon als Ausnahme gesetzt ist', () => {
    expect(moeglicheAusloeser(stat, { haehnchen: 'vertraegt_nicht' })).toEqual([]);
  });
  it('findet gut vertragene Zutaten ab Stufe 1', () => {
    const zutaten = new Map([
      ['ei', zutat({ id: 'ei', histamin: 1 })],
      ['reis', zutat({ id: 'reis', histamin: 0 })],
    ]);
    expect(gutVertragen(stat, zutaten, {}).map((e) => e.zutatId)).toEqual(['ei']);
  });
});

describe('haeufigGekauft', () => {
  it('liefert oft gekaufte Zutaten, die nicht im Vorrat sind', () => {
    const historie = [
      { zutatId: 'reis', anzahl: 5, zuletzt: 1 },
      { zutatId: 'milch', anzahl: 3, zuletzt: 2 },
      { zutatId: 'karotte', anzahl: 1, zuletzt: 3 },
    ];
    expect(haeufigGekauft(historie, new Set(['reis']))).toEqual(['milch']);
  });
});
