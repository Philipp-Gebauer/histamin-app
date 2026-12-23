/** Gescannter Einkauf vor dem Übernehmen in den Vorrat (reine Logik). */
export interface Posten {
  schluessel: string;
  code?: string;
  /** aus einer eingefügten KI-Liste (kiliste.ts) */
  ki?: boolean;
  /** offline = gerade nicht nachschlagbar (kein Internet, Zeitüberschreitung, Störung) */
  status: 'laden' | 'ok' | 'unbekannt' | 'offline';
  produkt?: string;
  zutatId?: string;
  /** Gesamtmenge aller Exemplare */
  mengeG?: number;
  /** Haltbarkeitsdatum von der Packung (ms) */
  haltbarBis?: number;
  /** Wie oft dasselbe Produkt gescannt wurde (fehlt = 1) */
  anzahl?: number;
  an: boolean;
}

export interface Fund {
  produkt: string;
  zutatId?: string;
  mengeG?: number;
}

/** Trägt das Ergebnis der Produktabfrage ein. Hat jemand die Zutat inzwischen selbst gewählt, gilt diese Wahl. */
export function fundEintragen(p: Posten, fund: Fund): Posten {
  const zutatId = p.zutatId ?? fund.zutatId;
  const mengeG = p.mengeG ?? (fund.mengeG === undefined ? undefined : fund.mengeG * (p.anzahl ?? 1));
  return { ...p, status: 'ok', produkt: fund.produkt, zutatId, mengeG, an: p.zutatId ? p.an : !!zutatId };
}

/** Dasselbe Produkt noch einmal gescannt. */
export function nochEins(p: Posten): Posten {
  const alt = p.anzahl ?? 1;
  return { ...p, anzahl: alt + 1, mengeG: p.mengeG === undefined ? undefined : (p.mengeG / alt) * (alt + 1) };
}

/** Gescannte Produkte und Zeilen einer KI-Liste, denen noch eine Zutat fehlt. Bon-Zeilen zählen nicht: das sind oft keine Lebensmittel. */
export function offenePosten(posten: Posten[]): Posten[] {
  return posten.filter((p) => (p.code || p.ki) && !p.zutatId);
}

/** Was in den Vorrat kommt (je Produkt eine Packung) und was als offen übrig bleibt. */
export function einkaufAufteilen(posten: Posten[]): {
  packungen: { zutatId: string; mengeG?: number; haltbarBis?: number }[];
  rest: Posten[];
} {
  return {
    packungen: posten.flatMap((p) => (p.an && p.zutatId ? [{ zutatId: p.zutatId, mengeG: p.mengeG, haltbarBis: p.haltbarBis }] : [])),
    rest: offenePosten(posten),
  };
}

const STATUS = ['laden', 'ok', 'unbekannt', 'offline'];

/** Liest den gespeicherten Einkauf. Kaputtes wird verworfen, unterbrochene Abfragen gelten als nicht nachgeschlagen. */
export function lesePosten(text: string | null, bekannt: (zutatId: string) => boolean): Posten[] {
  let x: unknown;
  try {
    x = JSON.parse(text ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(x)) return [];
  return (x as Posten[])
    .filter((p) => p && typeof p.schluessel === 'string' && STATUS.includes(p.status))
    .map((p) => ({ ...p, status: p.status === 'laden' ? 'offline' : p.status }) as Posten)
    .map((p) => (p.zutatId && !bekannt(p.zutatId) ? { ...p, zutatId: undefined, an: false } : p));
}
