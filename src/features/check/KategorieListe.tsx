import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { Abschnitt, Kopf, StufenBadge, Warnmarken } from '../../components/ui';
import { ZUTATEN } from '../../data';
import { markenVon, zutatStufe } from '../../domain/rating';

export function KategorieListe({ kategorie }: { kategorie: string }) {
  const { ausnahmen, kriterien } = useNutzerdaten();
  const zutaten = ZUTATEN.filter((z) => z.kategorie === kategorie).sort(
    (a, b) => zutatStufe(a, ausnahmen, kriterien) - zutatStufe(b, ausnahmen, kriterien) || a.name.localeCompare(b.name, 'de'),
  );
  return (
    <div>
      <Kopf titel={kategorie} zurueckNach={['check']} />
      <Abschnitt>
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
          {zutaten.map((z) => (
            <li key={z.id}>
              <a href={href('check', 'zutat', z.id)} className="flex items-center justify-between gap-2 px-3 py-2">
                <span>
                  {z.name} <Warnmarken marken={markenVon(z, kriterien)} />
                </span>
                <StufenBadge stufe={zutatStufe(z, ausnahmen, kriterien)} klein persoenlich={z.id in ausnahmen} />
              </a>
            </li>
          ))}
        </ul>
      </Abschnitt>
    </div>
  );
}
