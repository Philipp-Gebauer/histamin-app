import { liveQuery } from 'dexie';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { HANNAH_REZEPTE, NINA_REZEPTE, REZEPTE, gerichtById, zutatById } from '../data';
import {
  db,
  packungenVon,
  STANDARD_PROFIL,
  verbindungSichern,
  type EinkaufEintrag,
  type GekochtEintrag,
  type Profil,
  type Rest,
  type Rezeptwunsch,
  type TiefkuehlEintrag,
  type VorratEintrag,
} from '../db/dexie';
import { frische, haltbarkeitTage, RESTE_TAGE, type Frische } from '../domain/frische';
import { gesamtMenge, packungSchluessel, type Packung } from '../domain/packungen';
import { kochverlauf, type Kochverlauf } from '../domain/vielfalt';
import type { PlanEintrag } from '../domain/wochenplan';
import { gruppiereNachZiel, persoenlicheBewertung, type KaufEintrag } from '../domain/learning';
import type { PrivatesRezept } from '../domain/rezeptpaket';
import type { VorratKontext } from '../domain/pantry';
import { passeAn } from '../domain/hannah';
import { alleAus, wahlVon, zaehltMengen } from '../domain/modus';
import type { Ausnahmen, EigenesRezept, Feedback, Kriterien, Modus, Rezept } from '../domain/types';

interface Rohdaten {
  geladen: boolean;
  profil: Profil;
  vorrat: Set<string>;
  vorratMengen: Map<string, number>;
  favoriten: Set<string>;
  ausnahmen: Ausnahmen;
  feedback: Feedback[];
  einkauf: EinkaufEintrag[];
  kaufHistorie: KaufEintrag[];
  eigeneRezepte: EigenesRezept[];
  wuensche: Rezeptwunsch[];
  vorratListe: VorratEintrag[];
  reste: Rest[];
  tiefkuehl: TiefkuehlEintrag[];
  plan: PlanEintrag[];
  /** Aus privaten Rezeptdateien, sichtbar, wenn „Histamin“ aus ist. */
  privateRezepte: PrivatesRezept[];
  gekocht: GekochtEintrag[];
}

/** Eintrag für „Bald weg“: eine Zutat im Vorrat oder gekochte Reste. */
export type BaldWeg = { frische: Frische } & (
  /** weitere = Packungen derselben Zutat, die noch frisch sind */
  | { art: 'zutat'; zutatId: string; packung: PackungMitFrische; weitere: number }
  | { art: 'rest'; rest: Rest }
);

export type PackungMitFrische = Packung & { schluessel: string; frische: Frische };

export interface Nutzerdaten extends Rohdaten {
  /** Der Speicher ist trotz mehrerer Versuche nicht erreichbar. */
  speicherFehler: boolean;
  /** Gewähltes Preset oder „eigen“, nur für die Anzeige der Auswahl. */
  modus: Modus;
  /** Worauf die App achtet; profil.fodmapAn und profil.ninaAn (nichts eingeschaltet) sind schon darauf abgestimmt. */
  kriterien: Kriterien;
  /** Sichtbare Rezepte: mit Histamin nur histaminarme, sonst alle; bei Fructose, Lactose und Gluten passend umgebaut. */
  alleRezepte: Rezept[];
  /** Alle Rezepte, auch gerade ausgeblendete – damit Plan, Tagebuch und Reste ihre Titel behalten. */
  rezeptById: Map<string, Rezept>;
  kontext: VorratKontext;
  feedbackNachZiel: Map<string, Feedback[]>;
  persoenlich: Map<string, number>;
  zutatenVon: (f: Feedback) => string[];
  /** Packungen je Vorratszutat, was zuerst abläuft zuerst. */
  packungen: Map<string, PackungMitFrische[]>;
  /** Wie oft und wann zuletzt je Rezept gekocht wurde. */
  verlauf: Map<string, Kochverlauf>;
  /** Alles, was bald verbraucht werden sollte (Stufe bald/heute/abgelaufen), dringendstes zuerst. */
  baldWeg: BaldWeg[];
  /** Zeitpunkt des ältesten eigenen Eintrags; undefined = noch nichts eingetragen. */
  ersterEintrag?: number;
}

const LEER: Rohdaten = {
  geladen: false,
  profil: STANDARD_PROFIL,
  vorrat: new Set(),
  vorratMengen: new Map(),
  favoriten: new Set(),
  ausnahmen: {},
  feedback: [],
  einkauf: [],
  kaufHistorie: [],
  eigeneRezepte: [],
  wuensche: [],
  vorratListe: [],
  reste: [],
  tiefkuehl: [],
  plan: [],
  privateRezepte: [],
  gekocht: [],
};

async function ladeAlles(): Promise<Rohdaten> {
  const [profil, vorrat, favoriten, ausnahmen, feedback, einkauf, kaufHistorie, eigeneRezepte, wuensche, reste, tiefkuehl, plan, privateRezepte, gekocht] =
    await Promise.all([
      db.profil.get('ich'),
      db.vorrat.toArray(),
      db.favoriten.toArray(),
      db.ausnahmen.toArray(),
      db.feedback.orderBy('datum').reverse().toArray(),
      db.einkauf.toArray(),
      db.kaufHistorie.toArray(),
      db.eigeneRezepte.toArray(),
      db.wuensche.toArray(),
      db.reste.toArray(),
      db.tiefkuehl.orderBy('eingefrorenAm').toArray(),
      db.plan.orderBy('datum').toArray(),
      db.privateRezepte.toArray(),
      db.gekocht.toArray(),
    ]);
  return {
    geladen: true,
    profil: { ...STANDARD_PROFIL, ...profil },
    vorrat: new Set(vorrat.map((v) => v.zutatId)),
    vorratMengen: new Map(
      vorrat.flatMap((v) => {
        const g = gesamtMenge(packungenVon(v));
        return g !== undefined ? [[v.zutatId, g] as const] : [];
      }),
    ),
    favoriten: new Set(favoriten.map((f) => f.rezeptId)),
    ausnahmen: Object.fromEntries(ausnahmen.map((a) => [a.zutatId, a.ausnahme])),
    feedback,
    einkauf: einkauf.sort((a, b) => a.hinzugefuegtAm - b.hinzugefuegtAm),
    kaufHistorie,
    eigeneRezepte: eigeneRezepte.sort((a, b) => b.erstelltAm - a.erstelltAm),
    wuensche: wuensche.sort((a, b) => b.datum - a.datum),
    vorratListe: vorrat,
    reste,
    tiefkuehl,
    plan,
    privateRezepte,
    gekocht,
  };
}

const Ctx = createContext<Nutzerdaten | null>(null);

export function NutzerdatenProvider({ children }: { children: ReactNode }) {
  const [roh, setRoh] = useState<Rohdaten>(LEER);
  const [speicherFehler, setSpeicherFehler] = useState(false);

  useEffect(() => {
    let sub: { unsubscribe: () => void } | undefined;
    let timer: number | undefined;
    let versuche = 0;
    let aus = false;
    const verbinde = () => {
      sub?.unsubscribe();
      sub = liveQuery(ladeAlles).subscribe({
        next: (d) => {
          versuche = 0;
          setSpeicherFehler(false);
          setRoh(d);
        },
        // Nach einem Fehler liefert die Abfrage nichts mehr: neu verbinden, mit wachsendem Abstand
        error: (e) => {
          console.error(e);
          if (++versuche >= 3) setSpeicherFehler(true);
          timer = window.setTimeout(() => void verbindungSichern().catch(() => undefined).then(() => !aus && verbinde()), Math.min(versuche, 10) * 500);
        },
      });
    };
    verbinde();
    const sichtbar = () => {
      if (document.visibilityState === 'visible') void verbindungSichern().then((neu) => neu && !aus && verbinde()).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', sichtbar);
    // Bitte an den Browser, die Daten bei Platzmangel nicht zu löschen
    void navigator.storage?.persist?.().catch(() => undefined);
    return () => {
      aus = true;
      window.clearTimeout(timer);
      sub?.unsubscribe();
      document.removeEventListener('visibilitychange', sichtbar);
    };
  }, []);

  const wert = useMemo<Nutzerdaten>(() => {
    // Kommt ein privates Rezept später fest in die App, gilt das eingebaute
    const fest = new Set([...REZEPTE, ...NINA_REZEPTE, ...HANNAH_REZEPTE].map((r) => r.id));
    const privat = roh.privateRezepte.filter((r) => !fest.has(r.id));
    const nina = [...NINA_REZEPTE, ...privat.filter((r) => r.nina)];
    const basis = [...REZEPTE, ...privat.filter((r) => !r.nina)];
    const { modus, kriterien } = wahlVon(roh.profil);
    const ohneAlles = alleAus(kriterien);
    const profil: Profil = { ...roh.profil, ninaAn: ohneAlles, fodmapAn: kriterien.fodmap };
    // Umgebaut: gleiche Rezepte, gleiche IDs, nur mit getauschten Zutaten – Plan und Bewertungen bleiben beim Wechsel erhalten
    const umbauen = <R extends Rezept>(l: R[]) => (zaehltMengen(kriterien) ? l.map((r) => passeAn(r, zutatById, roh.ausnahmen, kriterien)) : l);
    // Die Markierung „Nina“ (nicht histaminarm) hilft nur, wenn es um Histamin geht oder gar nichts eingeschaltet ist
    const alleNina = umbauen(kriterien.histamin || ohneAlles ? nina : nina.map((r) => ({ ...r, nina: undefined })));
    const [alleBasis, fructosearm, eigene] = [umbauen(basis), umbauen(HANNAH_REZEPTE), umbauen(roh.eigeneRezepte)];
    const gesamt = [...alleBasis, ...alleNina, ...fructosearm, ...eigene];
    const alleRezepte = [...alleBasis, ...(kriterien.histamin ? [] : alleNina), ...(kriterien.fructose ? fructosearm : []), ...eigene];
    const rezeptById = new Map(gesamt.map((r) => [r.id, r]));
    const feedbackNachZiel = gruppiereNachZiel(roh.feedback);
    const persoenlich = new Map<string, number>();
    for (const r of alleRezepte) {
      const f = feedbackNachZiel.get(`rezept:${r.id}`);
      if (f) persoenlich.set(r.id, persoenlicheBewertung(f));
    }
    const zutatenVon = (f: Feedback): string[] =>
      f.ziel === 'rezept'
        ? (rezeptById.get(f.zielId)?.zutaten.filter((z) => !z.optional).map((z) => z.id) ?? [])
        : (gerichtById.get(f.zielId)?.zutaten ?? []);
    const packungen = new Map(
      roh.vorratListe.map((v) => [
        v.zutatId,
        packungenVon(v).map((p) => ({
          ...p,
          schluessel: packungSchluessel(p),
          frische: frische(p.hinzugefuegtAm, haltbarkeitTage(zutatById.get(v.zutatId)), p.haltbarBis),
        })),
      ]),
    );
    const verlauf = kochverlauf([
      ...roh.gekocht,
      ...roh.feedback.flatMap((f) => (f.ziel === 'rezept' ? [{ rezeptId: f.zielId, am: f.datum }] : [])),
      ...roh.plan.flatMap((p) => (p.gekocht ? [{ rezeptId: p.rezeptId, am: new Date(`${p.datum}T12:00`).getTime() }] : [])),
    ]);
    const baldWeg: BaldWeg[] = [
      ...[...packungen].flatMap(([zutatId, l]) =>
        l.map((packung) => ({
          art: 'zutat' as const,
          zutatId,
          packung,
          frische: packung.frische,
          weitere: l.filter((p) => p.frische.stufe === 'ok').length,
        })),
      ),
      ...roh.reste.map((rest) => ({ art: 'rest' as const, rest, frische: frische(rest.erstelltAm, RESTE_TAGE) })),
    ]
      .filter((b) => b.frische.stufe !== 'ok')
      .sort((a, b) => a.frische.tage - b.frische.tage);
    const zeiten = [
      ...roh.feedback.map((f) => f.datum),
      ...roh.gekocht.map((g) => g.am),
      ...roh.eigeneRezepte.map((r) => r.erstelltAm),
      ...roh.vorratListe.map((v) => v.hinzugefuegtAm),
    ];
    return {
      ...roh,
      profil,
      modus,
      kriterien,
      ersterEintrag: zeiten.length > 0 ? Math.min(...zeiten) : undefined,
      speicherFehler,
      packungen,
      verlauf,
      baldWeg,
      alleRezepte,
      rezeptById,
      feedbackNachZiel,
      persoenlich,
      zutatenVon,
      kontext: {
        zutatById,
        vorrat: roh.vorrat,
        grundvorrat: new Set(roh.profil.grundvorrat),
        ausnahmen: roh.ausnahmen,
        fodmapAn: profil.fodmapAn,
        kriterien,
        abneigungen: new Set(roh.profil.abneigungen),
        mengen: roh.vorratMengen,
      },
    };
  }, [roh, speicherFehler]);

  return <Ctx.Provider value={wert}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNutzerdaten(): Nutzerdaten {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNutzerdaten außerhalb des Providers');
  return v;
}
