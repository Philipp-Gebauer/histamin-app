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

const OPTIONEN: ReaderOptions = {
  formats: ['EAN-13', 'EAN-8', 'UPC-A', 'UPC-E', 'QRCode'],
  tryHarder: true,
  maxNumberOfSymbols: 1,
};

export async function leseCode(bild: ImageData | Blob): Promise<string | undefined> {
  const [treffer] = await readBarcodes(bild, OPTIONEN);
  return treffer?.isValid ? treffer.text : undefined;
}
