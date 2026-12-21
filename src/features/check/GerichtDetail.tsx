import { useState } from 'react';
import { bewerteGericht, bewerteRezept } from '../../app/bewertung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { FeedbackForm } from '../../components/FeedbackForm';
import { QuellenListe } from '../../components/QuellenListe';
import { Abschnitt, Karte, Knopf, Kopf, Leer, SicherheitHinweis, StufenBadge, Warnmarken } from '../../components/ui';
import { gerichtById, zutatById } from '../../data';
import { statistik } from '../../domain/learning';
import { bestelltippsFuer } from '../../domain/hannah';
import { zeigtHistamin } from '../../domain/modus';
import { zutatStufe } from '../../domain/rating';

export function GerichtDetail({ id }: { id: string }) {
  const daten = useNutzerdaten();
  const [bewerten, setBewerten] = useState(false);
  const gericht = gerichtById.get(id);
  if (!gericht)
    return (
      <div>
        <Kopf titel="Gericht" zurueckNach={['check']} />
        <Abschnitt>
          <Leer>Gericht nicht gefunden.</Leer>
        </Abschnitt>
      </div>
    );

  const b = bewerteGericht(gericht, daten.ausnahmen, daten.kriterien);
  const zutaten = gericht.zutaten.flatMap((z) => zutatById.get(z) ?? []);
  const kritisch = zutaten.filter((z) => zutatStufe(z, daten.ausnahmen, daten.kriterien) >= 2);
  const tipps = [
    ...(zeigtHistamin(daten.kriterien) ? gericht.bestelltipps : []),
    ...bestelltippsFuer(b.warnmarken, gericht.art === 'restaurant'),
  ];
  const stat = statistik(daten.feedbackNachZiel.get(`gericht:${id}`) ?? []);

  return (
    <div>
      <Kopf titel={gericht.name} zurueckNach={['check']} />
      <Abschnitt>
        <div className="flex flex-wrap items-center gap-2">
          <StufenBadge stufe={b.stufe} />
          <Warnmarken marken={b.warnmarken} />
        </div>
        <p className="mt-2 text-sm text-stone-600">
          {gericht.art === 'restaurant' ? 'Restaurantgericht' : 'Fertigprodukt'} · typische Zusammensetzung, kann je nach
          Küche abweichen
        </p>
        <div className="mt-1">
          <SicherheitHinweis sicherheit={b.sicherheit} />
        </div>
        {stat.anzahl > 0 && (
          <p className="mt-2 text-sm">
            Deine Erfahrung: {stat.anzahl}× gegessen
            {stat.schlecht > 0 && <span className="text-red-700">, {stat.schlecht}× mit Beschwerden</span>}
          </p>
        )}
      </Abschnitt>

      {kritisch.length > 0 && (
        <Abschnitt titel="Kritische Zutaten">
          <ul className="space-y-1">
            {kritisch.map((z) => (
              <li key={z.id} className="flex items-center justify-between gap-2 text-sm">
                <a href={href('check', 'zutat', z.id)} className="underline decoration-stone-300">
                  {z.name}
                </a>
                <StufenBadge stufe={zutatStufe(z, daten.ausnahmen, daten.kriterien)} klein />
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {tipps.length > 0 && (
        <Abschnitt titel={gericht.art === 'restaurant' ? 'Bestelltipps' : 'Tipps'}>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {tipps.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {gericht.alternativen.length > 0 && (
        <Abschnitt titel="Bessere Alternativen">
          <ul className="space-y-2">
            {gericht.alternativen.map((a) => {
              const r = daten.rezeptById.get(a);
              const g = gerichtById.get(a);
              if (r)
                return (
                  <li key={a}>
                    <Karte href={href('rezept', a)}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span>
                          {r.titel}
                          <span className="block text-xs text-stone-500">Rezept zum Selberkochen</span>
                        </span>
                        <StufenBadge stufe={bewerteRezept(r, daten.ausnahmen, daten.kriterien).stufe} klein />
                      </div>
                    </Karte>
                  </li>
                );
              if (g)
                return (
                  <li key={a}>
                    <Karte href={href('check', 'gericht', a)}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        {g.name}
                        <StufenBadge stufe={bewerteGericht(g, daten.ausnahmen, daten.kriterien).stufe} klein />
                      </div>
                    </Karte>
                  </li>
                );
              return null;
            })}
          </ul>
        </Abschnitt>
      )}

      <Abschnitt titel="Alle typischen Zutaten">
        <ul className="flex flex-wrap gap-2">
          {zutaten.map((z) => (
            <li key={z.id}>
              <a href={href('check', 'zutat', z.id)} className="inline-flex items-center gap-1 rounded-full bg-flaeche px-2 py-0.5 text-sm ring-1 ring-stone-300">
                {z.name} <StufenBadge stufe={zutatStufe(z, daten.ausnahmen, daten.kriterien)} klein />
              </a>
            </li>
          ))}
        </ul>
      </Abschnitt>

      <Abschnitt titel="Gegessen?">
        {bewerten ? (
          <FeedbackForm ziel="gericht" zielId={id} onFertig={() => setBewerten(false)} />
        ) : (
          <Knopf art="sekundaer" onClick={() => setBewerten(true)}>
            Bewerten, wie du es vertragen hast
          </Knopf>
        )}
      </Abschnitt>

      <Abschnitt>
        <QuellenListe ids={b.quellen} />
      </Abschnitt>
    </div>
  );
}
