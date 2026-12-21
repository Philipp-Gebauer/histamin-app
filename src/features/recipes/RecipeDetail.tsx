import { useState } from 'react';
import { bewerteRezept, MAHLZEIT_TEXT, menge, TAG_TEXT, zutatenAus } from '../../app/bewertung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href, navigiere } from '../../app/router';
import { FeedbackForm } from '../../components/FeedbackForm';
import { NaehrwertTabelle } from './NaehrwertTabelle';
import { VorratAbziehen } from './VorratAbziehen';
import { QuellenListe } from '../../components/QuellenListe';
import { Abschnitt, Chip, FodmapAmpel, Knopf, Kopf, Leer, SicherheitHinweis, StufenBadge, Sterne, Warnmarken } from '../../components/ui';
import { datumKurz, VERTRAEGLICHKEIT_TEXT } from '../../components/texte';
import { ZUTATEN, zutatById, zutatName } from '../../data';
import { aufEinkaufsliste, db, planHinzufuegen, toggleFavorit } from '../../db/dexie';
import { naechsteTage, tagText } from '../../domain/wochenplan';
import { zeigeMeldung } from '../../app/meldung';
import { anpassungsTipps } from '../../domain/hannah';
import { zeigtHistamin } from '../../domain/modus';
import { gleicheAb, istVorhanden, passtZumProfil } from '../../domain/pantry';
import { brauchtFrischeHinweis, FRISCHE_HINWEIS, zutatAmpel, zutatStufe } from '../../domain/rating';
import type { Zutat } from '../../domain/types';

export function RecipeDetail({
  id,
  gekochtStart = false,
  portionenStart,
}: {
  id: string;
  gekochtStart?: boolean;
  /** Portionen aus dem Kochmodus, damit danach die richtige Menge abgezogen wird. */
  portionenStart?: string;
}) {
  const daten = useNutzerdaten();
  const rezept = daten.rezeptById.get(id);
  const [portionen, setPortionen] = useState<number | undefined>(Number(portionenStart) > 0 ? Number(portionenStart) : undefined);
  const [bewerten, setBewerten] = useState(false);
  const [gekocht, setGekocht] = useState(gekochtStart);
  const [planen, setPlanen] = useState(false);
  const [gespeichert, setGespeichert] = useState('');

  if (!daten.geladen) return null;
  if (!rezept)
    return (
      <div>
        <Kopf titel="Rezept" zurueckNach={['rezepte']} />
        <Abschnitt>
          <Leer>Rezept nicht gefunden.</Leer>
        </Abschnitt>
      </div>
    );

  const p = portionen ?? rezept.portionen;
  const faktor = p / rezept.portionen;
  const b = bewerteRezept(rezept, daten.ausnahmen, daten.kriterien);
  // Auf die gewählten Portionen gerechnet, sonst fehlt bei mehr Portionen zu wenig
  const abgleich = gleicheAb({ ...rezept, zutaten: rezept.zutaten.map((z) => ({ ...z, mengeG: z.mengeG * faktor })) }, daten.kontext);
  const passt = passtZumProfil(rezept, daten.kontext);
  const histamin = zeigtHistamin(daten.kriterien);
  const tipps = anpassungsTipps(rezept);
  const frische = histamin && brauchtFrischeHinweis(zutatenAus(rezept.zutaten.map((z) => z.id)));
  const feedbacks = daten.feedbackNachZiel.get(`rezept:${rezept.id}`) ?? [];
  const fav = daten.favoriten.has(rezept.id);
  const eigenes = 'eigenes' in rezept;
  const ersatzFuer = new Map(abgleich.ersatz.map((e) => [e.fuer, e.durch]));
  const tkIds = new Set(daten.tiefkuehl.flatMap((t) => (t.zutatId ? [t.zutatId] : [])));
  const imTiefkuehler = rezept.zutaten.filter((z) => !daten.vorrat.has(z.id) && tkIds.has(z.id)).map((z) => z.id);
  // Variante (histaminarm oder fructosearm) ↔ Original, nur wenn das jeweils andere gerade sichtbar ist
  const original = daten.alleRezepte.find((r) => r.id === rezept.varianteVon);
  const varianten = daten.alleRezepte.filter((r) => r.varianteVon === rezept.id && (histamin || r.hannah));
  const abneigungen = rezept.zutaten.filter((z) => !z.optional && daten.kontext.abneigungen.has(z.id));

  async function fehlendeAufListe() {
    // Mit Menge: was für die gewählten Portionen fehlt (bei „zu wenig“ nur die Differenz)
    const mengen = Object.fromEntries(
      abgleich.fehlend.map((fid) => {
        const noetig = (rezept!.zutaten.find((z) => z.id === fid)?.mengeG ?? 0) * faktor;
        return [fid, Math.max(0, noetig - (daten.vorratMengen.get(fid) ?? 0))];
      }),
    );
    await aufEinkaufsliste(abgleich.fehlend, mengen);
    setGespeichert(`${abgleich.fehlend.length} Zutat${abgleich.fehlend.length === 1 ? '' : 'en'} auf die Einkaufsliste gesetzt.`);
  }

  return (
    <div>
      <Kopf
        titel={rezept.titel}
        zurueckNach={['rezepte']}
        rechts={
          <button
            type="button"
            onClick={() => toggleFavorit(rezept.id)}
            className={`px-2 text-2xl ${fav ? 'text-amber-500' : 'text-stone-300'}`}
            aria-label={fav ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
          >
            ★
          </button>
        }
      />

      <Abschnitt>
        <div className="flex flex-wrap items-center gap-2">
          <StufenBadge stufe={b.stufe} />
          <Warnmarken marken={b.warnmarken} />
          {daten.profil.fodmapAn && <FodmapAmpel ampel={b.ampel} mitText />}
        </div>
        <p className="mt-2 text-sm text-stone-600">
          {MAHLZEIT_TEXT[rezept.mahlzeit]} · {rezept.minuten} Minuten
          {rezept.tags.length > 0 && ' · ' + rezept.tags.map((t) => TAG_TEXT[t] ?? t).join(', ')}
        </p>
        <div className="mt-1">
          <SicherheitHinweis sicherheit={b.sicherheit} />
        </div>
        {!passt && (
          <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
            Passt gerade nicht zu deinem Profil
            {abneigungen.length > 0 && ` (enthält ${abneigungen.map((z) => zutatName(z.id)).join(', ')})`}.
          </p>
        )}
        {rezept.nina && (
          <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
            Nina-Rezept: nicht auf Histamin ausgerichtet. Die Stufe oben und an den Zutaten zeigt, was problematisch sein kann.
          </p>
        )}
        {rezept.angepasst && (
          <div className="mt-2 rounded-lg bg-teal-50 p-2 text-sm text-teal-900">
            <p>
              <b>Für dich angepasst:</b> {rezept.angepasst.map((a) => `${zutatName(a.zu)} statt ${zutatName(a.von)}`).join(', ')}. In den Schritten steht
              noch der ursprüngliche Name.
            </p>
            {tipps.map((t) => (
              <p key={t} className="mt-1">
                {t}
              </p>
            ))}
          </div>
        )}
        {varianten.map((v) => (
          <a key={v.id} href={href('rezepte', v.id)} className="mt-2 block rounded-lg bg-emerald-50 p-2 text-sm text-emerald-900">
            {v.hannah ? 'Fructosearme Variante' : 'Histaminarme Variante'}: <b>{v.titel}</b> ›
          </a>
        ))}
        {original && (
          <p className="mt-2 text-sm text-stone-600">
            {rezept.hannah ? 'Fructosearme Variante von' : 'Histaminarme Variante von'}{' '}
            <a href={href('rezepte', original.id)} className="underline">
              {original.titel}
            </a>
          </p>
        )}
        {frische && <p className="mt-2 rounded-lg bg-sky-50 p-2 text-sm text-sky-900">❄️ {FRISCHE_HINWEIS}</p>}
      </Abschnitt>

      <Abschnitt
        titel="Zutaten"
        rechts={
          <span className="flex items-center gap-2 text-sm">
            <button type="button" className="h-7 w-7 rounded-full ring-1 ring-stone-300" onClick={() => setPortionen(Math.max(1, p - 1))} aria-label="Weniger Portionen">
              −
            </button>
            {p} Portion{p === 1 ? '' : 'en'}
            <button type="button" className="h-7 w-7 rounded-full ring-1 ring-stone-300" onClick={() => setPortionen(p + 1)} aria-label="Mehr Portionen">
              +
            </button>
          </span>
        }
      >
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
          {rezept.zutaten.map((z) => {
            const zutat = zutatById.get(z.id);
            if (!zutat) return null;
            const da = istVorhanden(z.id, daten.kontext);
            const durch = ersatzFuer.get(z.id);
            return (
              <li key={z.id} className="flex items-center gap-2 px-3 py-2">
                <span className={`w-4 text-center ${da || durch ? 'text-emerald-600' : 'text-stone-300'}`} title={da ? 'im Vorrat' : 'fehlt'}>
                  {da || durch ? '✓' : '○'}
                </span>
                <a href={href('check', 'zutat', z.id)} className="flex-1">
                  <span className={z.optional ? 'text-stone-500' : ''}>{zutat.name}</span>
                  {z.optional && <span className="ml-1 text-xs text-stone-400">(optional)</span>}
                  {durch && <span className="block text-xs text-teal-700">Ersatz im Vorrat: {zutatName(durch)}</span>}
                </a>
                <span className="text-sm text-stone-500">{menge(z.mengeG * faktor)}</span>
                {daten.profil.fodmapAn && <FodmapAmpel ampel={zutatAmpel(zutat, z.mengeG / rezept.portionen)} />}
                <StufenBadge stufe={zutatStufe(zutat, daten.ausnahmen, daten.kriterien, z.mengeG / rezept.portionen)} klein persoenlich={z.id in daten.ausnahmen} />
              </li>
            );
          })}
        </ul>
        {abgleich.fehlend.length > 0 && (
          <div className="mt-2">
            <Knopf art="sekundaer" onClick={fehlendeAufListe}>
              Fehlende auf die Einkaufsliste ({abgleich.fehlend.length})
            </Knopf>
            {gespeichert && <p className="mt-1 text-sm text-emerald-700">{gespeichert}</p>}
          </div>
        )}
        {imTiefkuehler.length > 0 && (
          <p className="mt-2 rounded-lg bg-sky-50 p-2 text-sm text-sky-900">
            Im Tiefkühler: {imTiefkuehler.map(zutatName).join(', ')} – rechtzeitig im Kühlschrank auftauen.
          </p>
        )}
        <Varianten zutaten={zutatenAus(rezept.zutaten.filter((z) => !z.optional).map((z) => z.id))} />
      </Abschnitt>

      <Abschnitt>
        <div className="flex flex-wrap gap-2">
          <a href={href('kochen', rezept.id, String(p))} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white">
            Kochmodus starten
          </a>
          <Knopf art="sekundaer" onClick={() => setPlanen(!planen)}>
            In den Wochenplan
          </Knopf>
        </div>
        {planen && (
          <div className="mt-2 flex flex-wrap gap-2">
            {naechsteTage(7).map((tag) => (
              <Chip
                key={tag}
                onClick={async () => {
                  await planHinzufuegen(rezept.id, tag, p);
                  setPlanen(false);
                  zeigeMeldung(`${tagText(tag)}: ${rezept.titel} geplant (${p} Portion${p === 1 ? '' : 'en'})`);
                }}
              >
                {tagText(tag)}
              </Chip>
            ))}
          </div>
        )}
      </Abschnitt>

      <NaehrwertTabelle rezept={rezept} />

      <Abschnitt titel="Zubereitung">
        <ol className="space-y-3">
          {rezept.schritte.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {i + 1}
              </span>
              <span className="leading-relaxed">{s}</span>
            </li>
          ))}
        </ol>
        {rezept.vorlage && <p className="mt-3 text-xs text-stone-500">Nach einer Idee aus: {rezept.vorlage}</p>}
      </Abschnitt>

      <Abschnitt titel="Bewertung">
        {gekocht ? (
          <VorratAbziehen
            rezept={rezept}
            portionen={p}
            onFertig={() => {
              setGekocht(false);
              setBewerten(true);
            }}
          />
        ) : bewerten ? (
          <FeedbackForm ziel="rezept" zielId={rezept.id} onFertig={() => setBewerten(false)} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Knopf onClick={() => setGekocht(true)}>Gekocht!</Knopf>
            <Knopf art="sekundaer" onClick={() => setBewerten(true)}>
              Nur bewerten
            </Knopf>
          </div>
        )}
        {feedbacks.length > 0 && (
          <ul className="mt-3 space-y-2">
            {feedbacks.map((f) => (
              <li key={f.id} className="rounded-lg bg-flaeche p-2 text-sm ring-1 ring-stone-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-stone-500">{datumKurz(f.datum)}</span>
                  {f.geschmack && <Sterne wert={f.geschmack} groesse="text-sm" />}
                </div>
                {f.vertraeglichkeit && <p>{VERTRAEGLICHKEIT_TEXT[f.vertraeglichkeit]}</p>}
                {f.notiz && <p className="text-stone-600">„{f.notiz}“</p>}
              </li>
            ))}
          </ul>
        )}
      </Abschnitt>

      <Abschnitt>
        <QuellenListe ids={b.quellen} />
        {eigenes && (
          <div className="mt-4">
            <Knopf
              art="gefahr"
              onClick={async () => {
                if (!window.confirm('Dieses eigene Rezept wirklich löschen?')) return;
                await db.eigeneRezepte.delete(rezept.id);
                navigiere('rezepte');
              }}
            >
              Eigenes Rezept löschen
            </Knopf>
          </div>
        )}
      </Abschnitt>
    </div>
  );
}

/** Tauschideen über die Ersatzgruppe (z. B. Reis ↔ Hirse), nur verträgliche Alternativen. */
function Varianten({ zutaten }: { zutaten: Zutat[] }) {
  const daten = useNutzerdaten();
  const ideen = zutaten.flatMap((z) => {
    if (!z.ersatzgruppe) return [];
    const alt = ZUTATEN.filter(
      (k) =>
        k.id !== z.id &&
        k.ersatzgruppe === z.ersatzgruppe &&
        zutatStufe(k, daten.ausnahmen, daten.kriterien) <= 1 &&
        !daten.kontext.abneigungen.has(k.id) &&
        (!daten.profil.fodmapAn || k.fodmap.ampel !== 'rot'),
    );
    return alt.length ? [{ z, alt }] : [];
  });
  if (ideen.length === 0) return null;
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer select-none text-teal-700">Varianten: Zutaten tauschen</summary>
      <ul className="mt-2 space-y-1 text-stone-700">
        {ideen.map(({ z, alt }) => (
          <li key={z.id}>
            Statt <b>{z.name}</b>: {alt.map((a) => a.name).join(', ')}
          </li>
        ))}
      </ul>
    </details>
  );
}
