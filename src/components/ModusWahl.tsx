import { MODI } from '../domain/modus';
import type { Modus } from '../domain/types';

/** Noah, Hannah oder Nina: worauf die App achtet. */
export function ModusWahl({ wert, onWahl }: { wert?: Modus; onWahl: (m: Modus) => void }) {
  return (
    <div role="radiogroup" aria-label="Ernährungsmodus" className="space-y-2">
      {MODI.map((m) => (
        <label
          key={m.id}
          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${wert === m.id ? 'border-teal-700 bg-teal-50' : 'border-stone-200 bg-flaeche'}`}
        >
          <input type="radio" name="modus" checked={wert === m.id} onChange={() => onWahl(m.id)} className="mt-0.5 h-5 w-5 shrink-0 accent-teal-700" />
          <span>
            <span className="font-medium">{m.name}</span> <span className="text-sm text-stone-600">· {m.kurz}</span>
            <span className="block text-xs text-stone-500">{m.text}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
