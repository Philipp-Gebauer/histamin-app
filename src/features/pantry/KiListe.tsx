import { useState } from 'react';
import { setzePosten } from '../../app/einkaufEntwurf';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { Knopf } from '../../components/ui';
import { ZUTATEN, zutatenSuche, zutatName } from '../../data';
import { kiAuftrag, kiPosten, leseKiListe } from '../../domain/kiliste';
import { STUECK_G } from '../../domain/mengen';
import { erkenneZutat } from '../../domain/search';

const FELD = 'w-full rounded-lg border border-stone-300 bg-flaeche p-2 text-base';

/** Vorräte mit einer eigenen KI-App fotografieren und deren Liste hier einfügen. */
export function KiListe({ onPruefen }: { onPruefen: () => void }) {
  const { vorrat } = useNutzerdaten();
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState('');
  const [hinweis, setHinweis] = useState('');
  /** Kopieren gesperrt: Auftrag zum Markieren anzeigen. */
  const [auftrag, setAuftrag] = useState('');

  async function kopieren() {
    const a = kiAuftrag(ZUTATEN.map((z) => z.name), Object.keys(STUECK_G).map(zutatName));
    try {
      await navigator.clipboard.writeText(a);
      zeigeMeldung('Auftrag kopiert');
    } catch {
      setAuftrag(a);
    }
  }

  function pruefen() {
    const neu = kiPosten(
      leseKiListe(text, Date.now()),
      (name) => erkenneZutat(zutatenSuche, name)?.id,
      (id) => vorrat.has(id),
      String(Date.now()),
    );
    if (neu.length === 0) {
      setHinweis('Darin steht keine Liste. Es braucht eine Zeile je Lebensmittel, zum Beispiel „Karotte; 500 g“.');
      return;
    }
    // Dieselbe Liste noch einmal eingefügt: ersetzen statt verdoppeln
    setzePosten((alt) => [...neu, ...alt.filter((p) => !p.ki || !neu.some((n) => n.produkt === p.produkt))]);
    onPruefen();
  }

  return (
    <div className="mt-3 rounded-xl border border-stone-200 bg-flaeche p-3">
      <p className="text-sm font-medium">Vorräte mit KI-Foto eintragen</p>
      <p className="mb-2 text-xs text-stone-500">
        Eine KI-App (z. B. Claude oder ChatGPT) erkennt deine Vorräte auf Fotos, du fügst ihre Liste hier ein.
      </p>
      {!offen ? (
        <Knopf art="sekundaer" onClick={() => setOffen(true)}>
          KI-Liste einfügen
        </Knopf>
      ) : (
        <ol className="space-y-3 text-sm">
          <li>
            <p className="mb-1">
              <b>1.</b> Auftrag kopieren und mit deinen Fotos an die KI schicken.
            </p>
            <Knopf art="sekundaer" onClick={kopieren}>
              Auftrag kopieren
            </Knopf>
            {auftrag && (
              <label className="mt-2 block text-xs text-stone-500">
                Kopieren ging nicht. Bitte den Text antippen und selbst kopieren:
                <textarea readOnly rows={4} className={FELD} value={auftrag} onFocus={(e) => e.target.select()} />
              </label>
            )}
          </li>
          <li>
            <label>
              <span className="mb-1 block">
                <b>2.</b> Antwort der KI kopieren und hier einfügen.
              </span>
              <textarea
                rows={5}
                className={FELD}
                value={text}
                placeholder={'Karotte; 500 g\nEi; 6 Stück; 07.01.2027'}
                onChange={(e) => {
                  setText(e.target.value);
                  setHinweis('');
                }}
              />
            </label>
            {hinweis && (
              <p className="mt-1 text-sm text-red-700" role="alert">
                {hinweis}
              </p>
            )}
          </li>
          <li>
            <Knopf disabled={!text.trim()} onClick={pruefen}>
              Liste prüfen
            </Knopf>
          </li>
          <li className="text-xs text-stone-500">
            Mengen auf Fotos sind geschätzt. Die Fotos gehen an den Anbieter deiner KI-App, nicht an diese App.
          </li>
        </ol>
      )}
    </div>
  );
}
