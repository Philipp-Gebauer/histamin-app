import { describe, expect, it } from 'vitest';
import foods from '../src/data/foods.json';
import recipes from '../src/data/recipes.json';
import { motivFuer } from '../src/domain/motiv';
import { freieTage, schlageWocheVor, type VorschlagInfo } from '../src/domain/planvorschlag';
import type { Rezept, Zutat } from '../src/domain/types';
import { naechsteTage } from '../src/domain/wochenplan';

const rezepte = recipes as Rezept[];
const rezeptById = new Map(rezepte.map((r) => [r.id, r]));
const zutatById = new Map((foods as unknown as Zutat[]).map((z) => [z.id, z]));
const tage = naechsteTage(7, new Date('2026-12-21T12:00'));
const info = (teil: Partial<VorschlagInfo> = {}, vorrat: string[] = []): VorschlagInfo => ({
  tage,
  plan: [],
  rezepte,
  rezeptById,
  kontext: { zutatById, vorrat: new Set(vorrat), grundvorrat: new Set(), ausnahmen: {}, fodmapAn: false, abneigungen: new Set(), mengen: new Map() },
  laeuftAb: new Map(),
  wert: () => 1,
  sattmacher: () => true,
  portionen: 2,
  ...teil,
});

describe('schlageWocheVor', () => {
  it('füllt jede Woche mit verschiedenen Hauptgerichten', () => {
    const v = schlageWocheVor(info());
    expect(v.map((p) => p.datum)).toEqual(tage);
    expect(new Set(v.map((p) => p.rezeptId)).size).toBe(7);
    expect(v.every((p) => p.vorschlag && p.portionen === 2)).toBe(true);
    expect(v.every((p) => ['mittag', 'abend'].includes(rezeptById.get(p.rezeptId)!.mahlzeit))).toBe(true);
    const nudeln = v.map((p) => /nudel|pasta|tortellini|tagliatelle/i.test(rezeptById.get(p.rezeptId)!.titel));
    expect(nudeln.some((n, i) => n && nudeln[i + 1])).toBe(false);
    expect(new Set(v.map((p) => motivFuer(rezeptById.get(p.rezeptId)!))).size).toBeGreaterThanOrEqual(6);
  });

  it('lässt von Hand Geplantes unberührt und wiederholt es nicht', () => {
    const plan = [{ id: 1, rezeptId: 'reis-haehnchen-karotten', datum: tage[2], portionen: 4 }];
    const v = schlageWocheVor(info({ plan }));
    expect(v.map((p) => p.datum)).toEqual(tage.filter((t) => t !== tage[2]));
    expect(v.some((p) => p.rezeptId === 'reis-haehnchen-karotten')).toBe(false);
    expect(plan).toHaveLength(1);
  });

  it('zählt ein geplantes Frühstück nicht als belegten Tag', () => {
    const plan = [{ rezeptId: 'porridge-heidelbeeren', datum: tage[0], portionen: 1 }];
    expect(freieTage(tage, plan, rezeptById)).toEqual(tage);
  });

  it('verbraucht bald Ablaufendes, bevor es abläuft', () => {
    const v = schlageWocheVor(info({ laeuftAb: new Map([['zucchini', 1], ['brokkoli', 3]]) }, ['zucchini', 'brokkoli']));
    const tagMit = (id: string) => v.findIndex((p) => rezeptById.get(p.rezeptId)!.zutaten.some((z) => z.id === id));
    expect(tagMit('zucchini')).toBeGreaterThanOrEqual(0);
    expect(tagMit('zucchini')).toBeLessThanOrEqual(1);
    expect(tagMit('brokkoli')).toBeGreaterThanOrEqual(0);
    expect(tagMit('brokkoli')).toBeLessThanOrEqual(3);
  });

  it('beachtet Abneigungen, schlechte Bewertungen und Abgelehntes', () => {
    const erstes = schlageWocheVor(info())[0].rezeptId;
    expect(schlageWocheVor(info({ ausser: new Set([erstes]) })).some((p) => p.rezeptId === erstes)).toBe(false);
    expect(schlageWocheVor(info({ wert: (id) => (id === erstes ? -110 : 1) })).some((p) => p.rezeptId === erstes)).toBe(false);
    const ohne = info();
    ohne.kontext.abneigungen = new Set(['karotte']);
    expect(schlageWocheVor(ohne).every((p) => !rezeptById.get(p.rezeptId)!.zutaten.some((z) => z.id === 'karotte' && !z.optional))).toBe(true);
  });

  it('hört auf, wenn nichts mehr passt', () => {
    expect(schlageWocheVor(info({ rezepte: rezepte.filter((r) => r.id === 'reis-haehnchen-karotten') }))).toHaveLength(1);
  });
});
