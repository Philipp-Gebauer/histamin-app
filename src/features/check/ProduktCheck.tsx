import { useRef, useState } from 'react';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { ladeProdukt } from '../../app/openFoodFacts';
import { href, navigiere } from '../../app/router';
import { CodeScanner } from '../../components/CodeScanner';
import { Abschnitt, Knopf, Leer, StufenBadge, Warnmarken } from '../../components/ui';
import { zutatenSuche } from '../../data';
import { bewerteZutaten, zutatStufe } from '../../domain/rating';
import { erkenneCode, type Produktinfo } from '../../domain/produkt';
import { erkenneZutat, zerlegeZutatenliste } from '../../domain/search';
import { pruefeBegriff } from '../../domain/hannah';
import { zaehltMengen } from '../../domain/modus';
import type { HistaminStufe, Warnmarke, Zutat } from '../../domain/types';

/** Prüft ein Produkt: per Barcode (Zutatenliste von Open Food Facts) oder abgetippte Zutatenliste. */
export function ProduktCheck() {
  const { ausnahmen, kriterien } = useNutzerdaten();
  const [text, setText] = useState('');
  const [geprueft, setGeprueft] = useState('');
  const [scannen, setScannen] = useState(false);
  const [nummer, setNummer] = useState('');
  const [produkt, setProdukt] = useState<Produktinfo & { code: string }>();
  const [hinweis, setHinweis] = useState('');

  // Nur die letzte Suche zählt: Eine langsame ältere Antwort darf die neue nicht überschreiben
  const suche = useRef(0);

  async function nachschlagen(code: string) {
    const nr = ++suche.current;
    setProdukt(undefined);
    setGeprueft('');
    if (!navigator.onLine) {
      setHinweis('Ohne Internet kann das Produkt nicht nachgeschlagen werden. Tippe die Zutatenliste ab.');
      return;
    }
    setHinweis(`Suche Produkt ${code} …`);
    try {
      const info = await ladeProdukt(code);
      if (nr !== suche.current) return;
      if (!info) {
        setHinweis(`Produkt ${code} ist bei Open Food Facts nicht eingetragen. Tippe die Zutatenliste ab.`);
        return;
      }
      setProdukt({ ...info, code });
      if (info.zutatenText) {
        setText(info.zutatenText);
        setGeprueft(info.zutatenText);
        setHinweis('');
      } else {
        setHinweis('Für dieses Produkt ist keine Zutatenliste eingetragen. Tippe sie von der Verpackung ab.');
      }
    } catch {
      if (nr !== suche.current) return;
      setHinweis('Open Food Facts ist gerade nicht erreichbar. Tippe die Zutatenliste ab.');
    }
  }

  function gescannt(roh: string) {
    setScannen(false);
    const c = erkenneCode(roh);
    if (c.art === 'teilen') navigiere(...c.teile);
    else if (c.art === 'barcode') void nachschlagen(c.code);
    else setHinweis('Dieser Code ist kein Produkt-Barcode.');
  }

  const ergebnisse = zerlegeZutatenliste(geprueft).map((begriff) => {
    // Bei Fructose, Lactose und Gluten zählen auch Stoffe, die keine Zutat der App sind (Sorbit, Molke, Gerstenmalz …)
    return { begriff, zutat: erkenneZutat(zutatenSuche, begriff), versteckt: pruefeBegriff(begriff, kriterien) };
  });
  const versteckt = ergebnisse.flatMap((e) => e.versteckt ?? []);
  const erkannt = ergebnisse.flatMap((e) => (e.zutat ? [e.zutat] : [])) as Zutat[];
  const bekannt = bewerteZutaten(erkannt, ausnahmen, kriterien);
  const gesamt = {
    stufe: Math.max(bekannt.stufe, ...versteckt.map((v) => v.stufe)) as HistaminStufe,
    warnmarken: [...new Set<Warnmarke>([...bekannt.warnmarken, ...versteckt.flatMap((v) => v.marken)])],
  };
  const unbekannt = ergebnisse.filter((e) => !e.zutat && !e.versteckt);

  return (
    <>
      {scannen && <CodeScanner onCode={gescannt} onSchliessen={() => setScannen(false)} />}
      <Abschnitt>
        <Knopf onClick={() => setScannen(true)}>Barcode scannen</Knopf>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            gescannt(nummer);
          }}
        >
          <input
            inputMode="numeric"
            value={nummer}
            onChange={(e) => setNummer(e.target.value)}
            placeholder="oder Barcode-Nummer eingeben"
            aria-label="Barcode-Nummer"
            className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
          />
          <Knopf art="sekundaer" onClick={() => gescannt(nummer)} disabled={nummer.trim().length < 8}>
            Suchen
          </Knopf>
        </form>
        <p className="mt-1 text-xs text-stone-500">
          Die Zutatenliste kommt von Open Food Facts (freie Datenbank). Übertragen wird nur die Barcode-Nummer.
        </p>
        {hinweis && <p className="mt-2 text-sm text-amber-800">{hinweis}</p>}
        {produkt && (
          <p className="mt-2 rounded-lg bg-stone-100 p-2 text-sm">
            <b>{produkt.name}</b>
            {produkt.marke && <span className="text-stone-500"> · {produkt.marke}</span>}
          </p>
        )}
      </Abschnitt>
      <Abschnitt titel="Zutatenliste">
        <p className="mb-2 text-sm text-stone-600">
          Oder tippe die Zutatenliste von der Verpackung ab oder füge sie ein. Die App sucht jede Zutat in ihrer Liste.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="z. B. Weizenmehl, Wasser, Tomaten (20 %), Mozzarella, Salz, Hefe"
          className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
        />
        <Knopf className="mt-2" onClick={() => setGeprueft(text)} disabled={text.trim().length < 2}>
          Prüfen
        </Knopf>
      </Abschnitt>
      {geprueft && (
        <Abschnitt titel="Ergebnis">
          {erkannt.length === 0 && versteckt.length === 0 ? (
            <Leer>Keine Zutat erkannt.</Leer>
          ) : (
            <div className="mb-3 flex items-center gap-2">
              <span className="text-sm">Gesamt:</span>
              <StufenBadge stufe={gesamt.stufe} />
              <Warnmarken marken={gesamt.warnmarken} />
            </div>
          )}
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {ergebnisse.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                {e.versteckt ? (
                  <>
                    <span>
                      {e.begriff} <Warnmarken marken={e.versteckt.marken} />
                    </span>
                    <StufenBadge stufe={Math.max(e.versteckt.stufe, e.zutat ? zutatStufe(e.zutat, ausnahmen, kriterien) : 0) as HistaminStufe} klein />
                  </>
                ) : e.zutat ? (
                  <>
                    <a href={href('check', 'zutat', e.zutat.id)}>
                      {e.begriff}
                      {e.zutat.name.toLowerCase() !== e.begriff.toLowerCase() && (
                        <span className="text-stone-400"> → {e.zutat.name}</span>
                      )}
                    </a>
                    <StufenBadge stufe={zutatStufe(e.zutat, ausnahmen, kriterien)} klein />
                  </>
                ) : (
                  <>
                    <span className="text-stone-500">{e.begriff}</span>
                    <span className="text-xs text-stone-400">nicht in der Liste</span>
                  </>
                )}
              </li>
            ))}
          </ul>
          {unbekannt.length > 0 && (
            <p className="mt-2 text-xs text-stone-500">
              Nicht erkannte Zutaten sind nicht bewertet. {zaehltMengen(kriterien) ? 'Die Mengen stehen nicht auf der Liste: Was weit vorn steht, ist am meisten drin.' : 'Bei Zusatzstoffen, Aromen und Hefeextrakt lieber vorsichtig sein.'}
            </p>
          )}
        </Abschnitt>
      )}
    </>
  );
}
