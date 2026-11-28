import type { ReactNode } from 'react';
import { Abschnitt, Kopf, StufenBadge, Warnmarken } from '../../components/ui';
import { STUFEN_TEXT } from '../../components/texte';
import { QUELLEN } from '../../data';
import { Anleitung } from './Anleitung';
import type { HistaminStufe } from '../../domain/types';

function Thema({ titel, children, offen }: { titel: string; children: ReactNode; offen?: boolean }) {
  return (
    <details open={offen} className="rounded-xl border border-stone-200 bg-flaeche p-3">
      <summary className="cursor-pointer select-none font-medium">{titel}</summary>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
    </details>
  );
}

export function KnowledgeTab() {
  return (
    <div>
      <Kopf titel="Anleitung & Wissen" />
      <Abschnitt titel="So nutzt du die App">
        <Anleitung />
      </Abschnitt>
      <Abschnitt titel="Wissen">
        <div className="space-y-2">
          <Thema titel="Was ist Histaminintoleranz?" offen>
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
              Ein Rezept bekommt immer die Stufe seiner schlechtesten Zutat. Eine einzige Zutat mit Stufe 3 macht also das
              ganze Gericht zu „meiden“. Rezepte ab Stufe 2 blendet die App bei den passenden Rezepten aus.
            </p>
          </Thema>
          <Thema titel="Die Warnmarken">
            <Warnmarken marken={['H', 'L', 'A', 'B']} lang />
          </Thema>
          <Thema titel="Frische ist das Wichtigste">
            <ul className="list-disc space-y-1 pl-5">
              <li>Fleisch und Fisch am Kauftag garen oder direkt einfrieren.</li>
              <li>Fisch nur fangfrisch oder tiefgekühlt; gefroren in die Pfanne geben.</li>
              <li>Reste schnell abkühlen und einfrieren statt im Kühlschrank aufzubewahren.</li>
              <li>Aufgewärmtes, Gereiftes, Geräuchertes und Fermentiertes enthält oft viel Histamin.</li>
              <li>Alkohol hemmt den Abbau von Histamin zusätzlich.</li>
            </ul>
          </Thema>
          <Thema titel="FODMAP (für den Reizdarm)">
            <p>
              FODMAP sind bestimmte Zucker und Ballaststoffe, die bei Reizdarm Blähungen und Bauchschmerzen auslösen können.
              Die Ampel zeigt grün (meist gut verträglich), gelb (in größeren Mengen kritisch) und rot (eher meiden).
            </p>
            <p>FODMAP ist ein Zusatz: Im Profil einschalten, dann blendet die App Rezepte mit roter Ampel aus.</p>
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
