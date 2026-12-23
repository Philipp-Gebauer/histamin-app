import { useEffect, useRef, useState } from 'react';
import { aktualisierePosten, barcodeAufnehmen, nochmalNachschlagen, setzePosten, useEinkaufEntwurf } from '../../app/einkaufEntwurf';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { CodeScanner } from '../../components/CodeScanner';
import { PackungDialog } from '../../components/PackungDialog';
import { tagMonat } from '../../components/texte';
import { ZutatSuche } from '../../components/ZutatSuche';
import { Abschnitt, Knopf, Leer } from '../../components/ui';
import { zutatenSuche, zutatName } from '../../data';
import { packungenHinzufuegen } from '../../db/dexie';
import { mengeText } from '../../domain/mengen';
import { bonZeilen } from '../../domain/bon';
import { einkaufAufteilen, offenePosten, type Posten } from '../../domain/einkauf';
import { erkenneCode } from '../../domain/produkt';
import { erkenneZutat } from '../../domain/search';

/**
 * Einkauf scannen: Barcodes nacheinander scannen, jedes Produkt wird einer Zutat zugeordnet.
 * Erst nach dem Bestätigen landet etwas im Vorrat – jede Zeile lässt sich abwählen oder ändern.
 * Bis dahin bleibt der Einkauf gespeichert, auch bei Reiterwechsel oder Neustart.
 */
export function EinkaufScannen({
  onFertig,
  bonDatei,
  nurPruefen = false,
}: {
  onFertig: () => void;
  bonDatei?: File;
  /** Angefangenen Einkauf öffnen, ohne gleich die Kamera zu starten. */
  nurPruefen?: boolean;
}) {
  const { ausnahmen, vorrat } = useNutzerdaten();
  const posten = useEinkaufEntwurf();
  const [scannen, setScannen] = useState(!bonDatei && !nurPruefen);
  const [speichert, setSpeichert] = useState(false);
  const [aendern, setAendern] = useState<string>();
  const [packung, setPackung] = useState<Posten>();
  const [bonStatus, setBonStatus] = useState('');

  /** Kassenbon: Texterkennung läuft auf dem Handy (tesseract.js), das Foto verlässt das Gerät nicht. */
  async function bonLesen(datei: File | undefined) {
    if (!datei) return;
    setScannen(false);
    setBonStatus('Texterkennung wird geladen … (beim ersten Mal ca. 5 MB, braucht Internet)');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('deu', 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') setBonStatus(`Bon wird gelesen … ${Math.round(m.progress * 100)} %`);
        },
      });
      const { data } = await worker.recognize(datei);
      await worker.terminate();
      const zeilen = bonZeilen(data.text);
      const neu: Posten[] = zeilen.map((zeile, i) => {
        const zutat = erkenneZutat(zutatenSuche, zeile);
        return { schluessel: `bon-${Date.now()}-${i}`, status: 'ok', produkt: `Bon: ${zeile}`, zutatId: zutat?.id, an: !!zutat };
      });
      setzePosten((alt) => [...neu, ...alt]);
      const erkannt = neu.filter((p) => p.zutatId).length;
      setBonStatus(
        zeilen.length === 0
          ? 'Auf dem Foto wurde kein Artikel erkannt. Bon gerade, hell und ganz fotografieren.'
          : `${zeilen.length} Zeilen gelesen, ${erkannt} Zutaten zugeordnet. Bitte prüfen – Nicht-Lebensmittel einfach abgewählt lassen.`,
      );
    } catch {
      setBonStatus('Der Bon konnte nicht gelesen werden. Beim ersten Mal braucht die Texterkennung Internet.');
    }
  }

  function gescannt(text: string) {
    const c = erkenneCode(text);
    if (c.art !== 'barcode') return;
    if (!barcodeAufnehmen(c.code)) zeigeMeldung('Noch eins vom selben Produkt');
  }

  async function uebernehmen() {
    const { packungen, rest } = einkaufAufteilen(posten);
    const anzahlZutaten = new Set(packungen.map((p) => p.zutatId)).size;
    setSpeichert(true);
    try {
      await packungenHinzufuegen(packungen);
    } catch {
      window.alert('Das Speichern hat nicht geklappt. Dein Einkauf ist noch da: Schließe die App ganz, öffne sie neu und versuche es im Reiter Vorrat noch einmal.');
      return;
    } finally {
      setSpeichert(false);
    }
    setzePosten(() => rest);
    zeigeMeldung(`${anzahlZutaten} Zutat${anzahlZutaten === 1 ? '' : 'en'} in den Vorrat übernommen`);
    if (rest.length === 0) onFertig();
  }

  function verwerfen() {
    if (posten.length > 0 && !window.confirm(`${posten.length === 1 ? 'Diesen Eintrag' : `Diese ${posten.length} Einträge`} verwerfen? Sie kommen nicht in den Vorrat.`)) return;
    setzePosten(() => []);
    onFertig();
  }

  // Direkt mit einem Bon-Foto geöffnet (aus dem Vorrat): sofort lesen
  const bonGestartet = useRef(false);
  useEffect(() => {
    if (bonDatei && !bonGestartet.current) {
      bonGestartet.current = true;
      void bonLesen(bonDatei);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const anzahl = posten.filter((p) => p.an && p.zutatId).length;
  const offen = offenePosten(posten).filter((p) => p.status !== 'laden').length;
  const offline = posten.some((p) => p.code && p.status === 'offline' && !p.zutatId);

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
      {packung?.zutatId && (
        <PackungDialog
          zutatId={packung.zutatId}
          titel={zutatName(packung.zutatId)}
          start={packung}
          onSpeichern={(neu) => aktualisierePosten(packung.schluessel, { anzahl: 1, ...neu })}
          onZu={() => setPackung(undefined)}
        />
      )}
      <Abschnitt titel="Einkauf prüfen">
        <p className="mb-2 text-sm text-stone-600">
          Haken = kommt in den Vorrat. Tippe auf eine Zutat, um sie zu ändern, oder auf die Menge, um Menge und Haltbarkeit einzutragen.
        </p>
        {offen > 0 && (
          <div className="mb-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900" role="status">
            <p>
              <b>
                {offen} Produkt{offen === 1 ? '' : 'e'} ohne Zutat.
              </b>{' '}
              Tippe auf „Zutat wählen“. Den Rest kannst du schon übernehmen, diese bleiben hier stehen.
            </p>
            {offline && (
              <Knopf art="leise" onClick={nochmalNachschlagen}>
                Nochmal im Internet suchen
              </Knopf>
            )}
          </div>
        )}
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
                    onChange={() => aktualisierePosten(p.schluessel, { an: !p.an })}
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
                            ? 'Gerade nicht nachschlagbar (Internet?)'
                            : p.code ?? 'ohne Barcode')}
                    </span>
                    {p.ki && p.zutatId && vorrat.has(p.zutatId) && (
                      <span className="block text-xs text-amber-900">Schon im Vorrat. Mit Haken kommt es zusätzlich dazu.</span>
                    )}
                  </div>
                  {p.zutatId && (
                    <button type="button" onClick={() => setPackung(p)} className="min-h-10 rounded-lg px-2 text-xs ring-1 ring-stone-300">
                      {p.mengeG !== undefined ? mengeText(p.zutatId, p.mengeG) : 'Menge?'}
                      <span className="block text-stone-500">{p.haltbarBis ? `bis ${tagMonat(p.haltbarBis)}` : 'Datum?'}</span>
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
                        aktualisierePosten(p.schluessel, { zutatId: z.id, an: true });
                        setAendern(undefined);
                      }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 rounded-lg bg-stone-100 p-2">
          <label className="inline-block cursor-pointer rounded-lg bg-flaeche px-3 py-2 text-sm font-medium text-teal-800 ring-1 ring-teal-700/40">
            Kassenbon fotografieren
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void bonLesen(e.target.files?.[0])} />
          </label>
          <p className="mt-1 text-xs text-stone-500">
            {bonStatus || 'Liest die Artikel vom Bon und ordnet sie Zutaten zu. Die Texterkennung läuft auf dem Handy.'}
          </p>
        </div>
        <div className="mt-3">
          <p className="mb-1 text-xs text-stone-500">Ohne Barcode (Obst, Gemüse, Fleischtheke):</p>
          <ZutatSuche
            platzhalter="Lose gekauft … hinzufügen"
            ausnahmen={ausnahmen}
            ausblenden={new Set()}
            onWahl={(z) =>
              setzePosten((alt) => [{ schluessel: `${z.id}-${Date.now()}`, status: 'ok', zutatId: z.id, an: true }, ...alt])
            }
          />
        </div>
        {/* Bleibt beim Scrollen sichtbar: bei langen Einkäufen lag der Knopf sonst weit unter dem Bildschirmrand */}
        <div className="sticky bottom-0 z-10 -mx-4 mt-3 flex flex-wrap items-center gap-2 border-t border-stone-200 bg-flaeche px-4 py-3">
          <Knopf disabled={anzahl === 0 || speichert} onClick={uebernehmen}>
            {anzahl} in den Vorrat übernehmen
          </Knopf>
          <Knopf art="sekundaer" onClick={() => setScannen(true)}>
            Weiter scannen
          </Knopf>
          <Knopf art="leise" onClick={verwerfen}>
            {posten.length > 0 ? 'Verwerfen' : 'Abbrechen'}
          </Knopf>
        </div>
      </Abschnitt>
    </>
  );
}
