import { useNutzerdaten } from '../../app/nutzerdaten';
import { zeigeMeldung } from '../../app/meldung';
import { navigiere } from '../../app/router';
import { Abschnitt, Knopf, Kopf, Leer } from '../../components/ui';
import { zutatById, zutatName } from '../../data';
import { aufEinkaufsliste, zumVorrat } from '../../db/dexie';
import { leseGeteilt } from '../../domain/teilen';

export function Geteilt({ art, liste }: { art?: string; liste?: string }) {
  const daten = useNutzerdaten();
  const geteilt = leseGeteilt(art, liste, (id) => zutatById.has(id));

  if (!geteilt || geteilt.ids.length === 0)
    return (
      <div>
        <Kopf titel="Geteilte Liste" zurueckNach={['vorrat']} />
        <Abschnitt>
          <Leer>Dieser Link enthält keine bekannten Zutaten.</Leer>
        </Abschnitt>
      </div>
    );

  const { ids } = geteilt;
  const neuFuerListe = ids.filter((id) => !daten.einkauf.some((e) => e.zutatId === id && !e.erledigt));
  const neuFuerVorrat = ids.filter((id) => !daten.vorrat.has(id));

  return (
    <div>
      <Kopf titel={geteilt.art === 'einkauf' ? 'Geteilte Einkaufsliste' : 'Geteilter Vorrat'} zurueckNach={['vorrat']} />
      <Abschnitt>
        <p className="mb-2 text-sm text-stone-600">
          Jemand hat dir {ids.length} Zutat{ids.length === 1 ? '' : 'en'} geschickt. Wohin sollen sie?
        </p>
        <ul className="mb-3 flex flex-wrap gap-2">
          {ids.map((id) => (
            <li key={id} className="rounded-full bg-flaeche px-3 py-1 text-sm ring-1 ring-stone-300">
              {zutatName(id)}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Knopf
            disabled={neuFuerListe.length === 0}
            onClick={async () => {
              await aufEinkaufsliste(neuFuerListe);
              zeigeMeldung(`${neuFuerListe.length} auf die Einkaufsliste gesetzt`);
              navigiere('einkauf');
            }}
          >
            Auf meine Einkaufsliste{neuFuerListe.length < ids.length ? ` (${neuFuerListe.length} neu)` : ''}
          </Knopf>
          <Knopf
            art="sekundaer"
            disabled={neuFuerVorrat.length === 0}
            onClick={async () => {
              await zumVorrat(neuFuerVorrat);
              zeigeMeldung(`${neuFuerVorrat.length} in den Vorrat übernommen`);
              navigiere('vorrat');
            }}
          >
            In meinen Vorrat{neuFuerVorrat.length < ids.length ? ` (${neuFuerVorrat.length} neu)` : ''}
          </Knopf>
        </div>
        <p className="mt-3 text-xs text-stone-500">Deine eigenen Einträge bleiben erhalten, es wird nur ergänzt.</p>
        {!window.matchMedia('(display-mode: standalone)').matches && (
          <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900 ring-1 ring-amber-700/20">
            Du siehst das im Browser. Ist die App auf dem Home-Bildschirm installiert, hat sie eine eigene Liste: Dann
            die App öffnen und unter <b>Vorrat › Liste von jemand anderem übernehmen</b> den QR-Code scannen.
          </p>
        )}
      </Abschnitt>
    </div>
  );
}
