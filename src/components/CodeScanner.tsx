import { useEffect, useRef, useState } from 'react';
import { istGueltigerBarcode } from '../domain/produkt';
import { Knopf } from './ui';

type Erkenner = (v: HTMLVideoElement) => Promise<string | undefined>;

const NATIV_FORMATE = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code'];

/** Eingebaute Erkennung (Chrome/Android): sehr schnell, direkt aus dem Video. */
async function nativerErkenner(): Promise<Erkenner | undefined> {
  if (typeof BarcodeDetector === 'undefined') return undefined;
  try {
    const unterstuetzt = await BarcodeDetector.getSupportedFormats();
    if (!unterstuetzt.includes('ean_13')) return undefined;
    const detektor = new BarcodeDetector({ formats: NATIV_FORMATE.filter((f) => unterstuetzt.includes(f)) });
    return async (v) => {
      const treffer = await detektor.detect(v);
      // Barcodes nur mit stimmender Prüfziffer, QR-Codes direkt
      return treffer.find((t) => t.format === 'qr_code' || istGueltigerBarcode(t.rawValue))?.rawValue;
    };
  } catch {
    return undefined;
  }
}

/** zxing (iPhone u. a.): nur der mittlere Bildausschnitt, verkleinert – schneller und treffsicherer. */
async function zxingErkenner(): Promise<Erkenner> {
  const { leseCode } = await import('../app/scanner');
  const leinwand = document.createElement('canvas');
  const ctx = leinwand.getContext('2d', { willReadFrequently: true })!;
  return async (v) => {
    const sw = v.videoWidth * 0.85;
    const sh = v.videoHeight * 0.5;
    const f = Math.min(1, 1280 / sw);
    leinwand.width = Math.round(sw * f);
    leinwand.height = Math.round(sh * f);
    ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, leinwand.width, leinwand.height);
    return leseCode(ctx.getImageData(0, 0, leinwand.width, leinwand.height));
  };
}

function kameraFehlerText(e: unknown): string {
  const name = e instanceof DOMException ? e.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'Die App darf die Kamera nicht benutzen. Erlaube den Zugriff (Android: Chrome ⋮ › Einstellungen › Website-Einstellungen › Kamera; iPhone: Einstellungen › Apps › Safari › Kamera) und öffne den Scanner neu.';
  if (name === 'NotReadableError') return 'Die Kamera wird gerade von einer anderen App benutzt. Schließe sie und versuche es erneut.';
  if (name === 'NotFoundError') return 'Es wurde keine Kamera gefunden.';
  return 'Die Kamera ließ sich nicht starten.';
}

/**
 * Live-Scanner für Barcodes und QR-Codes. Erkennt direkt im Kamerabild – kein Foto nötig.
 * Nur wenn die Kamera nicht startet, ist „Foto aufnehmen“ der Ausweg.
 */
export function CodeScanner({
  onCode,
  onSchliessen,
  fortlaufend = false,
  hinweis,
}: {
  onCode: (text: string) => void;
  onSchliessen: () => void;
  /** Mehrere Codes nacheinander (Einkauf scannen); derselbe Code zählt erst nach 3 s erneut. */
  fortlaufend?: boolean;
  hinweis?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState('Kamera wird gestartet …');
  const [fehler, setFehler] = useState('');
  const [live, setLive] = useState(false);
  const [lichtMoeglich, setLichtMoeglich] = useState(false);
  const [licht, setLicht] = useState(false);
  const spur = useRef<MediaStreamTrack | null>(null);
  const meldeCode = useRef(onCode);
  useEffect(() => {
    meldeCode.current = onCode;
  });

  useEffect(() => {
    let aus = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    let letzter = '';
    let letzteZeit = 0;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setFehler('Dieser Browser kann die Kamera nicht benutzen.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
      } catch (e) {
        if (e instanceof DOMException && e.name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({ video: true }).catch(() => undefined);
        }
        if (!stream) {
          setFehler(kameraFehlerText(e));
          return;
        }
      }
      if (aus || !video.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const track = stream.getVideoTracks()[0];
      spur.current = track;
      // Dauer-Autofokus und Licht, wo das Handy es kann
      const faehig = (track.getCapabilities?.() ?? {}) as { focusMode?: string[]; torch?: boolean };
      if (faehig.focusMode?.includes('continuous'))
        await track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => undefined);
      setLichtMoeglich(!!faehig.torch);

      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);

      let erkenne: Erkenner;
      try {
        erkenne = (await nativerErkenner()) ?? (await zxingErkenner());
      } catch {
        setFehler('Die Code-Erkennung konnte nicht geladen werden. Bitte einmal mit Internet öffnen.');
        return;
      }
      setLive(true);
      setStatus(fortlaufend ? 'Live-Scan läuft – Barcode in den Rahmen halten' : 'Live-Scan läuft – Code in den Rahmen halten');

      const runde = async () => {
        const v = video.current;
        if (aus || !v) return;
        let text: string | undefined;
        if (v.readyState >= 2 && v.videoWidth > 0) text = await erkenne(v).catch(() => undefined);
        if (aus) return;
        if (text) {
          const neu = text !== letzter || Date.now() - letzteZeit > 3000;
          letzter = text;
          letzteZeit = Date.now();
          if (neu) {
            navigator.vibrate?.(60);
            meldeCode.current(text);
            if (!fortlaufend) return;
            setStatus('✓ Erkannt – nächstes Produkt in den Rahmen halten');
            timer = window.setTimeout(runde, 1200);
            return;
          }
        }
        timer = window.setTimeout(runde, 120);
      };
      void runde();
    }
    void start();

    return () => {
      aus = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // fortlaufend ändert sich während des Scannens nicht
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function lichtUmschalten() {
    const neu = !licht;
    await spur.current?.applyConstraints({ advanced: [{ torch: neu } as MediaTrackConstraintSet] }).catch(() => undefined);
    setLicht(neu);
  }

  async function ausFoto(datei: File | undefined) {
    if (!datei) return;
    setStatus('Foto wird gelesen …');
    const { leseFoto } = await import('../app/scanner');
    const text = await leseFoto(datei).catch(() => undefined);
    if (text) meldeCode.current(text);
    else setStatus('Auf dem Foto wurde kein Code erkannt. Barcode groß, gerade und scharf fotografieren.');
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-label="Code scannen">
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} playsInline muted autoPlay className="h-full w-full object-cover" />
        {!fehler && (
          <div className={`pointer-events-none absolute inset-x-[7%] top-1/4 h-1/2 rounded-2xl border-2 ${live ? 'border-emerald-400' : 'border-white/60'}`}>
            {live && <div className="absolute inset-x-3 top-1/2 h-0.5 animate-pulse bg-emerald-400/80" />}
          </div>
        )}
        {fehler && <p className="absolute inset-x-4 top-1/3 rounded-xl bg-white p-4 text-sm text-black">{fehler}</p>}
      </div>
      <div className="space-y-3 bg-black p-4 pb-8">
        {!fehler && (
          <p className="text-center text-sm" role="status">
            {status}
          </p>
        )}
        {hinweis && <p className="text-center text-sm font-semibold">{hinweis}</p>}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {lichtMoeglich && (
            <Knopf art="sekundaer" onClick={lichtUmschalten}>
              {licht ? 'Licht aus' : 'Licht an'}
            </Knopf>
          )}
          <Knopf art="sekundaer" onClick={onSchliessen}>
            {fortlaufend ? 'Fertig' : 'Abbrechen'}
          </Knopf>
        </div>
        <div className="flex justify-center">
          <label
            className={
              fehler
                ? 'cursor-pointer rounded-lg bg-white px-3 py-2 text-sm font-medium text-black'
                : 'cursor-pointer px-2 py-2 text-sm text-white/80 underline'
            }
          >
            {fehler ? 'Stattdessen Foto aufnehmen' : 'Klappt nicht? Foto verwenden'}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void ausFoto(e.target.files?.[0])} />
          </label>
        </div>
      </div>
    </div>
  );
}
