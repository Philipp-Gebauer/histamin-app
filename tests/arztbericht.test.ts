import { describe, expect, it } from 'vitest';
import foods from '../src/data/foods.json';
import { arztbericht, berichtAlsText } from '../src/domain/arztbericht';
import type { Feedback, Zutat } from '../src/domain/types';

const T = 86400000;
const jetzt = new Date('2026-12-21T12:00').getTime();
const zutatById = new Map((foods as unknown as Zutat[]).map((z) => [z.id, z]));
const f = (vorTagen: number, zielId: string, vertraeglichkeit?: Feedback['vertraeglichkeit'], notiz?: string): Feedback => ({
  ziel: 'rezept', zielId, datum: jetzt - vorTagen * T, vertraeglichkeit, notiz,
});
const zutaten: Record<string, string[]> = { pizza: ['tomate', 'reis'], reis: ['reis'] };
const basis = {
  feedback: [f(1, 'pizza', 'schlecht', 'Kopfweh'), f(3, 'pizza', 'mittel'), f(5, 'pizza', 'schlecht'), f(2, 'reis', 'gut'), f(4, 'reis', 'gut'), f(6, 'reis', 'gut'), f(6, 'reis'), f(100, 'reis', 'schlecht')],
  ausnahmen: { spinat: 'vertraegt_nicht' as const, birne: 'vertraegt' as const },
  zutatById, jetzt,
  zutatenVon: (x: Feedback) => zutaten[x.zielId],
  titelVon: (x: Feedback) => x.zielId,
};

describe('arztbericht', () => {
  it('zählt nur Mahlzeiten mit Verträglichkeit im Zeitraum', () => {
    const b = arztbericht({ ...basis, tage: 28 });
    expect([b.anzahl, b.gut, b.mittel, b.schlecht]).toEqual([6, 3, 1, 2]);
    expect(arztbericht(basis).anzahl).toBe(7);
  });
  it('nennt Beschwerden neueste zuerst, mit auffälligen Zutaten, und mögliche Auslöser', () => {
    const b = arztbericht({ ...basis, tage: 28 });
    expect(b.beschwerden.map((m) => m.titel)).toEqual(['pizza', 'pizza', 'pizza']);
    expect(b.beschwerden[0].auffaellig).toEqual(['Tomate']);
    expect(b.ausloeser).toEqual([{ name: 'Tomate', schlecht: 2, gesamt: 3 }]);
    expect(b.vertraegtNicht).toEqual(['Spinat']);
  });
  it('gibt einen lesbaren Text aus', () => {
    const t = berichtAlsText(arztbericht({ ...basis, tage: 28 }));
    expect(t).toContain('6 bewertete Mahlzeiten: 3 gut vertragen, 1 mit leichten Beschwerden, 2 mit Beschwerden');
    expect(t).toContain('Tomate: 2 von 3 Mahlzeiten');
    expect(t).toContain('Notiz: Kopfweh');
  });
});
