import { useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { tagMonat } from '../../components/texte';
import { Knopf } from '../../components/ui';
import { zutatName } from '../../data';
import { alsGekochtMerken, resteSpeichern, vorratAbziehen } from '../../db/dexie';
import { mengeText, verbrauchFuer } from '../../domain/mengen';
import { gleicheAb } from '../../domain/pantry';
import type { Rezept } from '../../domain/types';

/**
 * Nach dem Kochen: zeigt, was aus dem Vorrat abgezogen wird. Alles ist vorausgewählt und lässt sich abwählen.
 * Zutaten ohne eingetragene Menge kann man als „aufgebraucht“ markieren.
 */
export function VorratAbziehen({ rezept, portionen, onFertig }: { rezept: Rezept; portionen: number; onFertig: () => void }) {
  const daten = useNutzerdaten();
  // Wurde eine Zutat ersetzt (z. B. Hirse statt Reis), wird der Ersatz abgezogen.
  const ersatz = new Map(gleicheAb(rezept, daten.kontext).ersatz.map((e) => [e.fuer, e.durch]));
  // Zwei Zutaten können denselben Ersatz haben: dann zusammenzählen.
  const summe = new Map<string, number>();
  for (const v of verbrauchFuer(rezept, portionen, daten.kontext.grundvorrat)) {
    const id = ersatz.get(v.id) ?? v.id;
    if (daten.vorrat.has(id)) summe.set(id, (summe.get(id) ?? 0) + v.g);
  }
  const posten = [...summe].map(([id, g]) => ({ id, g }));
  const [abwahl, setAbwahl] = useState<Set<string>>(new Set());
  const [aufgebraucht, setAufgebraucht] = useState<Set<string>>(new Set());
  const [reste, setReste] = useState(0);
  const [resteEinfrieren, setResteEinfrieren] = useState(false);

  /** Reste übrig? Bei Histamin: bis morgen essen oder gleich einfrieren. */
  const resteBlock = (
    <div className="mt-3 rounded-lg bg-stone-100 p-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span>Reste übrig?</span>
        <span className="inline-flex items-center gap-1">
          <button type="button" className="h-10 w-9 text-lg text-teal-700" onClick={() => setReste(Math.max(0, reste - 1))} aria-label="Weniger Reste">
            −
          </button>
          <span className="min-w-20 text-center tabular-nums">
            {reste} Portion{reste === 1 ? '' : 'en'}
          </span>
          <button type="button" className="h-10 w-9 text-lg text-teal-700" onClick={() => setReste(reste + 1)} aria-label="Mehr Reste">
            +
          </button>
        </span>
      </div>
      {reste > 0 && (
        <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs text-stone-600">
          <input type="checkbox" checked={resteEinfrieren} onChange={() => setResteEinfrieren(!resteEinfrieren)} className="h-4 w-4 accent-teal-700" />
          gleich einfrieren (sonst: bis morgen essen – die App erinnert dich)
        </label>
      )}
    </div>
  );

  async function nachDemKochen() {
    await resteSpeichern(rezept.id, reste, resteEinfrieren);
    await alsGekochtMerken(rezept.id);
  }

  const umschalten = (menge: Set<string>, setzen: (s: Set<string>) => void, id: string) => {
    const neu = new Set(menge);
    if (neu.has(id)) neu.delete(id);
    else neu.add(id);
    setzen(neu);
  };

  async function abziehen() {
    const n = await vorratAbziehen(
      posten.filter((p) => !abwahl.has(p.id)).map((p) => ({ ...p, aufgebraucht: aufgebraucht.has(p.id) })),
    );
    await nachDemKochen();
    zeigeMeldung(n > 0 ? `Vorrat aktualisiert (${n} Zutat${n === 1 ? '' : 'en'})` : 'Vorrat unverändert');
    onFertig();
  }

  if (posten.length === 0)
    return (
      <div className="rounded-xl border border-stone-200 bg-flaeche p-3 text-sm">
        <p>Keine Zutat dieses Rezepts steht in deinem Vorrat – es gibt nichts abzuziehen.</p>
        {resteBlock}
        <Knopf
          className="mt-2"
          onClick={async () => {
            await nachDemKochen();
            onFertig();
          }}
        >
          Weiter zur Bewertung
        </Knopf>
      </div>
    );

  return (
    <div className="rounded-xl border border-stone-200 bg-flaeche p-3">
      <p className="mb-2 text-sm text-stone-600">
        Für {portionen} Portion{portionen === 1 ? '' : 'en'} wird aus dem Vorrat abgezogen. Abwählen, was nicht stimmt:
      </p>
      <ul className="divide-y divide-stone-100">
        {posten.map((p) => {
          const alt = daten.vorratMengen.get(p.id);
          const an = !abwahl.has(p.id);
          const packungen = daten.packungen.get(p.id) ?? [];
          return (
            <li key={p.id} className="py-1">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={an} onChange={() => umschalten(abwahl, setAbwahl, p.id)} className="h-5 w-5 accent-teal-700" />
                <span className={`flex-1 text-sm ${an ? '' : 'text-stone-400 line-through'}`}>
                  {zutatName(p.id)}
                  <span className="block text-xs text-stone-500">
                    {alt !== undefined
                      ? `− ${mengeText(p.id, p.g)} · bleibt ${alt - p.g > 0.5 ? mengeText(p.id, alt - p.g) : 'nichts (wird entfernt)'}`
                      : `Menge nicht eingetragen (${mengeText(p.id, p.g)} verbraucht)`}
                  </span>
                  {packungen.length > 1 && (
                    <span className="block text-xs text-stone-500">zuerst die Packung bis {tagMonat(packungen[0].frische.bis)}</span>
                  )}
                </span>
              </label>
              {an && alt === undefined && (
                <label className="ml-8 flex min-h-9 cursor-pointer items-center gap-2 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={aufgebraucht.has(p.id)}
                    onChange={() => umschalten(aufgebraucht, setAufgebraucht, p.id)}
                    className="h-4 w-4 accent-teal-700"
                  />
                  {packungen.length > 1 ? 'ältere Packung aufgebraucht – aus dem Vorrat nehmen' : 'aufgebraucht – aus dem Vorrat nehmen'}
                </label>
              )}
            </li>
          );
        })}
      </ul>
      {resteBlock}
      <div className="mt-2 flex flex-wrap gap-2">
        <Knopf onClick={abziehen}>Abziehen und bewerten</Knopf>
        <Knopf
          art="leise"
          onClick={async () => {
            await alsGekochtMerken(rezept.id);
            onFertig();
          }}
        >
          Überspringen
        </Knopf>
      </div>
    </div>
  );
}
