import { KRITERIEN, MODI, NUR_HISTAMIN, schalteUm, waehleModus } from '../domain/modus';
import type { Kriterien, Modus } from '../domain/types';
import { Chip } from './ui';

interface Props {
  /** Fehlt beim ersten Start, bis etwas gewählt ist. */
  wahl?: { modus: Modus; kriterien: Kriterien; eigene?: Partial<Kriterien> };
  onWahl: (w: ReturnType<typeof waehleModus>) => void;
}

/** Presets Noah, Hannah, Nina oder eine eigene Auswahl; darunter jeder Teil als einzelner Schalter. */
export function ModusWahl({ wahl, onWahl }: Props) {
  const k = wahl?.kriterien;
  return (
    <div className="space-y-2">
      <div role="group" aria-label="Auswahl" className="flex flex-wrap gap-2">
        {MODI.map((m) => (
          <Chip key={m.id} aktiv={wahl?.modus === m.id} onClick={() => onWahl(waehleModus(m.id, k ?? NUR_HISTAMIN, wahl?.eigene))}>
            {m.name}
          </Chip>
        ))}
      </div>
      <p className="text-sm text-stone-600">
        {MODI.find((m) => m.id === wahl?.modus)?.text ??
          'Noah: Histamin und FODMAP. Hannah: Fructose, Lactose, Gluten. Nina: keine Einschränkungen. Oder stell dir unter „Eigene“ selbst etwas zusammen.'}
      </p>
      {k && (
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
          {KRITERIEN.map((x) => (
            <li key={x.id}>
              <label className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5">
                <span>
                  <span className="font-medium">{x.name}</span>
                  <span className="block text-xs text-stone-500">{x.text}</span>
                </span>
                <input type="checkbox" checked={k[x.id]} onChange={() => onWahl(schalteUm(x.id, k))} className="h-6 w-6 shrink-0 accent-teal-700" />
              </label>
            </li>
          ))}
        </ul>
      )}
      {k && wahl.modus !== 'eigen' && <p className="text-xs text-stone-500">Änderst du einen Schalter, wird daraus deine eigene Auswahl.</p>}
    </div>
  );
}
