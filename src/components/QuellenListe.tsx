import { quelleById } from '../data';

export function QuellenListe({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <details className="text-sm text-stone-600">
      <summary className="cursor-pointer select-none text-teal-700">Quellen ({ids.length})</summary>
      <ul className="mt-2 space-y-2">
        {ids.map((id) => {
          const q = quelleById.get(id);
          if (!q) return null;
          return (
            <li key={id}>
              {q.autoren.split(',')[0]} et al. ({q.jahr}): {q.titel}. <i>{q.zeitschrift}</i>.{' '}
              <a href={q.link} target="_blank" rel="noreferrer" className="text-teal-700 underline">
                Link
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
