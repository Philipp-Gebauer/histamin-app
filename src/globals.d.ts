/** Build-Zeitpunkt, von Vite eingesetzt (vite.config.ts → define). */
declare const __APP_STAND__: string;

/** Eingebaute Barcode-Erkennung des Browsers (Chrome auf Android); fehlt in Safari. */
interface BarcodeDetectorErgebnis {
  rawValue: string;
  format: string;
}
declare class BarcodeDetector {
  constructor(optionen?: { formats: string[] });
  static getSupportedFormats(): Promise<string[]>;
  detect(quelle: CanvasImageSource): Promise<BarcodeDetectorErgebnis[]>;
}
