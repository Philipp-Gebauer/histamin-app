import { useState } from 'react';
import { zutatById, zutatName } from '../data';
import { haltbarkeitTage } from '../domain/frische';
import { einheitFuer, schrittG } from '../domain/mengen';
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
  hinweis,
  knopf = 'Speichern',
  onSpeichern,
  onZu,
}: {
  zutatId: string;
  titel: string;
  start?: PackungAngabe;
  /** Steht über den Feldern, z. B. was schon im Vorrat ist. */
  hinweis?: string;
  knopf?: string;
  onSpeichern: (p: PackungAngabe) => unknown;
  onZu: () => void;
}) {
  const e = einheitFuer(zutatId);
  const [menge, setMenge] = useState(alsText(zutatId, start.mengeG));
  const [datum, setDatum] = useState(start.haltbarBis === undefined ? '' : datumSchluessel(new Date(start.haltbarBis)));
  const tage = haltbarkeitTage(zutatById.get(zutatId));
  const zahl = Number(menge.replace(',', '.'));
  const mengeFalsch = menge.trim() !== '' && !(zahl > 0);

  /** Eins mehr oder weniger (Stück, sonst 100 g bzw. ml). */
  function schritt(richtung: 1 | -1) {
    const weite = e.art === 'stk' ? 1 : schrittG(zutatId);
    const neu = (zahl > 0 ? zahl : 0) + richtung * weite;
    if (neu > 0) setMenge(String(neu).replace('.', ','));
  }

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
        {hinweis && <p className="text-sm text-stone-600">{hinweis}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div className="text-sm">
            <label htmlFor="packung-menge" className="mb-1 block font-medium">
              Menge ({e.art === 'stk' ? 'Stück' : e.art})
            </label>
            <div className="flex rounded-lg border border-stone-300 bg-flaeche">
              <button type="button" onClick={() => schritt(-1)} className="h-11 w-10 shrink-0 text-lg text-teal-700" aria-label="Menge verringern">
                −
              </button>
              <input
                id="packung-menge"
                type="text"
                inputMode="decimal"
                value={menge}
                onChange={(ev) => setMenge(ev.target.value)}
                onFocus={(ev) => ev.target.select()}
                placeholder="offen"
                aria-invalid={mengeFalsch}
                className="h-11 w-full min-w-0 bg-transparent text-center text-base"
              />
              <button type="button" onClick={() => schritt(1)} className="h-11 w-10 shrink-0 text-lg text-teal-700" aria-label="Menge erhöhen">
                +
              </button>
            </div>
          </div>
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
          {knopf}
        </Knopf>
      </div>
    </Blatt>
  );
}
