import { useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten, type BaldWeg as BaldWegEintrag } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { FRISCHE_FARBE, tagMonat } from '../../components/texte';
import { Abschnitt, FrischeLegende, Knopf, Leer, Zeitlinie } from '../../components/ui';
import { zutatName } from '../../data';
import { db, einfrieren, entfernePackung, resteEinfrieren } from '../../db/dexie';
import { einfrierbar, frischeText } from '../../domain/frische';
import { mengeText } from '../../domain/mengen';
import { PackungAendern } from './VorratZeile';

function Eintrag({ b }: { b: BaldWegEintrag }) {
  const { rezeptById } = useNutzerdaten();
  const [aendern, setAendern] = useState(false);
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
          <Zeitlinie anteil={b.frische.tage / 14} art={b.frische.stufe} />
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
  const p = b.packung;
  return (
    <li className="space-y-2 px-3 py-3">
      <div>
        <p className="font-medium">
          {zutatName(id)}
          {p.mengeG !== undefined && <span className="font-normal text-stone-500"> · {mengeText(id, p.mengeG)}</span>}
        </p>
        <p className={`text-xs ${farbe}`}>
          {frischeText(b.frische)}, bis {tagMonat(b.frische.bis)}
        </p>
        {b.weitere > 0 && <p className="text-xs text-stone-500">Dazu im Vorrat: {b.weitere === 1 ? 'eine Packung, die länger hält' : `${b.weitere} Packungen, die länger halten`}</p>}
        <Zeitlinie anteil={b.frische.tage / 14} art={b.frische.stufe} />
      </div>
      {aendern && <PackungAendern id={id} p={p} onZu={() => setAendern(false)} />}
      <div className="flex flex-wrap gap-2">
        <a href={href('aufbrauchen', id)} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white">
          Rezepte damit
        </a>
        {einfrierbar(id) && (
          <Knopf art="sekundaer" onClick={() => void einfrieren(id, p.schluessel).then(() => zeigeMeldung(`${zutatName(id)} eingefroren`))}>
            Einfrieren
          </Knopf>
        )}
        <Knopf art="sekundaer" onClick={() => setAendern(true)}>
          Hält länger
        </Knopf>
        <Knopf art="leise" onClick={() => entfernePackung(id, p.schluessel)}>
          Verbraucht / weg
        </Knopf>
      </div>
    </li>
  );
}

export function BaldWeg() {
  const { baldWeg } = useNutzerdaten();
  const zutatIds = [...new Set(baldWeg.flatMap((b) => (b.art === 'zutat' ? [b.zutatId] : [])))];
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
          <ul className="vorrat-liste divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {baldWeg.map((b) => (
              <Eintrag key={b.art === 'rest' ? `r${b.rest.id}` : b.zutatId + b.packung.schluessel} b={b} />
            ))}
          </ul>
        </>
      )}
      {baldWeg.length > 0 && (
        <div className="mt-3">
          <FrischeLegende />
        </div>
      )}
      <p className="mt-3 text-xs text-stone-500">
        Die Haltbarkeit sind vorsichtige Richtwerte ab dem Eintragen. Steht auf der Packung ein anderes Datum, tippe auf
        „Hält länger“.
      </p>
    </Abschnitt>
  );
}
