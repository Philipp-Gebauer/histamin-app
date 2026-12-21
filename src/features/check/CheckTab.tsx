import { useState } from 'react';
import { bewerteGericht } from '../../app/bewertung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { href } from '../../app/router';
import { Abschnitt, Chip, Karte, Kopf, Leer, StufenBadge, Warnmarken } from '../../components/ui';
import { GERICHTE, gerichteSuche, KATEGORIEN, suche, ZUTATEN } from '../../data';
import { markenVon, zutatStufe } from '../../domain/rating';
import { ProduktCheck } from './ProduktCheck';

type Modus = 'suche' | 'produkt' | 'restaurant';

export function CheckTab() {
  const { ausnahmen, kriterien: sicht } = useNutzerdaten();
  const [modus, setModus] = useState<Modus>('suche');
  const [text, setText] = useState('');
  const treffer = suche.suche(text, 25);

  return (
    <div>
      <Kopf titel="Check" />
      <div className="flex gap-2 overflow-x-auto px-4 pt-3">
        <Chip aktiv={modus === 'suche'} onClick={() => setModus('suche')}>
          Zutat
        </Chip>
        <Chip aktiv={modus === 'produkt'} onClick={() => setModus('produkt')}>
          Produkt
        </Chip>
        <Chip aktiv={modus === 'restaurant'} onClick={() => setModus('restaurant')}>
          Restaurant & Fertiggerichte
        </Chip>
      </div>

      {modus === 'suche' && (
        <>
          <Abschnitt>
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Was möchtest du prüfen? z. B. Tomate, Käse …"
              className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
              autoFocus
            />
            <p className="mt-1 text-xs text-stone-500">Einfach so eingeben, wie du es nennst: auch Mehrzahl, andere Namen, Oberbegriffe („Nüsse“) und Tippfehler.</p>
          </Abschnitt>
          {text.trim().length >= 2 ? (
            <Abschnitt titel="Ergebnisse">
              {treffer.length === 0 ? (
                <Leer>Nichts gefunden. Versuch ein allgemeineres Wort, z. B. „Käse“ oder „Nüsse“.</Leer>
              ) : (
                <ul className="space-y-2">
                  {treffer.map((t) =>
                    t.art === 'zutat' ? (
                      <li key={'z' + t.zutat.id}>
                        <Karte href={href('check', 'zutat', t.zutat.id)}>
                          <div className="flex items-center justify-between gap-2">
                            <span>
                              {t.zutat.name} <Warnmarken marken={markenVon(t.zutat, sicht)} />
                              <span className="block text-xs text-stone-500">{t.zutat.kategorie}</span>
                            </span>
                            <StufenBadge stufe={zutatStufe(t.zutat, ausnahmen, sicht)} persoenlich={t.zutat.id in ausnahmen} />
                          </div>
                        </Karte>
                      </li>
                    ) : (
                      <li key={'g' + t.gericht.id}>
                        <Karte href={href('check', 'gericht', t.gericht.id)}>
                          <div className="flex items-center justify-between gap-2">
                            <span>
                              {t.gericht.name}
                              <span className="block text-xs text-stone-500">
                                {t.gericht.art === 'restaurant' ? 'Restaurant' : 'Fertigprodukt'}
                              </span>
                            </span>
                            <StufenBadge stufe={bewerteGericht(t.gericht, ausnahmen, sicht).stufe} />
                          </div>
                        </Karte>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </Abschnitt>
          ) : (
            <Abschnitt titel="Nach Kategorie stöbern">
              <ul className="grid grid-cols-2 gap-2">
                {KATEGORIEN.map((k) => (
                  <li key={k}>
                    <Karte href={href('check', 'kategorie', k)} className="text-sm">
                      {k}
                      <span className="block text-xs text-stone-400">
                        {ZUTATEN.filter((z) => z.kategorie === k).length} Zutaten
                      </span>
                    </Karte>
                  </li>
                ))}
              </ul>
            </Abschnitt>
          )}
        </>
      )}

      {modus === 'produkt' && <ProduktCheck />}

      {modus === 'restaurant' && <GerichteListe />}
    </div>
  );
}

function GerichteListe() {
  const { ausnahmen, kriterien: sicht } = useNutzerdaten();
  const [text, setText] = useState('');
  const sucht = text.trim().length >= 2;
  const treffer = sucht ? gerichteSuche(text) : [];

  return (
    <>
      <Abschnitt>
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Gericht suchen, z. B. Pizza, Tortellini, Parmesan …"
          className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
        />
        <p className="mt-1 text-xs text-stone-500">Sucht im Namen und in den typischen Zutaten der Gerichte.</p>
      </Abschnitt>
      {!sucht && (
        <div className="px-4">
          <Karte href={href('karte')} className="border-teal-200 bg-teal-50/50 text-sm">
            <span className="font-medium">Karte fürs Restaurant ›</span>
            <span className="block text-xs text-stone-600">Zum Vorzeigen, was du nicht verträgst – auf Deutsch und Englisch.</span>
          </Karte>
        </div>
      )}
      {sucht ? (
        <Abschnitt titel="Ergebnisse">
          {treffer.length === 0 ? (
            <Leer>
              Kein passendes Gericht hinterlegt. Prüf die Zutaten einzeln unter „Zutat“ oder die Zutatenliste unter „Produkt“.
            </Leer>
          ) : (
            <ul className="space-y-2">
              {treffer.map((g) => (
                <li key={g.id}>
                  <Karte href={href('check', 'gericht', g.id)}>
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        {g.name}
                        <span className="block text-xs text-stone-500">
                          {g.art === 'restaurant' ? 'Restaurant' : 'Fertigprodukt'}
                        </span>
                      </span>
                      <StufenBadge stufe={bewerteGericht(g, ausnahmen, sicht).stufe} klein />
                    </div>
                  </Karte>
                </li>
              ))}
            </ul>
          )}
        </Abschnitt>
      ) : (
        <>
          {(['restaurant', 'fertigprodukt'] as const).map((art) => (
            <Abschnitt key={art} titel={art === 'restaurant' ? 'Im Restaurant' : 'Fertigprodukte'}>
              <ul className="space-y-2">
                {GERICHTE.filter((g) => g.art === art).map((g) => (
                  <li key={g.id}>
                    <Karte href={href('check', 'gericht', g.id)}>
                      <div className="flex items-center justify-between gap-2">
                        <span>{g.name}</span>
                        <StufenBadge stufe={bewerteGericht(g, ausnahmen, sicht).stufe} klein />
                      </div>
                    </Karte>
                  </li>
                ))}
              </ul>
            </Abschnitt>
          ))}
        </>
      )}
    </>
  );
}
