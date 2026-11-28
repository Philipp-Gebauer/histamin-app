import { useState } from 'react';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { Abschnitt, Knopf, Leer, StufenBadge, Warnmarken } from '../../components/ui';
import { zutatenSuche } from '../../data';
import { bewerteZutaten, zutatStufe } from '../../domain/rating';
import { zerlegeZutatenliste } from '../../domain/search';
import type { Zutat } from '../../domain/types';

/** Prüft eine abgetippte Zutatenliste von der Verpackung (Barcode-Scan folgt in Phase 4). */
export function ProduktCheck() {
  const { ausnahmen } = useNutzerdaten();
  const [text, setText] = useState('');
  const [geprueft, setGeprueft] = useState('');

  const ergebnisse = zerlegeZutatenliste(geprueft).map((begriff) => {
    const t = zutatenSuche.besterTreffer(begriff);
    const zutat = t && t.score < 0.4 && t.treffer.art === 'zutat' ? t.treffer.zutat : undefined;
    return { begriff, zutat };
  });
  const erkannt = ergebnisse.flatMap((e) => (e.zutat ? [e.zutat] : [])) as Zutat[];
  const gesamt = bewerteZutaten(erkannt, ausnahmen);
  const unbekannt = ergebnisse.filter((e) => !e.zutat);

  return (
    <>
      <Abschnitt>
        <p className="mb-2 text-sm text-stone-600">
          Tippe die Zutatenliste von der Verpackung ab oder füge sie ein. Die App sucht jede Zutat in ihrer Liste.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          placeholder="z. B. Weizenmehl, Wasser, Tomaten (20 %), Mozzarella, Salz, Hefe"
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base"
        />
        <Knopf className="mt-2" onClick={() => setGeprueft(text)} disabled={text.trim().length < 2}>
          Prüfen
        </Knopf>
      </Abschnitt>
      {geprueft && (
        <Abschnitt titel="Ergebnis">
          {erkannt.length === 0 ? (
            <Leer>Keine Zutat erkannt.</Leer>
          ) : (
            <div className="mb-3 flex items-center gap-2">
              <span className="text-sm">Gesamt:</span>
              <StufenBadge stufe={gesamt.stufe} />
              <Warnmarken marken={gesamt.warnmarken} />
            </div>
          )}
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
            {ergebnisse.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                {e.zutat ? (
                  <>
                    <a href={href('check', 'zutat', e.zutat.id)}>
                      {e.begriff}
                      {e.zutat.name.toLowerCase() !== e.begriff.toLowerCase() && (
                        <span className="text-stone-400"> → {e.zutat.name}</span>
                      )}
                    </a>
                    <StufenBadge stufe={zutatStufe(e.zutat, ausnahmen)} klein />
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
              Nicht erkannte Zutaten sind nicht bewertet. Bei Zusatzstoffen, Aromen und Hefeextrakt lieber vorsichtig sein.
            </p>
          )}
        </Abschnitt>
      )}
    </>
  );
}
