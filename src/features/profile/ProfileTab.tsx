import { useMemo, useState } from 'react';
import { zeigeMeldung } from '../../app/meldung';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { ARTEN, BEREICHE, geraetKurz, rueckmeldungsText, type Art, type Bereich } from '../../app/rueckmeldung';
import { href } from '../../app/router';
import { sichereDaten } from '../../app/sicherung';
import { ModusWahl } from '../../components/ModusWahl';
import { ZutatSuche } from '../../components/ZutatSuche';
import { Abschnitt, Chip, Karte, Knopf, Kopf, Leer, Sterne } from '../../components/ui';
import { datumKurz, VERTRAEGLICHKEIT_TEXT } from '../../components/texte';
import { gerichtById, NINA_REZEPTE, REZEPTE, zutatById, zutatName } from '../../data';
import { allesLoeschen, db, importiere, istExport, setzeAusnahme, speichereProfil, speichereRezeptpaket } from '../../db/dexie';
import { istRezeptpaket, lesePaket, type Rezeptpaket } from '../../domain/rezeptpaket';
import { modusWahl } from '../../domain/modus';
import { vorTagen } from '../../domain/sicherung';
import { gutVertragen, moeglicheAusloeser, statistik, zutatStatistik } from '../../domain/learning';

export function ProfileTab() {
  const daten = useNutzerdaten();
  const { profil } = daten;

  return (
    <div>
      <Kopf titel="Profil" />

      <Abschnitt titel="Einstellungen">
        <p className="mb-2 text-sm text-stone-600">Für wen ist die App auf diesem Handy?</p>
        <ModusWahl wert={daten.modus} onWahl={(m) => void speichereProfil(modusWahl(m))} />
        {daten.modus === 'hannah' && (
          <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
            Gedacht für Fructosemalabsorption und Laktoseintoleranz, nicht für die seltene angeborene Fructoseintoleranz (HFI) und nicht
            streng genug für Zöliakie. Mehr dazu im Reiter <a href={href('wissen')} className="underline">Wissen</a>.
          </p>
        )}
        {daten.modus === 'noah' && (
        <Karte className="mt-2">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="font-medium">FODMAP berücksichtigen</span>
              <span className="block text-xs text-stone-500">
                Zusätzlich zu Histamin: Rezepte mit roter FODMAP-Ampel werden ausgeblendet (hilfreich bei Reizdarm).
              </span>
            </span>
            <input
              type="checkbox"
              checked={profil.fodmapAn}
              onChange={(e) => speichereProfil({ fodmapAn: e.target.checked })}
              className="h-6 w-6 accent-teal-700"
            />
          </label>
        </Karte>
        )}
        <Karte className="mt-2">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="font-medium">Nach dem Essen fragen</span>
              <span className="block text-xs text-stone-500">
                Ein paar Stunden nach „Gekocht!“ fragt die App beim Öffnen, wie du das Essen vertragen hast.
              </span>
            </span>
            <input
              type="checkbox"
              checked={!profil.nachfrageAus}
              onChange={(e) => speichereProfil({ nachfrageAus: !e.target.checked })}
              className="h-6 w-6 accent-teal-700"
            />
          </label>
        </Karte>
      </Abschnitt>

      <Darstellung />

      <AppFeedback />

      <Erkenntnisse />

      <ListeBearbeiten
        titel="Grundvorrat"
        erklaerung="Salz, Öl, Wasser und Zucker gelten immer als vorhanden. Was hast du außerdem immer im Haus?"
        ids={profil.grundvorrat}
        onAendern={(grundvorrat) => speichereProfil({ grundvorrat })}
      />

      <ListeBearbeiten
        titel="Mag ich nicht"
        erklaerung="Rezepte mit diesen Zutaten werden ausgeblendet."
        ids={profil.abneigungen}
        onAendern={(abneigungen) => speichereProfil({ abneigungen })}
      />

      <Abschnitt titel="Persönliche Verträglichkeit">
        {Object.keys(daten.ausnahmen).length === 0 ? (
          <Leer>Noch keine Angaben. Bei jeder Zutat im Check kannst du „Vertrage ich“ oder „Vertrage ich nicht“ wählen.</Leer>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-flaeche">
            {Object.entries(daten.ausnahmen).map(([id, a]) => (
              <li key={id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <a href={href('check', 'zutat', id)}>{zutatName(id)}</a>
                <span className={a === 'vertraegt' ? 'text-emerald-700' : 'text-red-700'}>
                  {a === 'vertraegt' ? 'vertrage ich' : 'vertrage ich nicht'}
                </span>
                <button type="button" className="px-1 text-stone-400" onClick={() => setzeAusnahme(id, null)} aria-label="Zurücksetzen">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </Abschnitt>

      <Tagebuch />
      <Wuensche />
      <Daten />
    </div>
  );
}

function Erkenntnisse() {
  const daten = useNutzerdaten();
  const { ausloeser, gut, lieblinge } = useMemo(() => {
    const stat = zutatStatistik(daten.feedback, daten.zutatenVon);
    const lieblinge = [...daten.persoenlich.entries()]
      .filter(([, s]) => s > 0.5)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id);
    return {
      ausloeser: moeglicheAusloeser(stat, daten.ausnahmen),
      gut: gutVertragen(stat, zutatById, daten.ausnahmen, daten.modus),
      lieblinge,
    };
  }, [daten]);

  const anzahl = daten.feedback.length;
  return (
    <Abschnitt titel="Was die App gelernt hat">
      {anzahl < 3 ? (
        <Leer>
          Bewerte gekochte Rezepte und gegessene Gerichte (Geschmack und Verträglichkeit). Ab ein paar Bewertungen zeigt die
          App hier, was dir schmeckt und was du verträgst. Bisher: {anzahl} Bewertung{anzahl === 1 ? '' : 'en'}.
        </Leer>
      ) : (
        <div className="space-y-3">
          {ausloeser.length > 0 && (
            <Karte className="border-red-200 bg-red-50">
              <p className="mb-1 text-sm font-medium text-red-900">Mögliche Auslöser</p>
              <ul className="space-y-2 text-sm">
                {ausloeser.map((e) => (
                  <li key={e.zutatId} className="flex items-center justify-between gap-2">
                    <span>
                      {zutatName(e.zutatId)}
                      <span className="block text-xs text-stone-600">
                        in {e.schlecht} von {e.gesamt} Mahlzeiten mit Beschwerden
                      </span>
                    </span>
                    <Knopf art="gefahr" onClick={() => setzeAusnahme(e.zutatId, 'vertraegt_nicht')}>
                      Vertrage ich nicht
                    </Knopf>
                  </li>
                ))}
              </ul>
            </Karte>
          )}
          {gut.length > 0 && (
            <Karte className="border-emerald-200 bg-emerald-50">
              <p className="mb-1 text-sm font-medium text-emerald-900">Offenbar gut verträglich für dich</p>
              <ul className="space-y-2 text-sm">
                {gut.map((e) => (
                  <li key={e.zutatId} className="flex items-center justify-between gap-2">
                    <span>
                      {zutatName(e.zutatId)}
                      <span className="block text-xs text-stone-600">{e.gut}× ohne Beschwerden</span>
                    </span>
                    <Knopf art="sekundaer" onClick={() => setzeAusnahme(e.zutatId, 'vertraegt')}>
                      Vertrage ich
                    </Knopf>
                  </li>
                ))}
              </ul>
            </Karte>
          )}
          {lieblinge.length > 0 && (
            <Karte>
              <p className="mb-1 text-sm font-medium">Deine Lieblingsrezepte</p>
              <ul className="space-y-1 text-sm">
                {lieblinge.map((id) => (
                  <li key={id}>
                    <a href={href('rezept', id)} className="text-teal-700 underline">
                      {daten.rezeptById.get(id)?.titel ?? id}
                    </a>
                  </li>
                ))}
              </ul>
            </Karte>
          )}
          {ausloeser.length === 0 && gut.length === 0 && lieblinge.length === 0 && (
            <Leer>Noch keine klaren Muster – weiter bewerten.</Leer>
          )}
          <p className="text-xs text-stone-500">
            Das sind Hinweise aus deinen Bewertungen, keine Diagnose. Nichts wird automatisch geändert.
          </p>
        </div>
      )}
    </Abschnitt>
  );
}

function ListeBearbeiten({
  titel,
  erklaerung,
  ids,
  onAendern,
}: {
  titel: string;
  erklaerung: string;
  ids: string[];
  onAendern: (ids: string[]) => void;
}) {
  const { ausnahmen } = useNutzerdaten();
  return (
    <Abschnitt titel={titel}>
      <p className="mb-2 text-xs text-stone-500">{erklaerung}</p>
      <ZutatSuche ausnahmen={ausnahmen} ausblenden={new Set(ids)} onWahl={(z) => onAendern([...ids, z.id])} />
      {ids.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {ids.map((id) => (
            <li key={id} className="inline-flex items-center gap-1 rounded-full bg-flaeche py-1 pl-3 pr-1 text-sm ring-1 ring-stone-300">
              {zutatName(id)}
              <button type="button" className="px-1.5 text-stone-400" onClick={() => onAendern(ids.filter((i) => i !== id))} aria-label="Entfernen">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </Abschnitt>
  );
}

function Tagebuch() {
  const daten = useNutzerdaten();
  const [alle, setAlle] = useState(false);
  const liste = alle ? daten.feedback : daten.feedback.slice(0, 5);
  const name = (ziel: string, id: string) =>
    ziel === 'rezept' ? (daten.rezeptById.get(id)?.titel ?? id) : (gerichtById.get(id)?.name ?? id);
  const s = statistik(daten.feedback);

  return (
    <Abschnitt titel="Essens-Tagebuch">
      <Karte href={href('arzt')} className="mb-2 text-sm">
        <span className="font-medium">Übersicht für den Arzttermin ›</span>
        <span className="block text-xs text-stone-500">Beschwerden und Unverträgliches auf einer Seite, zum Drucken oder Teilen.</span>
      </Karte>
      {daten.feedback.length === 0 ? (
        <Leer>Noch keine Bewertungen.</Leer>
      ) : (
        <>
          <p className="mb-2 text-xs text-stone-500">
            {s.anzahl} Bewertung{s.anzahl === 1 ? '' : 'en'} · {s.gut}× gut vertragen · {s.schlecht}× Beschwerden
          </p>
          <ul className="space-y-2">
            {liste.map((f) => (
              <li key={f.id} className="rounded-lg bg-flaeche p-2 text-sm ring-1 ring-stone-200">
                <div className="flex items-start justify-between gap-2">
                  <a href={f.ziel === 'rezept' ? href('rezept', f.zielId) : href('check', 'gericht', f.zielId)} className="font-medium">
                    {name(f.ziel, f.zielId)}
                  </a>
                  <button
                    type="button"
                    className="text-xs text-stone-400"
                    onClick={() => f.id !== undefined && db.feedback.delete(f.id)}
                    aria-label="Bewertung löschen"
                  >
                    ✕
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
                  <span>{datumKurz(f.datum)}</span>
                  {f.geschmack && <Sterne wert={f.geschmack} groesse="text-xs" />}
                  {f.vertraeglichkeit && <span>{VERTRAEGLICHKEIT_TEXT[f.vertraeglichkeit]}</span>}
                </div>
                {f.notiz && <p className="mt-1 text-stone-600">„{f.notiz}“</p>}
              </li>
            ))}
          </ul>
          {daten.feedback.length > 5 && (
            <Knopf art="leise" onClick={() => setAlle(!alle)}>
              {alle ? 'Weniger anzeigen' : `Alle ${daten.feedback.length} anzeigen`}
            </Knopf>
          )}
        </>
      )}
    </Abschnitt>
  );
}

function Wuensche() {
  const { wuensche } = useNutzerdaten();
  const [text, setText] = useState('');
  return (
    <Abschnitt titel="Rezeptwünsche">
      <p className="mb-2 text-xs text-stone-500">
        Was würdest du gern essen? Wünsche landen im Export, daraus entstehen neue Rezepte für die App.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="z. B. ein mildes Hähnchen-Curry ohne Tomate"
        className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
      />
      <Knopf
        className="mt-2"
        disabled={text.trim().length < 3}
        onClick={async () => {
          await db.wuensche.add({ text: text.trim(), datum: Date.now() });
          setText('');
        }}
      >
        Wunsch speichern
      </Knopf>
      {wuensche.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {wuensche.map((w) => (
            <li key={w.id} className="flex items-start justify-between gap-2 rounded bg-flaeche p-2 ring-1 ring-stone-200">
              <span>
                {w.text}
                <span className="block text-xs text-stone-400">{datumKurz(w.datum)}</span>
              </span>
              <button type="button" className="text-xs text-stone-400" onClick={() => w.id !== undefined && db.wuensche.delete(w.id)} aria-label="Wunsch löschen">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </Abschnitt>
  );
}

function Darstellung() {
  const { profil } = useNutzerdaten();
  const design = profil.design ?? 'klassisch';
  const schema = profil.farbschema ?? 'system';
  const designs = [
    { wert: 'klassisch', text: 'Klassisch' },
    { wert: 'frisch', text: 'Frisch & ruhig' },
    { wert: 'zeitlinie', text: 'Beerenzeit' },
    { wert: 'fruit', text: 'Fruit' },
  ] as const;
  const schemata = [
    { wert: 'system', text: 'Wie das Handy' },
    { wert: 'hell', text: 'Hell' },
    { wert: 'dunkel', text: 'Dunkel' },
  ] as const;
  return (
    <Abschnitt titel="Darstellung">
      <p className="mb-1 text-xs font-medium text-stone-500">Design</p>
      <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Design">
        {designs.map((d) => (
          <Chip key={d.wert} aktiv={design === d.wert} onClick={() => speichereProfil({ design: d.wert })}>
            {d.text}
          </Chip>
        ))}
      </div>
      <p className="mb-1 text-xs font-medium text-stone-500">Hell oder dunkel</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Hell oder dunkel">
        {schemata.map((d) => (
          <Chip key={d.wert} aktiv={schema === d.wert} onClick={() => speichereProfil({ farbschema: d.wert })}>
            {d.text}
          </Chip>
        ))}
      </div>
      <p className="mt-2 text-xs text-stone-500">„Wie das Handy“ wechselt automatisch mit der Einstellung des Handys.</p>
      {design === 'fruit' && (
        <p className="mt-1 text-xs text-stone-500">
          Jeder Reiter ist eine gut verträgliche Frucht: Wassermelone, Apfel, Heidelbeere, Aprikose und Honigmelone.
          Rezepte zeigen beim Kochen ihre wichtigste Zutat.
        </p>
      )}
      {design === 'zeitlinie' && (
        <p className="mt-1 text-xs text-stone-500">
          Farben aus der Küche: Kohlrabi als Grund, Heidelbeere für Schrift und Knöpfe. Am Ende jeder Linie sitzt eine Frucht.
        </p>
      )}
    </Abschnitt>
  );
}

function AppFeedback() {
  const [art, setArt] = useState<Art>('Idee');
  const [bereich, setBereich] = useState<Bereich>('Allgemein');
  const [text, setText] = useState('');

  const nachricht = () =>
    rueckmeldungsText({
      art,
      bereich,
      text,
      stand: __APP_STAND__,
      geraet: geraetKurz(navigator.userAgent),
      installiert: window.matchMedia('(display-mode: standalone)').matches,
    });

  async function senden() {
    const inhalt = nachricht();
    if (navigator.share) {
      try {
        await navigator.share({ text: inhalt });
      } catch {
        return; // abgebrochen – Text bleibt stehen
      }
    } else {
      window.location.href = `mailto:?subject=${encodeURIComponent(`Histamin-App – ${art}`)}&body=${encodeURIComponent(inhalt)}`;
    }
    setText('');
    zeigeMeldung('Danke für dein Feedback!');
  }

  async function kopieren() {
    await navigator.clipboard.writeText(nachricht());
    zeigeMeldung('Text kopiert – jetzt in eine Nachricht an Philipp einfügen');
  }

  return (
    <Abschnitt titel="Feedback zur App">
      <p className="mb-2 text-xs text-stone-500">
        Etwas klappt nicht, fehlt oder stimmt nicht? Schreib es hier auf. Jede Rückmeldung fließt in die nächste Version ein.
      </p>
      <p className="mb-3 rounded-lg bg-teal-50 p-2 text-sm text-teal-900 ring-1 ring-teal-700/20">
        Bitte <b>an Philipp</b> schicken: Beim Senden öffnet sich das Teilen-Menü – dort WhatsApp (oder Mail) und Philipp
        auswählen.
      </p>
      <p className="mb-1 text-xs font-medium text-stone-500">Was ist es?</p>
      <div className="mb-2 flex flex-wrap gap-2">
        {ARTEN.map((a) => (
          <Chip key={a} aktiv={art === a} onClick={() => setArt(a)}>
            {a}
          </Chip>
        ))}
      </div>
      <p className="mb-1 text-xs font-medium text-stone-500">Wo in der App?</p>
      <div className="mb-2 flex flex-wrap gap-2">
        {BEREICHE.map((b) => (
          <Chip key={b} aktiv={bereich === b} onClick={() => setBereich(b)}>
            {b}
          </Chip>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="z. B. Beim Abhaken in der Einkaufsliste passiert nichts."
        className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Knopf disabled={text.trim().length < 3} onClick={senden}>
          An Philipp senden
        </Knopf>
        <Knopf art="sekundaer" disabled={text.trim().length < 3} onClick={kopieren}>
          Text kopieren
        </Knopf>
      </div>
    </Abschnitt>
  );
}

function Daten() {
  const { modus, profil, privateRezepte } = useNutzerdaten();
  const [meldung, setMeldung] = useState('');

  async function rezepteImportieren(p: Rezeptpaket) {
    const eingebaut = new Set([...REZEPTE, ...NINA_REZEPTE].map((r) => r.id));
    const { rezepte, ausgelassen } = lesePaket(p, (id) => zutatById.has(id), (id) => eingebaut.has(id));
    if (rezepte.length === 0) {
      setMeldung('Aus dieser Datei konnte kein Rezept übernommen werden. Aktualisiere zuerst die App und versuche es noch einmal.');
      return;
    }
    await speichereRezeptpaket(p.paket, rezepte);
    // Histaminarme Rezepte aus der Datei sieht jeder, die übrigen nur im Nina-Modus
    const nurNina = rezepte.filter((r) => r.nina).length;
    const fuerAlle = rezepte.length - nurNina;
    if (modus === 'hannah') {
      setMeldung(`${rezepte.length} Rezepte übernommen. Was sich eignet, passt die App für Hannah an und zeigt es im Reiter Rezepte.${ausgelassen > 0 ? ` ${ausgelassen} ausgelassen.` : ''}`);
      return;
    }
    let ninaAn = modus === 'nina';
    if (
      !ninaAn &&
      nurNina > 0 &&
      window.confirm(
        `${rezepte.length} Rezepte gespeichert. ${nurNina} davon sind nicht auf Histamin ausgerichtet und erscheinen nur im Modus Nina (ohne Einschränkungen). Jetzt auf Nina umstellen?`,
      )
    ) {
      await speichereProfil(modusWahl('nina'));
      ninaAn = true;
    }
    setMeldung(
      `${rezepte.length} Rezepte übernommen${ninaAn ? ', du findest sie im Reiter Rezepte unter „Nur Nina“.' : `. ${fuerAlle} histaminarme siehst du sofort im Reiter Rezepte${nurNina > 0 ? `, die übrigen ${nurNina}, wenn du oben den Modus Nina wählst` : ''}.`}` +
        (ausgelassen > 0 ? ` ${ausgelassen} ausgelassen (schon in der App oder die App ist noch nicht aktuell).` : ''),
    );
  }

  async function importieren(datei: File | undefined) {
    if (!datei) return;
    try {
      const inhalt: unknown = JSON.parse(await datei.text());
      if (istRezeptpaket(inhalt)) {
        await rezepteImportieren(inhalt);
        return;
      }
      if (!istExport(inhalt)) {
        setMeldung('Diese Datei gehört nicht zur Histamin-App.');
        return;
      }
      if (!window.confirm('Daten aus der Datei übernehmen? Profil und Einstellungen werden ersetzt, Bewertungen ergänzt.'))
        return;
      const e = await importiere(inhalt);
      setMeldung(
        `Übernommen: ${e.feedback} Bewertungen, ${e.eigeneRezepte} eigene Rezepte, ${e.wuensche} Wünsche, ${e.vorrat} Zutaten im Vorrat.`,
      );
    } catch {
      setMeldung('Die Datei konnte nicht gelesen werden.');
    }
  }

  return (
    <Abschnitt titel="Daten">
      <p className="mb-2 text-sm">
        Zuletzt gesichert: <b>{profil.gesichertAm ? vorTagen(profil.gesichertAm) : 'noch nie'}</b>
      </p>
      <p className="mb-2 text-xs text-stone-500">
        Alle Angaben bleiben auf diesem Gerät. Der Export enthält Bewertungen, Wünsche, eigene Rezepte und den Vorrat – schick
        ihn an die Person, die die App betreut, damit neue passende Rezepte in die App kommen. Mit „Daten importieren“
        holst du alles auf ein neues Handy oder übernimmst eine Rezeptdatei, die dir jemand geschickt hat.
      </p>
      <div className="flex flex-wrap gap-2">
        <Knopf art="sekundaer" onClick={async () => (await sichereDaten()) && setMeldung('Daten gesichert.')}>
          Daten sichern (exportieren)
        </Knopf>
        <label className="cursor-pointer rounded-lg bg-flaeche px-3 py-2 text-sm font-medium text-teal-800 ring-1 ring-teal-700/40 active:bg-teal-50">
          Daten importieren
          <input
            type="file"
            accept="application/json,.json,text/plain,application/octet-stream"
            className="sr-only"
            onChange={(e) => {
              void importieren(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        <Knopf
          art="gefahr"
          onClick={async () => {
            if (window.confirm('Wirklich alle Daten auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.'))
              await allesLoeschen();
          }}
        >
          Alles löschen
        </Knopf>
      </div>
      {meldung && (
        <p className="mt-2 text-sm text-teal-800" role="status">
          {meldung}
        </p>
      )}
      {privateRezepte.length > 0 && (
        <p className="mt-2 text-xs text-stone-500">
          {privateRezepte.length} private Rezepte aus einer Datei.{' '}
          <button
            type="button"
            className="min-h-10 text-red-700 underline"
            onClick={async () => {
              if (!window.confirm(`${privateRezepte.length} private Rezepte von diesem Gerät entfernen? Mit der Datei kannst du sie wieder importieren.`)) return;
              await db.privateRezepte.clear();
              setMeldung('Private Rezepte entfernt.');
            }}
          >
            Entfernen
          </button>
        </p>
      )}
    </Abschnitt>
  );
}
