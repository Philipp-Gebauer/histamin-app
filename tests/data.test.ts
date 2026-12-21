import { describe, expect, it } from 'vitest';
import dishesJson from '../src/data/dishes.json';
import foodsJson from '../src/data/foods.json';
import ninaJson from '../src/data/nina-rezepte.json';
import recipesJson from '../src/data/recipes.json';
import sourcesJson from '../src/data/sources.json';
import { TAG_TEXT } from '../src/app/bewertung';
import { bewerteZutaten } from '../src/domain/rating';
import type { Gericht, Quelle, Rezept, Zutat } from '../src/domain/types';

const foods = foodsJson as Zutat[];
const sources = sourcesJson as Quelle[];
const recipes = recipesJson as Rezept[];
const nina = ninaJson as Rezept[];
const dishes = dishesJson as Gericht[];
const quellenIds = new Set(sources.map((q) => q.id));
const zutatById = new Map(foods.map((z) => [z.id, z]));

function doppelte(werte: string[]): string[] {
  const gesehen = new Set<string>();
  return werte.filter((w) => (gesehen.has(w) ? true : (gesehen.add(w), false)));
}

describe('sources.json', () => {
  it('hat eindeutige IDs', () => {
    expect(doppelte(sources.map((q) => q.id))).toEqual([]);
  });
  it('verlinkt jede Quelle über doi.org', () => {
    for (const q of sources) expect(q.link, q.id).toMatch(/^https:\/\/doi\.org\/10\./);
  });
});

describe('foods.json', () => {
  it('hat eindeutige IDs im Format kleinbuchstaben-mit-bindestrich', () => {
    expect(doppelte(foods.map((z) => z.id))).toEqual([]);
    for (const z of foods) expect(z.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('hat eindeutige Namen und Synonyme (für die Suche)', () => {
    const alle = foods.flatMap((z) => [z.name, ...z.synonyme].map((s) => s.toLowerCase()));
    expect(doppelte(alle)).toEqual([]);
  });

  it('nutzt nur erlaubte Werte', () => {
    for (const z of foods) {
      expect([0, 1, 2, 3], z.id).toContain(z.histamin);
      for (const m of z.warnmarken) expect(['H', 'L', 'A', 'B'], z.id).toContain(m);
      expect(doppelte(z.warnmarken), z.id).toEqual([]);
      expect(['gruen', 'gelb', 'rot'], z.id).toContain(z.fodmap.ampel);
      expect(['gut_belegt', 'uneinheitlich'], z.id).toContain(z.sicherheit);
      expect(z.kategorie.length, z.id).toBeGreaterThan(0);
    }
  });

  it('hat für jede Zutat mindestens eine gültige Quelle', () => {
    for (const z of foods) {
      expect(z.quellen.length, z.id).toBeGreaterThan(0);
      for (const q of z.quellen) expect(quellenIds.has(q), `${z.id} → ${q}`).toBe(true);
    }
  });

  it('hat in jeder Ersatzgruppe mindestens zwei Zutaten', () => {
    const gruppen = new Map<string, number>();
    for (const z of foods) {
      if (z.ersatzgruppe) gruppen.set(z.ersatzgruppe, (gruppen.get(z.ersatzgruppe) ?? 0) + 1);
    }
    for (const [g, n] of gruppen) expect(n, g).toBeGreaterThanOrEqual(2);
  });

  it('enthält den Grundvorrat (Salz, Öl, Wasser, Zucker)', () => {
    const ids = new Set(foods.map((z) => z.id));
    for (const id of ['salz', 'rapsoel', 'wasser', 'zucker']) expect(ids.has(id), id).toBe(true);
  });
});

describe('recipes.json', () => {
  it('hat eindeutige IDs', () => {
    expect(doppelte(recipes.map((r) => r.id))).toEqual([]);
  });

  it('nutzt nur bekannte Zutaten, jede höchstens einmal, mit Menge > 0', () => {
    for (const r of recipes) {
      expect(doppelte(r.zutaten.map((z) => z.id)), r.id).toEqual([]);
      for (const z of r.zutaten) {
        expect(zutatById.has(z.id), `${r.id} → ${z.id}`).toBe(true);
        expect(z.mengeG, `${r.id} → ${z.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('hat gültige Grunddaten', () => {
    for (const r of recipes) {
      expect(r.portionen, r.id).toBeGreaterThan(0);
      expect(r.minuten, r.id).toBeGreaterThan(0);
      expect(['fruehstueck', 'mittag', 'abend', 'snack'], r.id).toContain(r.mahlzeit);
      expect(r.schritte.length, r.id).toBeGreaterThan(0);
    }
  });

  it('enthält keine Erbsen', () => {
    for (const r of recipes) expect(r.zutaten.map((z) => z.id), r.id).not.toContain('erbsen');
  });

  it('ist mild: scharfe Gewürze höchstens optional', () => {
    const scharf = new Set(['chili', 'curry']);
    for (const r of recipes) {
      for (const z of r.zutaten) expect(scharf.has(z.id) && !z.optional, `${r.id} → ${z.id}`).toBe(false);
    }
  });

  it('bleibt auch mit optionalen Zutaten höchstens Stufe 1', () => {
    for (const r of recipes) {
      const zutaten = r.zutaten.map((z) => zutatById.get(z.id)!);
      expect(bewerteZutaten(zutaten).stufe, r.id).toBeLessThanOrEqual(1);
    }
  });

  it('enthält genug Rezepte für die Lieblingsgerichte', () => {
    const hat = (id: string) => recipes.filter((r) => r.zutaten.some((z) => z.id === id)).length;
    expect(hat('haehnchenbrust') + hat('haehnchenschenkel')).toBeGreaterThanOrEqual(8);
    expect(hat('nudeln')).toBeGreaterThanOrEqual(5);
    expect(hat('kartoffel')).toBeGreaterThanOrEqual(8);
    expect(hat('haferflocken')).toBeGreaterThanOrEqual(3);
    expect(recipes.filter((r) => r.id.startsWith('tortellini-')).length).toBeGreaterThanOrEqual(2);
  });
});

describe('nina-rezepte.json', () => {
  it('nutzt nur bekannte Zutaten, jede höchstens einmal, mit Menge > 0', () => {
    for (const r of nina) {
      expect(doppelte(r.zutaten.map((z) => z.id)), r.id).toEqual([]);
      for (const z of r.zutaten) {
        expect(zutatById.has(z.id), `${r.id} → ${z.id}`).toBe(true);
        expect(z.mengeG, `${r.id} → ${z.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('hat gültige Grunddaten und nur Tags mit deutschem Text', () => {
    expect(doppelte([...recipes, ...nina].map((r) => r.titel.toLowerCase()))).toEqual([]);
    for (const r of nina) {
      expect(r.portionen, r.id).toBeGreaterThan(0);
      expect(r.minuten, r.id).toBeGreaterThan(0);
      expect(['fruehstueck', 'mittag', 'abend', 'snack'], r.id).toContain(r.mahlzeit);
      expect(r.schritte.length, r.id).toBeGreaterThan(0);
      for (const t of r.tags) expect(TAG_TEXT[t], `${r.id} → ${t}`).toBeTruthy();
    }
  });

  it('nennt nichts vegan oder vegetarisch, das Fleisch, Fisch, Milch oder Ei enthält', () => {
    const fleisch = new Set(['Fleisch', 'Fisch & Meeresfrüchte']);
    const tierisch = new Set(['Eier', 'Milchprodukte & Käse']);
    const pflanzlich = /drink$|^hafersahne$|^veganer-kaese$/;
    for (const r of nina) {
      for (const z of r.zutaten.filter((x) => !x.optional).map((x) => zutatById.get(x.id)!)) {
        const vegan = r.tags.includes('vegan');
        if (vegan || r.tags.includes('vegetarisch')) expect(fleisch.has(z.kategorie), `${r.id} → ${z.id}`).toBe(false);
        if (vegan) expect(tierisch.has(z.kategorie) && !pflanzlich.test(z.id), `${r.id} → ${z.id}`).toBe(false);
      }
    }
  });
});

describe('dishes.json', () => {
  const rezeptIds = new Set(recipes.map((r) => r.id));
  const gerichtIds = new Set(dishes.map((g) => g.id));

  it('hat eindeutige IDs, auch gegenüber Rezepten', () => {
    expect(doppelte([...dishes.map((g) => g.id), ...recipes.map((r) => r.id)])).toEqual([]);
  });

  it('nutzt nur bekannte Zutaten und gültige Arten', () => {
    for (const g of dishes) {
      expect(['fertigprodukt', 'restaurant'], g.id).toContain(g.art);
      expect(g.zutaten.length, g.id).toBeGreaterThan(0);
      for (const z of g.zutaten) expect(zutatById.has(z), `${g.id} → ${z}`).toBe(true);
    }
  });

  it('verknüpft histaminarme Varianten mit einem vorhandenen Original', () => {
    const varianten = recipes.filter((r) => r.varianteVon);
    expect(varianten.length).toBeGreaterThan(25);
    const originale = new Set(nina.map((r) => r.id));
    for (const r of varianten) expect(originale.has(r.varianteVon!), `${r.id} → ${r.varianteVon}`).toBe(true);
    for (const r of recipes) expect(r.nina, r.id).toBeUndefined();
    for (const r of nina) expect(r.histaminarm, r.id).toBeUndefined();
  });

  it('verweist bei Alternativen nur auf vorhandene Rezepte oder Gerichte', () => {
    for (const g of dishes) {
      for (const a of g.alternativen) {
        expect(a !== g.id && (rezeptIds.has(a) || gerichtIds.has(a)), `${g.id} → ${a}`).toBe(true);
      }
    }
  });

  it('gibt bei Gerichten ab Stufe 2 Tipps und eine Alternative', () => {
    for (const g of dishes) {
      const stufe = bewerteZutaten(g.zutaten.map((z) => zutatById.get(z)!)).stufe;
      if (stufe >= 2) {
        expect(g.bestelltipps.length, g.id).toBeGreaterThan(0);
        expect(g.alternativen.length, g.id).toBeGreaterThan(0);
      }
    }
  });

  it('verweist bei gekauften Tortellini auf ein selbstgemachtes Rezept', () => {
    const tortellini = dishes.filter((g) => g.id.startsWith('tortellini-'));
    expect(tortellini.length).toBeGreaterThan(0);
    for (const g of tortellini) {
      expect(g.alternativen.some((a) => rezeptIds.has(a)), g.id).toBe(true);
    }
  });
});
