import { bewerteRezept } from '../../app/bewertung';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { QuellenListe } from '../../components/QuellenListe';
import { Abschnitt, Chip, FodmapAmpel, Karte, Knopf, Kopf, Leer, SicherheitHinweis, StufenBadge, Warnmarken } from '../../components/ui';
import { STUFEN_TEXT } from '../../components/texte';
import { NAEHRWERTE, ZUTATEN, zutatById } from '../../data';
import { aufEinkaufsliste, db, setzeAusnahme, speichereProfil, zumVorrat } from '../../db/dexie';
import { gramm, kurzText } from '../../domain/naehrwerte';
import { zutatStufe } from '../../domain/rating';
import type { Ausnahme } from '../../domain/types';

export function ZutatDetail({ id }: { id: string }) {
  const daten = useNutzerdaten();
  const zutat = zutatById.get(id);
  if (!zutat)
    return (
      <div>
        <Kopf titel="Zutat" zurueckNach={['check']} />
        <Abschnitt>
          <Leer>Zutat nicht gefunden.</Leer>
        </Abschnitt>
      </div>
    );

  const ausnahme = daten.ausnahmen[id];
  const stufe = zutatStufe(zutat, daten.ausnahmen);
  const imVorrat = daten.vorrat.has(id);
  const aufListe = daten.einkauf.some((e) => e.zutatId === id && !e.erledigt);
  const abneigung = daten.profil.abneigungen.includes(id);
  const ersatz = zutat.ersatzgruppe
    ? ZUTATEN.filter((z) => z.id !== id && z.ersatzgruppe === zutat.ersatzgruppe).sort(
        (a, b) => zutatStufe(a, daten.ausnahmen) - zutatStufe(b, daten.ausnahmen),
      )
    : [];
  const rezepte = daten.alleRezepte.filter((r) => r.zutaten.some((z) => z.id === id));

  const optionen: { wert: Ausnahme | null; text: string }[] = [
    { wert: null, text: 'Standard' },
    { wert: 'vertraegt', text: 'Vertrage ich' },
    { wert: 'vertraegt_nicht', text: 'Vertrage ich nicht' },
  ];

  return (
    <div>
      <Kopf titel={zutat.name} zurueckNach={['check']} />
      <Abschnitt>
        <div className="flex flex-wrap items-center gap-2">
          <StufenBadge stufe={stufe} persoenlich={!!ausnahme} />
          {daten.profil.fodmapAn && <FodmapAmpel ampel={zutat.fodmap.ampel} mitText />}
        </div>
        {ausnahme && (
          <p className="mt-1 text-xs text-stone-500">
            Standard wäre Stufe {zutat.histamin} ({STUFEN_TEXT[zutat.histamin]}).
          </p>
        )}
        <p className="mt-2 text-sm text-stone-600">
          {zutat.kategorie}
          {zutat.synonyme.length > 0 && ` · auch: ${zutat.synonyme.join(', ')}`}
        </p>
        <p className="mt-1 text-xs text-stone-500">
          Pro 100 g{NAEHRWERTE[id].ungefaehr && ' ungefähr'}: {kurzText(NAEHRWERTE[id])} · {gramm(NAEHRWERTE[id].kh)} Kohlenhydrate · {gramm(NAEHRWERTE[id].fett)} Fett
        </p>
        {zutat.notiz && <p className="mt-2 rounded-lg bg-stone-100 p-2 text-sm">{zutat.notiz}</p>}
        <div className="mt-2">
          <SicherheitHinweis sicherheit={zutat.sicherheit} />
        </div>
      </Abschnitt>

      {zutat.warnmarken.length > 0 && (
        <Abschnitt titel="Warum?">
          <Warnmarken marken={zutat.warnmarken} lang />
        </Abschnitt>
      )}

      <Abschnitt titel="Wie verträgst du es?">
        <div className="flex flex-wrap gap-2">
          {optionen.map((o) => (
            <Chip key={o.text} aktiv={(ausnahme ?? null) === o.wert} onClick={() => setzeAusnahme(id, o.wert)}>
              {o.text}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-stone-500">Deine Angabe überschreibt die Standardstufe in allen Rezepten.</p>
      </Abschnitt>

      <Abschnitt titel="Vorrat & Einkauf">
        <div className="flex flex-wrap gap-2">
          {imVorrat ? (
            <Knopf art="sekundaer" onClick={() => db.vorrat.delete(id)}>
              ✓ Im Vorrat – entfernen
            </Knopf>
          ) : (
            <Knopf
              art="sekundaer"
              onClick={async () => {
                await zumVorrat([id]);
                zeigeMeldung(`${zutat.name} zum Vorrat hinzugefügt`);
              }}
            >
              Zum Vorrat
            </Knopf>
          )}
          <Knopf
            art="sekundaer"
            disabled={aufListe}
            onClick={async () => {
              await aufEinkaufsliste([id]);
              zeigeMeldung(`${zutat.name} auf die Einkaufsliste gesetzt`);
            }}
          >
            {aufListe ? '✓ Auf der Einkaufsliste' : 'Auf die Einkaufsliste'}
          </Knopf>
          <Knopf
            art="leise"
            onClick={() =>
              speichereProfil({
                abneigungen: abneigung
                  ? daten.profil.abneigungen.filter((a) => a !== id)
                  : [...daten.profil.abneigungen, id],
              })
            }
          >
            {abneigung ? 'Mag ich doch' : 'Mag ich nicht'}
          </Knopf>
        </div>
      </Abschnitt>

      {ersatz.length > 0 && (
        <Abschnitt titel="Austauschbar mit">
          <ul className="flex flex-wrap gap-2">
            {ersatz.map((z) => (
              <li key={z.id}>
                <a href={href('check', 'zutat', z.id)} className="inline-flex items-center gap-1 rounded-full bg-flaeche px-3 py-1 text-sm ring-1 ring-stone-300">
                  {z.name} <StufenBadge stufe={zutatStufe(z, daten.ausnahmen)} klein />
                </a>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      {rezepte.length > 0 && (
        <Abschnitt titel={`In ${rezepte.length} Rezept${rezepte.length === 1 ? '' : 'en'}`}>
          <ul className="space-y-2">
            {rezepte.slice(0, 8).map((r) => (
              <li key={r.id}>
                <Karte href={href('rezept', r.id)}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    {r.titel}
                    <StufenBadge stufe={bewerteRezept(r, daten.ausnahmen).stufe} klein />
                  </div>
                </Karte>
              </li>
            ))}
          </ul>
        </Abschnitt>
      )}

      <Abschnitt>
        <QuellenListe ids={zutat.quellen} />
      </Abschnitt>
    </div>
  );
}
