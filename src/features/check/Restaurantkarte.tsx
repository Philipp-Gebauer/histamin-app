import { useState } from 'react';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { teileText } from '../../app/teilen';
import { Abschnitt, Chip, Knopf, Kopf } from '../../components/ui';
import { zutatById } from '../../data';
import englisch from '../../data/englisch.json';
import { speichereProfil } from '../../db/dexie';
import { karteAlsText, kartenTexte, restaurantkarte, type Sprache } from '../../domain/restaurantkarte';

/** Groß zum Vorzeigen, funktioniert ohne Internet. */
export function Restaurantkarte() {
  const { ausnahmen, profil, kriterien } = useNutzerdaten();
  const [sprache, setSprache] = useState<Sprache>('de');
  const [anpassen, setAnpassen] = useState(false);
  const ohne = profil.karteOhne ?? [];
  const k = restaurantkarte({
    sprache,
    zutatById,
    englisch,
    ausnahmen,
    abneigungen: new Set(profil.abneigungen),
    fodmapAn: profil.fodmapAn,
    ohne,
    kriterien,
  });
  const t = kartenTexte(sprache, kriterien);
  const umschalten = (id: string) => void speichereProfil({ karteOhne: ohne.includes(id) ? ohne.filter((x) => x !== id) : [...ohne, id] });

  return (
    <div>
      <Kopf titel="Karte fürs Restaurant" zurueckNach={['check']} />
      <div className="nicht-drucken flex flex-wrap gap-2 px-4 pt-3">
        <Chip aktiv={sprache === 'de'} onClick={() => setSprache('de')}>
          Deutsch
        </Chip>
        <Chip aktiv={sprache === 'en'} onClick={() => setSprache('en')}>
          English
        </Chip>
        <Chip aktiv={anpassen} onClick={() => setAnpassen(!anpassen)}>
          {anpassen ? 'Fertig' : 'Anpassen'}
        </Chip>
      </div>
      <Abschnitt>
        {anpassen && <p className="mb-2 text-sm text-stone-600">Haken entfernen bei allem, was nicht auf deine Karte soll.</p>}
        <article lang={sprache} className="space-y-3 rounded-xl border border-stone-200 bg-flaeche p-4 text-base leading-snug">
          <h2 className="text-xl font-semibold">{t.titel}</h2>
          <p>{t.einleitung}</p>
          {anpassen ? (
            <ul>
              {k.gruppen.map((g) => (
                <li key={g.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="checkbox" checked={!g.aus} onChange={() => umschalten(g.id)} className="h-5 w-5 shrink-0 accent-teal-700" />
                    <span className={g.aus ? 'text-stone-400 line-through' : ''}>{g.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-1.5 font-medium">
              {k.gruppen
                .filter((g) => !g.aus)
                .map((g) => (
                  <li key={g.id} className="flex gap-2">
                    <span className="text-red-700" aria-hidden>
                      ✕
                    </span>
                    {g.text}
                  </li>
                ))}
            </ul>
          )}
          {k.ausserdem.length > 0 && (
            <p>
              {t.ausserdem}: <b>{k.ausserdem.join(', ')}</b>
            </p>
          )}
          {k.ausnahmen.length > 0 && (
            <p>
              {t.ausnahmen}: {k.ausnahmen.join(', ')}
            </p>
          )}
          {t.frisch && <p>{t.frisch}</p>}
          {k.geht.length > 0 && (
            <p>
              <span className="text-emerald-700" aria-hidden>
                ✓{' '}
              </span>
              {t.geht}: {k.geht.join(', ')}
            </p>
          )}
          <p>{t.danke}</p>
        </article>
        <div className="nicht-drucken mt-3 flex flex-wrap gap-2">
          <Knopf art="sekundaer" onClick={() => teileText(karteAlsText(k, sprache, kriterien))}>
            Als Text teilen
          </Knopf>
          <Knopf art="leise" onClick={() => window.print()}>
            Drucken
          </Knopf>
        </div>
        <p className="nicht-drucken mt-2 text-xs text-stone-500">
          {profil.ninaAn && k.ausserdem.length === 0 && 'Ohne Einschränkungen im Profil ist die Karte leer, bis du etwas markierst. '}
          Was du unter Check als „Vertrage ich“ oder „Vertrage ich nicht“ markierst, steht automatisch auf der Karte.
        </p>
      </Abschnitt>
    </div>
  );
}
