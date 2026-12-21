import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOTIV_IDS, motivFuer } from '../src/domain/motiv';

const rezept = (titel: string, zutaten: Record<string, number>, optional: string[] = []) => ({
  titel,
  zutaten: Object.entries(zutaten).map(([id, mengeG]) => ({ id, mengeG, optional: optional.includes(id) })),
});

describe('motivFuer', () => {
  it('kennt auch Joghurt, Nudeln und ganze Gerichte', () => {
    expect(motivFuer(rezept('Skyr-Bowl mit Heidelbeeren', { skyr: 200, heidelbeere: 80 }))).toBe('joghurt');
    expect(motivFuer(rezept('Pfannkuchen', { milch: 250, weizenmehl: 125, ei: 120 }))).toBe('pfannkuchen');
    expect(motivFuer(rezept('Omas Nudelauflauf', { nudeln: 250, brokkoli: 300 }))).toBe('nudel');
  });

  it('nimmt die zuerst genannte prägende Zutat aus dem Titel, auch bei kleiner Menge', () => {
    expect(motivFuer(rezept('Porridge mit Heidelbeeren', { milch: 250, heidelbeere: 30, haferflocken: 50 }))).toBe('heidelbeere');
    expect(motivFuer(rezept('Reis mit Hähnchen und Karotten', { reis: 300, haehnchenbrust: 300, karotte: 50 }))).toBe('huhn');
    expect(motivFuer(rezept('Gebratener Reis mit Ei', { reis: 300, ei: 120 }))).toBe('ei');
  });

  it('zeigt nichts, was gar nicht drin ist', () => {
    expect(motivFuer(rezept('Bolognese ohne Tomate', { nudeln: 360, rinderhack: 400, karotte: 240, hokkaido: 200 }))).toBe('fleisch');
    expect(motivFuer(rezept('Pesto ohne Tomate', { nudeln: 300, zucchini: 200 }))).toBe('gurke');
  });

  it('unterscheidet Süßkartoffel und Kartoffel', () => {
    expect(motivFuer(rezept('Süßkartoffel-Rösti', { suesskartoffel: 400, kartoffel: 100 }))).toBe('suesskartoffel');
  });

  it('geht ohne Treffer im Titel nach der Menge, Wasser zählt nicht', () => {
    expect(motivFuer(rezept('Feierabendtopf', { wasser: 2000, brokkoli: 200, reis: 300 }))).toBe('brokkoli');
    expect(motivFuer(rezept('Feierabendpfanne', { reis: 200, haehnchenbrust: 400, zucchini: 20 }))).toBe('huhn');
  });

  it('lässt optionale Zutaten weg und hat immer ein Motiv', () => {
    expect(motivFuer(rezept('Kräutertee', { wasser: 300, apfel: 100 }, ['apfel']))).toBe('kraeuter');
  });

  it('hat für jedes Motiv Bild und Farben', () => {
    const css = readFileSync('src/motive.css', 'utf8');
    expect(new Set(MOTIV_IDS).size).toBe(MOTIV_IDS.length);
    for (const id of MOTIV_IDS) expect(css, id).toContain(`[data-motiv='${id}']`);
  });
});
