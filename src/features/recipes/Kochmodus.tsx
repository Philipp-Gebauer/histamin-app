import { useEffect, useState } from 'react';
import { menge } from '../../app/bewertung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href, navigiere } from '../../app/router';
import { Knopf, Kopf, Leer, Zeitlinie } from '../../components/ui';
import { zutatName } from '../../data';
import { minutenAusSchritt, zeitText } from '../../domain/kochen';

interface Timer {
  ende: number;
  minuten: number;
  schritt: number;
}

/** Aktuelle Zeit (außerhalb der Komponente, damit der React-Compiler sie nicht als Render-Aufruf wertet). */
const uhrzeit = () => Date.now();

let ton: AudioContext | undefined;
/** Beim Antippen des Timers vorbereiten: Das iPhone erlaubt Ton nur nach einer Berührung. */
function tonVorbereiten() {
  try {
    ton ??= new AudioContext();
    void ton.resume().catch(() => undefined);
  } catch {
    /* kein Ton möglich */
  }
}

function piepen() {
  try {
    tonVorbereiten();
    const ctx = ton!;
    [0, 0.4, 0.8].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.value = 0.2;
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.25);
    });
  } catch {
    /* kein Ton möglich */
  }
  navigator.vibrate?.([300, 150, 300, 150, 300]);
}

/** Großer Schritt-für-Schritt-Modus: Bildschirm bleibt an, Timer per Tipp. */
export function Kochmodus({ id, portionen }: { id: string; portionen?: string }) {
  const { rezeptById } = useNutzerdaten();
  const rezept = rezeptById.get(id);
  const [schritt, setSchritt] = useState(0);
  const [zutatenOffen, setZutatenOffen] = useState(false);
  const [timer, setTimer] = useState<Timer>();
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [fertigMeldung, setFertigMeldung] = useState('');

  // Bildschirm anlassen, solange der Kochmodus offen ist
  useEffect(() => {
    let sperre: WakeLockSentinel | undefined;
    let aus = false;
    const holen = () =>
      navigator.wakeLock
        ?.request('screen')
        .then((s) => {
          if (aus) void s.release();
          else sperre = s;
        })
        .catch(() => undefined);
    void holen();
    const sichtbar = () => document.visibilityState === 'visible' && void holen();
    document.addEventListener('visibilitychange', sichtbar);
    return () => {
      aus = true;
      document.removeEventListener('visibilitychange', sichtbar);
      void sperre?.release();
    };
  }, []);

  useEffect(() => {
    if (!timer) return;
    const t = window.setInterval(() => {
      const n = Date.now();
      setJetzt(n);
      if (n >= timer.ende) {
        piepen();
        setFertigMeldung(`Zeit ist um (Schritt ${timer.schritt + 1})!`);
        setTimer(undefined);
      }
    }, 500);
    return () => window.clearInterval(t);
  }, [timer]);

  if (!rezept)
    return (
      <div>
        <Kopf titel="Kochmodus" zurueckNach={['rezepte']} />
        <Leer>Rezept nicht gefunden.</Leer>
      </div>
    );

  const p = Number(portionen) || rezept.portionen;
  const faktor = p / rezept.portionen;
  const text = rezept.schritte[schritt] ?? '';
  const minuten = minutenAusSchritt(text);
  const letzter = schritt === rezept.schritte.length - 1;

  function timerStarten(min: number) {
    tonVorbereiten();
    const start = uhrzeit();
    setJetzt(start);
    setTimer({ ende: start + min * 60000, minuten: min, schritt });
  }

  return (
    <div className="flex min-h-full flex-col">
      <Kopf titel={rezept.titel} zurueckNach={['rezept', rezept.id]} />
      <div className="space-y-3 px-4 py-3">
        {timer && (
          <div className="flex items-center justify-between rounded-xl bg-teal-700 px-4 py-3 text-white" role="timer">
            <span className="text-sm">Timer Schritt {timer.schritt + 1}</span>
            <span className="text-2xl font-bold tabular-nums">{zeitText((timer.ende - jetzt) / 1000)}</span>
            <button type="button" className="min-h-10 px-2 text-sm underline" onClick={() => setTimer(undefined)}>
              Stopp
            </button>
          </div>
        )}
        {fertigMeldung && (
          <button type="button" className="w-full rounded-xl bg-amber-100 px-4 py-3 text-left font-semibold text-amber-900" onClick={() => setFertigMeldung('')}>
            ⏰ {fertigMeldung} <span className="font-normal">(antippen zum Schließen)</span>
          </button>
        )}

        <button type="button" className="text-sm text-teal-700 underline" onClick={() => setZutatenOffen(!zutatenOffen)}>
          {zutatenOffen ? 'Zutaten ausblenden' : `Zutaten für ${p} Portion${p === 1 ? '' : 'en'} anzeigen`}
        </button>
        {zutatenOffen && (
          <ul className="rounded-xl border border-stone-200 bg-flaeche p-3 text-base">
            {rezept.zutaten.map((z) => (
              <li key={z.id} className="flex justify-between gap-2 py-0.5">
                <span>
                  {zutatName(z.id)}
                  {z.optional && <span className="text-stone-500"> (optional)</span>}
                </span>
                <span className="text-stone-600">{menge(z.mengeG * faktor)}</span>
              </li>
            ))}
          </ul>
        )}

        <div>
          <p className="text-sm font-medium text-stone-500">
            Schritt {schritt + 1} von {rezept.schritte.length}
          </p>
          <Zeitlinie anteil={(schritt + 1) / rezept.schritte.length} />
        </div>
        <p className="min-h-40 text-2xl leading-snug">{text}</p>

        {minuten !== undefined && !timer && (
          <Knopf art="sekundaer" onClick={() => timerStarten(minuten)}>
            ⏱ Timer {minuten} Min starten
          </Knopf>
        )}
      </div>

      <div className="mt-auto grid grid-cols-2 gap-3 px-4 pb-4">
        <button
          type="button"
          disabled={schritt === 0}
          onClick={() => setSchritt(schritt - 1)}
          className="min-h-16 rounded-xl bg-flaeche text-lg font-medium ring-1 ring-stone-300 disabled:opacity-40"
        >
          ← Zurück
        </button>
        {letzter ? (
          <a href={href('rezept', rezept.id, 'gekocht', String(p))} className="flex min-h-16 items-center justify-center rounded-xl bg-teal-700 text-lg font-semibold text-white">
            Fertig – Gekocht!
          </a>
        ) : (
          <button type="button" onClick={() => setSchritt(schritt + 1)} className="min-h-16 rounded-xl bg-teal-700 text-lg font-semibold text-white">
            Weiter →
          </button>
        )}
      </div>
      <button type="button" className="pb-4 text-sm text-stone-500 underline" onClick={() => navigiere('rezept', rezept.id)}>
        Kochmodus beenden
      </button>
    </div>
  );
}
