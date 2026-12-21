import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten, type BaldWeg as BaldWegEintrag } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { FRISCHE_FARBE } from '../../components/texte';
import { Abschnitt, Knopf, Leer } from '../../components/ui';
import { zutatName } from '../../data';
import { db, einfrieren, resteEinfrieren, setzeHaltbarBis } from '../../db/dexie';
import { einfrierbar, frischeText } from '../../domain/frische';
import { mengeText } from '../../domain/mengen';

/** „Hält länger“: Datum von der Packung eintragen (TT.MM. oder TT.MM.JJJJ). */
function datumAbfragen(id: string) {
  const antwort = window.prompt(`Bis wann hält ${zutatName(id)}? (z. B. 12.12.)`);
  if (!antwort) return;
  const m = antwort.trim().match(/^(\d{1,2})\.(\d{1,2})\.?(\d{4}|\d{2})?$/);
  if (!m) {
    zeigeMeldung('Bitte als Datum eingeben, z. B. 12.12.');
    return;
  }
  const heute = new Date();
  const jahr = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : heute.getFullYear();
  const d = new Date(jahr, Number(m[2]) - 1, Number(m[1]), 12);
  if (d.getDate() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1) {
    zeigeMeldung('Dieses Datum gibt es nicht. Bitte noch einmal eingeben.');
    return;
  }
  // Ohne Jahr und schon vorbei (z. B. im Dezember „05.01.“): nächstes Jahr
  if (!m[3] && d.getTime() < heute.getTime() - 86400000) d.setFullYear(jahr + 1);
  void setzeHaltbarBis(id, d.getTime());
  zeigeMeldung(`${zutatName(id)} hält bis ${d.toLocaleDateString('de-DE')}`);
}

function Eintrag({ b }: { b: BaldWegEintrag }) {
  const { rezeptById, vorratMengen } = useNutzerdaten();
  const farbe = FRISCHE_FARBE[b.frische.stufe];

  if (b.art === 'rest') {
    const r = rezeptById.get(b.rest.rezeptId);
    const id = b.rest.id!;
    return (
      <li className="space-y-2 px-3 py-3">
        <div>
          <p className="font-medium">
            Reste: {r?.titel ?? 'Gericht'} · {b.rest.portionen} Portion{b.rest.portionen === 1 ? '' : 'en'}
          </p>
          <p className={`text-xs ${farbe}`}>
            {b.frische.stufe === 'abgelaufen'
              ? 'älter als einen Tag – lieber nicht mehr essen'
              : b.frische.tage === 0
                ? 'heute essen oder einfrieren'
                : 'bis morgen essen oder einfrieren'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Knopf art="sekundaer" onClick={() => void db.reste.delete(id).then(() => zeigeMeldung('Reste ausgetragen'))}>
            Gegessen
          </Knopf>
          <Knopf art="sekundaer" onClick={() => void resteEinfrieren(id).then(() => zeigeMeldung('In den Tiefkühler gelegt'))}>
            Einfrieren
          </Knopf>
          <Knopf art="leise" onClick={() => void db.reste.delete(id)}>
            Weggeworfen
          </Knopf>
        </div>
      </li>
    );
  }

  const id = b.zutatId;
  const menge = vorratMengen.get(id);
  return (
    <li className="space-y-2 px-3 py-3">
      <div>
        <p className="font-medium">
          {zutatName(id)}
          {menge !== undefined && <span className="font-normal text-stone-500"> · {mengeText(id, menge)}</span>}
        </p>
        <p className={`text-xs ${farbe}`}>{frischeText(b.frische)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={href('aufbrauchen', id)} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white">
          Rezepte damit
        </a>
        {einfrierbar(id) && (
          <Knopf art="sekundaer" onClick={() => void einfrieren(id).then(() => zeigeMeldung(`${zutatName(id)} eingefroren`))}>
            Einfrieren
          </Knopf>
        )}
        <Knopf art="sekundaer" onClick={() => datumAbfragen(id)}>
          Hält länger
        </Knopf>
        <Knopf art="leise" onClick={() => void db.vorrat.delete(id)}>
          Verbraucht / weg
        </Knopf>
      </div>
    </li>
  );
}

export function BaldWeg() {
  const { baldWeg } = useNutzerdaten();
  const zutatIds = baldWeg.flatMap((b) => (b.art === 'zutat' ? [b.zutatId] : []));
  return (
    <Abschnitt>
      <p className="mb-2 text-sm text-stone-600">
        Was bald verbraucht werden sollte – zuerst das Dringendste. Bei Histamin gilt: lieber früher essen oder einfrieren.
      </p>
      {baldWeg.length === 0 ? (
        <Leer>Alles frisch. Hier erscheint, was bald verbraucht werden sollte.</Leer>
      ) : (
        <>
          {zutatIds.length > 1 && (
            <a href={href('aufbrauchen', zutatIds.join(','))} className="mb-3 inline-block text-sm font-medium text-teal-700 underline">
              Rezepte, die möglichst viel davon verbrauchen
            </a>
          )}
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {baldWeg.map((b) => (
              <Eintrag key={b.art === 'rest' ? `r${b.rest.id}` : b.zutatId} b={b} />
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-xs text-stone-500">
        Die Haltbarkeit sind vorsichtige Richtwerte ab dem Eintragen. Steht auf der Packung ein anderes Datum, tippe auf
        „Hält länger“.
      </p>
    </Abschnitt>
  );
}
