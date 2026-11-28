import { useState } from 'react';
import { BottomNav, type Reiter } from './components/BottomNav';
import { CheckTab } from './features/check/CheckTab';
import { KnowledgeTab } from './features/knowledge/KnowledgeTab';
import { PantryTab } from './features/pantry/PantryTab';
import { RecipesTab } from './features/recipes/RecipesTab';

export default function App() {
  const [reiter, setReiter] = useState<Reiter>('rezepte');

  return (
    <div className="mx-auto flex h-full max-w-lg flex-col">
      <main className="flex-1 overflow-y-auto pt-[env(safe-area-inset-top)]">
        {reiter === 'rezepte' && <RecipesTab />}
        {reiter === 'check' && <CheckTab />}
        {reiter === 'vorrat' && <PantryTab />}
        {reiter === 'wissen' && <KnowledgeTab />}
        <p className="px-4 pb-4 text-xs text-stone-400">
          Ersetzt keine ärztliche Beratung. Verträglichkeit ist individuell.
        </p>
      </main>
      <BottomNav aktiv={reiter} onWechsel={setReiter} />
    </div>
  );
}
