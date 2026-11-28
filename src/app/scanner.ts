/**
 * Barcode-/QR-Erkennung mit zxing-wasm. Wird erst beim Öffnen des Scanners geladen (dynamischer Import).
 * Die .wasm-Datei liegt in der App selbst (kein CDN), damit der Scanner offline funktioniert.
 */
import { prepareZXingModule, readBarcodes, type ReaderOptions } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

prepareZXingModule({
  overrides: {
    locateFile: (pfad: string, prefix: string) => (pfad.endsWith('.wasm') ? wasmUrl : prefix + pfad),
  },
});

const FORMATE: ReaderOptions['formats'] = ['EAN-13', 'EAN-8', 'UPC-A', 'UPC-E', 'QRCode'];

/** Live: schnell, ein Ausschnitt pro Bild. */
const LIVE: ReaderOptions = { formats: FORMATE, tryHarder: true, tryRotate: false, tryInvert: false, maxNumberOfSymbols: 1 };
/** Foto: gründlich, auch gedreht, invertiert und verkleinert. */
const FOTO: ReaderOptions = { formats: FORMATE, tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 1 };

export async function leseCode(bild: ImageData, gruendlich = false): Promise<string | undefined> {
  const treffer = await readBarcodes(bild, gruendlich ? FOTO : LIVE);
  return treffer.find((t) => t.isValid)?.text;
}

/** Handyfotos sind riesig (12 MP+). Verkleinert auf ~1600 px erkennt zxing Barcodes zuverlässiger und schneller. */
export async function leseFoto(datei: Blob): Promise<string | undefined> {
  const bitmap = await createImageBitmap(datei);
  for (const maxSeite of [1600, 2400, 1000]) {
    const f = Math.min(1, maxSeite / Math.max(bitmap.width, bitmap.height));
    const leinwand = document.createElement('canvas');
    leinwand.width = Math.round(bitmap.width * f);
    leinwand.height = Math.round(bitmap.height * f);
    const ctx = leinwand.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0, leinwand.width, leinwand.height);
    const text = await leseCode(ctx.getImageData(0, 0, leinwand.width, leinwand.height), true);
    if (text) return text;
  }
  return undefined;
}
