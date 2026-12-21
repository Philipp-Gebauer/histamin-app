import { describe, expect, it } from 'vitest';
import foodsJson from '../src/data/foods.json';
import hannahJson from '../src/data/hannah-rezepte.json';
import zuckerJson from '../src/data/zuckerwerte.json';
import { HANNAH_REZEPTE, NINA_REZEPTE, REZEPTE, zutatById, zutatenSuche } from '../src/data';
import { anpassungsTipps, bestelltippsFuer, lastStufe, lastVon, passeAn, pruefeBegriff, rezeptLast, teilstufen, zutatLast } from '../src/domain/hannah';
import { modusVon, modusWahl } from '../src/domain/modus';
import { bewerteRezeptZutaten, zutatStufe } from '../src/domain/rating';
import { restaurantkarte } from '../src/domain/restaurantkarte';
import { erkenneZutat } from '../src/domain/search';
import type { Rezept, Zutat, Zuckerwerte } from '../src/domain/types';

const mit = (werte: Partial<Zuckerwerte>) => ({ werte: { portion: 100, ...werte } }) as Zutat;
const rezept = (zutaten: Rezept['zutaten'], portionen = 1): Rezept => ({ id: 'r', titel: 'R', portionen, minuten: 5, mahlzeit: 'snack', zutaten, schritte: ['x'], tags: [] });
const z = (id: string) => zutatById.get(id)!;

describe('Last und Stufen', () => {
  it('zählt Haushaltszucker zur Hälfte als Fructose', () => {
    expect(lastVon([{ zutat: mit({ fru: 2, suc: 10 }), mengeG: 50 }]).fructose).toBeCloseTo(3.5);
  });
  it('gleicht Fructose-Überschuss über das ganze Gericht mit Glucose aus', () => {
    const obst = { zutat: mit({ fru: 3 }), mengeG: 100 };
    expect(lastVon([obst]).ueberschuss).toBeCloseTo(3);
    expect(lastVon([obst, { zutat: mit({ glu: 5 }), mengeG: 100 }]).ueberschuss).toBe(0);
  });
  it('hält die Grenzen ein', () => {
    const leer = lastVon([]);
    expect(lastStufe(leer)).toBe(0);
    expect(teilstufen({ ...leer, fructose: 6 }).fructose).toBe(1);
    expect(teilstufen({ ...leer, fructose: 6.1 }).fructose).toBe(2);
    expect(teilstufen({ ...leer, lactose: 2.1 }).lactose).toBe(2);
    expect(teilstufen({ ...leer, gluten: 5 }).gluten).toBe(1);
    expect(teilstufen({ ...leer, gluten: 6 }).gluten).toBe(3);
    expect(lastStufe({ ...leer, fruktane: 300, mannit: 5 })).toBe(1);
  });
  it('stuft typische Zutaten wie erwartet ein', () => {
    const stufe = (id: string) => lastStufe(zutatLast(z(id)));
    for (const id of ['reis', 'kartoffel', 'haehnchenbrust', 'parmesan', 'butter', 'milch-laktosefrei']) expect(stufe(id), id).toBe(0);
    for (const id of ['apfel', 'birne', 'milch', 'weissbrot', 'nudeln']) expect(stufe(id), id).toBe(3);
  });
  it('rechnet je Modus anders und achtet auf persönliche Ausnahmen', () => {
    expect(zutatStufe(z('parmesan'), {}, 'hannah')).toBe(0);
    expect(zutatStufe(z('parmesan'), {}, 'noah')).toBe(z('parmesan').histamin);
    expect(zutatStufe(z('apfel'), { apfel: 'vertraegt' }, 'hannah')).toBe(0);
    expect(zutatStufe(z('reis'), { reis: 'vertraegt_nicht' }, 'hannah')).toBe(3);
  });
});

describe('Rezepte anpassen', () => {
  it('tauscht Milch und Mehl und nennt den Tausch', () => {
    const r = passeAn(rezept([{ id: 'milch', mengeG: 200 }, { id: 'weizenmehl', mengeG: 50 }]), zutatById);
    expect(r.id).toBe('r');
    expect(r.angepasst).toEqual([{ von: 'milch', zu: 'milch-laktosefrei' }, { von: 'weizenmehl', zu: 'mehl-glutenfrei' }]);
    expect(anpassungsTipps(r)).toHaveLength(1);
  });
  it('lässt Passendes und Vertragenes in Ruhe und ändert das Original nicht', () => {
    const passend = rezept([{ id: 'reis', mengeG: 80 }]);
    expect(passeAn(passend, zutatById)).toBe(passend);
    const milch = rezept([{ id: 'milch', mengeG: 200 }]);
    expect(passeAn(milch, zutatById, { milch: 'vertraegt' })).toBe(milch);
    passeAn(milch, zutatById);
    expect(milch.zutaten[0].id).toBe('milch');
  });
  it('tauscht Zucker nur, wenn es sonst zu viel wird', () => {
    expect(passeAn(rezept([{ id: 'zucker', mengeG: 5 }]), zutatById).angepasst).toBeUndefined();
    expect(passeAn(rezept([{ id: 'zucker', mengeG: 30 }]), zutatById).zutaten[0].id).toBe('traubenzucker');
  });
  it('zählt Mengen zusammen, wenn der Ersatz schon drin ist', () => {
    const r = passeAn(rezept([{ id: 'milch', mengeG: 200 }, { id: 'milch-laktosefrei', mengeG: 50 }]), zutatById);
    expect(r.zutaten).toEqual([{ id: 'milch-laktosefrei', mengeG: 250 }]);
  });
  it('findet für die meisten festen Rezepte eine passende Fassung', () => {
    const passt = (l: Rezept[]) => l.filter((r) => lastStufe(rezeptLast(passeAn(r, zutatById), zutatById)) < 2).length;
    expect(passt(REZEPTE)).toBeGreaterThanOrEqual(105);
    expect(passt(NINA_REZEPTE)).toBeGreaterThanOrEqual(60);
  });
});

describe('Daten für Hannah', () => {
  it('hat für jede Zutat Werte und keine überzähligen', () => {
    expect(Object.keys(zuckerJson).sort()).toEqual(foodsJson.map((f) => f.id).sort());
  });
  it('hat plausible Werte', () => {
    for (const [id, w] of Object.entries(zuckerJson as Record<string, Zuckerwerte>)) {
      expect(w.portion, id).toBeGreaterThan(0);
      expect((w.fru ?? 0) + (w.glu ?? 0) + (w.suc ?? 0) + (w.sorb ?? 0) + (w.mann ?? 0) + (w.lac ?? 0), id).toBeLessThanOrEqual(101);
      expect(w.gluten ?? 0, id).toBeLessThanOrEqual(1);
    }
  });
  it('hat nur gültige, passende Rezepte ohne Erbsen', () => {
    const andere = [...REZEPTE, ...NINA_REZEPTE];
    const ids = [...andere, ...HANNAH_REZEPTE].map((r) => r.id);
    const titel = [...andere, ...HANNAH_REZEPTE].map((r) => r.titel);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(titel).size).toBe(titel.length);
    for (const r of hannahJson as Rezept[]) {
      expect(andere.some((a) => a.id === r.varianteVon), r.id).toBe(true);
      expect(r.schritte.length, r.id).toBeGreaterThan(1);
      expect(r.zutaten.every((x) => zutatById.has(x.id) && x.mengeG > 0 && x.id !== 'erbsen'), r.id).toBe(true);
      const alles = { zutaten: r.zutaten.map((x) => ({ ...x, optional: false })), portionen: r.portionen };
      expect(bewerteRezeptZutaten(alles, zutatById, {}, 'hannah').stufe, r.id).toBeLessThanOrEqual(1);
      expect(passeAn(r, zutatById).angepasst, r.id).toBeUndefined();
    }
  });
});

describe('Produkte und Restaurant', () => {
  it('erkennt Verstecktes auf Zutatenlisten', () => {
    expect(pruefeBegriff('Glukose-Fruktose-Sirup')?.marken).toContain('F');
    expect(pruefeBegriff('Süßungsmittel: E 420')?.marken).toEqual(['S']);
    expect(pruefeBegriff('Süßmolkenpulver')?.marken).toEqual(['M']);
    expect(pruefeBegriff('Gerstenmalzextrakt')?.stufe).toBe(3);
    for (const t of ['laktosefreie Milch', 'glutenfreies Weizenmehl', 'Buchweizenmehl', 'Glukosesirup', 'Reis']) expect(pruefeBegriff(t), t).toBeUndefined();
  });
  it('verwechselt Aroma nicht mit einer Zutat', () => {
    expect(erkenneZutat(zutatenSuche, 'natürliches Aroma')).toBeUndefined();
    expect(erkenneZutat(zutatenSuche, 'Vanillearoma')?.id).toBe('vanille');
  });
  it('gibt nur passende Bestelltipps', () => {
    expect(bestelltippsFuer(['M'], true)).toHaveLength(1);
    expect(bestelltippsFuer([], true)).toEqual([]);
  });
  it('zeigt auf der Karte Lactose statt Histamin', () => {
    const k = restaurantkarte({ sprache: 'de', ausnahmen: {}, abneigungen: new Set(), fodmapAn: false, zutatById, englisch: {}, ohne: [], modus: 'hannah' });
    expect(JSON.stringify(k)).toContain('Weizen');
    expect(JSON.stringify(k)).not.toContain('Thunfisch');
  });
});

describe('Modus', () => {
  it('erkennt alte Einstellungen', () => {
    expect(modusVon({})).toBe('noah');
    expect(modusVon({ ninaAn: true })).toBe('nina');
    expect(modusVon({ modus: 'hannah', ninaAn: true })).toBe('hannah');
  });
  it('schaltet FODMAP nur bei Noah ein', () => {
    expect(modusWahl('noah')).toMatchObject({ fodmapAn: true, ninaAn: false });
    expect(modusWahl('hannah')).not.toHaveProperty('fodmapAn');
  });
});
