import { describe, expect, it } from 'vitest';
import foods from '../src/data/foods.json';
import recipes from '../src/data/recipes.json';
import { rezepteZumAufbrauchen } from '../src/domain/aufbrauchen';
import { bonZeilen } from '../src/domain/bon';
import { einfrierbar, frische, frischeText, haltbarkeitTage, TAG_MS } from '../src/domain/frische';
import { gangFuer, nachGaengen } from '../src/domain/gaenge';
import type { VorratKontext } from '../src/domain/pantry';
import { erkenneZutat, erstelleSuche } from '../src/domain/search';
import type { Rezept, Zutat } from '../src/domain/types';
import { naechsteTage, tagText, wochenBedarf } from '../src/domain/wochenplan';

const zutaten = foods as Zutat[];
const zutatById = new Map(zutaten.map((z) => [z.id, z]));
const rezepte = recipes as Rezept[];
const rezeptById = new Map(rezepte.map((r) => [r.id, r]));

describe('Haltbarkeit', () => {
  const heute = new Date(2026, 10, 28, 12).getTime();
  it('ist bei Fleisch und Hack sehr kurz, bei Reis lang', () => {
    expect(haltbarkeitTage(zutatById.get('rinderhack'))).toBe(0);
    expect(haltbarkeitTage(zutatById.get('haehnchenbrust'))).toBe(1);
    expect(haltbarkeitTage(zutatById.get('reis'))).toBe(180);
    expect(haltbarkeitTage(zutatById.get('tomate'))).toBe(5); // Kategorie Gemüse
  });

  it('stuft nach Kalendertagen ein', () => {
    expect(frische(heute, 1, undefined, heute).stufe).toBe('bald');
    expect(frischeText(frische(heute, 1, undefined, heute))).toBe('bis morgen verbrauchen');
    expect(frische(heute, 0, undefined, heute).stufe).toBe('heute');
    expect(frische(heute - 3 * TAG_MS, 1, undefined, heute)).toMatchObject({ stufe: 'abgelaufen', tage: -2 });
    expect(frische(heute, 180, undefined, heute).stufe).toBe('ok');
    expect(frische(heute - 170 * TAG_MS, 180, undefined, heute).stufe).toBe('bald');
  });

  it('nimmt ein eigenes „hält bis“ vorrangig', () => {
    expect(frische(heute, 1, heute + 10 * TAG_MS, heute)).toMatchObject({ stufe: 'ok', tage: 10 });
  });

  it('kennt, was sich nicht gut einfrieren lässt', () => {
    expect(einfrierbar('haehnchenbrust')).toBe(true);
    expect(einfrierbar('kopfsalat')).toBe(false);
  });
});

describe('Supermarkt-Gänge', () => {
  it('ordnet Zutaten Gängen zu und sortiert in Laufrichtung', () => {
    expect(gangFuer(zutatById.get('karotte'))).toBe('Obst & Gemüse');
    expect(gangFuer(zutatById.get('weissbrot'))).toBe('Brot & Backwaren');
    expect(gangFuer(zutatById.get('quark'))).toBe('Kühlregal');
    const g = nachGaengen(['reis', 'quark', 'karotte'], (id) => zutatById.get(id));
    expect(g.map((x) => x.gang)).toEqual(['Obst & Gemüse', 'Kühlregal', 'Trockenware']);
  });
});

describe('Wochenplan', () => {
  it('liefert die nächsten Tage und lesbare Namen', () => {
    const heute = new Date(2026, 10, 28);
    expect(naechsteTage(3, heute)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
    expect(tagText('2026-11-28', heute)).toBe('Heute');
    expect(tagText('2026-11-29', heute)).toBe('Morgen');
    expect(tagText('2026-11-30', heute)).toBe('Mo, 30.11.');
  });

  it('summiert den Bedarf und zieht bekannte Vorratsmengen ab', () => {
    const plan = [
      { rezeptId: 'porridge-heidelbeeren', datum: '2026-11-28', portionen: 2 },
      { rezeptId: 'porridge-heidelbeeren', datum: '2026-11-29', portionen: 1 },
      { rezeptId: 'porridge-heidelbeeren', datum: '2026-11-30', portionen: 1, gekocht: true },
    ];
    const b = wochenBedarf(plan, rezeptById, {
      vorrat: new Set(['haferflocken', 'heidelbeere']),
      mengen: new Map([['haferflocken', 100]]),
      grundvorrat: new Set(),
    });
    const hafer = b.find((x) => x.id === 'haferflocken')!;
    expect(hafer).toMatchObject({ benoetigtG: 150, imVorratG: 100, kaufenG: 50, unsicher: false });
    expect(b.find((x) => x.id === 'heidelbeere')).toMatchObject({ kaufenG: 0, unsicher: true });
    expect(b.find((x) => x.id === 'milch-laktosefrei')).toMatchObject({ kaufenG: 750 });
    expect(b.some((x) => x.id === 'salz')).toBe(false);
  });
});

describe('Aufbrauchen', () => {
  it('sortiert Rezepte nach Anzahl der verbrauchten Zutaten', () => {
    const k: VorratKontext = {
      zutatById,
      vorrat: new Set(['zucchini', 'ei']),
      grundvorrat: new Set(),
      ausnahmen: {},
      fodmapAn: false,
      abneigungen: new Set(),
    };
    const t = rezepteZumAufbrauchen(rezepte, ['zucchini', 'ei'], k);
    expect(t.length).toBeGreaterThan(0);
    expect(t[0].treffer.sort()).toEqual(['ei', 'zucchini']);
    expect(t.every((x) => x.treffer.length >= 1)).toBe(true);
  });
});

describe('Kassenbon', () => {
  const bon = `REWE Markt GmbH
Musterstr. 1
EUR
BIO KAROTTEN 1KG        1,79 A
HAEHNCHENBRUSTFILET     5,49 A
2 x 0,99
QUARK MAGER 500G        0,99 A
0,512 kg x 2,99 EUR/kg
ZUCCHINI                1,53 A
SUMME                  10,79
Geg. Girocard          10,79
28.11.2026 18:04 Bon-Nr. 1234`;

  it('holt nur die Artikelzeilen heraus', () => {
    expect(bonZeilen(bon)).toEqual(['KAROTTEN', 'HAEHNCHENBRUSTFILET', 'QUARK MAGER', 'ZUCCHINI']);
  });

  it('lässt sich den Zutaten zuordnen', () => {
    const suche = erstelleSuche(zutaten);
    const ids = bonZeilen(bon).map((z) => erkenneZutat(suche, z)?.id);
    expect(ids).toEqual(['karotte', 'haehnchenbrust', 'quark', 'zucchini']);
  });
});

describe('Kochmodus', () => {
  it('erkennt Zeitangaben in Schritten', async () => {
    const { minutenAusSchritt, zeitText } = await import('../src/domain/kochen');
    expect(minutenAusSchritt('Bei kleiner Hitze 3–5 Minuten quellen lassen.')).toBe(5);
    expect(minutenAusSchritt('Etwa 35 Minuten backen.')).toBe(35);
    expect(minutenAusSchritt('45 Minuten leise köcheln')).toBe(45);
    expect(minutenAusSchritt('1 Stunde ruhen lassen')).toBe(60);
    expect(minutenAusSchritt('Mit Salz abschmecken.')).toBeUndefined();
    expect(zeitText(125)).toBe('2:05');
  });
});

describe('Wochenplan: Stückware', () => {
  it('rundet auf ganze Stück auf', () => {
    const b = wochenBedarf([{ rezeptId: 'haehnchen-reis-bowl', datum: '2026-11-29', portionen: 2 }], rezeptById, {
      vorrat: new Set(),
      mengen: new Map(),
      grundvorrat: new Set(),
    });
    expect(b.find((x) => x.id === 'gurke')?.kaufenG).toBe(400);
  });
});
