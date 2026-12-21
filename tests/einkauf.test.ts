import { describe, expect, it } from 'vitest';
import { einkaufAufteilen, fundEintragen, lesePosten, nochEins, type Posten } from '../src/domain/einkauf';

const p = (teil: Partial<Posten>): Posten => ({ schluessel: 's', status: 'ok', an: true, ...teil });

describe('einkaufAufteilen', () => {
  it('übernimmt Erkanntes und behält unbekannte Barcodes', () => {
    const unbekannt = p({ code: '1', status: 'unbekannt', an: false });
    const r = einkaufAufteilen([unbekannt, p({ code: '2', zutatId: 'reis', mengeG: 500 }), p({ code: '3', zutatId: 'reis', mengeG: 250 })]);
    expect(r.packungen).toEqual([{ zutatId: 'reis', mengeG: 500 }, { zutatId: 'reis', mengeG: 250 }]);
    expect(r.rest).toEqual([unbekannt]);
  });
  it('lässt Abgewähltes und Bon-Zeilen ohne Zutat weg', () => {
    expect(einkaufAufteilen([p({ zutatId: 'reis', an: false }), p({ produkt: 'Bon: Shampoo', an: false })])).toEqual({ packungen: [], rest: [] });
  });
  it('gibt das Datum von der Packung weiter', () => {
    expect(einkaufAufteilen([p({ zutatId: 'ei', mengeG: 600, haltbarBis: 9 })]).packungen).toEqual([{ zutatId: 'ei', mengeG: 600, haltbarBis: 9 }]);
  });
});

describe('Produktabfrage', () => {
  it('überschreibt keine selbst gewählte Zutat', () => {
    expect(fundEintragen(p({ zutatId: 'reis' }), { produkt: 'X', mengeG: 500 })).toMatchObject({ zutatId: 'reis', an: true, mengeG: 500 });
  });
  it('zählt Mehrfach-Scans, auch vor der Antwort', () => {
    const zwei = fundEintragen(nochEins(p({ status: 'laden', an: false })), { produkt: 'X', zutatId: 'reis', mengeG: 500 });
    expect(zwei.mengeG).toBe(1000);
    expect(nochEins(zwei).mengeG).toBe(1500);
  });
});

describe('lesePosten', () => {
  it('stellt den Einkauf nach einem Neustart her', () => {
    const text = JSON.stringify([p({ code: '1', status: 'laden', an: false }), p({ zutatId: 'reis' }), p({ zutatId: 'gibtsnicht' })]);
    const r = lesePosten(text, (id) => id === 'reis');
    expect(r.map((x) => [x.status, x.zutatId, x.an])).toEqual([['offline', undefined, false], ['ok', 'reis', true], ['ok', undefined, false]]);
  });
  it('verkraftet kaputte Daten', () => {
    for (const t of [null, '{', '{}', '[null,1]']) expect(lesePosten(t, () => true)).toEqual([]);
  });
});
