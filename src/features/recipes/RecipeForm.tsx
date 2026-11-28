import { useState } from 'react';
import { MAHLZEIT_TEXT } from '../../app/bewertung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { navigiere } from '../../app/router';
import { ZutatSuche } from '../../components/ZutatSuche';
import { Abschnitt, Knopf, Kopf, Leer, StufenBadge } from '../../components/ui';
import { zutatById, zutatName } from '../../data';
import { db } from '../../db/dexie';
import { bewerteZutaten, zutatStufe } from '../../domain/rating';
import type { Mahlzeit, Rezept } from '../../domain/types';

type ZutatZeile = Rezept['zutaten'][number];

export function RecipeForm() {
  const { ausnahmen } = useNutzerdaten();
  const [titel, setTitel] = useState('');
  const [mahlzeit, setMahlzeit] = useState<Mahlzeit>('mittag');
  const [minuten, setMinuten] = useState(30);
  const [portionen, setPortionen] = useState(2);
  const [zutaten, setZutaten] = useState<ZutatZeile[]>([]);
  const [schritte, setSchritte] = useState('');

  const stufe = bewerteZutaten(
    zutaten.filter((z) => !z.optional).flatMap((z) => zutatById.get(z.id) ?? []),
    ausnahmen,
  ).stufe;
  const schrittListe = schritte
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const gueltig = titel.trim().length > 1 && zutaten.length > 0 && schrittListe.length > 0;

  function aendere(i: number, teil: Partial<ZutatZeile>) {
    setZutaten(zutaten.map((z, j) => (j === i ? { ...z, ...teil } : z)));
  }

  async function speichern() {
    const id = `eigen-${Date.now()}`;
    await db.eigeneRezepte.put({
      id,
      titel: titel.trim(),
      portionen,
      minuten,
      mahlzeit,
      zutaten,
      schritte: schrittListe,
      tags: ['eigenes'],
      eigenes: true,
      erstelltAm: Date.now(),
    });
    navigiere('rezept', id);
  }

  const feld = 'w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base';

  return (
    <div>
      <Kopf titel="Eigenes Rezept" zurueckNach={['rezepte']} />
      <Abschnitt>
        <p className="mb-3 text-sm text-stone-600">
          Dein Rezept wird nur auf diesem Gerät gespeichert, genauso bewertet wie die anderen Rezepte und beim Vorrat
          mitgezählt.
        </p>
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Titel</span>
            <input value={titel} onChange={(e) => setTitel(e.target.value)} className={feld} placeholder="z. B. Omas Kartoffelsuppe" />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Mahlzeit</span>
              <select value={mahlzeit} onChange={(e) => setMahlzeit(e.target.value as Mahlzeit)} className={feld}>
                {Object.entries(MAHLZEIT_TEXT).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Minuten</span>
              <input type="number" min={1} value={minuten} onChange={(e) => setMinuten(Math.max(1, Number(e.target.value)))} className={feld} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Portionen</span>
              <input type="number" min={1} value={portionen} onChange={(e) => setPortionen(Math.max(1, Number(e.target.value)))} className={feld} />
            </label>
          </div>
        </div>
      </Abschnitt>

      <Abschnitt titel="Zutaten" rechts={zutaten.length > 0 ? <StufenBadge stufe={stufe} /> : undefined}>
        <ZutatSuche
          ausnahmen={ausnahmen}
          ausblenden={new Set(zutaten.map((z) => z.id))}
          onWahl={(z) => setZutaten([...zutaten, { id: z.id, mengeG: 100 }])}
          platzhalter="Zutat hinzufügen …"
        />
        {zutaten.length === 0 ? (
          <div className="mt-2">
            <Leer>Noch keine Zutaten.</Leer>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {zutaten.map((z, i) => {
              const zutat = zutatById.get(z.id)!;
              return (
                <li key={z.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="flex-1">
                    {zutatName(z.id)}
                    <label className="ml-2 text-xs text-stone-500">
                      <input type="checkbox" checked={!!z.optional} onChange={(e) => aendere(i, { optional: e.target.checked || undefined })} className="mr-1 align-middle" />
                      optional
                    </label>
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={z.mengeG}
                    onChange={(e) => aendere(i, { mengeG: Math.max(1, Number(e.target.value)) })}
                    className="w-20 rounded border border-stone-300 px-2 py-1 text-right"
                    aria-label={`Menge ${zutatName(z.id)} in Gramm`}
                  />
                  <span className="text-sm text-stone-500">g</span>
                  <StufenBadge stufe={zutatStufe(zutat, ausnahmen)} klein />
                  <button type="button" onClick={() => setZutaten(zutaten.filter((_, j) => j !== i))} className="px-1 text-stone-400" aria-label="Entfernen">
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {stufe >= 2 && (
          <p className="mt-2 text-sm text-amber-800">
            Hinweis: Mit dieser Zutatenliste hat das Rezept Stufe {stufe} und wird bei den passenden Rezepten ausgeblendet.
          </p>
        )}
      </Abschnitt>

      <Abschnitt titel="Zubereitung">
        <textarea
          value={schritte}
          onChange={(e) => setSchritte(e.target.value)}
          rows={6}
          className={feld}
          placeholder={'Ein Schritt pro Zeile, z. B.\nKartoffeln schälen und würfeln.\nIn Salzwasser 20 Minuten kochen.'}
        />
      </Abschnitt>

      <Abschnitt>
        <Knopf onClick={speichern} disabled={!gueltig}>
          Rezept speichern
        </Knopf>
      </Abschnitt>
    </div>
  );
}
