import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NutzerdatenProvider, useNutzerdaten } from './app/nutzerdaten';
import { setzeDarstellung, setzeSeite } from './app/darstellung';
import { useMeldung } from './app/meldung';
import { DIESER_STAND, merkeStand, zuletztGesehen } from './app/neuigkeiten';
import { navigiere, useRoute } from './app/router';
import { FRISCHE_FARBE } from './components/texte';
import { zutatName } from './data';
import { jetztAktualisieren, useUpdate } from './app/update';
import { BottomNav, type Reiter } from './components/BottomNav';
import { Fehlerschutz } from './components/Fehlerschutz';
import { Knopf } from './components/ui';
import { speichereProfil } from './db/dexie';
import { motivFuer } from './domain/motiv';
import { alsBekannt, wasIstNeu } from './domain/neuigkeiten';
import { CheckTab } from './features/check/CheckTab';
import { GerichtDetail } from './features/check/GerichtDetail';
import { KategorieListe } from './features/check/KategorieListe';
import { ZutatDetail } from './features/check/ZutatDetail';
import { KnowledgeTab } from './features/knowledge/KnowledgeTab';
import { Geteilt } from './features/pantry/Geteilt';
import { PantryTab } from './features/pantry/PantryTab';
import { ProfileTab } from './features/profile/ProfileTab';
import { RecipeDetail } from './features/recipes/RecipeDetail';
import { RecipeForm } from './features/recipes/RecipeForm';
import { RecipesTab } from './features/recipes/RecipesTab';
import { Aufbrauchen } from './features/recipes/Aufbrauchen';
import { Kochmodus } from './features/recipes/Kochmodus';

function Seite({ route }: { route: string[] }) {
  const [a, b, c, d] = route;
  switch (a) {
    case 'rezept':
      return <RecipeDetail key={`${b}-${c ?? ''}`} id={b} gekochtStart={c === 'gekocht'} portionenStart={d} />;
    case 'wochenplan':
      return <RecipesTab ansicht="wochenplan" />;
    case 'aufbrauchen':
      return <Aufbrauchen key={b ?? ''} start={b} />;
    case 'kochen':
      return <Kochmodus id={b} portionen={c} />;
    case 'rezept-neu':
      return <RecipeForm />;
    case 'check':
      if (b === 'zutat') return <ZutatDetail id={c} />;
      if (b === 'gericht') return <GerichtDetail id={c} />;
      if (b === 'kategorie') return <KategorieListe kategorie={c} />;
      return <CheckTab />;
    case 'vorrat':
      return <PantryTab ansicht={b === 'bald' ? 'bald' : b === 'tiefkuehl' ? 'tiefkuehl' : 'vorrat'} />;
    case 'einkauf':
      return <PantryTab ansicht="einkauf" />;
    case 'teilen':
      return <Geteilt art={b} liste={c} />;
    case 'profil':
      return <ProfileTab />;
    case 'wissen':
      return <KnowledgeTab />;
    default:
      return <RecipesTab />;
  }
}

function reiterFuer(route: string[]): Reiter {
  switch (route[0]) {
    case 'check':
      return 'check';
    case 'vorrat':
    case 'einkauf':
    case 'teilen':
      return 'vorrat';
    case 'profil':
      return 'profil';
    case 'wissen':
      return 'wissen';
    default:
      return 'rezepte';
  }
}

const HINWEIS_SCHLUESSEL = 'histamin-frische-hinweis';

/** Beim Öffnen (höchstens einmal am Tag): was heute oder morgen verbraucht werden sollte. */
function FrischeHinweis() {
  const { baldWeg, rezeptById } = useNutzerdaten();
  const heute = new Date().toDateString();
  const [zu, setZu] = useState(() => {
    try {
      return localStorage.getItem(HINWEIS_SCHLUESSEL) === heute;
    } catch {
      return false;
    }
  });
  const dringend = baldWeg.filter((b) => b.frische.tage <= 1);
  if (zu || dringend.length === 0) return null;

  function schliessen() {
    try {
      localStorage.setItem(HINWEIS_SCHLUESSEL, heute);
    } catch {
      /* egal */
    }
    setZu(true);
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-label="Bald verbrauchen">
      <div className="w-full max-w-md space-y-3 rounded-2xl bg-flaeche p-5 shadow-xl">
        <h2 className="text-lg font-semibold">Bald verbrauchen</h2>
        <ul className="space-y-1 text-sm">
          {dringend.slice(0, 5).map((b) => (
            <li key={b.art === 'rest' ? `r${b.rest.id}` : b.zutatId} className="flex justify-between gap-2">
              <span>{b.art === 'rest' ? `Reste: ${rezeptById.get(b.rest.rezeptId)?.titel ?? 'Gericht'}` : zutatName(b.zutatId)}</span>
              <span className={FRISCHE_FARBE[b.frische.stufe]}>
                {b.frische.tage < 0 ? 'prüfen' : b.frische.tage === 0 ? 'heute' : 'morgen'}
              </span>
            </li>
          ))}
          {dringend.length > 5 && <li className="text-stone-500">… und {dringend.length - 5} weitere</li>}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Knopf
            onClick={() => {
              schliessen();
              navigiere('vorrat', 'bald');
            }}
          >
            Ansehen
          </Knopf>
          <Knopf art="leise" onClick={schliessen}>
            Später
          </Knopf>
        </div>
      </div>
    </div>
  );
}

/** Einmal nach jedem Update: was diese Version Neues bringt. */
function NeuInDieserVersion({ onZu }: { onZu: () => void }) {
  const { profil } = useNutzerdaten();
  const punkte = wasIstNeu(zuletztGesehen() ?? { ...alsBekannt(DIESER_STAND), nr: 0 }, DIESER_STAND, !!profil.ninaAn);
  const leer = punkte.length === 0;
  useEffect(() => {
    if (!leer) return;
    merkeStand();
    onZu();
  }, [leer, onZu]);
  if (leer) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-label="Neu in dieser Version">
      <div className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-2xl bg-flaeche p-5 shadow-xl">
        <h2 className="text-lg font-semibold">Neu in dieser Version</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-stone-700">
          {punkte.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <Knopf
          onClick={() => {
            merkeStand();
            onZu();
          }}
        >
          Alles klar
        </Knopf>
      </div>
    </div>
  );
}

function UpdateHinweis() {
  const { profil } = useNutzerdaten();
  const update = useUpdate();
  if (!update) return null;
  const punkte = update.stand ? wasIstNeu(alsBekannt(DIESER_STAND), update.stand, !!profil.ninaAn) : [];
  return (
    <button type="button" onClick={jetztAktualisieren} className="mx-3 mb-2 rounded-lg bg-teal-800 px-3 py-2 text-left text-sm text-white shadow-lg">
      <span className="font-medium">{punkte.length > 0 ? 'Update verfügbar:' : 'Neue Version verfügbar'}</span>
      {punkte.length > 0 && (
        <ul className="my-1 list-disc space-y-0.5 pl-5">
          {punkte.slice(0, 4).map((p) => (
            <li key={p}>{p}</li>
          ))}
          {punkte.length > 4 && <li>… und {punkte.length - 4} weitere</li>}
        </ul>
      )}
      <span className="block text-xs opacity-90">Tippen zum Aktualisieren (sonst beim nächsten Start)</span>
    </button>
  );
}

function Hinweis() {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="max-w-md space-y-3 rounded-2xl bg-flaeche p-5 shadow-xl">
        <h2 className="text-lg font-semibold">Willkommen!</h2>
        <p className="text-sm leading-relaxed text-stone-700">
          Diese App hilft dir, histaminarm und bauchfreundlich zu kochen. Sie zeigt, welche Zutaten und Gerichte meist gut
          verträglich sind, und lernt aus deinen Bewertungen.
        </p>
        <p className="text-sm leading-relaxed text-stone-700">
          <b>Wichtig:</b> Die App ersetzt keine ärztliche Beratung. Verträglichkeit ist individuell. Alle deine Angaben
          bleiben nur auf diesem Gerät.
        </p>
        <p className="text-sm leading-relaxed text-stone-700">
          Eine kurze Anleitung findest du jederzeit im Reiter <b>Wissen</b>.
        </p>
        <Knopf
          onClick={() => {
            merkeStand(); // Neu installiert: nichts als „neu“ melden
            void speichereProfil({ hinweisGelesen: true });
          }}
        >
          Verstanden
        </Knopf>
      </div>
    </div>
  );
}

function Rahmen() {
  const route = useRoute();
  const daten = useNutzerdaten();
  const { design, farbschema } = daten.profil;
  useEffect(() => {
    if (daten.geladen) setzeDarstellung(design, farbschema);
  }, [daten.geladen, design, farbschema]);
  const reiter = reiterFuer(route);
  const rezept = route[0] === 'rezept' || route[0] === 'kochen' ? daten.rezeptById.get(route[1]) : undefined;
  const motiv = rezept && motivFuer(rezept);
  useLayoutEffect(() => setzeSeite(reiter, motiv), [reiter, motiv]);
  const offen = daten.einkauf.filter((e) => !e.erledigt).length;
  const main = useRef<HTMLElement>(null);
  const [neuesZu, setNeuesZu] = useState(false);
  const schliesseNeues = useCallback(() => setNeuesZu(true), []);
  const meldung = useMeldung();
  const pfad = route.join('/');
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pfad]);
  return (
    <div className="mx-auto flex h-full max-w-lg flex-col bg-stone-50">
      {/* relative: hält unsichtbare Dateifelder (sr-only) im Scrollbereich, sonst rutscht die Seite beim Antippen ins Leere */}
      <main ref={main} className="relative flex-1 overflow-y-auto pt-[env(safe-area-inset-top)]">
        {daten.speicherFehler && (
          <div className="m-4 space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-700/20" role="alert">
            <p>Der Speicher auf diesem Gerät ist gerade nicht erreichbar. Schließe die App ganz und öffne sie neu.</p>
            <Knopf onClick={() => window.location.reload()}>Neu laden</Knopf>
          </div>
        )}
        {/* Erst nach dem Laden der eigenen Daten: Seiten übernehmen daraus Startwerte */}
        <Fehlerschutz key={pfad}>{(daten.geladen || daten.speicherFehler) && <Seite route={route} />}</Fehlerschutz>
        <p className="px-4 pb-6 pt-2 text-center text-xs text-stone-400">
          Ersetzt keine ärztliche Beratung. Verträglichkeit ist individuell.
        </p>
      </main>
      <UpdateHinweis />
      {meldung && (
        <p role="status" className="pointer-events-none mx-3 mb-2 rounded-lg bg-stone-800 px-3 py-2 text-center text-sm text-stone-50 shadow-lg">
          {meldung}
        </p>
      )}
      <BottomNav aktiv={reiter} einkaufOffen={offen} baldWeg={daten.baldWeg.filter((b) => b.frische.tage <= 1).length} />
      {daten.geladen && !daten.profil.hinweisGelesen && <Hinweis />}
      {daten.geladen && daten.profil.hinweisGelesen && (neuesZu ? <FrischeHinweis /> : <NeuInDieserVersion onZu={schliesseNeues} />)}
    </div>
  );
}

export default function App() {
  return (
    <NutzerdatenProvider>
      <Rahmen />
    </NutzerdatenProvider>
  );
}
