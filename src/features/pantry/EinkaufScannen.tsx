import { useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { CodeScanner } from '../../components/CodeScanner';
import { ZutatSuche } from '../../components/ZutatSuche';
import { Abschnitt, Knopf, Leer } from '../../components/ui';
import { zutatenSuche, zutatName } from '../../data';
import { zumVorrat } from '../../db/dexie';
import { einheitFuer, mengeText } from '../../domain/mengen';
import { erkenneCode, offAuswerten, offUrl } from '../../domain/produkt';
import { erkenneZutat } from '../../domain/search';

interface Posten {
  schluessel: string;
  code?: string;
  status: 'laden' | 'ok' | 'unbekannt' | 'offline';
  produkt?: string;
  zutatId?: string;
  mengeG?: number;
  an: boolean;
}

/**
 * Einkauf scannen: Barcodes nacheinander scannen, jedes Produkt wird einer Zutat zugeordnet.
 * Erst nach dem Bestätigen landet etwas im Vorrat – jede Zeile lässt sich abwählen oder ändern.
 */
export function EinkaufScannen({ onFertig }: { onFertig: () => void }) {
  const { ausnahmen } = useNutzerdaten();
  const [posten, setPosten] = useState<Posten[]>([]);
  const [scannen, setScannen] = useState(true);
  const [aendern, setAendern] = useState<string>();

  const aktualisiere = (schluessel: string, teil: Partial<Posten>) =>
    setPosten((alt) => alt.map((p) => (p.schluessel === schluessel ? { ...p, ...teil } : p)));

  async function nachschlagen(schluessel: string, code: string) {
    if (!navigator.onLine) return aktualisiere(schluessel, { status: 'offline' });
    try {
      const antwort = await fetch(offUrl(code));
      const info = offAuswerten(antwort.ok ? await antwort.json() : undefined);
      if (!info) return aktualisiere(schluessel, { status: 'unbekannt' });
      const zutat = (info.gattung && erkenneZutat(zutatenSuche, info.gattung)) || erkenneZutat(zutatenSuche, info.name);
      aktualisiere(schluessel, {
        status: 'ok',
        produkt: [info.name, info.marke].filter(Boolean).join(' · '),
        zutatId: zutat?.id,
        mengeG: info.mengeG,
        an: !!zutat,
      });
    } catch {
      aktualisiere(schluessel, { status: 'offline' });
    }
  }

  function gescannt(text: string) {
    const c = erkenneCode(text);
    if (c.art !== 'barcode') return;
    const doppelt = posten.find((p) => p.code === c.code);
    if (doppelt) {
      // Zweites Exemplar: Menge verdoppeln
      aktualisiere(doppelt.schluessel, { mengeG: doppelt.mengeG !== undefined ? doppelt.mengeG * 2 : undefined });
      zeigeMeldung('Noch eins vom selben Produkt');
      return;
    }
    const schluessel = `${c.code}-${Date.now()}`;
    setPosten((alt) => [{ schluessel, code: c.code, status: 'laden', an: false }, ...alt]);
    void nachschlagen(schluessel, c.code);
  }

  function mengeEingeben(p: Posten) {
    if (!p.zutatId) return;
    const e = einheitFuer(p.zutatId);
    const einheit = e.art === 'stk' ? 'Stück' : e.art === 'ml' ? 'ml' : 'g';
    const antwort = window.prompt(`Menge ${zutatName(p.zutatId)} (in ${einheit}, leer = unbekannt)`);
    if (antwort === null) return;
    const zahl = Number(antwort.replace(',', '.'));
    aktualisiere(p.schluessel, { mengeG: zahl > 0 ? (e.art === 'stk' ? zahl * e.g : zahl) : undefined });
  }

  async function uebernehmen() {
    const gewaehlt = posten.filter((p) => p.an && p.zutatId);
    const mengen: Record<string, number | undefined> = {};
    for (const p of gewaehlt) {
      const id = p.zutatId!;
      // Bekannte Mengen addieren; ist eine unbekannt, bleibt die Summe unbekannt
      mengen[id] = id in mengen && mengen[id] === undefined ? undefined : p.mengeG === undefined ? undefined : (mengen[id] ?? 0) + p.mengeG;
    }
    const ids = Object.keys(mengen);
    await zumVorrat(ids, mengen);
    zeigeMeldung(`${ids.length} Zutat${ids.length === 1 ? '' : 'en'} in den Vorrat übernommen`);
    onFertig();
  }

  const anzahl = posten.filter((p) => p.an && p.zutatId).length;

  return (
    <>
      {scannen && (
        <CodeScanner
          fortlaufend
          hinweis={`${posten.length} Produkt${posten.length === 1 ? '' : 'e'} gescannt`}
          onCode={gescannt}
          onSchliessen={() => setScannen(false)}
        />
      )}
      <Abschnitt titel="Einkauf prüfen">
        <p className="mb-2 text-sm text-stone-600">
          Haken = kommt in den Vorrat. Tippe auf eine Zutat, um sie zu ändern, oder auf die Menge, um sie anzupassen.
        </p>
        {posten.length === 0 ? (
          <Leer>Noch nichts gescannt.</Leer>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {posten.map((p) => (
              <li key={p.schluessel} className="px-3 py-2 text-sm">
                <div className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={p.an}
                    disabled={!p.zutatId}
                    onChange={() => aktualisiere(p.schluessel, { an: !p.an })}
                    className="h-5 w-5 accent-teal-700"
                    aria-label="In den Vorrat übernehmen"
                  />
                  <div className="min-w-0 flex-1">
                    <button type="button" className="text-left font-medium" onClick={() => setAendern(aendern === p.schluessel ? undefined : p.schluessel)}>
                      {p.zutatId ? zutatName(p.zutatId) : p.status === 'laden' ? 'Wird gesucht …' : 'Zutat wählen'}
                      <span className="ml-1 text-xs text-teal-700">ändern</span>
                    </button>
                    <span className="block truncate text-xs text-stone-500">
                      {p.produkt ??
                        (p.status === 'unbekannt'
                          ? `Barcode ${p.code} nicht bei Open Food Facts`
                          : p.status === 'offline'
                            ? 'Ohne Internet nicht nachschlagbar'
                            : p.code ?? 'ohne Barcode')}
                    </span>
                  </div>
                  {p.zutatId && (
                    <button type="button" onClick={() => mengeEingeben(p)} className="min-h-10 rounded-lg px-2 text-xs ring-1 ring-stone-300">
                      {p.mengeG !== undefined ? mengeText(p.zutatId, p.mengeG) : 'Menge?'}
                    </button>
                  )}
                </div>
                {aendern === p.schluessel && (
                  <div className="mt-2">
                    <ZutatSuche
                      platzhalter="Welche Zutat ist das?"
                      ausnahmen={ausnahmen}
                      ausblenden={new Set()}
                      onWahl={(z) => {
                        aktualisiere(p.schluessel, { zutatId: z.id, an: true });
                        setAendern(undefined);
                      }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <p className="mb-1 text-xs text-stone-500">Ohne Barcode (Obst, Gemüse, Fleischtheke):</p>
          <ZutatSuche
            platzhalter="Lose gekauft … hinzufügen"
            ausnahmen={ausnahmen}
            ausblenden={new Set()}
            onWahl={(z) =>
              setPosten((alt) => [{ schluessel: `${z.id}-${Date.now()}`, status: 'ok', zutatId: z.id, an: true }, ...alt])
            }
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Knopf disabled={anzahl === 0} onClick={uebernehmen}>
            {anzahl} in den Vorrat übernehmen
          </Knopf>
          <Knopf art="sekundaer" onClick={() => setScannen(true)}>
            Weiter scannen
          </Knopf>
          <Knopf art="leise" onClick={onFertig}>
            Abbrechen
          </Knopf>
        </div>
      </Abschnitt>
    </>
  );
}
