import { useMemo, useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useEinkaufEntwurf } from '../../app/einkaufEntwurf';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href, navigiere } from '../../app/router';
import { CodeScanner } from '../../components/CodeScanner';
import { EinkaufScannen } from './EinkaufScannen';
import { TeilenDialog } from '../../components/TeilenDialog';
import { ZutatSuche } from '../../components/ZutatSuche';
import { Abschnitt, Chip, Karte, Knopf, Kopf, Leer, StufenBadge } from '../../components/ui';
import { KATEGORIEN, zutatById, zutatName } from '../../data';
import { aufEinkaufsliste, db, einkaufAbschliessen, setzeEinkaufMenge, setzeMenge, zumVorrat } from '../../db/dexie';
import { frischeText } from '../../domain/frische';
import { FRISCHE_FARBE } from '../../components/texte';
import { nachGaengen } from '../../domain/gaenge';
import { BaldWeg } from './BaldWeg';
import { Tiefkuehler } from './Tiefkuehler';
import { einheitFuer, mengeText, schrittG } from '../../domain/mengen';
import { haeufigGekauft } from '../../domain/learning';
import { erkenneCode } from '../../domain/produkt';
import type { TeilArt } from '../../domain/teilen';
import { einkaufstipps, gleicheAb, GRUNDVORRAT_IMMER, passtZumProfil } from '../../domain/pantry';
import { zutatStufe } from '../../domain/rating';

async function inVorrat(id: string) {
  await zumVorrat([id]);
  zeigeMeldung(`${zutatName(id)} zum Vorrat hinzugefügt`);
}

async function aufListe(id: string) {
  await aufEinkaufsliste([id]);
  zeigeMeldung(`${zutatName(id)} auf die Einkaufsliste gesetzt`);
}

export type VorratAnsicht = 'bald' | 'vorrat' | 'tiefkuehl' | 'einkauf';

export function PantryTab({ ansicht }: { ansicht: VorratAnsicht }) {
  const daten = useNutzerdaten();
  const offen = daten.einkauf.filter((e) => !e.erledigt).length;
  const reiter: { id: VorratAnsicht; text: string; ziel: string[] }[] = [
    { id: 'bald', text: `Bald weg (${daten.baldWeg.length})`, ziel: ['vorrat', 'bald'] },
    { id: 'vorrat', text: `Vorrat (${daten.vorrat.size})`, ziel: ['vorrat'] },
    { id: 'tiefkuehl', text: `Tiefkühler (${daten.tiefkuehl.length})`, ziel: ['vorrat', 'tiefkuehl'] },
    { id: 'einkauf', text: `Einkauf (${offen})`, ziel: ['einkauf'] },
  ];
  const titel = { bald: 'Bald verbrauchen', vorrat: 'Vorrat', tiefkuehl: 'Tiefkühler', einkauf: 'Einkaufsliste' }[ansicht];
  return (
    <div>
      <Kopf titel={titel} />
      <div className="flex gap-2 overflow-x-auto px-4 pt-3">
        {reiter.map((r) => (
          <a key={r.id} href={href(...r.ziel)} className="shrink-0">
            <Chip aktiv={ansicht === r.id}>
              <span className={r.id === 'bald' && daten.baldWeg.length > 0 && ansicht !== 'bald' ? 'text-amber-800' : ''}>{r.text}</span>
            </Chip>
          </a>
        ))}
      </div>
      {ansicht === 'bald' && <BaldWeg />}
      {ansicht === 'vorrat' && <Vorrat />}
      {ansicht === 'tiefkuehl' && <Tiefkuehler />}
      {ansicht === 'einkauf' && <Einkauf />}
    </div>
  );
}

function useTipps() {
  const daten = useNutzerdaten();
  return useMemo(() => {
    const abgleiche = daten.alleRezepte
      .filter((r) => passtZumProfil(r, daten.kontext))
      .map((r) => gleicheAb(r, daten.kontext));
    const aufListe = new Set(daten.einkauf.filter((e) => !e.erledigt).map((e) => e.zutatId));
    return einkaufstipps(abgleiche).filter((t) => !aufListe.has(t.zutatId));
  }, [daten]);
}

function Tipps() {
  const tipps = useTipps().slice(0, 5);
  if (tipps.length === 0) return null;
  return (
    <Abschnitt titel="Einkaufstipps">
      <p className="mb-2 text-xs text-stone-500">Diese Zutaten bringen dir die meisten neuen Rezepte.</p>
      <ul className="space-y-2">
        {tipps.map((t) => (
          <li key={t.zutatId}>
            <Karte>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">
                  <b>{zutatName(t.zutatId)}</b>
                  <span className="block text-xs text-stone-500">
                    {t.freigeschaltet.length > 0
                      ? `macht ${t.freigeschaltet.length} Rezept${t.freigeschaltet.length === 1 ? '' : 'e'} sofort kochbar`
                      : `fehlt in ${t.inRezepten} fast kochbaren Rezepten`}
                  </span>
                </span>
                <Knopf art="sekundaer" onClick={() => aufListe(t.zutatId)}>
                  + Liste
                </Knopf>
              </div>
            </Karte>
          </li>
        ))}
      </ul>
    </Abschnitt>
  );
}

/** Kamera öffnen, um eine geteilte Liste (QR-Code) von einem anderen Handy zu übernehmen. */
function ScanKnopf() {
  const [offen, setOffen] = useState(false);
  return (
    <>
      <Knopf art="sekundaer" onClick={() => setOffen(true)}>
        QR-Code scannen
      </Knopf>
      {offen && (
        <CodeScanner
          onSchliessen={() => setOffen(false)}
          onCode={(text) => {
            setOffen(false);
            const c = erkenneCode(text);
            if (c.art === 'teilen') navigiere(...c.teile);
            else if (c.art === 'barcode') zeigeMeldung('Produkte prüfst du unter Check › Produkt');
            else zeigeMeldung('Das ist kein Code aus der Histamin-App');
          }}
        />
      )}
    </>
  );
}

/** Liste von jemand anderem übernehmen: deren App zeigt einen QR-Code (Teilen), den man hier scannt. */
function ListeUebernehmen() {
  return (
    <div className="mt-3 rounded-xl border border-stone-200 bg-flaeche p-3">
      <p className="text-sm font-medium">Liste von jemand anderem übernehmen</p>
      <p className="mb-2 text-xs text-stone-500">
        Jemand zeigt dir in seiner Histamin-App unter „Teilen“ einen QR-Code mit Einkaufsliste oder Vorrat? Den hier scannen.
      </p>
      <ScanKnopf />
    </div>
  );
}

function TeilenKnopf({ art, ids }: { art: TeilArt; ids: string[] }) {
  const [offen, setOffen] = useState(false);
  if (ids.length === 0) return null;
  return (
    <>
      <button type="button" onClick={() => setOffen(true)} className="min-h-10 px-1 text-sm text-teal-700">
        Teilen
      </button>
      {offen && <TeilenDialog art={art} ids={ids} onSchliessen={() => setOffen(false)} />}
    </>
  );
}

/** − Menge + ; Tippen auf die Zahl erlaubt eine genaue Eingabe. Ohne Menge: „Menge?“. */
export function MengenRegler({
  id,
  mengeG,
  setzen = setzeMenge,
  frage = 'Wie viel',
}: {
  id: string;
  mengeG: number | undefined;
  setzen?: (id: string, g: number | undefined) => Promise<void>;
  frage?: string;
}) {
  const schritt = schrittG(id);
  const e = einheitFuer(id);
  const einheit = e.art === 'stk' ? 'Stück' : e.art === 'ml' ? 'ml' : 'g';

  function eingeben() {
    const vorher = mengeG === undefined ? '' : String(e.art === 'stk' ? Math.round((mengeG / e.g) * 2) / 2 : Math.round(mengeG));
    const antwort = window.prompt(`${frage} ${zutatName(id)}? (in ${einheit}, leer = unbekannt)`, vorher);
    if (antwort === null) return;
    const zahl = Number(antwort.replace(',', '.'));
    if (!antwort.trim()) void setzen(id, undefined);
    else if (zahl > 0) void setzen(id, e.art === 'stk' ? zahl * e.g : zahl);
  }

  if (mengeG === undefined)
    return (
      <button type="button" onClick={eingeben} className="min-h-10 rounded-lg px-2 text-xs text-stone-500 ring-1 ring-stone-300">
        Menge?
      </button>
    );
  return (
    <span className="inline-flex items-center gap-0.5">
      <button
        type="button"
        onClick={() => void setzen(id, mengeG - schritt > 0 ? mengeG - schritt : undefined)}
        className="h-10 w-9 rounded-lg text-lg text-teal-700"
        aria-label={`${zutatName(id)} weniger`}
      >
        −
      </button>
      <button type="button" onClick={eingeben} className="min-h-10 min-w-16 rounded-lg px-1 text-center font-medium tabular-nums">
        {mengeText(id, mengeG)}
      </button>
      <button
        type="button"
        onClick={() => void setzen(id, mengeG + schritt)}
        className="h-10 w-9 rounded-lg text-lg text-teal-700"
        aria-label={`${zutatName(id)} mehr`}
      >
        +
      </button>
    </span>
  );
}

function Vorrat() {
  const daten = useNutzerdaten();
  const [einkaufScannen, setEinkaufScannen] = useState<false | { bon?: File; pruefen?: boolean }>(false);
  const angefangen = useEinkaufEntwurf().length;
  const vorschlaege = haeufigGekauft(daten.kaufHistorie, daten.vorrat);
  const grund = [...GRUNDVORRAT_IMMER, ...daten.profil.grundvorrat];

  if (einkaufScannen) return <EinkaufScannen bonDatei={einkaufScannen.bon} nurPruefen={einkaufScannen.pruefen} onFertig={() => setEinkaufScannen(false)} />;

  return (
    <>
      {angefangen > 0 && (
        <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="mb-2">
            <b>Angefangener Einkauf:</b> {angefangen} {angefangen === 1 ? 'Eintrag ist' : 'Einträge sind'} noch nicht im Vorrat.
          </p>
          <Knopf onClick={() => setEinkaufScannen({ pruefen: true })}>Prüfen und übernehmen</Knopf>
        </div>
      )}
      <Abschnitt>
        <ZutatSuche
          platzhalter="Was hast du zu Hause? Zutat hinzufügen …"
          ausnahmen={daten.ausnahmen}
          ausblenden={daten.vorrat}
          onWahl={(z) => inVorrat(z.id)}
        />
        <div className="mt-3 rounded-xl border border-stone-200 bg-flaeche p-3">
          <p className="text-sm font-medium">Eingekauft?</p>
          <p className="mb-2 text-xs text-stone-500">
            Barcodes nacheinander scannen oder den Kassenbon fotografieren – danach prüfen und übernehmen.
          </p>
          <div className="flex flex-wrap gap-2">
            <Knopf onClick={() => setEinkaufScannen({})}>Barcodes scannen</Knopf>
            <label className="cursor-pointer rounded-lg bg-flaeche px-3 py-2 text-sm font-medium text-teal-800 ring-1 ring-teal-700/40">
              Kassenbon fotografieren
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  const datei = e.target.files?.[0];
                  if (datei) setEinkaufScannen({ bon: datei });
                }}
              />
            </label>
          </div>
        </div>
        <ListeUebernehmen />
        {vorschlaege.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-xs text-stone-500">Häufig gekauft:</p>
            <div className="flex flex-wrap gap-2">
              {vorschlaege.map((id) => (
                <Chip key={id} onClick={() => inVorrat(id)}>
                  + {zutatName(id)}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </Abschnitt>

      <Abschnitt
        titel="Im Vorrat"
        rechts={<TeilenKnopf art="vorrat" ids={[...daten.vorrat]} />}
      >
        {daten.vorrat.size === 0 ? (
          <Leer>Noch nichts eingetragen.</Leer>
        ) : (
          <div className="space-y-3">
            {KATEGORIEN.map((k) => {
              const ids = [...daten.vorrat].filter((id) => zutatById.get(id)?.kategorie === k);
              if (ids.length === 0) return null;
              return (
                <div key={k}>
                  <p className="mb-1 text-xs font-medium text-stone-500">{k}</p>
                  <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
                    {ids.map((id) => (
                      <li key={id} className="flex min-h-12 items-center gap-2 py-1 pl-3 pr-1 text-sm">
                        <div className="min-w-0 flex-1">
                          <a href={href('check', 'zutat', id)} className="flex items-center gap-1.5">
                            <span className="truncate">{zutatName(id)}</span>
                            <StufenBadge stufe={zutatStufe(zutatById.get(id)!, daten.ausnahmen)} klein />
                          </a>
                          <span className="flex flex-wrap gap-x-2 text-xs">
                            {daten.frischeVon.get(id) && (
                              <span className={FRISCHE_FARBE[daten.frischeVon.get(id)!.stufe]}>{frischeText(daten.frischeVon.get(id)!)}</span>
                            )}
                            <a href={href('aufbrauchen', id)} className="text-teal-700">
                              Rezepte damit
                            </a>
                          </span>
                        </div>
                        <MengenRegler id={id} mengeG={daten.vorratMengen.get(id)} />
                        <button type="button" onClick={() => db.vorrat.delete(id)} className="min-h-10 px-2 text-stone-400" aria-label={`${zutatName(id)} entfernen`}>
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            <Knopf
              art="leise"
              onClick={async () => {
                if (window.confirm('Ganzen Vorrat leeren?')) await db.vorrat.clear();
              }}
            >
              Vorrat leeren
            </Knopf>
          </div>
        )}
        <p className="mt-3 text-xs text-stone-500">
          Immer vorhanden: {grund.map(zutatName).join(', ')}.{' '}
          <a href={href('profil')} className="text-teal-700 underline">
            Grundvorrat ändern
          </a>
        </p>
      </Abschnitt>

      <Tipps />
    </>
  );
}

function Einkauf() {
  const daten = useNutzerdaten();
  const [meldung, setMeldung] = useState('');
  const offen = daten.einkauf.filter((e) => !e.erledigt);
  const erledigt = daten.einkauf.filter((e) => e.erledigt);
  const vorschlaege = haeufigGekauft(daten.kaufHistorie, daten.vorrat).filter(
    (id) => !daten.einkauf.some((e) => e.zutatId === id),
  );

  async function abschliessen() {
    const n = await einkaufAbschliessen();
    setMeldung(`${n} Zutat${n === 1 ? '' : 'en'} in den Vorrat übernommen.`);
  }


  return (
    <>
      <Abschnitt>
        <ZutatSuche
          platzhalter="Auf die Liste setzen …"
          ausnahmen={daten.ausnahmen}
          ausblenden={new Set(daten.einkauf.map((e) => e.zutatId))}
          onWahl={(z) => aufListe(z.id)}
        />
        <ListeUebernehmen />
        {vorschlaege.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {vorschlaege.map((id) => (
              <Chip key={id} onClick={() => aufListe(id)}>
                + {zutatName(id)}
              </Chip>
            ))}
          </div>
        )}
      </Abschnitt>

      <Abschnitt
        titel="Zu kaufen"
        rechts={<TeilenKnopf art="einkauf" ids={offen.map((e) => e.zutatId)} />}
      >
        {daten.einkauf.length === 0 ? (
          <Leer>Die Einkaufsliste ist leer. Fehlende Zutaten kannst du direkt im Rezept hinzufügen.</Leer>
        ) : (
          <div className="space-y-3">
            {[
              ...nachGaengen(offen, (e) => zutatById.get(e.zutatId)).map((g) => ({ titel: g.gang, eintraege: g.eintraege })),
              ...(erledigt.length > 0 ? [{ titel: 'Im Wagen', eintraege: erledigt }] : []),
            ].map((gruppe) => (
              <div key={gruppe.titel}>
                <p className="mb-1 text-xs font-medium text-stone-500">{gruppe.titel}</p>
                <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
                  {gruppe.eintraege.map((e) => {
                    const z = zutatById.get(e.zutatId);
                    return (
                      <li key={e.zutatId} className="flex items-center gap-1 pr-1">
                        <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2">
                          <input
                            type="checkbox"
                            checked={e.erledigt}
                            onChange={() => db.einkauf.update(e.zutatId, { erledigt: !e.erledigt })}
                            className="h-5 w-5 shrink-0 accent-teal-700"
                            aria-label={`${zutatName(e.zutatId)} abhaken`}
                          />
                          <span className={`min-w-0 flex-1 ${e.erledigt ? 'text-stone-400 line-through' : ''}`}>
                            {zutatName(e.zutatId)}
                            {z?.kategorie.match(/Fleisch|Fisch/) && <span className="block text-xs text-sky-700">frisch kaufen</span>}
                          </span>
                        </label>
                        <MengenRegler id={e.zutatId} mengeG={e.mengeG} setzen={setzeEinkaufMenge} frage="Wie viel" />
                        <button type="button" onClick={() => db.einkauf.delete(e.zutatId)} className="min-h-10 px-2 text-stone-400" aria-label="Entfernen">
                          ✕
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
        {erledigt.length > 0 && (
          <Knopf className="mt-3" onClick={abschliessen}>
            Eingekauft: {erledigt.length} in den Vorrat übernehmen
          </Knopf>
        )}
        {meldung && <p className="mt-2 text-sm text-emerald-700">{meldung}</p>}
      </Abschnitt>

      <Tipps />
    </>
  );
}
