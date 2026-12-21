import { useState } from 'react';
import { bewerteRezept } from '../../app/bewertung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { Abschnitt, Chip, Karte, Kopf, Leer, StufenBadge } from '../../components/ui';
import { zutatName } from '../../data';
import { rezepteZumAufbrauchen } from '../../domain/aufbrauchen';

/** „Was mache ich mit …?“ – Zutaten wählen, Rezepte nach Verbrauch sortiert. */
export function Aufbrauchen({ start }: { start?: string }) {
  const daten = useNutzerdaten();
  const baldIds = daten.baldWeg.flatMap((b) => (b.art === 'zutat' ? [b.zutatId] : []));
  const [gewaehlt, setGewaehlt] = useState<Set<string>>(() => new Set(start ? start.split(',').filter(Boolean) : baldIds));
  // Bald Ablaufendes zuerst, dann der restliche Vorrat
  const angebot = [...new Set([...gewaehlt, ...baldIds, ...daten.vorrat])];
  const treffer = gewaehlt.size > 0 ? rezepteZumAufbrauchen(daten.alleRezepte, [...gewaehlt], daten.kontext).slice(0, 30) : [];

  const umschalten = (id: string) => {
    const neu = new Set(gewaehlt);
    if (neu.has(id)) neu.delete(id);
    else neu.add(id);
    setGewaehlt(neu);
  };

  return (
    <div>
      <Kopf titel="Aufbrauchen" zurueckNach={['rezepte']} />
      <Abschnitt>
        <p className="mb-2 text-sm text-stone-600">Was soll weg? Tippe an, was verbraucht werden soll.</p>
        {angebot.length === 0 ? (
          <Leer>Dein Vorrat ist leer. Trage zuerst ein, was du zu Hause hast.</Leer>
        ) : (
          <div className="flex flex-wrap gap-2">
            {angebot.map((id) => (
              <Chip key={id} aktiv={gewaehlt.has(id)} onClick={() => umschalten(id)}>
                {zutatName(id)}
                {baldIds.includes(id) && ' ⏳'}
              </Chip>
            ))}
          </div>
        )}
      </Abschnitt>
      {gewaehlt.size > 0 && (
        <Abschnitt titel={`Passende Rezepte (${treffer.length})`}>
          {treffer.length === 0 ? (
            <Leer>Kein passendes Rezept mit diesen Zutaten.</Leer>
          ) : (
            <ul className="space-y-2">
              {treffer.map(({ abgleich: a, treffer: t }) => (
                <li key={a.rezept.id}>
                  <Karte href={href('rezept', a.rezept.id)}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm">
                        <b>{a.rezept.titel}</b>
                        <span className="block text-xs text-emerald-700">verbraucht: {t.map(zutatName).join(', ')}</span>
                        <span className="block text-xs text-stone-500">
                          {a.status === 'kochbar' ? 'jetzt kochbar' : `es fehlt: ${a.fehlend.map(zutatName).join(', ')}`} · {a.rezept.minuten} Min
                        </span>
                      </span>
                      <StufenBadge stufe={bewerteRezept(a.rezept, daten.ausnahmen, daten.kriterien).stufe} klein />
                    </div>
                  </Karte>
                </li>
              ))}
            </ul>
          )}
        </Abschnitt>
      )}
    </div>
  );
}
