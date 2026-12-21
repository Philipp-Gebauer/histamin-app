import { describe, expect, it } from 'vitest';
import { einkaufstipps, gleicheAb, passtZumProfil, sortiereAbgleiche, type VorratKontext } from '../src/domain/pantry';
import { rezept, zutat } from './helpers';

const zutaten = [
  zutat({ id: 'reis', ersatzgruppe: 'beilage' }),
  zutat({ id: 'hirse', ersatzgruppe: 'beilage' }),
  zutat({ id: 'haehnchen', kategorie: 'Fleisch' }),
  zutat({ id: 'karotte' }),
  zutat({ id: 'zucchini' }),
  zutat({ id: 'tomate', histamin: 2 }),
  zutat({ id: 'apfel', fodmap: { ampel: 'rot' } }),
  zutat({ id: 'salz' }),
  zutat({ id: 'petersilie' }),
];

function kontext(teil: Partial<VorratKontext> = {}): VorratKontext {
  return {
    zutatById: new Map(zutaten.map((z) => [z.id, z])),
    vorrat: new Set(),
    grundvorrat: new Set(),
    ausnahmen: {},
    fodmapAn: false,
    abneigungen: new Set(),
    ...teil,
  };
}

const reisHuhn = rezept('reis-huhn', [
  { id: 'reis', mengeG: 150 },
  { id: 'haehnchen', mengeG: 300 },
  { id: 'karotte', mengeG: 200 },
  { id: 'salz', mengeG: 3 },
  { id: 'petersilie', mengeG: 5, optional: true },
]);

describe('Nina-Rezepte', () => {
  const nina = rezept('n', [{ id: 'tomate', mengeG: 100 }], { nina: true });
  it('passen trotz hoher Standardstufe', () => {
    expect(passtZumProfil(nina, kontext())).toBe(true);
  });
  it('beachten weiter Unverträglichkeit, Abneigung und FODMAP', () => {
    expect(passtZumProfil(nina, kontext({ ausnahmen: { tomate: 'vertraegt_nicht' } }))).toBe(false);
    expect(passtZumProfil(nina, kontext({ abneigungen: new Set(['tomate']) }))).toBe(false);
    expect(passtZumProfil(rezept('a', [{ id: 'apfel', mengeG: 100 }], { nina: true }), kontext({ fodmapAn: true }))).toBe(false);
  });
});

describe('passtZumProfil', () => {
  it('schließt Rezepte ab Stufe 2 aus', () => {
    expect(passtZumProfil(rezept('t', [{ id: 'tomate', mengeG: 100 }]), kontext())).toBe(false);
  });
  it('lässt Stufe 2 zu, wenn die Person sie verträgt', () => {
    expect(passtZumProfil(rezept('t', [{ id: 'tomate', mengeG: 100 }]), kontext({ ausnahmen: { tomate: 'vertraegt' } }))).toBe(true);
  });
  it('schließt "vertrage ich nicht" und Abneigungen aus', () => {
    expect(passtZumProfil(reisHuhn, kontext({ ausnahmen: { karotte: 'vertraegt_nicht' } }))).toBe(false);
    expect(passtZumProfil(reisHuhn, kontext({ abneigungen: new Set(['karotte']) }))).toBe(false);
  });
  it('schließt rote FODMAP-Ampel nur bei eingeschaltetem FODMAP aus', () => {
    const r = rezept('a', [{ id: 'apfel', mengeG: 100 }]);
    expect(passtZumProfil(r, kontext())).toBe(true);
    expect(passtZumProfil(r, kontext({ fodmapAn: true }))).toBe(false);
  });
});

describe('gleicheAb mit Mengen', () => {
  it('zählt eine zu kleine Menge als fehlend, eine unbekannte als vorhanden', () => {
    const vorrat = new Set(['reis', 'haehnchen', 'karotte']);
    const zuWenig = gleicheAb(reisHuhn, kontext({ vorrat, mengen: new Map([['reis', 1]]) }));
    expect(zuWenig.status).toBe('fast');
    expect(zuWenig.zuWenig).toEqual(['reis']);
    const genug = gleicheAb(reisHuhn, kontext({ vorrat, mengen: new Map([['reis', 5000]]) }));
    expect(genug.status).toBe('kochbar');
  });
});

describe('gleicheAb', () => {
  it('zählt Grundvorrat als vorhanden und optionale Zutaten nicht mit', () => {
    const a = gleicheAb(reisHuhn, kontext({ vorrat: new Set(['reis', 'haehnchen', 'karotte']) }));
    expect(a.status).toBe('kochbar');
    expect(a.pflicht).toBe(4);
    expect(a.abdeckung).toBe(1);
    expect(a.verbrauchterVorrat).toBe(3);
  });
  it('nennt bei 1–2 fehlenden Zutaten "fast kochbar"', () => {
    const a = gleicheAb(reisHuhn, kontext({ vorrat: new Set(['reis']) }));
    expect(a.status).toBe('fast');
    expect(a.fehlend).toEqual(['haehnchen', 'karotte']);
    expect(a.abdeckung).toBe(0.5);
  });
  it('nutzt Ersatz aus der gleichen Ersatzgruppe', () => {
    const a = gleicheAb(reisHuhn, kontext({ vorrat: new Set(['hirse', 'haehnchen', 'karotte']) }));
    expect(a.status).toBe('kochbar');
    expect(a.ersatz).toEqual([{ fuer: 'reis', durch: 'hirse' }]);
  });
  it('zählt den Grundvorrat aus dem Profil mit', () => {
    const a = gleicheAb(reisHuhn, kontext({ grundvorrat: new Set(['reis']), vorrat: new Set(['haehnchen', 'karotte']) }));
    expect(a.status).toBe('kochbar');
  });
});

describe('sortiereAbgleiche und einkaufstipps', () => {
  const k = kontext({ vorrat: new Set(['reis', 'haehnchen']) });
  const r1 = rezept('r1', [{ id: 'reis', mengeG: 1 }, { id: 'karotte', mengeG: 1 }], { minuten: 40 });
  const r2 = rezept('r2', [{ id: 'reis', mengeG: 1 }, { id: 'karotte', mengeG: 1 }], { minuten: 10 });
  const r3 = rezept('r3', [{ id: 'zucchini', mengeG: 1 }, { id: 'karotte', mengeG: 1 }]);
  const abgleiche = [r1, r2, r3].map((r) => gleicheAb(r, k));

  it('sortiert Favorit vor persönlicher Bewertung vor Zeit', () => {
    const ids = (favs: string[], pers: [string, number][]) =>
      sortiereAbgleiche(abgleiche, { favoriten: new Set(favs), persoenlich: new Map(pers) }).map((a) => a.rezept.id);
    expect(ids([], [])).toEqual(['r2', 'r3', 'r1']);
    expect(ids([], [['r1', 1]])).toEqual(['r1', 'r2', 'r3']);
    expect(ids(['r3'], [['r1', 1]])).toEqual(['r3', 'r1', 'r2']);
  });

  it('zählt, wie viele Rezepte eine fehlende Zutat freischaltet', () => {
    const tipps = einkaufstipps(abgleiche);
    expect(tipps[0]).toEqual({ zutatId: 'karotte', freigeschaltet: ['r1', 'r2'], inRezepten: 3 });
    expect(tipps.find((t) => t.zutatId === 'zucchini')?.freigeschaltet).toEqual([]);
  });
});
