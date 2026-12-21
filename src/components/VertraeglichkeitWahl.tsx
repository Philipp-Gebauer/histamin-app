import type { Vertraeglichkeit } from '../domain/types';
import { VERTRAEGLICHKEIT_TEXT } from './texte';

const OPTIONEN: { wert: Vertraeglichkeit; symbol: string; farbe: string }[] = [
  { wert: 'gut', symbol: '🙂', farbe: 'ring-emerald-400 bg-emerald-50' },
  { wert: 'mittel', symbol: '😐', farbe: 'ring-amber-400 bg-amber-50' },
  { wert: 'schlecht', symbol: '🙁', farbe: 'ring-red-400 bg-red-50' },
];

/** Drei Gesichter: gut, leichte Beschwerden, Beschwerden. */
export function VertraeglichkeitWahl({ wert, onWahl }: { wert?: Vertraeglichkeit; onWahl: (v: Vertraeglichkeit) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {OPTIONEN.map((o) => (
        <button
          key={o.wert}
          type="button"
          onClick={() => onWahl(o.wert)}
          aria-pressed={wert === o.wert}
          className={`rounded-lg p-2 text-center text-xs ring-1 ${wert === o.wert ? `${o.farbe} ring-2` : 'bg-flaeche ring-stone-300'}`}
        >
          <span className="block text-2xl">{o.symbol}</span>
          {VERTRAEGLICHKEIT_TEXT[o.wert]}
        </button>
      ))}
    </div>
  );
}
