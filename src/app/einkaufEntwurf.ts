import { useSyncExternalStore } from 'react';
import { zutatById, zutatenSuche } from '../data';
import { fundEintragen, lesePosten, nochEins, type Posten } from '../domain/einkauf';
import { erkenneZutat } from '../domain/search';
import { ladeProdukt } from './openFoodFacts';

/**
 * Der gescannte, noch nicht übernommene Einkauf. Liegt außerhalb der Ansicht und in localStorage,
 * damit er einen Reiterwechsel und einen Neustart übersteht (das iPhone beendet Web-Apps im Hintergrund gern).
 */
const SCHLUESSEL = 'histamin-einkauf-entwurf';

function lade(): Posten[] {
  try {
    return lesePosten(localStorage.getItem(SCHLUESSEL), (id) => zutatById.has(id));
  } catch {
    return [];
  }
}

let posten = lade();
const hoerer = new Set<() => void>();

export function setzePosten(neu: (alt: Posten[]) => Posten[]): void {
  posten = neu(posten);
  try {
    if (posten.length) localStorage.setItem(SCHLUESSEL, JSON.stringify(posten));
    else localStorage.removeItem(SCHLUESSEL);
  } catch {
    // Speicher gesperrt oder voll: dann gilt die Liste nur bis zum Schließen der App
  }
  hoerer.forEach((h) => h());
}

export function useEinkaufEntwurf(): Posten[] {
  return useSyncExternalStore(
    (cb) => {
      hoerer.add(cb);
      return () => hoerer.delete(cb);
    },
    () => posten,
  );
}

const aendere = (schluessel: string, f: (p: Posten) => Posten) =>
  setzePosten((alt) => alt.map((p) => (p.schluessel === schluessel ? f(p) : p)));

export const aktualisierePosten = (schluessel: string, teil: Partial<Posten>) => aendere(schluessel, (p) => ({ ...p, ...teil }));

async function nachschlagen(schluessel: string, code: string): Promise<void> {
  try {
    const info = await ladeProdukt(code);
    if (!info) return aktualisierePosten(schluessel, { status: 'unbekannt' });
    const zutat = (info.gattung && erkenneZutat(zutatenSuche, info.gattung)) || erkenneZutat(zutatenSuche, info.name);
    aendere(schluessel, (p) =>
      fundEintragen(p, {
        produkt: [info.name, info.marke].filter(Boolean).join(' · '),
        zutatId: zutat?.id,
        mengeG: info.mengeG,
      }),
    );
  } catch {
    aktualisierePosten(schluessel, { status: 'offline' });
  }
}

/** Nimmt einen Barcode auf. Rückgabe false: das Produkt war schon da, es zählt als weiteres Exemplar. */
export function barcodeAufnehmen(code: string): boolean {
  const da = posten.find((p) => p.code === code);
  if (da) {
    aendere(da.schluessel, nochEins);
    return false;
  }
  const schluessel = `${code}-${Date.now()}`;
  setzePosten((alt) => [{ schluessel, code, status: 'laden', an: false }, ...alt]);
  void nachschlagen(schluessel, code);
  return true;
}

export function nochmalNachschlagen(): void {
  for (const p of posten.filter((x) => x.code && x.status === 'offline' && !x.zutatId)) {
    aktualisierePosten(p.schluessel, { status: 'laden' });
    void nachschlagen(p.schluessel, p.code!);
  }
}
