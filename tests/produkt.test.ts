import { describe, expect, it } from 'vitest';
import { erkenneCode, istGueltigerBarcode, offAuswerten } from '../src/domain/produkt';

describe('Barcode', () => {
  it('prüft die Prüfziffer', () => {
    expect(istGueltigerBarcode('4006381333931')).toBe(true); // EAN-13
    expect(istGueltigerBarcode('4006381333932')).toBe(false);
    expect(istGueltigerBarcode('96385074')).toBe(true); // EAN-8
    expect(istGueltigerBarcode('036000291452')).toBe(true); // UPC-A
    expect(istGueltigerBarcode('12345')).toBe(false);
  });

  it('erkennt Barcodes und geteilte Listen', () => {
    expect(erkenneCode(' 4006381333931 ')).toEqual({ art: 'barcode', code: '4006381333931' });
    expect(erkenneCode('https://x.github.io/histamin-app/#/teilen/vorrat/reis,karotte')).toEqual({
      art: 'teilen',
      teile: ['teilen', 'vorrat', 'reis,karotte'],
    });
    expect(erkenneCode('hallo')).toEqual({ art: 'unbekannt' });
  });
});

describe('Open Food Facts', () => {
  it('bevorzugt deutsche Angaben', () => {
    expect(
      offAuswerten({
        status: 1,
        product: { product_name: 'Pasta', product_name_de: 'Nudeln', brands: 'Marke', ingredients_text: 'durum wheat', ingredients_text_de: 'Hartweizengrieß' },
      }),
    ).toEqual({ name: 'Nudeln', marke: 'Marke', zutatenText: 'Hartweizengrieß' });
  });

  it('meldet unbekannte Produkte', () => {
    expect(offAuswerten({ status: 0 })).toBeUndefined();
    expect(offAuswerten({ status: 1, product: { product_name: ' ' } })).toEqual({
      name: 'Unbekanntes Produkt',
      marke: undefined,
      zutatenText: undefined,
    });
  });
});
