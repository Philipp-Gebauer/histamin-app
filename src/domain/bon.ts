/**
 * Kassenbon: aus dem erkannten Text (Texterkennung auf dem Handy) die Artikelzeilen herausholen.
 * Preise, Mengenangaben, Summen und Kopf-/Fußzeilen werden entfernt.
 */

const KEINE_ARTIKEL =
  /\b(summe|zwischensumme|total|gesamt|mwst|ust|steuer|netto|brutto|bar|gegeben|r[uü]ckgeld|karte|girocard|visa|mastercard|ec-?karte|kasse|bon|beleg|filiale|markt|tel|www|danke|uhr|datum|pfand|leergut|rabatt|coupon|punkte|payback|kunde|trx|terminal|betrag|eur|gmbh|str|stra(ss|ß)e|platz)\b|\b\d{5}\b|(str\.|stra(ss|ß)e|weg|platz)\s*\d/i;

const MARKEN = /\b(bio|ja!|gut ?& ?g[uü]nstig|k-classic|rewe beste wahl|edeka|aldi|lidl|penny|netto|milbona|alnatura|dm)\b/gi;

export function bonZeilen(text: string): string[] {
  const zeilen: string[] = [];
  for (const roh of text.split(/\r?\n/)) {
    let z = roh.trim();
    if (z.length < 3 || KEINE_ARTIKEL.test(z)) continue;
    // Datum, Uhrzeit, reine Zahlenzeilen
    if (/\d{1,2}[./]\d{1,2}[./]\d{2,4}/.test(z) || /^\s*[\d\s.,:x*%-]+\s*[a-z]?\s*$/i.test(z)) continue;
    // Gewichtszeilen wie „0,512 kg x 2,99 EUR/kg“
    if (/^\s*\d+[.,]\d+\s*kg\s*[x*]/i.test(z)) continue;
    z = z
      .replace(/-?\d+[.,]\d{2}\s*(€|eur)?\s*[a-z]?\s*$/i, '') // Preis am Ende (+ Steuerkennzeichen)
      .replace(/^\s*\d+\s*(st|stk|x)\.?\s*(x\s*)?(\d+[.,]\d{2})?\s*/i, '') // „2 x“, „2 St x 0,99“
      .replace(/\b\d+([.,]\d+)?\s*(kg|g|l|ml|stk|st)\b/gi, '') // Packungsgrößen
      .replace(MARKEN, '')
      .replace(/[^a-zäöüß\s-]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (z.replace(/[^a-zäöüß]/gi, '').length >= 3) zeilen.push(z);
  }
  return [...new Set(zeilen)];
}
