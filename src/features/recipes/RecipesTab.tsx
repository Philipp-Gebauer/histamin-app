import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bewerteRezept, MAHLZEIT_TEXT } from '../../app/bewertung';
import { useGemerkt } from '../../app/gemerkt';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { sucheRezepte } from '../../app/rezeptsuche';
import { href } from '../../app/router';
import { FilterAuswahl, FilterKnopf } from './FilterAuswahl';
import { Wochenplan } from './Wochenplan';
import { Abschnitt, Chip, FodmapAmpel, Karte, Kopf, Leer, StufenBadge, Sterne, Zeitlinie } from '../../components/ui';
import { NAEHRWERTE, zutatById, zutatName } from '../../data';
import { statistik } from '../../domain/learning';
import { motivFuer } from '../../domain/motiv';
import { kurzText, naehrwerteProPortion } from '../../domain/naehrwerte';
import { gleicheAb, passtZumProfil, sortiereAbgleiche, type RezeptAbgleich } from '../../domain/pantry';
import { filterOptionen, rezeptInfo, sortiereNach, SORTIERUNGEN, type Sortierung } from '../../domain/rezeptfilter';
import type { Mahlzeit, Rezept } from '../../domain/types';

const MAHLZEITEN: (Mahlzeit | 'alle')[] = ['alle', 'fruehstueck', 'mittag', 'abend', 'snack'];

export function RecipesTab({ ansicht = 'rezepte' }: { ansicht?: 'rezepte' | 'wochenplan' }) {
  const daten = useNutzerdaten();
  const [mahlzeit, setMahlzeit] = useGemerkt<Mahlzeit | 'alle'>('rezepte-mahlzeit', 'alle');
  const [text, setText] = useGemerkt('rezepte-text', '');
  const [filter, setFilter] = useGemerkt<string[]>('rezepte-filter', []);
  const [sortierung, setSortierung] = useGemerkt<Sortierung>('rezepte-sortierung', 'empfohlen');
  const [filterOffen, setFilterOffen] = useState(false);
  const filterZu = useCallback(() => setFilterOffen(false), []);
  const aktiveFilter = filterOptionen(filter);
  const [unpassendZeigen, setUnpassendZeigen] = useState(false);
  const [nurFavoriten, setNurFavoriten] = useGemerkt('rezepte-favoriten', false);
  const [ninaChip, setNinaChip] = useGemerkt('rezepte-nina', false);
  const nurNina = ninaChip && !!daten.profil.ninaAn;

  const { kochbar, fast, weitere, unpassend } = useMemo(() => {
    const optionen = filterOptionen(filter);
    const passtZumFilter = (r: Rezept) => {
      if (optionen.length === 0) return true;
      const info = rezeptInfo(r, zutatById, NAEHRWERTE, daten.ausnahmen, daten.verlauf.has(r.id), daten.kriterien);
      return optionen.every((o) => o.passt(info));
    };
    const gefiltert = sucheRezepte(daten.alleRezepte, text).filter(
      (r) =>
        (mahlzeit === 'alle' || r.mahlzeit === mahlzeit) &&
        (!nurFavoriten || daten.favoriten.has(r.id)) &&
        (!nurNina || !!r.nina || !!r.histaminarm) &&
        passtZumFilter(r),
    );
    const passend: RezeptAbgleich[] = [];
    const unpassend: RezeptAbgleich[] = [];
    for (const r of gefiltert) {
      (passtZumProfil(r, daten.kontext) ? passend : unpassend).push(gleicheAb(r, daten.kontext));
    }
    const info = { favoriten: daten.favoriten, persoenlich: daten.persoenlich, verlauf: daten.verlauf };
    const wieGewuenscht = (l: RezeptAbgleich[]) =>
      sortiereNach(sortiereAbgleiche(l, info), sortierung, (a) => ({ rezept: a.rezept, ...naehrwerteProPortion(a.rezept, NAEHRWERTE) }));
    const sortiert = wieGewuenscht(passend);
    return {
      kochbar: sortiert.filter((a) => a.status === 'kochbar'),
      fast: sortiert.filter((a) => a.status === 'fast'),
      weitere: sortiert.filter((a) => a.status === 'fehlt'),
      unpassend: wieGewuenscht(unpassend),
    };
  }, [daten, mahlzeit, text, nurFavoriten, nurNina, filter, sortierung]);

  const treffer = kochbar.length + fast.length + weitere.length;

  const vorratLeer = daten.vorrat.size === 0;

  return (
    <div>
      <Kopf
        titel="Rezepte"
        rechts={
          <a href={href('rezept-neu')} className="rounded-lg px-2 py-1 text-sm font-medium text-teal-700">
            + Eigenes
          </a>
        }
      />
      <div className="flex gap-2 px-4 pt-3">
        <a href={href('rezepte')}>
          <Chip aktiv={ansicht === 'rezepte'}>Rezepte</Chip>
        </a>
        <a href={href('wochenplan')}>
          <Chip aktiv={ansicht === 'wochenplan'}>Wochenplan ({daten.plan.filter((p) => !p.gekocht).length})</Chip>
        </a>
      </div>
      {ansicht === 'wochenplan' ? (
        <Wochenplan />
      ) : (
        <>
      <div className="space-y-2 px-4 pt-3">
        <div className="flex gap-2">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Rezept, Zutat oder z. B. „vegan“ …"
          className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
        />
        <FilterKnopf anzahl={aktiveFilter.length + (sortierung === 'empfohlen' ? 0 : 1)} onClick={() => setFilterOffen(true)} />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {MAHLZEITEN.map((m) => (
            <Chip key={m} aktiv={mahlzeit === m} onClick={() => setMahlzeit(m)}>
              {m === 'alle' ? 'Alle' : MAHLZEIT_TEXT[m]}
            </Chip>
          ))}
          <Chip aktiv={nurFavoriten} onClick={() => setNurFavoriten(!nurFavoriten)}>
            ★ Favoriten
          </Chip>
          {daten.profil.ninaAn && (
            <Chip aktiv={nurNina} onClick={() => setNinaChip(!ninaChip)}>
              Nur Nina
            </Chip>
          )}
          <a href={href('aufbrauchen')} className="shrink-0">
            <Chip>⏳ Aufbrauchen</Chip>
          </a>
        </div>
        {(aktiveFilter.length > 0 || sortierung !== 'empfohlen') && (
          <div className="flex flex-wrap gap-x-3 text-sm text-teal-800" aria-label="Aktive Filter">
            {sortierung !== 'empfohlen' && (
              <button type="button" className="min-h-9" onClick={() => setSortierung('empfohlen')} aria-label="Sortierung zurücksetzen">
                ↓ {SORTIERUNGEN.find((s) => s.id === sortierung)?.text} ✕
              </button>
            )}
            {aktiveFilter.map((o) => (
              <button key={o.id} type="button" className="min-h-9" onClick={() => setFilter(filter.filter((f) => f !== o.id))} aria-label={`Filter ${o.text} entfernen`}>
                {o.text} ✕
              </button>
            ))}
          </div>
        )}
      </div>
      {filterOffen && <FilterAuswahl aktiv={filter} treffer={treffer} sortierung={sortierung} onSortierung={setSortierung} onAendern={setFilter} onZu={filterZu} />}

      {treffer > 0 && <p className="px-4 pt-2 text-xs text-stone-500">Linie = Kochzeit, volle Länge ab 2 Stunden</p>}
      {vorratLeer && (
        <Abschnitt>
          <Karte className="border-teal-200 bg-teal-50">
            <p className="text-sm">
              Trag im Reiter <a className="font-medium text-teal-700 underline" href={href('vorrat')}>Vorrat</a> ein,
              was du zu Hause hast – dann zeigt die App, was du sofort kochen kannst.
            </p>
          </Karte>
        </Abschnitt>
      )}

      {kochbar.length > 0 && (
        <Abschnitt titel={`Jetzt kochbar (${kochbar.length})`}>
          <Liste abgleiche={kochbar} />
        </Abschnitt>
      )}
      {fast.length > 0 && (
        <Abschnitt titel={`Fast kochbar – 1 bis 2 Zutaten fehlen (${fast.length})`}>
          <Liste abgleiche={fast} fehlendZeigen />
        </Abschnitt>
      )}
      {weitere.length > 0 && (
        <Abschnitt titel={`${vorratLeer ? 'Passende Rezepte' : 'Weitere passende Rezepte'} (${weitere.length})`}>
          <Liste abgleiche={weitere} />
        </Abschnitt>
      )}
      {treffer === 0 && (
        <Abschnitt>
          <Leer>Keine passenden Rezepte gefunden.{aktiveFilter.length > 0 && ' Nimm einen Filter weg, dann werden es mehr.'}</Leer>
        </Abschnitt>
      )}

      {unpassend.length > 0 && (
        <Abschnitt>
          <button
            type="button"
            className="text-sm text-stone-500 underline"
            onClick={() => setUnpassendZeigen(!unpassendZeigen)}
          >
            {unpassendZeigen ? 'Ausblenden' : 'Anzeigen'}: {unpassend.length} Rezept
            {unpassend.length === 1 ? '' : 'e'}, die gerade nicht zu deinem Profil passen
          </button>
          {unpassendZeigen && (
            <div className="mt-2 opacity-70">
              <Liste abgleiche={unpassend} />
            </div>
          )}
        </Abschnitt>
      )}
        </>
      )}
    </div>
  );
}

const SCHUB = 25;

/** Zeigt lange Listen in Schüben: Der nächste kommt, sobald man in die Nähe des Endes scrollt. */
function useSchub(gesamt: number) {
  const [anzahl, setAnzahl] = useState(SCHUB);
  const ende = useRef<HTMLButtonElement>(null);
  const mehr = useCallback(() => setAnzahl((n) => n + SCHUB), []);
  useEffect(() => {
    const el = ende.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const beobachter = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && mehr(), { rootMargin: '600px' });
    beobachter.observe(el);
    return () => beobachter.disconnect();
    // Nach jedem Schub neu beobachten: Ist das Ende immer noch in Sicht, kommt gleich der nächste
  }, [anzahl, gesamt, mehr]);
  return { anzahl, ende, mehr };
}

function Liste({ abgleiche, fehlendZeigen }: { abgleiche: RezeptAbgleich[]; fehlendZeigen?: boolean }) {
  const daten = useNutzerdaten();
  const tkIds = new Set(daten.tiefkuehl.flatMap((t) => (t.zutatId ? [t.zutatId] : [])));
  const { anzahl, ende, mehr } = useSchub(abgleiche.length);
  return (
    <>
    <ul className="space-y-2">
      {abgleiche.slice(0, anzahl).map((a) => {
        const r = a.rezept;
        const b = bewerteRezept(r, daten.ausnahmen, daten.kriterien);
        const stat = statistik(daten.feedbackNachZiel.get(`rezept:${r.id}`) ?? []);
        return (
          <li key={r.id}>
            <Karte href={href('rezept', r.id)} className="rezept-zeile">
              <div className="flex items-start justify-between gap-2">
                <p className="zeile-titel font-medium leading-snug">
                  {daten.favoriten.has(r.id) && <span className="text-amber-500">★ </span>}
                  {r.titel}
                </p>
                <StufenBadge stufe={b.stufe} klein />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                <span>{r.minuten} Min.</span>
                <span>{MAHLZEIT_TEXT[r.mahlzeit]}</span>
                <span>{kurzText(naehrwerteProPortion(r, NAEHRWERTE))}</span>
                {r.nina && <span className="font-medium text-violet-700">Nina</span>}
                {r.angepasst && <span className="text-teal-700">angepasst</span>}
                {r.hannah && <span className="font-medium text-teal-700">fructosearm</span>}
                {daten.profil.fodmapAn && <FodmapAmpel ampel={b.ampel} />}
                {stat.geschmackSchnitt !== undefined && <Sterne wert={stat.geschmackSchnitt} groesse="text-xs" />}
                {stat.schlecht > 0 && <span className="text-red-600">{stat.schlecht}× Beschwerden</span>}
                {'eigenes' in r && <span className="text-teal-700">eigenes Rezept</span>}
              </div>
              {fehlendZeigen && a.fehlend.length > 0 && (
                <p className="mt-1 text-xs text-amber-800">Es fehlt: {a.fehlend.map((id) => zutatName(id) + (a.zuWenig.includes(id) ? ' (zu wenig)' : tkIds.has(id) ? ' (im Tiefkühler)' : '')).join(', ')}</p>
              )}
              {a.ersatz.length > 0 && (
                <p className="mt-1 text-xs text-teal-700">
                  Mit Ersatz: {a.ersatz.map((e) => `${zutatName(e.durch)} statt ${zutatName(e.fuer)}`).join(', ')}
                </p>
              )}
              <Zeitlinie anteil={r.minuten / 120} motiv={motivFuer(r)} />
            </Karte>
          </li>
        );
      })}
    </ul>
    {abgleiche.length > anzahl && (
      <button ref={ende} type="button" onClick={mehr} className="mt-2 min-h-10 w-full text-sm text-teal-700">
        Mehr anzeigen
      </button>
    )}
    </>
  );
}
