export type Reiter = 'rezepte' | 'check' | 'vorrat' | 'wissen';

const REITER: { id: Reiter; label: string; icon: string }[] = [
  { id: 'rezepte', label: 'Rezepte', icon: '🍲' },
  { id: 'check', label: 'Check', icon: '🔍' },
  { id: 'vorrat', label: 'Vorrat', icon: '🧺' },
  { id: 'wissen', label: 'Wissen', icon: '📚' },
];

interface Props {
  aktiv: Reiter;
  onWechsel: (r: Reiter) => void;
}

export function BottomNav({ aktiv, onWechsel }: Props) {
  return (
    <nav className="grid grid-cols-4 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {REITER.map((r) => (
        <button
          key={r.id}
          type="button"
          onClick={() => onWechsel(r.id)}
          aria-current={aktiv === r.id ? 'page' : undefined}
          className={`flex flex-col items-center gap-0.5 py-2 text-xs ${
            aktiv === r.id ? 'font-semibold text-teal-700' : 'text-stone-500'
          }`}
        >
          <span className="text-xl" aria-hidden>
            {r.icon}
          </span>
          {r.label}
        </button>
      ))}
    </nav>
  );
}
