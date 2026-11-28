import { useEffect, useRef, useState } from 'react';
import { Knopf } from './ui';

type Leser = (bild: ImageData | Blob) => Promise<string | undefined>;

/**
 * Kamera-Scanner für Barcodes und QR-Codes. Liest alle ~300 ms ein Bild aus dem Video.
 * Ohne Kamera(-Erlaubnis) bleibt „Foto aufnehmen“ als Ausweg.
 */
export function CodeScanner({ onCode, onSchliessen }: { onCode: (text: string) => void; onSchliessen: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState('Kamera wird gestartet …');
  const [kameraFehlt, setKameraFehlt] = useState(false);
  const fertig = useRef(false);
  const leser = useRef<Leser | null>(null);
  const meldeCode = useRef(onCode);
  useEffect(() => {
    meldeCode.current = onCode;
  });

  useEffect(() => {
    fertig.current = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    const leinwand = document.createElement('canvas');
    const ctx = leinwand.getContext('2d', { willReadFrequently: true });

    async function start() {
      const modul = await import('../app/scanner');
      leser.current = modul.leseCode;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        setKameraFehlt(true);
        setStatus('Kein Kamerazugriff. Du kannst stattdessen ein Foto aufnehmen.');
        return;
      }
      if (fertig.current || !video.current) return;
      video.current.srcObject = stream;
      await video.current.play().catch(() => undefined);
      setStatus('Barcode oder QR-Code ins Bild halten …');
      const runde = async () => {
        const v = video.current;
        if (fertig.current || !v || !ctx) return;
        if (v.videoWidth > 0) {
          leinwand.width = v.videoWidth;
          leinwand.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          const text = await modul.leseCode(ctx.getImageData(0, 0, leinwand.width, leinwand.height));
          if (text && !fertig.current) {
            fertig.current = true;
            navigator.vibrate?.(60);
            meldeCode.current(text);
            return;
          }
        }
        timer = window.setTimeout(runde, 300);
      };
      void runde();
    }
    void start();

    return () => {
      fertig.current = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function ausFoto(datei: File | undefined) {
    if (!datei) return;
    setStatus('Foto wird gelesen …');
    const lies = leser.current ?? (await import('../app/scanner')).leseCode;
    const text = await lies(datei);
    if (text) meldeCode.current(text);
    else setStatus('Auf dem Foto wurde kein Code erkannt. Bitte näher und scharf fotografieren.');
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-label="Code scannen">
      <div className="relative flex-1 overflow-hidden">
        {!kameraFehlt && <video ref={video} playsInline muted className="h-full w-full object-cover" />}
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-40 -translate-y-1/2 rounded-2xl border-2 border-white/80" />
      </div>
      <div className="space-y-3 bg-black p-4 pb-8">
        <p className="text-center text-sm" role="status">
          {status}
        </p>
        <div className="flex justify-center gap-2">
          <label className="cursor-pointer rounded-lg bg-white px-3 py-2 text-sm font-medium text-stone-900">
            Foto aufnehmen
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void ausFoto(e.target.files?.[0])} />
          </label>
          <Knopf art="sekundaer" onClick={onSchliessen}>
            Abbrechen
          </Knopf>
        </div>
      </div>
    </div>
  );
}
