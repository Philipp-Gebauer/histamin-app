/** Kochmodus: Zeitangaben in Rezeptschritten erkennen („3–5 Minuten“ → 5, „1 Stunde“ → 60). */
export function minutenAusSchritt(schritt: string): number | undefined {
  const m = schritt.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*(Minuten|Minute|Min\.?|Stunden|Stunde|Std\.?)/i);
  if (!m) return undefined;
  const zahl = Number(m[2] ?? m[1]);
  return /^(Stunde|Std)/i.test(m[3]) ? zahl * 60 : zahl;
}

export function zeitText(sekunden: number): string {
  const s = Math.max(0, Math.round(sekunden));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
