/**
 * Barcode-Check: Prüfziffer, Abfrage-Adresse und Auswertung der Antwort von Open Food Facts.
 * Es wird nur die Barcode-Nummer übertragen, keine persönlichen Daten.
 */

/** Prüft EAN-8, UPC-A (12) und EAN-13 anhand der Prüfziffer. */
export function istGueltigerBarcode(code: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false;
  const ziffern = [...code].map(Number);
  const pruef = ziffern.pop()!;
  const summe = ziffern
    .reverse()
    .reduce((s, z, i) => s + z * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (summe % 10)) % 10 === pruef;
}

export function offUrl(code: string): string {
  return `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_de,generic_name_de,brands,ingredients_text_de,ingredients_text,quantity`;
}

export interface Produktinfo {
  name: string;
  marke?: string;
  zutatenText?: string;
  /** Allgemeine Bezeichnung, z. B. „Karotten“ – hilft beim Zuordnen zu einer Zutat. */
  gattung?: string;
  /** Packungsgröße in Gramm bzw. ml, falls angegeben. */
  mengeG?: number;
}

/** „500 g“, „1,5 l“, „6 x 125 g“, „1kg“ → Gramm (ml zählt wie g). */
export function leseMenge(text: string | undefined): number | undefined {
  if (!text) return undefined;
  const m = text
    .toLowerCase()
    .replace(',', '.')
    .match(/(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*(kg|g|l|ml|cl)(?![a-zäöü])/);
  if (!m) return undefined;
  const anzahl = m[1] ? Number(m[1]) : 1;
  const faktor = { kg: 1000, g: 1, l: 1000, ml: 1, cl: 10 }[m[3] as 'kg' | 'g' | 'l' | 'ml' | 'cl'];
  return Math.round(anzahl * Number(m[2]) * faktor);
}

/** Liest Name und (bevorzugt deutsche) Zutatenliste aus der Open-Food-Facts-Antwort. */
export function offAuswerten(antwort: unknown): Produktinfo | undefined {
  if (!antwort || typeof antwort !== 'object') return undefined;
  const a = antwort as { status?: number; product?: Record<string, unknown> };
  if (a.status !== 1 || !a.product) return undefined;
  const p = a.product;
  const text = (k: string) => (typeof p[k] === 'string' && (p[k] as string).trim() ? (p[k] as string).trim() : undefined);
  return {
    name: text('product_name_de') ?? text('product_name') ?? 'Unbekanntes Produkt',
    marke: text('brands'),
    zutatenText: text('ingredients_text_de') ?? text('ingredients_text'),
    gattung: text('generic_name_de'),
    mengeG: leseMenge(text('quantity')),
  };
}

export type GescannterCode = { art: 'barcode'; code: string } | { art: 'teilen'; teile: string[] } | { art: 'unbekannt' };

/** Ordnet einen gescannten oder eingefügten Text ein: Produkt-Barcode oder geteilte Liste der App. */
export function erkenneCode(text: string): GescannterCode {
  const t = text.trim();
  const teilen = t.match(/#\/teilen\/(einkauf|vorrat)\/([a-z0-9,-]*)/);
  if (teilen) return { art: 'teilen', teile: ['teilen', teilen[1], teilen[2]] };
  const ziffern = t.replace(/\s/g, '');
  if (istGueltigerBarcode(ziffern)) return { art: 'barcode', code: ziffern };
  return { art: 'unbekannt' };
}
