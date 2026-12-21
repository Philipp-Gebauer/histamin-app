import { useState, type ReactNode } from 'react';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { teileText } from '../../app/teilen';
import { VERTRAEGLICHKEIT_TEXT, datumKurz } from '../../components/texte';
import { Abschnitt, Chip, Knopf, Kopf, Leer } from '../../components/ui';
import { gerichtById, zutatById } from '../../data';
import { arztbericht, berichtAlsText } from '../../domain/arztbericht';

const ZEITRAEUME = [
  { text: '4 Wochen', tage: 28 },
  { text: '3 Monate', tage: 91 },
  { text: 'Alles', tage: undefined },
];

/** Tagebuch auf einer Seite: zum Ausdrucken, als PDF oder als Text. */
export function Arzttermin() {
  const daten = useNutzerdaten();
  const [tage, setTage] = useState<number | undefined>(91);
  const b = arztbericht({
    feedback: daten.feedback,
    ausnahmen: daten.ausnahmen,
    zutatById,
    zutatenVon: daten.zutatenVon,
    titelVon: (f) => (f.ziel === 'rezept' ? daten.rezeptById.get(f.zielId)?.titel : gerichtById.get(f.zielId)?.name) ?? 'Gericht',
    tage,
  });
  const leer = b.anzahl === 0 && b.vertraegtNicht.length === 0;

  return (
    <div>
      <Kopf titel="Für den Arzttermin" zurueckNach={['profil']} />
      <div className="nicht-drucken">
        <Abschnitt>
          <p className="mb-3 text-sm text-stone-600">
            Fasst dein Tagebuch zusammen. Die Seite entsteht auf deinem Handy, nichts wird verschickt, bis du es selbst teilst.
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            {ZEITRAEUME.map((z) => (
              <Chip key={z.text} aktiv={tage === z.tage} onClick={() => setTage(z.tage)}>
                {z.text}
              </Chip>
            ))}
          </div>
          {!leer && (
            <div className="flex flex-wrap gap-2">
              <Knopf onClick={() => window.print()}>Drucken oder als PDF</Knopf>
              <Knopf art="sekundaer" onClick={() => teileText(berichtAlsText(b))}>
                Als Text teilen
              </Knopf>
            </div>
          )}
        </Abschnitt>
      </div>
      <Abschnitt>
        {leer ? (
          <Leer>
            In diesem Zeitraum gibt es noch keine Angaben. Bewerte nach dem Essen, wie du es vertragen hast – dann füllt sich diese
            Seite von selbst.
          </Leer>
        ) : (
          <article className="space-y-4 rounded-xl border border-stone-200 bg-flaeche p-4 text-sm leading-relaxed">
            <header>
              <h2 className="text-base font-semibold">Essens-Tagebuch bei Verdacht auf Histaminunverträglichkeit</h2>
              <p className="text-stone-600">
                {datumKurz(b.von)} bis {datumKurz(b.bis)}
              </p>
              <p className="nur-druck mt-3">Name: ______________________________</p>
            </header>
            <p>
              <b>{b.anzahl}</b> bewertete Mahlzeit{b.anzahl === 1 ? '' : 'en'}: <b>{b.gut}</b> gut vertragen, <b>{b.mittel}</b> mit
              leichten Beschwerden, <b>{b.schlecht}</b> mit Beschwerden
            </p>
            {b.vertraegtNicht.length > 0 && (
              <Teil titel="Nach eigener Angabe unverträglich">
                <p>{b.vertraegtNicht.join(', ')}</p>
              </Teil>
            )}
            {b.ausloeser.length > 0 && (
              <Teil titel="Auffällig oft bei Beschwerden dabei">
                <ul className="list-disc pl-5">
                  {b.ausloeser.slice(0, 12).map((a) => (
                    <li key={a.name}>
                      {a.name}: in {a.schlecht} von {a.gesamt} Mahlzeiten
                    </li>
                  ))}
                </ul>
              </Teil>
            )}
            {(b.gutVertragen.length > 0 || b.vertraegt.length > 0) && (
              <Teil titel="Trotz Histamin gut vertragen">
                <p>{[...new Set([...b.vertraegt, ...b.gutVertragen.map((g) => `${g.name} (${g.gut}×)`)])].join(', ')}</p>
              </Teil>
            )}
            {b.beschwerden.length > 0 && (
              <Teil titel="Mahlzeiten mit Beschwerden">
                <ul className="divide-y divide-stone-200">
                  {b.beschwerden.map((m, i) => (
                    <li key={i} className="py-1.5">
                      <span className="tabular-nums">{datumKurz(m.datum)}</span> · <b>{m.titel}</b> · {VERTRAEGLICHKEIT_TEXT[m.vertraeglichkeit]}
                      {m.auffaellig.length > 0 && <span className="block text-xs text-stone-600">Darin: {m.auffaellig.join(', ')}</span>}
                      {m.notiz && <span className="block text-xs text-stone-600">Notiz: {m.notiz}</span>}
                    </li>
                  ))}
                </ul>
              </Teil>
            )}
            <p className="text-xs text-stone-500">
              Eigene Aufzeichnung aus der Histamin-App. „Darin“ nennt Zutaten, die Histamin enthalten oder den Abbau stören können. Die
              Zählung ist ein Hinweis, keine Diagnose.
            </p>
          </article>
        )}
      </Abschnitt>
    </div>
  );
}

function Teil({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="font-semibold">{titel}</h3>
      {children}
    </section>
  );
}
