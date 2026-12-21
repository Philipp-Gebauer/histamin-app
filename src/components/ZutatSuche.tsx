import { useState } from 'react';
import { useNutzerdaten } from '../app/nutzerdaten';
import { zutatenSuche } from '../data';
import { zutatStufe } from '../domain/rating';
import type { Ausnahmen, Zutat } from '../domain/types';
import { StufenBadge } from './ui';

interface Props {
  onWahl: (z: Zutat) => void;
  platzhalter?: string;
  ausnahmen?: Ausnahmen;
  ausblenden?: Set<string>;
}

/** Suchfeld, das eine Zutat aus der Liste auswählt (Tippfehler und Synonyme erlaubt). */
export function ZutatSuche({ onWahl, platzhalter = 'Zutat suchen …', ausnahmen = {}, ausblenden }: Props) {
  const { kriterien } = useNutzerdaten();
  const [text, setText] = useState('');
  const treffer = zutatenSuche
    .suche(text, 12)
    .flatMap((t) => (t.art === 'zutat' ? [t.zutat] : []))
    .filter((z) => !ausblenden?.has(z.id));

  return (
    <div className="relative">
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={platzhalter}
        className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base outline-none focus:border-teal-600"
        enterKeyHint="search"
      />
      {treffer.length === 0 && text.trim().length >= 3 && (
        <p className="absolute inset-x-0 top-full z-20 mt-1 rounded-lg border border-stone-200 bg-flaeche px-3 py-2 text-sm text-stone-600 shadow-lg">
          Nichts Passendes gefunden. Versuch ein allgemeineres Wort, z. B. „Käse“ oder „Nüsse“.
        </p>
      )}
      {treffer.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-stone-200 bg-flaeche shadow-lg">
          {treffer.map((z) => (
            <li key={z.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left active:bg-stone-100"
                onClick={() => {
                  onWahl(z);
                  setText('');
                }}
              >
                <span>
                  {z.name}
                  <span className="ml-2 text-xs text-stone-400">{z.kategorie}</span>
                </span>
                <StufenBadge stufe={zutatStufe(z, ausnahmen, kriterien)} klein />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
