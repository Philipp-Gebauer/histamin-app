import { offAuswerten, offUrl, type Produktinfo } from '../domain/produkt';

const ZEITLIMIT_MS = 10_000;

/** Produkt nachschlagen. undefined = nicht eingetragen; wirft bei Zeitüberschreitung, Störung oder ohne Internet. */
export async function ladeProdukt(code: string): Promise<Produktinfo | undefined> {
  const abbruch = new AbortController();
  const timer = setTimeout(() => abbruch.abort(), ZEITLIMIT_MS);
  try {
    const antwort = await fetch(offUrl(code), { signal: abbruch.signal });
    if (antwort.status === 404) return undefined;
    // Alles andere (Überlastung, Störung) ist nur vorübergehend
    if (!antwort.ok) throw new Error(`Open Food Facts: ${antwort.status}`);
    return offAuswerten(await antwort.json());
  } finally {
    clearTimeout(timer);
  }
}
