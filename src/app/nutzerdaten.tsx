import { liveQuery } from 'dexie';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { REZEPTE, gerichtById, zutatById } from '../data';
import {
  db,
  STANDARD_PROFIL,
  type EinkaufEintrag,
  type Profil,
  type Rezeptwunsch,
} from '../db/dexie';
import { gruppiereNachZiel, persoenlicheBewertung, type KaufEintrag } from '../domain/learning';
import type { VorratKontext } from '../domain/pantry';
import type { Ausnahmen, EigenesRezept, Feedback, Rezept } from '../domain/types';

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
}

export interface Nutzerdaten extends Rohdaten {
  alleRezepte: Rezept[];
  rezeptById: Map<string, Rezept>;
  kontext: VorratKontext;
  feedbackNachZiel: Map<string, Feedback[]>;
  persoenlich: Map<string, number>;
  zutatenVon: (f: Feedback) => string[];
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
};

async function ladeAlles(): Promise<Rohdaten> {
  const [profil, vorrat, favoriten, ausnahmen, feedback, einkauf, kaufHistorie, eigeneRezepte, wuensche] =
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
    ]);
  return {
    geladen: true,
    profil: { ...STANDARD_PROFIL, ...profil },
    vorrat: new Set(vorrat.map((v) => v.zutatId)),
    vorratMengen: new Map(vorrat.flatMap((v) => (v.mengeG !== undefined ? [[v.zutatId, v.mengeG] as const] : []))),
    favoriten: new Set(favoriten.map((f) => f.rezeptId)),
    ausnahmen: Object.fromEntries(ausnahmen.map((a) => [a.zutatId, a.ausnahme])),
    feedback,
    einkauf: einkauf.sort((a, b) => a.hinzugefuegtAm - b.hinzugefuegtAm),
    kaufHistorie,
    eigeneRezepte: eigeneRezepte.sort((a, b) => b.erstelltAm - a.erstelltAm),
    wuensche: wuensche.sort((a, b) => b.datum - a.datum),
  };
}

const Ctx = createContext<Nutzerdaten | null>(null);

export function NutzerdatenProvider({ children }: { children: ReactNode }) {
  const [roh, setRoh] = useState<Rohdaten>(LEER);

  useEffect(() => {
    const sub = liveQuery(ladeAlles).subscribe({ next: setRoh, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
  }, []);

  const wert = useMemo<Nutzerdaten>(() => {
    const alleRezepte = [...REZEPTE, ...roh.eigeneRezepte];
    const rezeptById = new Map(alleRezepte.map((r) => [r.id, r]));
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
    return {
      ...roh,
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
        fodmapAn: roh.profil.fodmapAn,
        abneigungen: new Set(roh.profil.abneigungen),
        mengen: roh.vorratMengen,
      },
    };
  }, [roh]);

  return <Ctx.Provider value={wert}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNutzerdaten(): Nutzerdaten {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNutzerdaten außerhalb des Providers');
  return v;
}
