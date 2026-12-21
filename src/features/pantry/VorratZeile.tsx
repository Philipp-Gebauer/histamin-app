import { useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten, type PackungMitFrische } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { PackungDialog } from '../../components/PackungDialog';
import { FRISCHE_FARBE, tagMonat } from '../../components/texte';
import { StufenBadge, Zeitlinie } from '../../components/ui';
import { zutatById, zutatName } from '../../data';
import { aenderePackung, db, entfernePackung, packungenHinzufuegen } from '../../db/dexie';
import { frischeText } from '../../domain/frische';
import { mengeText } from '../../domain/mengen';
import { zutatStufe } from '../../domain/rating';
import { MengenRegler } from './MengenRegler';

/** Dialog „Neu gekauft“: legt eine Packung mit eigenem Datum dazu, das Vorhandene behält seins. */
export function NeuGekauft({ id, onZu }: { id: string; onZu: () => void }) {
  return (
    <PackungDialog
      zutatId={id}
      titel={`${zutatName(id)} neu gekauft`}
      onSpeichern={async (p) => {
        await packungenHinzufuegen([{ zutatId: id, ...p }]);
        zeigeMeldung(`${zutatName(id)} dazugelegt, das Vorhandene behält sein Datum`);
      }}
      onZu={onZu}
    />
  );
}

/** Dialog „Packung ändern“: Menge und Datum genau dieser Packung. */
export function PackungAendern({ id, p, onZu }: { id: string; p: PackungMitFrische; onZu: () => void }) {
  return (
    <PackungDialog
      zutatId={id}
      titel={`${zutatName(id)} ändern`}
      start={{ mengeG: p.mengeG, haltbarBis: p.haltbarBis }}
      onSpeichern={(neu) => aenderePackung(id, p.schluessel, neu)}
      onZu={onZu}
    />
  );
}

export function VorratZeile({ id }: { id: string }) {
  const daten = useNutzerdaten();
  const [neu, setNeu] = useState(false);
  const [aendern, setAendern] = useState<PackungMitFrische>();
  const packungen = daten.packungen.get(id) ?? [];
  const mehrere = packungen.length > 1;
  const gesamt = daten.vorratMengen.get(id);

  const haltbarkeit = (p: PackungMitFrische) => (
    <button type="button" onClick={() => setAendern(p)} className={`min-h-8 text-left ${FRISCHE_FARBE[p.frische.stufe]}`} aria-label={`${zutatName(id)}, ${frischeText(p.frische)}: Menge und Datum ändern`}>
      {mehrere && <b className="font-medium">{p.mengeG !== undefined ? mengeText(id, p.mengeG) : 'Menge offen'} </b>}
      {frischeText(p.frische)} <span className="underline decoration-dotted underline-offset-2">bis {tagMonat(p.frische.bis)}</span>
    </button>
  );

  return (
    <li className="vorrat-zeile py-1 pl-3 pr-1 text-sm">
      <div className="flex min-h-11 items-center gap-2">
        <a href={href('check', 'zutat', id)} className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="zeile-titel truncate">{zutatName(id)}</span>
          <StufenBadge stufe={zutatStufe(zutatById.get(id)!, daten.ausnahmen)} klein />
        </a>
        {mehrere && gesamt === undefined ? (
          <span className="px-2 text-xs text-stone-500">Menge teils offen</span>
        ) : (
          <MengenRegler id={id} mengeG={gesamt} />
        )}
        <button type="button" onClick={() => db.vorrat.delete(id)} className="min-h-10 px-2 text-stone-400" aria-label={`${zutatName(id)} ganz entfernen`}>
          ✕
        </button>
      </div>
      {mehrere && (
        <ul className="text-xs">
          {packungen.map((p) => (
            <li key={p.schluessel}>
              <span className="flex items-center justify-between gap-2">
                {haltbarkeit(p)}
                <button
                  type="button"
                  onClick={() => entfernePackung(id, p.schluessel)}
                  className="min-h-9 px-2 text-teal-700"
                  aria-label={`${zutatName(id)} bis ${tagMonat(p.frische.bis)} verbraucht`}
                >
                  verbraucht
                </button>
              </span>
              <Zeitlinie anteil={p.frische.tage / 14} art={p.frische.stufe} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-x-4 text-xs text-teal-700">
        {!mehrere && packungen[0] && haltbarkeit(packungen[0])}
        <button type="button" className="min-h-8" onClick={() => setNeu(true)}>
          + Neu gekauft
        </button>
        <a href={href('aufbrauchen', id)} className="flex min-h-8 items-center">
          Rezepte damit
        </a>
      </div>
      {!mehrere && packungen[0] && <Zeitlinie anteil={packungen[0].frische.tage / 14} art={packungen[0].frische.stufe} />}
      {neu && <NeuGekauft id={id} onZu={() => setNeu(false)} />}
      {aendern && <PackungAendern id={id} p={aendern} onZu={() => setAendern(undefined)} />}
    </li>
  );
}
