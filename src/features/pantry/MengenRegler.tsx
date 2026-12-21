import { zutatName } from '../../data';
import { setzeMenge } from '../../db/dexie';
import { einheitFuer, mengeText, schrittG } from '../../domain/mengen';

/** − Menge + ; Tippen auf die Zahl erlaubt eine genaue Eingabe. Ohne Menge: „Menge?“. */
export function MengenRegler({
  id,
  mengeG,
  setzen = setzeMenge,
  frage = 'Wie viel',
}: {
  id: string;
  mengeG: number | undefined;
  setzen?: (id: string, g: number | undefined) => Promise<void>;
  frage?: string;
}) {
  const schritt = schrittG(id);
  const e = einheitFuer(id);
  const einheit = e.art === 'stk' ? 'Stück' : e.art === 'ml' ? 'ml' : 'g';

  function eingeben() {
    const vorher = mengeG === undefined ? '' : String(e.art === 'stk' ? Math.round((mengeG / e.g) * 2) / 2 : Math.round(mengeG));
    const antwort = window.prompt(`${frage} ${zutatName(id)}? (in ${einheit}, leer = unbekannt)`, vorher);
    if (antwort === null) return;
    const zahl = Number(antwort.replace(',', '.'));
    if (!antwort.trim()) void setzen(id, undefined);
    else if (zahl > 0) void setzen(id, e.art === 'stk' ? zahl * e.g : zahl);
  }

  if (mengeG === undefined)
    return (
      <button type="button" onClick={eingeben} className="min-h-10 rounded-lg px-2 text-xs text-stone-500 ring-1 ring-stone-300">
        Menge?
      </button>
    );
  return (
    <span className="inline-flex items-center gap-0.5">
      <button
        type="button"
        onClick={() => void setzen(id, mengeG - schritt > 0 ? mengeG - schritt : undefined)}
        className="h-10 w-9 rounded-lg text-lg text-teal-700"
        aria-label={`${zutatName(id)} weniger`}
      >
        −
      </button>
      <button type="button" onClick={eingeben} className="min-h-10 min-w-16 rounded-lg px-1 text-center font-medium tabular-nums">
        {mengeText(id, mengeG)}
      </button>
      <button
        type="button"
        onClick={() => void setzen(id, mengeG + schritt)}
        className="h-10 w-9 rounded-lg text-lg text-teal-700"
        aria-label={`${zutatName(id)} mehr`}
      >
        +
      </button>
    </span>
  );
}
