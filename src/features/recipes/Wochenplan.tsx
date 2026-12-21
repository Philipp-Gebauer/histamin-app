import { useState } from 'react';
import { useGemerkt } from '../../app/gemerkt';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { sucheRezepte } from '../../app/rezeptsuche';
import { href } from '../../app/router';
import { Abschnitt, Karte, Knopf, Leer } from '../../components/ui';
import { NAEHRWERTE, zutatName } from '../../data';
import {
  aufEinkaufsliste,
  db,
  planHinzufuegen,
  planTauschen,
  planVorschlagSpeichern,
  planVorschlagUebernehmen,
  planVorschlagVerwerfen,
  speichereProfil,
} from '../../db/dexie';
import { mengeText } from '../../domain/mengen';
import { kurzText, naehrwerteProPortion, summiere } from '../../domain/naehrwerte';
import { passtZumProfil } from '../../domain/pantry';
import { freieTage, schlageWocheVor, type VorschlagInfo } from '../../domain/planvorschlag';
import type { Rezept } from '../../domain/types';
import { empfehlungswert } from '../../domain/vielfalt';
import { naechsteTage, tagText, wochenBedarf, type PlanEintrag } from '../../domain/wochenplan';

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
  const treffer = (text.trim() ? sucheRezepte(auswahl, text) : [...auswahl].sort((a, b) => Number(favoriten.has(b.id)) - Number(favoriten.has(a.id)))).slice(0, 8);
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

/** Darunter ist es eher Beilage als Hauptgericht. */
const SATT_KCAL = 230;
/** Ab dieser Uhrzeit wird für heute nichts mehr vorgeschlagen. */
const HEUTE_BIS_UHR = 20;

/** Vorschlag per Knopf: ergänzt den Plan von Hand, lässt sich tauschen, übernehmen oder verwerfen. */
function useVorschlag(tage: string[], plan: PlanEintrag[]) {
  const daten = useNutzerdaten();
  const [abgelehnt, setAbgelehnt] = useState<Set<string>>(new Set());
  const [mitNina, setMitNina] = useGemerkt('plan-nina', false);
  const personen = daten.profil.planPersonen ?? 2;
  const frei = freieTage(tage, plan, daten.rezeptById).filter((t) => t !== tage[0] || new Date().getHours() < HEUTE_BIS_UHR);

  const info = (ausser: Set<string>, imPlan: PlanEintrag[]): VorschlagInfo => ({
    tage,
    plan: imPlan,
    rezepte: daten.alleRezepte.filter((r) => mitNina || !r.nina),
    rezeptById: daten.rezeptById,
    kontext: daten.kontext,
    laeuftAb: new Map([...daten.packungen].flatMap(([id, l]) => (l[0] && l[0].frische.tage >= 0 && l[0].frische.tage < 7 ? [[id, l[0].frische.tage] as const] : []))),
    wert: (id) => empfehlungswert(id, { favorit: daten.favoriten.has(id), persoenlich: daten.persoenlich.get(id), verlauf: daten.verlauf.get(id) }),
    sattmacher: (r) => naehrwerteProPortion(r, NAEHRWERTE).kcal >= SATT_KCAL,
    portionen: personen,
    ausser,
  });

  return {
    frei,
    personen,
    mitNina,
    setMitNina,
    async vorschlagen() {
      const neu = schlageWocheVor(info(abgelehnt, plan), frei);
      if (neu.length > 0) await planVorschlagSpeichern(neu);
      zeigeMeldung(neu.length > 0 ? `${neu.length} Tag${neu.length === 1 ? '' : 'e'} vorgeschlagen` : 'Kein passendes Rezept gefunden');
    },
    async tauschen(p: PlanEintrag) {
      const ausser = new Set([...abgelehnt, p.rezeptId]);
      const rest = plan.filter((x) => x.id !== p.id);
      const [neu] = schlageWocheVor(info(ausser, rest), [p.datum]);
      if (!neu) {
        setAbgelehnt(new Set());
        zeigeMeldung('Das waren alle passenden Rezepte – es geht von vorn los');
        return;
      }
      setAbgelehnt(ausser);
      await planTauschen(p.id!, neu.rezeptId);
    },
    async verwerfen() {
      // Beim nächsten Mal sollen andere Rezepte kommen
      setAbgelehnt(new Set([...abgelehnt, ...plan.filter((p) => p.vorschlag).map((p) => p.rezeptId)]));
      await planVorschlagVerwerfen();
      zeigeMeldung('Vorschlag verworfen, dein eigener Plan ist geblieben');
    },
  };
}

/** Wochenplan: die nächsten 7 Tage, darunter was für die Woche noch fehlt. */
export function Wochenplan() {
  const daten = useNutzerdaten();
  const tage = naechsteTage(7);
  const plan = daten.plan.filter((p) => p.datum >= tage[0] && p.datum <= tage[6]);
  const v = useVorschlag(tage, plan);
  const offen = plan.filter((p) => p.vorschlag && !p.gekocht).length;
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
        {offen > 0 ? (
          <Karte className="mb-3 border-teal-200 bg-teal-50/50">
            <p className="text-sm font-medium">
              {offen} Gericht{offen === 1 ? '' : 'e'} vorgeschlagen
            </p>
            <p className="mb-2 text-xs text-stone-600">
              Mit ↻ tauschst du einen Tag. Fleisch und Fisch erst kurz vor dem Kochen kaufen oder einfrieren.
            </p>
            <div className="flex flex-wrap gap-2">
              <Knopf
                onClick={async () => {
                  await planVorschlagUebernehmen();
                  zeigeMeldung('In deinen Wochenplan übernommen');
                }}
              >
                Übernehmen
              </Knopf>
              <Knopf art="sekundaer" onClick={v.verwerfen}>
                Verwerfen
              </Knopf>
              {v.frei.length > 0 && (
                <Knopf art="leise" onClick={v.vorschlagen}>
                  Freie Tage füllen
                </Knopf>
              )}
            </div>
          </Karte>
        ) : (
          v.frei.length > 0 && (
            <Karte className="mb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Knopf onClick={v.vorschlagen}>{v.frei.length === tage.length ? 'Woche vorschlagen' : `${v.frei.length} freie Tag${v.frei.length === 1 ? '' : 'e'} füllen`}</Knopf>
                <span className="inline-flex items-center text-sm">
                  <button
                    type="button"
                    className="h-10 w-9 text-lg text-teal-700"
                    onClick={() => void speichereProfil({ planPersonen: Math.max(1, v.personen - 1) })}
                    aria-label="Weniger Personen"
                  >
                    −
                  </button>
                  {v.personen} Person{v.personen === 1 ? '' : 'en'}
                  <button
                    type="button"
                    className="h-10 w-9 text-lg text-teal-700"
                    onClick={() => void speichereProfil({ planPersonen: Math.min(12, v.personen + 1) })}
                    aria-label="Mehr Personen"
                  >
                    +
                  </button>
                </span>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Nutzt zuerst, was bald abläuft, und sorgt für Abwechslung. Was du selbst geplant hast, bleibt unverändert.
              </p>
              {daten.profil.ninaAn && (
                <label className="mt-1 flex min-h-9 cursor-pointer items-center gap-2 text-xs text-stone-600">
                  <input type="checkbox" checked={v.mitNina} onChange={(e) => v.setMitNina(e.target.checked)} className="h-4 w-4 accent-teal-700" />
                  auch Nina-Rezepte vorschlagen (nicht histaminarm)
                </label>
              )}
            </Karte>
          )
        )}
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
                          {p.vorschlag && !p.gekocht && (
                            <button type="button" onClick={() => void v.tauschen(p)} className="min-h-9 px-2 text-teal-700" aria-label="Anderes Rezept vorschlagen">
                              ↻
                            </button>
                          )}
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
