import { href } from '../app/router';

export type Reiter = 'rezepte' | 'check' | 'vorrat' | 'profil' | 'wissen';

const REITER: { id: Reiter; label: string; icon: string }[] = [
  { id: 'rezepte', label: 'Rezepte', icon: '🍲' },
  { id: 'check', label: 'Check', icon: '🔍' },
  { id: 'vorrat', label: 'Vorrat', icon: '🧺' },
  { id: 'profil', label: 'Profil', icon: '👤' },
  { id: 'wissen', label: 'Wissen', icon: '📚' },
];

export function BottomNav({ aktiv, einkaufOffen, baldWeg = 0 }: { aktiv: Reiter; einkaufOffen: number; baldWeg?: number }) {
  return (
    <nav className="nav grid grid-cols-5 border-t border-stone-200 bg-flaeche pb-[env(safe-area-inset-bottom)]">
      {REITER.map((r) => (
        <a
          key={r.id}
          href={href(r.id)}
          aria-current={aktiv === r.id ? 'page' : undefined}
          className={`relative flex flex-col items-center gap-0.5 py-2 text-xs ${
            aktiv === r.id ? 'font-semibold text-teal-700' : 'text-stone-500'
          }`}
        >
          <span className="nav-icon text-xl" aria-hidden>
            {r.icon}
          </span>
          {r.label}
          {r.id === 'vorrat' && baldWeg > 0 && (
            <span className="absolute right-3 top-1 rounded-full bg-[var(--frische-bald)] px-1.5 text-[10px] font-bold text-black" aria-label={`${baldWeg} bald verbrauchen`}>
              {baldWeg}
            </span>
          )}
          {r.id === 'vorrat' && baldWeg === 0 && einkaufOffen > 0 && (
            <span className="absolute right-3 top-1 rounded-full bg-teal-700 px-1.5 text-[10px] font-bold text-white">
              {einkaufOffen}
            </span>
          )}
        </a>
      ))}
    </nav>
  );
}
