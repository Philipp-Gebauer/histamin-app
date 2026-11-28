import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { ZutatSuche } from '../../components/ZutatSuche';
import { Abschnitt, Knopf, Leer } from '../../components/ui';
import { zutatName } from '../../data';
import { auftauen, db } from '../../db/dexie';
import { tageBis, TIEFKUEHL_HINWEIS_TAGE } from '../../domain/frische';
import { mengeText } from '../../domain/mengen';

export function Tiefkuehler() {
  const { tiefkuehl, rezeptById, ausnahmen } = useNutzerdaten();

  return (
    <>
      <Abschnitt>
        <ZutatSuche
          platzhalter="Etwas eingefroren? Hinzufügen …"
          ausnahmen={ausnahmen}
          ausblenden={new Set()}
          onWahl={(z) => void db.tiefkuehl.add({ zutatId: z.id, eingefrorenAm: Date.now() }).then(() => zeigeMeldung(`${z.name} im Tiefkühler`))}
        />
        <p className="mt-2 text-xs text-stone-500">
          Aus „Bald weg“ und nach dem Kochen (Reste) kannst du direkt einfrieren. Im Kühlschrank auftauen und danach gleich
          verbrauchen – nicht wieder einfrieren.
        </p>
      </Abschnitt>
      <Abschnitt titel="Im Tiefkühler (älteste zuerst)">
        {tiefkuehl.length === 0 ? (
          <Leer>Der Tiefkühler ist leer.</Leer>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {tiefkuehl.map((t) => {
              const alter = -tageBis(t.eingefrorenAm);
              const titel = t.zutatId ? zutatName(t.zutatId) : `Reste: ${rezeptById.get(t.rezeptId ?? '')?.titel ?? 'Gericht'}`;
              const menge = t.zutatId
                ? t.mengeG !== undefined
                  ? mengeText(t.zutatId, t.mengeG)
                  : undefined
                : `${t.portionen ?? 1} Portion${t.portionen === 1 ? '' : 'en'}`;
              return (
                <li key={t.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {titel}
                      {menge && <span className="font-normal text-stone-500"> · {menge}</span>}
                    </p>
                    <p className={`text-xs ${alter >= TIEFKUEHL_HINWEIS_TAGE ? 'text-amber-800' : 'text-stone-500'}`}>
                      eingefroren am {new Date(t.eingefrorenAm).toLocaleDateString('de-DE')}
                      {alter > 0 && ` · vor ${alter} Tag${alter === 1 ? '' : 'en'}`}
                      {alter >= TIEFKUEHL_HINWEIS_TAGE && ' · bald aufbrauchen'}
                    </p>
                  </div>
                  <Knopf
                    art="sekundaer"
                    onClick={() =>
                      void auftauen(t.id!).then(() =>
                        zeigeMeldung(t.zutatId ? `${titel} aufgetaut – im Vorrat, bis morgen verbrauchen` : 'Reste aufgetaut – heute essen'),
                      )
                    }
                  >
                    Auftauen
                  </Knopf>
                  <button type="button" onClick={() => void db.tiefkuehl.delete(t.id!)} className="min-h-10 px-2 text-stone-400" aria-label={`${titel} entfernen`}>
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Abschnitt>
    </>
  );
}
