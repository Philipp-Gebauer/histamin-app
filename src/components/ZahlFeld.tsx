import { useState } from 'react';

/** Zahlenfeld, das sich beim Tippen leeren lässt (sonst wird aus „100“ löschen und „250“ tippen „1250“). */
export function ZahlFeld({ wert, onWert, className, label }: { wert: number; onWert: (n: number) => void; className?: string; label?: string }) {
  const [text, setText] = useState<string>();
  return (
    <input
      type="text"
      inputMode="decimal"
      value={text ?? String(wert).replace('.', ',')}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value.replace(',', '.'));
        if (n > 0 && Number.isFinite(n)) onWert(n);
      }}
      onBlur={() => setText(undefined)}
      className={className}
      aria-label={label}
    />
  );
}
