import { describe, expect, it } from 'vitest';
import { ZUTATEN, zutatenSuche, zutatName } from '../src/data';
import { einkaufAufteilen } from '../src/domain/einkauf';
import { datumAusText, kiAuftrag, kiPosten, leseKiListe, mengeAusText } from '../src/domain/kiliste';
import { STUECK_G } from '../src/domain/mengen';
import { erkenneZutat } from '../src/domain/search';

const JETZT = new Date(2026, 11, 23, 10).getTime();
const tag = (j: number, m: number, t: number) => new Date(j, m - 1, t, 12).getTime();
const erkenne = (n: string) => erkenneZutat(zutatenSuche, n)?.id;

describe('mengeAusText', () => {
  it.each([
    ['500 g', 500], ['1,5 kg', 1500], ['1.5 kg', 1500], ['1.500 g', 1500], ['1 l', 1000], ['0,75 Liter', 750], ['ca. 200ml', 200],
    ['2 x 500 g', 1000], ['2 Becher à 200 g', 400], ['1 Dose (400 g)', 400], ['½ l', 500], ['1 ½ kg', 1500],
    ['1 Packung', undefined], ['3 Gläser', undefined], ['', undefined], ['0 g', undefined], ['6 Stück', undefined],
  ])('%s', (text, g) => expect(mengeAusText(text)).toBe(g));
  it('rechnet Stück nur mit bekanntem Gewicht um', () => {
    for (const t of ['6 Stück', '6', '6 Stk.', '6x', '6er Packung']) expect(mengeAusText(t, 'ei')).toBe(360);
    expect(mengeAusText('3 Stück', 'reis')).toBeUndefined();
    expect(mengeAusText('1 Packung', 'ei')).toBeUndefined();
  });
});

describe('datumAusText', () => {
  it.each([
    ['07.01.2027', tag(2027, 1, 7)], ['7.1.27', tag(2027, 1, 7)], ['2027-01-07', tag(2027, 1, 7)], ['bis 7.1.', tag(2027, 1, 7)],
    ['30.12.', tag(2026, 12, 30)], ['02/2027', tag(2027, 2, 28)], ['31.02.2027', undefined], ['13.2027', undefined], ['500 g', undefined], ['1.5', undefined], ['', undefined],
  ])('%s', (text, d) => expect(datumAusText(text, JETZT)).toBe(d));
});

describe('leseKiListe', () => {
  it('liest das vereinbarte Format', () => {
    expect(leseKiListe('Karotte; 500 g; \nEi; 6 Stück; 07.01.2027\r\nMilch;;\nReis; ; 03.2028', JETZT)).toEqual([
      { name: 'Karotte', menge: '500 g' },
      { name: 'Ei', menge: '6 Stück', haltbarBis: tag(2027, 1, 7) },
      { name: 'Milch' },
      { name: 'Reis', haltbarBis: tag(2028, 3, 31) },
    ]);
  });
  it('verkraftet Einleitung, Aufzählung, Tabelle und Codeblock', () => {
    const text = 'Gerne! Hier ist deine Liste:\n\n```\n- **Karotte**; 500 g\n2. Ei; 6 Stück\n```\n| Name | Menge | Haltbar bis |\n|---|:--:|---|\n| Milch | 1 l | 30.12.2026 |\n\nSag Bescheid, wenn etwas fehlt.';
    expect(leseKiListe(text, JETZT)).toEqual([
      { name: 'Karotte', menge: '500 g' },
      { name: 'Ei', menge: '6 Stück' },
      { name: 'Milch', menge: '1 l', haltbarBis: tag(2026, 12, 30) },
    ]);
  });
  it('liest auch eine einfache Liste ohne Trennzeichen', () => {
    expect(leseKiListe('Karotten\n6 Eier\n500 g Reis\nMilch, 1 l\nQuark (250 g)\nMilch 3,5 %', JETZT)).toEqual([
      { name: 'Karotten' }, { name: 'Eier', menge: '6' }, { name: 'Reis', menge: '500 g' }, { name: 'Milch', menge: '1 l' },
      { name: 'Quark', menge: '250 g' }, { name: 'Milch 3,5 %' },
    ]);
  });
  it('findet in Leerem oder Sätzen nichts', () => {
    expect(leseKiListe('', JETZT)).toEqual([]);
    expect(leseKiListe('Ich kann auf dem Foto leider nichts erkennen.', JETZT)).toEqual([]);
  });
});

describe('kiPosten', () => {
  const posten = kiPosten(leseKiListe('Karotte; 500 g\nEi; 6 Stück; 07.01.2027\nXyzqwv; 1 kg', JETZT), erkenne, (id) => id === 'karotte', 'x');
  it('wählt Vorhandenes ab, damit nichts doppelt wird', () => {
    expect(posten.map((p) => [p.zutatId, p.mengeG, p.an])).toEqual([['karotte', 500, false], ['ei', 360, true], [undefined, 1000, false]]);
  });
  it('behält nicht Erkanntes zum Nachtragen', () => {
    const r = einkaufAufteilen(posten);
    expect(r.packungen).toEqual([{ zutatId: 'ei', mengeG: 360, haltbarBis: tag(2027, 1, 7) }]);
    expect(r.rest).toEqual([posten[2]]);
  });
});

describe('Auftrag', () => {
  it('nennt alle Namen, und jeder wird wieder derselben Zutat zugeordnet', () => {
    const text = kiAuftrag(ZUTATEN.map((z) => z.name), Object.keys(STUECK_G).map(zutatName));
    const falsch = ZUTATEN.filter((z) => {
      const zeile = leseKiListe(`${z.name}; 100 g; `, JETZT)[0];
      return !text.includes(z.name) || erkenne(zeile?.name ?? '') !== z.id;
    });
    expect(falsch.map((z) => z.name)).toEqual([]);
  });
  it('das Beispiel im Auftrag ist selbst lesbar', () => {
    const beispiel = kiAuftrag([], []).split('Beispiel:\n')[1].split('\n\n')[0];
    expect(kiPosten(leseKiListe(beispiel, JETZT), erkenne, () => false, 'x').map((p) => [p.zutatId, p.mengeG])).toEqual([['karotte', 500], ['ei', 360], ['milch', 1000]]);
  });
});
