import { useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { Abschnitt, Knopf, Leer } from '../../components/ui';
import { NAEHRWERTE, zutatName } from '../../data';
import { aufEinkaufsliste, db, planHinzufuegen } from '../../db/dexie';
import { mengeText } from '../../domain/mengen';
import { kurzText, naehrwerteProPortion, summiere } from '../../domain/naehrwerte';
import { passtZumProfil } from '../../domain/pantry';
import { normalisiere } from '../../domain/search';
import type { Rezept } from '../../domain/types';
import { naechsteTage, tagText, wochenBedarf } from '../../domain/wochenplan';

/** Rezept für einen Tag suchen. Ohne Eingabe erscheinen zuerst die Favoriten. */
function RezeptWahl({ tag, auswahl, favoriten }: { tag: string; auswahl: Rezept[]; favoriten: Set<string> }) {
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState('');
  if (!offen)
    return (
      <button type="button" onClick={() => setOffen(true)} className="min-h-10 text-sm font-medium text-teal-700" aria-label={`Rezept für ${tagText(tag)} planen`}>
        + Rezept planen
      </button>
    );
  const q = normalisiere(text);
  const treffer = (q ? auswahl.filter((r) => normalisiere(r.titel).includes(q)) : [...auswahl].sort((a, b) => Number(favoriten.has(b.id)) - Number(favoriten.has(a.id)))).slice(0, 8);
  const schliessen = () => {
    setOffen(false);
    setText('');
  };
  return (
    <div>
      <div className="flex gap-2">
        <input
          type="search"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Rezept suchen …"
          aria-label={`Rezept für ${tagText(tag)} suchen`}
          className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
        />
        <button type="button" onClick={schliessen} className="px-2 text-stone-500" aria-label="Suche schließen">
          ✕
        </button>
      </div>
      <ul className="mt-1 divide-y divide-stone-100">
        {treffer.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm"
              onClick={() => {
                void planHinzufuegen(r.id, tag, r.portionen);
                schliessen();
              }}
            >
              <span>
                {favoriten.has(r.id) && <span className="text-amber-500">★ </span>}
                {r.titel}
              </span>
              <span className="shrink-0 text-xs text-stone-500">{r.minuten} Min.</span>
            </button>
          </li>
        ))}
        {treffer.length === 0 && <li className="py-2 text-sm text-stone-500">Kein passendes Rezept gefunden.</li>}
      </ul>
    </div>
  );
}

/** Wochenplan: die nächsten 7 Tage, darunter was für die Woche noch fehlt. */
export function Wochenplan() {
  const daten = useNutzerdaten();
  const tage = naechsteTage(7);
  const plan = daten.plan.filter((p) => p.datum >= tage[0] && p.datum <= tage[6]);
  const bedarf = wochenBedarf(plan, daten.rezeptById, {
    vorrat: daten.vorrat,
    mengen: daten.vorratMengen,
    grundvorrat: daten.kontext.grundvorrat,
  });
  const zuKaufen = bedarf.filter((b) => !b.unsicher);
  const auswahl = daten.alleRezepte.filter((r) => passtZumProfil(r, daten.kontext)).sort((a, b) => a.titel.localeCompare(b.titel));

  async function allesAufListe() {
    await aufEinkaufsliste(
      zuKaufen.map((b) => b.id),
      Object.fromEntries(zuKaufen.map((b) => [b.id, b.kaufenG])),
    );
    zeigeMeldung(`${zuKaufen.length} Zutat${zuKaufen.length === 1 ? '' : 'en'} auf die Einkaufsliste gesetzt`);
  }

  return (
    <>
      <Abschnitt>
        <ul className="space-y-2">
          {tage.map((tag) => {
            const eintraege = plan.filter((p) => p.datum === tag);
            const rezepte = eintraege.flatMap((p) => daten.rezeptById.get(p.rezeptId) ?? []);
            return (
              <li key={tag} className="rounded-xl border border-stone-200 bg-flaeche p-3">
                <p className="mb-1 text-sm font-semibold">{tagText(tag)}</p>
                {eintraege.length > 0 && (
                  <ul className="mb-2 space-y-1">
                    {eintraege.map((p) => {
                      const r = daten.rezeptById.get(p.rezeptId);
                      return (
                        <li key={p.id} className="flex items-center gap-2 text-sm">
                          <a href={href('rezept', p.rezeptId)} className={`min-w-0 flex-1 truncate ${p.gekocht ? 'text-stone-400 line-through' : 'text-teal-700'}`}>
                            {r?.titel ?? 'Rezept'}
                          </a>
                          <span className="text-xs text-stone-500">{p.portionen} P.</span>
                          {p.gekocht && <span className="text-xs text-emerald-700">gekocht</span>}
                          <button type="button" onClick={() => void db.plan.delete(p.id!)} className="min-h-9 px-2 text-stone-400" aria-label="Aus dem Plan nehmen">
                            ✕
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {rezepte.length > 0 && (
                  <p className="mb-2 text-xs text-stone-500">
                    Pro Person ca. {kurzText(summiere(rezepte.map((r) => naehrwerteProPortion(r, NAEHRWERTE))))}
                    {rezepte.length > 1 && ' (je eine Portion)'}
                  </p>
                )}
                <RezeptWahl tag={tag} auswahl={auswahl} favoriten={daten.favoriten} />
              </li>
            );
          })}
        </ul>
      </Abschnitt>

      <Abschnitt titel="Für die Woche fehlt">
        {plan.length === 0 ? (
          <Leer>Plane Rezepte, dann steht hier, was du dafür einkaufen musst.</Leer>
        ) : bedarf.length === 0 ? (
          <Leer>Alles da – dein Vorrat reicht für den Plan.</Leer>
        ) : (
          <>
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
              {bedarf.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span>{zutatName(b.id)}</span>
                  <span className={`text-right text-xs ${b.unsicher ? 'text-amber-800' : 'text-stone-600'}`}>
                    {b.unsicher
                      ? `im Vorrat, Menge prüfen (${mengeText(b.id, b.benoetigtG)} nötig)`
                      : b.imVorratG !== undefined
                        ? `${mengeText(b.id, b.kaufenG)} kaufen (${mengeText(b.id, b.imVorratG)} da)`
                        : `${mengeText(b.id, b.kaufenG)} kaufen`}
                  </span>
                </li>
              ))}
            </ul>
            {zuKaufen.length > 0 && (
              <Knopf className="mt-3" onClick={allesAufListe}>
                {zuKaufen.length} auf die Einkaufsliste
              </Knopf>
            )}
          </>
        )}
      </Abschnitt>
    </>
  );
}
