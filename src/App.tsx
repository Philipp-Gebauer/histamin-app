import { useEffect, useRef } from 'react';
import { NutzerdatenProvider, useNutzerdaten } from './app/nutzerdaten';
import { setzeDarstellung } from './app/darstellung';
import { useMeldung } from './app/meldung';
import { useRoute } from './app/router';
import { jetztAktualisieren, useUpdateBereit } from './app/update';
import { BottomNav, type Reiter } from './components/BottomNav';
import { Knopf } from './components/ui';
import { speichereProfil } from './db/dexie';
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

function Seite({ route }: { route: string[] }) {
  const [a, b, c] = route;
  switch (a) {
    case 'rezept':
      return <RecipeDetail id={b} />;
    case 'rezept-neu':
      return <RecipeForm />;
    case 'check':
      if (b === 'zutat') return <ZutatDetail id={c} />;
      if (b === 'gericht') return <GerichtDetail id={c} />;
      if (b === 'kategorie') return <KategorieListe kategorie={c} />;
      return <CheckTab />;
    case 'vorrat':
      return <PantryTab ansicht="vorrat" />;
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
        <Knopf onClick={() => speichereProfil({ hinweisGelesen: true })}>Verstanden</Knopf>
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
  const offen = daten.einkauf.filter((e) => !e.erledigt).length;
  const main = useRef<HTMLElement>(null);
  const updateBereit = useUpdateBereit();
  const meldung = useMeldung();
  const pfad = route.join('/');
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pfad]);
  return (
    <div className="mx-auto flex h-full max-w-lg flex-col bg-stone-50">
      <main ref={main} className="flex-1 overflow-y-auto pt-[env(safe-area-inset-top)]">
        <Seite route={route} />
        <p className="px-4 pb-6 pt-2 text-center text-xs text-stone-400">
          Ersetzt keine ärztliche Beratung. Verträglichkeit ist individuell.
        </p>
      </main>
      {updateBereit && (
        <button
          type="button"
          onClick={jetztAktualisieren}
          className="mx-3 mb-2 rounded-lg bg-teal-800 px-3 py-2 text-left text-sm text-white shadow-lg"
        >
          Neue Version verfügbar – tippen zum Aktualisieren (sonst beim nächsten Start)
        </button>
      )}
      {meldung && (
        <p role="status" className="pointer-events-none mx-3 mb-2 rounded-lg bg-stone-800 px-3 py-2 text-center text-sm text-stone-50 shadow-lg">
          {meldung}
        </p>
      )}
      <BottomNav aktiv={reiterFuer(route)} einkaufOffen={offen} />
      {daten.geladen && !daten.profil.hinweisGelesen && <Hinweis />}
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
