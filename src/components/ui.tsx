import { useRef, type CSSProperties, type ReactNode } from 'react';
import { zurueck } from '../app/router';
import type { Ampel, HistaminStufe, Sicherheit, Warnmarke } from '../domain/types';
import { STUFEN_TEXT, WARNMARKEN_TEXT } from './texte';


const STUFEN_FARBE: Record<HistaminStufe, string> = {
  0: 'bg-emerald-100 text-emerald-800 ring-emerald-300',
  1: 'bg-lime-100 text-lime-800 ring-lime-300',
  2: 'bg-amber-100 text-amber-900 ring-amber-300',
  3: 'bg-red-100 text-red-800 ring-red-300',
};

export function StufenBadge({ stufe, persoenlich, klein }: { stufe: HistaminStufe; persoenlich?: boolean; klein?: boolean }) {
  return (
    <span
      data-stufe={stufe}
      className={`stufe inline-flex shrink-0 items-center gap-1 rounded-full font-medium ring-1 ${STUFEN_FARBE[stufe]} ${
        klein ? 'px-1.5 py-0 text-[11px]' : 'px-2 py-0.5 text-xs'
      }`}
      title={`Histamin-Stufe ${stufe}: ${STUFEN_TEXT[stufe]}`}
    >
      {stufe}
      {!klein && <span>· {STUFEN_TEXT[stufe]}</span>}
      {persoenlich && <span title="persönliche Ausnahme">· pers.</span>}
    </span>
  );
}


export function Warnmarken({ marken, lang }: { marken: Warnmarke[]; lang?: boolean }) {
  if (marken.length === 0) return null;
  if (lang)
    return (
      <ul className="space-y-1 text-sm">
        {marken.map((m) => (
          <li key={m} className="flex gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-stone-200 text-xs font-bold">
              {m}
            </span>
            {WARNMARKEN_TEXT[m]}
          </li>
        ))}
      </ul>
    );
  return (
    <span className="inline-flex gap-0.5">
      {marken.map((m) => (
        <span key={m} title={WARNMARKEN_TEXT[m]} className="rounded bg-stone-200 px-1 text-[11px] font-bold text-stone-700">
          {m}
        </span>
      ))}
    </span>
  );
}

const AMPEL: Record<Ampel, { text: string; farbe: string }> = {
  gruen: { text: 'FODMAP grün', farbe: 'bg-emerald-500' },
  gelb: { text: 'FODMAP gelb', farbe: 'bg-amber-400' },
  rot: { text: 'FODMAP rot', farbe: 'bg-red-500' },
};

export function FodmapAmpel({ ampel, mitText }: { ampel: Ampel; mitText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-stone-600" title={AMPEL[ampel].text}>
      <span className={`h-2.5 w-2.5 rounded-full ${AMPEL[ampel].farbe}`} />
      {mitText && AMPEL[ampel].text}
    </span>
  );
}

export function SicherheitHinweis({ sicherheit }: { sicherheit: Sicherheit }) {
  return sicherheit === 'gut_belegt' ? (
    <span className="text-xs text-stone-500">Bewertung gut belegt</span>
  ) : (
    <span className="text-xs text-amber-700">Studienlage uneinheitlich – individuell ausprobieren</span>
  );
}


export function Sterne({ wert, onWahl, groesse = 'text-lg' }: { wert?: number; onWahl?: (n: 1 | 2 | 3 | 4 | 5) => void; groesse?: string }) {
  return (
    <span className={`inline-flex ${groesse}`} aria-label={wert ? `${wert.toFixed(1)} von 5 Sternen` : 'nicht bewertet'}>
      {([1, 2, 3, 4, 5] as const).map((n) => {
        const voll = (wert ?? 0) >= n - 0.25;
        const stern = <span className={voll ? 'text-amber-500' : 'text-stone-300'}>★</span>;
        return onWahl ? (
          <button key={n} type="button" onClick={() => onWahl(n)} className="px-0.5" aria-label={`${n} Sterne`}>
            {stern}
          </button>
        ) : (
          <span key={n}>{stern}</span>
        );
      })}
    </span>
  );
}

export function Kopf({ titel, zurueckNach, rechts }: { titel: string; zurueckNach?: string[]; rechts?: ReactNode }) {
  return (
    <header className="kopf sticky top-0 z-10 flex items-center gap-2 border-b border-stone-200 bg-stone-50/95 px-3 py-2 backdrop-blur">
      {zurueckNach && (
        <button
          type="button"
          onClick={() => zurueck(zurueckNach)}
          className="-ml-1 rounded-full px-2 py-1 text-xl text-teal-700"
          aria-label="Zurück"
        >
          ‹
        </button>
      )}
      <h1 className="flex-1 truncate text-lg font-semibold">{titel}</h1>
      {rechts}
    </header>
  );
}

export function Abschnitt({ titel, children, rechts }: { titel?: string; children: ReactNode; rechts?: ReactNode }) {
  return (
    <section className="px-4 py-3">
      {titel && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="abschnitt-titel text-sm font-semibold uppercase tracking-wide text-stone-500">{titel}</h2>
          {rechts}
        </div>
      )}
      {children}
    </section>
  );
}

export function Karte({ children, href, className = '' }: { children: ReactNode; href?: string; className?: string }) {
  const cls = `karte block rounded-xl border border-stone-200 bg-flaeche p-3 shadow-sm ${className}`;
  return href ? (
    <a href={href} className={`${cls} active:bg-stone-100`}>
      {children}
    </a>
  ) : (
    <div className={cls}>{children}</div>
  );
}

export function Knopf({
  children,
  onClick,
  art = 'primaer',
  disabled,
  className = '',
}: {
  children: ReactNode;
  /** Gibt die Funktion ein Promise zurück, sind weitere Tipps bis zum Ende gesperrt (kein doppeltes Speichern). */
  onClick?: () => unknown;
  art?: 'primaer' | 'sekundaer' | 'gefahr' | 'leise';
  disabled?: boolean;
  className?: string;
}) {
  const laeuft = useRef(false);
  async function klick() {
    if (laeuft.current) return;
    laeuft.current = true;
    try {
      await onClick?.();
    } finally {
      laeuft.current = false;
    }
  }
  const stile = {
    primaer: 'bg-teal-700 text-white active:bg-teal-800',
    sekundaer: 'bg-flaeche text-teal-800 ring-1 ring-teal-700/40 active:bg-teal-50',
    gefahr: 'bg-flaeche text-red-700 ring-1 ring-red-300 active:bg-red-50',
    leise: 'text-teal-700 active:bg-teal-50',
  };
  return (
    <button
      type="button"
      onClick={klick}
      disabled={disabled}
      className={`rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-40 ${stile[art]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Chip({ children, aktiv, onClick }: { children: ReactNode; aktiv?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`chip shrink-0 rounded-full px-3 py-1 text-sm ring-1 ${
        aktiv ? 'bg-teal-700 text-white ring-teal-700' : 'bg-flaeche text-stone-700 ring-stone-300'
      }`}
    >
      {children}
    </button>
  );
}

/** Zeit als Linie: Länge = Kochzeit oder Resthaltbarkeit (dann färbt `art`). Die Zahl steht immer auch als Text daneben. */
export function Zeitlinie({ anteil, art = 'zeit', motiv }: { anteil: number; art?: string; /** Bild am Ende der Linie, nur im Design „Fruit“ */ motiv?: string }) {
  return <span className="zeitlinie" data-art={art} data-motiv={motiv} style={{ '--anteil': Math.min(1, Math.max(0.02, anteil)) } as CSSProperties} aria-hidden />;
}

/** Farberklärung der Haltbarkeitslinien. */
export function FrischeLegende() {
  const farben = [
    ['ok', 'hält noch'],
    ['bald', 'bald'],
    ['heute', 'heute'],
    ['abgelaufen', 'abgelaufen'],
  ];
  return (
    <div className="text-xs text-stone-500">
      <p>Linie = wie lange es noch hält, volle Länge ab 2 Wochen</p>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
        {farben.map(([art, text]) => (
          <span key={art} className="inline-flex items-center gap-1">
            <span className="frische-punkt" data-art={art} aria-hidden />
            {text}
          </span>
        ))}
      </p>
    </div>
  );
}

export function Leer({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-sm text-stone-500">{children}</p>;
}

