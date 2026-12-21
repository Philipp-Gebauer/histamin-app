import type { ReactNode } from 'react';
import { Abschnitt, Kopf, StufenBadge, Warnmarken } from '../../components/ui';
import { STUFEN_TEXT } from '../../components/texte';
import { datumKurz } from '../../components/texte';
import { useNutzerdaten } from '../../app/nutzerdaten';
import { DIESER_STAND } from '../../app/neuigkeiten';
import { QUELLEN } from '../../data';
import { Anleitung } from './Anleitung';
import { zaehltMengen, zeigtHistamin } from '../../domain/modus';
import type { HistaminStufe, Warnmarke } from '../../domain/types';

const datum = (d: string) => datumKurz(new Date(d).getTime());

/** Mehrere Updates am selben Tag stehen zusammen. */
const UPDATES = [...new Set(DIESER_STAND.eintraege.map((e) => e.datum))].map((d) => ({
  datum: d,
  punkte: DIESER_STAND.eintraege.filter((e) => e.datum === d).flatMap((e) => e.punkte),
}));

function Thema({ titel, children, offen }: { titel: string; children: ReactNode; offen?: boolean }) {
  return (
    <details open={offen} className="rounded-xl border border-stone-200 bg-flaeche p-3">
      <summary className="cursor-pointer select-none font-medium">{titel}</summary>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
    </details>
  );
}

export function KnowledgeTab() {
  const { kriterien } = useNutzerdaten();
  const mengen = zaehltMengen(kriterien);
  const histamin = zeigtHistamin(kriterien);
  const marken: Warnmarke[] = [...(histamin ? (['H', 'L', 'A', 'B'] as const) : []), ...(mengen ? (['F', 'S', 'M', 'G', 'K'] as const) : [])];
  return (
    <div>
      <Kopf titel="Anleitung & Wissen" />
      <Abschnitt titel="So nutzt du die App">
        <Anleitung />
      </Abschnitt>
      <Abschnitt titel="Wissen">
        <div className="space-y-2">
          <Thema titel="Fructose, Lactose und Gluten" offen={mengen}>
            <p>
              <b>Fructosemalabsorption:</b> Der Dünndarm nimmt Fruchtzucker nur begrenzt auf. Der Rest wird im Dickdarm vergoren, das
              macht Blähungen, Bauchschmerzen oder Durchfall. Wichtig ist die Menge pro Mahlzeit. Haushaltszucker besteht zur Hälfte
              aus Fructose. Zusammen mit Traubenzucker wird Fructose besser aufgenommen.
            </p>
            <p>
              <b>Sorbit und andere Zuckeralkohole</b> (Mannit, Xylit, Maltit) bremsen die Aufnahme von Fructose zusätzlich. Sie stecken in
              Apfel, Birne, Steinobst, zuckerfreiem Kaugummi, Diätprodukten und manchen Medikamenten.
            </p>
            <p>
              <b>Lactose:</b> Kleine Mengen vertragen die meisten, über den Tag verteilt und zum Essen besser als auf einmal. Butter und
              gereifter Käse enthalten kaum Lactose. „Laktosefrei“ schmeckt oft süßer, ist aber gleich zu verwenden.
            </p>
            <p>
              <b>Gluten:</b> steckt in Weizen, Dinkel, Roggen und Gerste, versteckt auch in Sojasauce, Brühe, Panaden und Bier. Manche
              vertragen Weizen wegen der <b>Fruktane</b> schlecht, nicht wegen des Glutens. Fruktane stecken auch in Zwiebel, Knoblauch
              und Lauch, ähnliche Zucker in Hülsenfrüchten. Die App weist mit einer eigenen Marke darauf hin.
            </p>
            <p>
              <b>So rechnet die App:</b> Sie zählt pro Portion alles zusammen. Bis 6 g Fructose, 0,8 g Sorbit, 2 g Lactose und einem
              Löffel glutenhaltigem Mehl gilt ein Rezept als passend. Das sind eigene, vorsichtige Richtwerte. Deine Grenze kann höher
              oder niedriger liegen.
            </p>
            <div className="space-y-1 rounded-lg bg-amber-50 p-2 text-amber-900">
              <p>
                <b>Angeborene Fructoseintoleranz (HFI):</b> eine seltene, ernste Stoffwechselkrankheit. Dafür ist die App <b>nicht</b>{' '}
                geeignet, die Mengen wären zu hoch.
              </p>
              <p>
                <b>Zöliakie:</b> bitte ärztlich abklären lassen, <b>bevor</b> du Gluten weglässt, sonst werden die Tests ungenau. Bei Zöliakie
                reicht glutenarm nicht: Dann müssen alle Produkte als glutenfrei gekennzeichnet sein, auch Hafer, Brühe und Gewürze.
              </p>
              <p>
                <b>Kein Dauerverzicht auf Verdacht:</b> Üblich sind einige Wochen Pause, danach schrittweises Austesten, am besten mit
                Ernährungsberatung.
              </p>
            </div>
          </Thema>
          <Thema titel="Was ist Histaminintoleranz?" offen={histamin}>
            <p>
              Histamin steckt in vielen Lebensmitteln, besonders in lange gereiften, fermentierten oder nicht mehr frischen.
              Normalerweise baut der Darm es mit dem Enzym DAO (Diaminoxidase) ab. Funktioniert das nur eingeschränkt,
              können Beschwerden wie Bauchschmerzen, Durchfall, Kopfschmerzen, Hautrötung oder eine verstopfte Nase auftreten.
            </p>
            <p>
              Wie viel Histamin vertragen wird, ist sehr individuell. Die Leitlinie empfiehlt deshalb kein lebenslanges
              Verbot, sondern eine kurze histaminarme Phase und danach vorsichtiges Austesten mit Ernährungstagebuch.
            </p>
          </Thema>
          <Thema titel="Die Stufen 0 bis 3">
            <ul className="space-y-1">
              {([0, 1, 2, 3] as HistaminStufe[]).map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <StufenBadge stufe={s} klein /> {STUFEN_TEXT[s]}
                </li>
              ))}
            </ul>
            <p>
              {mengen && 'Bei Fructose, Lactose und Gluten zählt die Menge pro Portion über alle Zutaten. Bei Histamin gilt: '}
              Ein Rezept bekommt immer die Stufe seiner schlechtesten Zutat. Eine einzige Zutat mit Stufe 3 macht also das
              ganze Gericht zu „meiden“. Rezepte ab Stufe 2 blendet die App bei den passenden Rezepten aus.
            </p>
          </Thema>
          <Thema titel="Die Warnmarken">
            <Warnmarken marken={marken.length > 0 ? marken : ['H', 'L', 'A', 'B']} lang />
          </Thema>
          <Thema titel="Bei Histamin: Frische ist das Wichtigste">
            <ul className="list-disc space-y-1 pl-5">
              <li>Fleisch und Fisch am Kauftag garen oder direkt einfrieren.</li>
              <li>Fisch nur fangfrisch oder tiefgekühlt; gefroren in die Pfanne geben.</li>
              <li>Reste schnell abkühlen und einfrieren statt im Kühlschrank aufzubewahren.</li>
              <li>Aufgewärmtes, Gereiftes, Geräuchertes und Fermentiertes enthält oft viel Histamin.</li>
              <li>Alkohol hemmt den Abbau von Histamin zusätzlich.</li>
            </ul>
          </Thema>
          <Thema titel="Was die Forschung zu Histamin sagt">
            <p>Kurz zusammengefasst aus den Quellen unten – und wo die Studienlage dünn ist.</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <b>Lagerzeit zählt mehr als das Lebensmittel:</b> Histamin entsteht durch Bakterien, solange etwas lagert.
                Deshalb ist frisches oder schnell eingefrorenes Essen meist besser verträglich als Reste aus dem Kühlschrank.
              </li>
              <li>
                <b>Fisch:</b> Histamin bildet sich erst nach dem Fang. Direkt auf See tiefgefrorener Fisch liegt meist
                deutlich niedriger als lange gekühlter Fisch aus der Theke.
              </li>
              <li>
                <b>Käse:</b> Entscheidend ist die Reifezeit. Frischkäse, Ricotta, Mozzarella und junger Gouda sind meist gut
                verträglich, lange gereifter Käse oft nicht.
              </li>
              <li>
                <b>Gesäuerte Milchprodukte</b> (Joghurt, Skyr, Schmand) werden nur kurz mit Kulturen hergestellt. Die Daten
                sind uneinheitlich, deshalb stehen sie auf Stufe 1 – am besten selbst austesten.
              </li>
              <li>
                <b>Liberatoren</b> (z. B. Tomate, Erdbeere, Zitrusfrüchte) setzen körpereigenes Histamin frei. Wie stark das
                beim Essen wirkt, ist wenig untersucht; die Einstufung beruht vor allem auf Erfahrungsberichten.
              </li>
              <li>
                <b>Vitamin C und B6</b> sind Hilfsstoffe des Abbauenzyms DAO. Dass eine Ernährung reich daran Beschwerden
                lindert, ist <b>nicht belegt</b>.
              </li>
              <li>
                <b>Kein Dauerverzicht:</b> Die Leitlinie empfiehlt eine kurze histaminarme Phase und danach schrittweises
                Austesten mit Tagebuch – genau dafür sind die Bewertungen in der App da.
              </li>
            </ul>
          </Thema>
          <Thema titel="FODMAP (für den Reizdarm)">
            <p>
              FODMAP sind bestimmte Zucker und Ballaststoffe, die bei Reizdarm Blähungen und Bauchschmerzen auslösen können.
              Die Ampel zeigt grün (meist gut verträglich), gelb (in größeren Mengen kritisch) und rot (eher meiden).
            </p>
            <p>Im Profil einschalten, allein oder zusammen mit allem anderen, dann blendet die App Rezepte mit roter Ampel aus.</p>
          </Thema>
          <Thema titel="Wie die App von dir lernt">
            <p>
              Nach dem Essen kannst du Geschmack (Sterne) und Verträglichkeit bewerten. Gut bewertete Rezepte rücken nach
              oben. Taucht eine Zutat mehrfach in Mahlzeiten mit Beschwerden auf, schlägt die App vor, sie als „vertrage ich
              nicht“ zu markieren – du entscheidest selbst.
            </p>
            <p>Alles bleibt auf deinem Gerät. Nur wenn du im Profil exportierst, verlassen Daten das Gerät.</p>
          </Thema>
          <Thema titel="Wichtiger Hinweis">
            <p>
              Diese App ersetzt keine ärztliche Beratung. Die Bewertungen beruhen auf Fachliteratur, die Verträglichkeit ist
              aber individuell. Bei anhaltenden oder starken Beschwerden bitte ärztlich abklären lassen.
            </p>
          </Thema>
        </div>
      </Abschnitt>

      <Abschnitt titel="Was ist neu?">
        <Thema titel={`Update-Verlauf (zuletzt ${datum(UPDATES[0].datum)})`}>
          {UPDATES.map((u) => (
            <div key={u.datum}>
              <p className="text-xs font-semibold text-stone-500">{datum(u.datum)}</p>
              <ul className="list-disc pl-5 text-xs leading-snug">
                {u.punkte.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </Thema>
      </Abschnitt>

      <Abschnitt titel="Quellen">
        <ul className="space-y-3 text-sm text-stone-700">
          {QUELLEN.map((q) => (
            <li key={q.id}>
              {q.autoren} ({q.jahr}). {q.titel}. <i>{q.zeitschrift}</i>.{' '}
              <a href={q.link} target="_blank" rel="noreferrer" className="text-teal-700 underline">
                {q.link.replace('https://', '')}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-stone-500">
          Die Einstufungen sind eine eigene Zusammenstellung auf Basis dieser Fachliteratur. Werte aus der Monash-App oder
          der SIGHI-Liste wurden nicht übernommen.
        </p>
      </Abschnitt>
    </div>
  );
}
