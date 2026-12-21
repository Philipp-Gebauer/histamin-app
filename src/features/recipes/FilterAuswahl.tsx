import { useEffect } from 'react';
import { Chip, Knopf } from '../../components/ui';
import { FILTER_GRUPPEN, filterUmschalten, SORTIERUNGEN, type Sortierung } from '../../domain/rezeptfilter';

export function FilterKnopf({ anzahl, onClick }: { anzahl: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={anzahl > 0 ? `Filter, ${anzahl} aktiv` : 'Filter'}
      className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${
        anzahl > 0 ? 'border-teal-700 text-teal-700' : 'border-stone-300 text-stone-600'
      } bg-flaeche`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
        <circle cx="16" cy="7" r="2.5" />
        <circle cx="8" cy="17" r="2.5" />
      </svg>
      {anzahl > 0 && (
        <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-teal-700 px-1 text-center text-xs font-bold leading-5 text-white" aria-hidden>
          {anzahl}
        </span>
      )}
    </button>
  );
}

/** Auswahl von unten; die Liste dahinter filtert sofort mit, der Knopf nennt die Trefferzahl. */
export function FilterAuswahl({
  aktiv,
  treffer,
  sortierung,
  onSortierung,
  onAendern,
  onZu,
}: {
  aktiv: string[];
  treffer: number;
  sortierung: Sortierung;
  onSortierung: (neu: Sortierung) => void;
  onAendern: (neu: string[]) => void;
  onZu: () => void;
}) {
  useEffect(() => {
    const taste = (e: KeyboardEvent) => e.key === 'Escape' && onZu();
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, [onZu]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onZu}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rezepte sortieren und filtern"
        className="flex max-h-[85%] w-full max-w-lg flex-col rounded-t-2xl bg-flaeche shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-4">
          <h2 className="text-lg font-semibold">Sortieren & filtern</h2>
          <button type="button" onClick={onZu} className="h-10 w-10 text-stone-500" aria-label="Schließen">
            ✕
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto px-4 py-2">
          <div role="group" aria-label="Sortieren">
            <p className="mb-2 text-sm font-medium text-stone-600">Sortieren</p>
            <div className="flex flex-wrap gap-2">
              {SORTIERUNGEN.map((s) => (
                <Chip key={s.id} aktiv={sortierung === s.id} onClick={() => onSortierung(s.id)}>
                  {s.text}
                </Chip>
              ))}
            </div>
          </div>
          {FILTER_GRUPPEN.map((g) => (
            <div key={g.titel} role="group" aria-label={g.titel}>
              <p className="mb-2 text-sm font-medium text-stone-600">{g.titel}</p>
              <div className="flex flex-wrap gap-2">
                {g.optionen.map((o) => (
                  <Chip key={o.id} aktiv={aktiv.includes(o.id)} onClick={() => onAendern(filterUmschalten(aktiv, o.id))}>
                    {o.text}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-stone-200 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
          <Knopf art="leise" disabled={aktiv.length === 0 && sortierung === 'empfohlen'}
            onClick={() => {
              onAendern([]);
              onSortierung('empfohlen');
            }}
         >
            Zurücksetzen
          </Knopf>
          <Knopf className="flex-1" onClick={onZu}>
            {treffer === 0 ? 'Keine Treffer' : `${treffer} Rezept${treffer === 1 ? '' : 'e'} anzeigen`}
          </Knopf>
        </div>
      </div>
    </div>
  );
}
