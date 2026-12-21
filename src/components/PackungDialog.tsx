import { useState } from 'react';
import { zutatById, zutatName } from '../data';
import { haltbarkeitTage } from '../domain/frische';
import { einheitFuer } from '../domain/mengen';
import { datumSchluessel } from '../domain/wochenplan';
import { Blatt } from './Blatt';
import { Knopf } from './ui';

export interface PackungAngabe {
  mengeG?: number;
  haltbarBis?: number;
}

const alsText = (id: string, g: number | undefined) => {
  if (g === undefined) return '';
  const e = einheitFuer(id);
  return String(e.art === 'stk' ? Math.round((g / e.g) * 2) / 2 : Math.round(g)).replace('.', ',');
};

/** Menge und Haltbarkeitsdatum einer Packung eingeben. Beides darf leer bleiben. */
export function PackungDialog({
  zutatId,
  titel,
  start = {},
  onSpeichern,
  onZu,
}: {
  zutatId: string;
  titel: string;
  start?: PackungAngabe;
  onSpeichern: (p: PackungAngabe) => unknown;
  onZu: () => void;
}) {
  const e = einheitFuer(zutatId);
  const [menge, setMenge] = useState(alsText(zutatId, start.mengeG));
  const [datum, setDatum] = useState(start.haltbarBis === undefined ? '' : datumSchluessel(new Date(start.haltbarBis)));
  const tage = haltbarkeitTage(zutatById.get(zutatId));
  const zahl = Number(menge.replace(',', '.'));
  const mengeFalsch = menge.trim() !== '' && !(zahl > 0);

  async function speichern() {
    const [j, m, t] = datum.split('-').map(Number);
    // Unverändertes nicht neu runden
    const mengeG = menge === alsText(zutatId, start.mengeG) ? start.mengeG : menge.trim() ? Math.round(e.art === 'stk' ? zahl * e.g : zahl) : undefined;
    await onSpeichern({ mengeG, haltbarBis: datum ? new Date(j, m - 1, t, 12).getTime() : undefined });
    onZu();
  }

  return (
    <Blatt titel={titel} onZu={onZu}>
      <div className="space-y-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Menge ({e.art === 'stk' ? 'Stück' : e.art})</span>
            <input
              type="text"
              inputMode="decimal"
              value={menge}
              onChange={(ev) => setMenge(ev.target.value)}
              placeholder="unbekannt"
              aria-invalid={mengeFalsch}
              className="h-11 w-full rounded-lg border border-stone-300 bg-flaeche px-3 text-base"
            />
          </label>
          <label className="block min-w-0 text-sm">
            <span className="mb-1 block font-medium">Hält bis</span>
            <input
              type="date"
              value={datum}
              onChange={(ev) => setDatum(ev.target.value)}
              className="h-11 w-full min-w-0 rounded-lg border border-stone-300 bg-flaeche px-3 text-base"
            />
          </label>
        </div>
        <p className="text-xs text-stone-500">
          {mengeFalsch
            ? 'Bitte eine Zahl eingeben oder die Menge leer lassen.'
            : `Ohne Datum rechnet die App mit ${tage === 0 ? 'heute' : tage === 1 ? 'einem Tag' : `${tage} Tagen`} als Richtwert für ${zutatName(zutatId)}.`}
        </p>
        <Knopf className="w-full" disabled={mengeFalsch} onClick={speichern}>
          Speichern
        </Knopf>
      </div>
    </Blatt>
  );
}
