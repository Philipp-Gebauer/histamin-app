import { useEffect, useState } from 'react';
import { teileListe } from '../app/teilen';
import { teilLink, type TeilArt } from '../domain/teilen';
import { Knopf } from './ui';

/** Teilen per QR-Code (zum Scannen in der App eines anderen Handys) oder per Nachricht. */
export function TeilenDialog({ art, ids, onSchliessen }: { art: TeilArt; ids: string[]; onSchliessen: () => void }) {
  const [qr, setQr] = useState('');
  const [qrFehler, setQrFehler] = useState(false);
  const link = teilLink(window.location.href, art, ids);

  useEffect(() => {
    let aktiv = true;
    // Sehr lange Listen passen nur mit weniger Fehlerkorrektur oder gar nicht in einen QR-Code
    import('qrcode')
      .then((QR) =>
        QR.toDataURL(link, { margin: 1, width: 320, errorCorrectionLevel: 'M' }).catch(() =>
          QR.toDataURL(link, { margin: 1, width: 320, errorCorrectionLevel: 'L' }),
        ),
      )
      .then((url) => aktiv && setQr(url))
      .catch(() => aktiv && setQrFehler(true));
    return () => {
      aktiv = false;
    };
  }, [link]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-label="Liste teilen">
      <div className="w-full max-w-md space-y-3 rounded-t-2xl bg-flaeche p-4 pb-8 sm:rounded-2xl">
        <h2 className="text-lg font-semibold">{art === 'einkauf' ? 'Einkaufsliste teilen' : 'Vorrat teilen'}</h2>
        <div className="flex justify-center">
          {qrFehler ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Der QR-Code konnte nicht erstellt werden. Nutze „Per Nachricht senden“.
            </p>
          ) : qr ? (
            <img src={qr} alt="QR-Code mit der Liste" className="h-64 w-64" />
          ) : (
            <div className="h-64 w-64 animate-pulse rounded-lg bg-stone-100" />
          )}
        </div>
        <p className="text-sm text-stone-600">
          Auf dem anderen Handy die Histamin-App öffnen, unter <b>Vorrat › Liste von jemand anderem übernehmen</b> auf „QR-Code scannen“ tippen und diesen Code scannen. ({ids.length}{' '}
          Zutat{ids.length === 1 ? '' : 'en'})
        </p>
        <div className="flex flex-wrap gap-2">
          <Knopf art="sekundaer" onClick={() => void teileListe(art, ids)}>
            Per Nachricht senden
          </Knopf>
          <Knopf art="leise" onClick={onSchliessen}>
            Schließen
          </Knopf>
        </div>
      </div>
    </div>
  );
}
