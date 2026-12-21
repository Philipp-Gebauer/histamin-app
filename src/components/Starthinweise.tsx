import { useEffect, useRef, useState, type ReactNode } from 'react';
import { zeigeMeldung } from '../app/meldung';
import { useNutzerdaten, type Nutzerdaten } from '../app/nutzerdaten';
import { navigiere } from '../app/router';
import { sichereDaten } from '../app/sicherung';
import { zutatName } from '../data';
import { speichereProfil } from '../db/dexie';
import { sicherungFaellig, SPAETER_TAGE, vorTagen } from '../domain/sicherung';
import { FRISCHE_FARBE } from './texte';
import { Knopf } from './ui';

type Art = 'frische' | 'sicherung';

const HINWEIS_SCHLUESSEL = 'histamin-frische-hinweis';

function frischeHeuteGezeigt(): boolean {
  try {
    return localStorage.getItem(HINWEIS_SCHLUESSEL) === new Date().toDateString();
  } catch {
    return false;
  }
}

const dringende = (d: Nutzerdaten) => d.baldWeg.filter((b) => b.frische.tage <= 1);

/** Höchstens ein Hinweis je Öffnen, das Wichtigste zuerst. Der nächste kommt beim nächsten Mal. */
function waehle(d: Nutzerdaten): Art | null {
  if (dringende(d).length > 0 && !frischeHeuteGezeigt()) return 'frische';
  if (sicherungFaellig({ ...d.profil, spaeterBis: d.profil.sicherungSpaeterBis, ersterEintrag: d.ersterEintrag })) return 'sicherung';
  return null;
}

/** Hinweise beim Öffnen der App und wenn sie wieder in den Vordergrund kommt (nicht mitten im Kochen). */
export function Starthinweise() {
  const daten = useNutzerdaten();
  const [art, setArt] = useState(() => waehle(daten));
  const aktuell = useRef(daten);
  useEffect(() => {
    aktuell.current = daten;
  }, [daten]);
  useEffect(() => {
    const sichtbar = () => {
      if (document.visibilityState === 'visible') setArt((a) => a ?? (/^#\/(kochen|rezept)/.test(location.hash) ? null : waehle(aktuell.current)));
    };
    document.addEventListener('visibilitychange', sichtbar);
    return () => document.removeEventListener('visibilitychange', sichtbar);
  }, []);
  const zu = () => setArt(null);
  if (art === 'frische') return <FrischeHinweis onZu={zu} />;
  if (art === 'sicherung') return <SicherungHinweis onZu={zu} />;
  return null;
}

function Fenster({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-label={titel}>
      <div className="w-full max-w-md space-y-3 rounded-2xl bg-flaeche p-5 shadow-xl">
        <h2 className="text-lg font-semibold">{titel}</h2>
        {children}
      </div>
    </div>
  );
}

/** Höchstens einmal am Tag: was heute oder morgen verbraucht werden sollte. */
function FrischeHinweis({ onZu }: { onZu: () => void }) {
  const daten = useNutzerdaten();
  const { rezeptById } = daten;
  const dringend = dringende(daten);

  function schliessen() {
    try {
      localStorage.setItem(HINWEIS_SCHLUESSEL, new Date().toDateString());
    } catch {
      /* egal */
    }
    onZu();
  }

  return (
    <Fenster titel="Bald verbrauchen">
      <ul className="space-y-1 text-sm">
        {dringend.slice(0, 5).map((b) => (
          <li key={b.art === 'rest' ? `r${b.rest.id}` : b.zutatId} className="flex justify-between gap-2">
            <span>{b.art === 'rest' ? `Reste: ${rezeptById.get(b.rest.rezeptId)?.titel ?? 'Gericht'}` : zutatName(b.zutatId)}</span>
            <span className={FRISCHE_FARBE[b.frische.stufe]}>
              {b.frische.tage < 0 ? 'prüfen' : b.frische.tage === 0 ? 'heute' : 'morgen'}
            </span>
          </li>
        ))}
        {dringend.length > 5 && <li className="text-stone-500">… und {dringend.length - 5} weitere</li>}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Knopf
          onClick={() => {
            schliessen();
            navigiere('vorrat', 'bald');
          }}
        >
          Ansehen
        </Knopf>
        <Knopf art="leise" onClick={schliessen}>
          Später
        </Knopf>
      </div>
    </Fenster>
  );
}

/** Etwa einmal im Monat: Alle Angaben liegen nur auf diesem Gerät. */
function SicherungHinweis({ onZu }: { onZu: () => void }) {
  const { profil } = useNutzerdaten();
  return (
    <Fenster titel="Daten sichern?">
      <p className="text-sm leading-relaxed text-stone-700">
        Vorrat, Bewertungen und eigene Rezepte liegen nur auf diesem Handy.{' '}
        {profil.gesichertAm ? `Zuletzt gesichert: ${vorTagen(profil.gesichertAm)}.` : 'Du hast sie noch nie gesichert.'} Speichere
        die Datei zum Beispiel in „Dateien“ oder schick sie dir selbst.
      </p>
      <div className="flex flex-wrap gap-2">
        <Knopf
          onClick={async () => {
            if (!(await sichereDaten())) return;
            zeigeMeldung('Daten gesichert');
            onZu();
          }}
        >
          Jetzt sichern
        </Knopf>
        <Knopf
          art="leise"
          onClick={async () => {
            await speichereProfil({ sicherungSpaeterBis: Date.now() + SPAETER_TAGE * 86400000 });
            onZu();
          }}
        >
          Nächste Woche
        </Knopf>
      </div>
    </Fenster>
  );
}
