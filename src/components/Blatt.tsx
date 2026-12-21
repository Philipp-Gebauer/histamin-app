import { useEffect, type ReactNode } from 'react';

/** Fenster, das von unten hereinkommt. Schließt per ✕, Tipp daneben oder Escape. */
export function Blatt({ titel, label = titel, onZu, children }: { titel: string; label?: string; onZu: () => void; children: ReactNode }) {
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
        aria-label={label}
        className="blatt flex max-h-[85%] w-full max-w-lg flex-col rounded-t-2xl bg-flaeche shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-4">
          <h2 className="text-lg font-semibold">{titel}</h2>
          <button type="button" onClick={onZu} className="h-10 w-10 text-stone-500" aria-label="Schließen">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
