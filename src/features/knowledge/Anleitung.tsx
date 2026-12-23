import type { ReactNode } from 'react';

/**
 * Kurze Anleitung „So nutzt du die App“ im Reiter Wissen.
 * PFLEGEREGEL: Bei jedem neuen oder geänderten Feature hier mit anpassen (siehe CLAUDE.md › Konventionen).
 */

function Punkt({ titel, children, offen }: { titel: string; children: ReactNode; offen?: boolean }) {
  return (
    <details open={offen} className="rounded-xl border border-stone-200 bg-flaeche p-3">
      <summary className="cursor-pointer select-none font-medium">{titel}</summary>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-stone-700">{children}</div>
    </details>
  );
}

export function Anleitung() {
  return (
    <div className="space-y-2">
      <Punkt titel="Was die App kann" offen>
        <p>
          Die App zeigt mit Stufen von 0 bis 3, welche Zutaten, Rezepte und Gerichte meist gut verträglich sind: je nachdem, was
          du im Profil einschaltest, bei Histamin, FODMAP (Reizdarm), Fructose, Lactose oder Gluten. Sie schlägt vor, was du mit deinem Vorrat kochen kannst, führt die
          Einkaufsliste und lernt aus deinen Bewertungen. Alles bleibt auf deinem Handy, es gibt kein Konto.
        </p>
      </Punkt>

      <Punkt titel="1. Einrichten (Profil)">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Worauf soll die App achten?</b> Fünf Schalter lassen sich frei kombinieren: Histamin, FODMAP, Fructose und Sorbit,
            Lactose, Gluten. Fertige Kombinationen: <b>Noah</b> (Histamin und FODMAP), <b>Hannah</b> (Fructose, Lactose, Gluten) und{' '}
            <b>Nina</b> (keine Einschränkungen). Änderst du einen Schalter, wird daraus <b>Eigene</b>. Diese Auswahl merkt sich die App,
            auch wenn du zwischendurch wechselst. Vorrat, Favoriten und Bewertungen bleiben dabei erhalten.
          </li>
          <li>
            <b>Bei Fructose, Lactose und Gluten</b> baut die App Rezepte von selbst um: laktosefreie und glutenfreie Produkte, Traubenzucker oder
            Reissirup statt Zucker und Honig, wo es nötig ist. Oben im Rezept steht, was getauscht wurde. Wo Tauschen nicht reicht, gibt es
            eigene Rezepte (Markierung „fructosearm“); der Rest wird ausgeblendet. „Vertrage ich“ bei einer Zutat heißt: nicht mehr tauschen und nicht
            mitzählen.
          </li>
          <li>
            <b>Grundvorrat:</b> was immer im Haus ist (z. B. Reis, Butter). Salz, Öl, Wasser und Zucker zählen automatisch.
          </li>
          <li>
            <b>Mag ich nicht:</b> Rezepte mit diesen Zutaten werden ausgeblendet.
          </li>
          <li>
            <b>Ohne „Histamin“</b> kommen Rezepte dazu, die nicht histaminarm sind. Bei Nina tragen sie die Markierung „Nina“, mit „Nur Nina“ im
            Reiter Rezepte siehst du nur diese. Wer auf Histamin achten muss, lässt den Schalter an. Gibt es zu einem Nina-Rezept eine <b>histaminarme Variante</b>, steht sie als Link im Rezept.
          </li>
          <li>
            <b>Darstellung:</b> Design „Klassisch“, „Frisch &amp; ruhig“, „Beerenzeit“ (Heidelbeere und Kohlrabi) oder „Fruit“ (jeder
            Reiter eine bunte Frucht, jedes Rezept in den Farben seiner wichtigsten Zutat), hell, dunkel oder wie das Handy.
          </li>
        </ul>
      </Punkt>

      <Punkt titel="2. Rezepte finden und kochen">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Reiter <b>Rezepte</b>: oben „Jetzt kochbar“ (alles im Vorrat), darunter „Fast kochbar“ (1–2 Zutaten fehlen).
          </li>
          <li>
            <b>Mehr Abwechslung:</b> Oben stehen Rezepte, die du gut bewertet oder noch nie bzw. selten gekocht hast. Was du gerade
            gekocht hast, rutscht für etwa drei Wochen nach unten. Unter drei Sternen oder mit Beschwerden steht es ganz am Ende.
            Die Reihenfolge mischt sich jeden Tag etwas neu.
          </li>
          <li>
            Suche nach Rezept, Zutat oder Art, auch mit mehreren Wörtern (z. B. „Reis Huhn“, „vegan backen“), Filter nach Mahlzeit und Favoriten (Stern
            im Rezept).
          </li>
          <li>
            Das <b>Filter-Symbol</b> neben der Suche grenzt weiter ein: Kochdauer, Verträglichkeit, Ernährung, Eiweiß und
            Kalorien, vorzukochen, nicht scharf, ohne Alkohol oder <b>noch nie gekocht</b>. Dort stellst du auch die{' '}
            <b>Reihenfolge</b> ein: Schnellste, meistes Eiweiß oder wenigste Kalorien zuerst. Aktive Filter stehen unter der Suche, Antippen entfernt sie.
          </li>
          <li>
            Im Rezept: Portionen ändern, Austausch-Ideen ansehen, <b>Fehlende auf die Einkaufsliste</b> setzen.
          </li>
          <li>
            <b>Nährwerte:</b> Kalorien und Eiweiß pro Portion stehen schon in der Liste, im Rezept auch Fett, Kohlenhydrate,
            Ballaststoffe und Salz. Es sind Richtwerte ohne die optionalen Zutaten. Der Wochenplan zählt sie pro Tag zusammen.
          </li>
          <li>
            <b>Kochmodus starten:</b> große Schritte, der Bildschirm bleibt an. Steht eine Zeit im Schritt („10 Minuten“),
            startet ein Tipp den Timer.
          </li>
          <li>
            Nach dem Kochen auf <b>„Gekocht!“</b> tippen: Die App zieht die verbrauchten Mengen aus dem Vorrat ab (vorher
            prüfen und abwählen möglich), fragt nach <b>Resten</b> (bis morgen essen oder gleich einfrieren) und nach
            Geschmack und Verträglichkeit.
          </li>
          <li>
            <b>Wochenplan</b> (Schalter oben im Reiter Rezepte): Rezepte auf Tage legen – im Rezept „In den Wochenplan“
            oder direkt im Plan per Suche. Darunter steht, was für die Woche fehlt, mit Mengen; ein Tipp setzt alles auf die
            Einkaufsliste.
          </li>
          <li>
            <b>Woche vorschlagen:</b> Im Wochenplan füllt ein Tipp alle Tage ohne Mittag- oder Abendessen. Die App nimmt zuerst, was bald
            abläuft, und achtet auf Abwechslung. Was du selbst geplant hast, bleibt unverändert. Mit ↻ tauschst du einen Tag, dann
            „Übernehmen“ – oder „Verwerfen“, dann ist alles wie vorher.
          </li>
          <li>
            <b>⏳ Aufbrauchen:</b> Zutaten wählen, die weg müssen – die App zeigt Rezepte, die möglichst viele davon
            verbrauchen. Auch im Vorrat bei jeder Zutat über „Rezepte damit“.
          </li>
          <li>
            Oben rechts im Reiter Rezepte lassen sich <b>eigene Rezepte</b> anlegen.
          </li>
        </ul>
      </Punkt>

      <Punkt titel="3. Prüfen (Check)">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Zutat:</b> Namen eintippen (Tippfehler und andere Namen wie „Möhre“ werden erkannt). Dort auch „Vertrage ich“
            oder „Vertrage ich nicht“ wählen – das gilt dann in allen Rezepten.
          </li>
          <li>
            <b>Produkt:</b> „Barcode scannen“ – die Kamera erkennt den Code live. Die Zutatenliste kommt von Open Food Facts
            (dafür wird nur die Barcode-Nummer gesendet). Alternativ die Zutatenliste von der Packung abtippen. Je nach
            Auswahl erkennt die App auch Verstecktes wie Glukose-Fruktose-Sirup, Sorbit (E 420), Molke oder Gerstenmalz.
          </li>
          <li>
            <b>Restaurant &amp; Fertiggerichte:</b> Gericht suchen (auch nach Zutaten wie „Parmesan“), mit Bestelltipps und
            Alternativen.
          </li>
          <li>
            <b>Karte fürs Restaurant:</b> Unter „Restaurant &amp; Fertiggerichte“ zeigt eine Karte groß, was du nicht verträgst, auf
            Deutsch oder Englisch, auch ohne Internet. Sie richtet sich nach deiner Auswahl im Profil. Deine eigenen Angaben stehen automatisch dabei. Unpassendes blendest du mit
            „Anpassen“ aus.
          </li>
        </ul>
      </Punkt>

      <Punkt titel="4. Vorrat, Frische und Einkauf">
        <p>Der Reiter Vorrat hat vier Bereiche: <b>Bald weg · Vorrat · Tiefkühler · Einkauf</b>.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Vorrat:</b> Zutaten über die Suche hinzufügen. Unter jeder Zutat steht, wie lange sie noch hält.
          </li>
          <li>
            <b>Linie unter der Zutat:</b> Je kürzer, desto weniger Zeit bleibt. Die Farbe ändert sich von allein: Grün = hält noch,
            Apricot = bald verbrauchen, Himbeerrot = heute, dunkles Beerenrot = abgelaufen. Die Histaminstufe (Zahl 0–3) hat eigene
            Farben und ändert sich durch Lagern nicht. Bei Rezepten zeigt die Linie die Kochzeit.
          </li>
          <li>
            <b>+</b> heißt immer „neu gekauft“: Menge und Datum eingeben, die neue Packung kommt dazu. So behalten z. B. 5 alte
            Eier (bis 24.12.) und 10 neue (bis 7.1.) ihr eigenes Datum. <b>−</b> heißt „verbraucht“ und zählt wie das Kochen
            zuerst von der älteren Packung ab. <b>Vertippt?</b> Zahl oder Datum antippen und korrigieren.
          </li>
          <li>
            Einkaufsliste und Scannen legen automatisch neue Packungen an. Das Datum trägst du beim Prüfen des Einkaufs über die
            Menge oder später im Vorrat ein.
          </li>
          <li>
            <b>Bald weg:</b> was heute oder bald verbraucht werden sollte, auch gekochte Reste. Von dort: Rezepte damit,
            einfrieren, „Hält länger“ (Datum von der Packung) oder austragen. Die Haltbarkeit sind vorsichtige Richtwerte.
            Beim Öffnen der App erscheint einmal am Tag ein Hinweis, und am Vorrat-Symbol steht eine orange Zahl.
          </li>
          <li>
            <b>Tiefkühler:</b> Eingefrorenes mit Datum, älteste zuerst. „Auftauen“ legt es zurück in den Vorrat (dann bis
            morgen verbrauchen).
          </li>
          <li>
            <b>Eingekauft?</b> Barcodes nacheinander scannen oder den <b>Kassenbon fotografieren</b> (die Texterkennung
            läuft auf dem Handy, beim ersten Mal wird sie geladen). Danach die Liste prüfen und
            übernehmen. Bis dahin bleibt sie gespeichert, auch wenn du die App schließt. Nicht erkannte Produkte bleiben
            stehen, bis du „Zutat wählen“ antippst.
          </li>
          <li>
            <b>Vorräte mit KI-Foto eintragen:</b> Unter „KI-Liste einfügen“ den Auftrag kopieren und mit Fotos deiner
            Vorräte an eine KI-App schicken (z. B. Claude oder ChatGPT). Deren Antwort einfügen, prüfen, übernehmen. Mengen
            und lesbare Haltbarkeitsdaten kommen mit. Was du schon im Vorrat hast, ist abgewählt, damit nichts doppelt
            zählt. Die Fotos gehen an den Anbieter der KI-App.
          </li>
          <li>
            <b>Einkaufsliste:</b> nach Supermarkt-Gängen sortiert, mit Mengen (− / +). Zeile antippen zum Abhaken, danach
            „Eingekauft: … in den Vorrat übernehmen“ – die Mengen kommen mit.
          </li>
        </ul>
      </Punkt>

      <Punkt titel="5. Mit der Familie teilen">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Bei Vorrat oder Einkaufsliste auf <b>„Teilen“</b> tippen: Es erscheint ein QR-Code, oder du schickst die Liste
            per Nachricht.
          </li>
          <li>
            Auf dem anderen Handy: Vorrat › <b>Liste von jemand anderem übernehmen</b> › „QR-Code scannen“. Eigene Einträge
            bleiben erhalten, es wird nur ergänzt.
          </li>
        </ul>
      </Punkt>

      <Punkt titel="6. Die App lernt mit">
        <p>
          Aus deinen Bewertungen erkennt die App mögliche Auslöser und gut vertragene Zutaten. Die Vorschläge stehen im
          Profil unter „Was die App gelernt hat“ und werden nie automatisch übernommen – du entscheidest.
        </p>
        <p>
          <b>„Wie ging es dir danach?“</b> Beschwerden kommen oft erst später. Deshalb fragt die App ab drei Stunden nach „Gekocht!“
          beim nächsten Öffnen nach, ein Tipp genügt. „Nicht gegessen“ überspringt die Mahlzeit. Abschalten: Profil › „Nach dem
          Essen fragen“.
        </p>
        <p>
          <b>Für den Arzttermin:</b> Profil › Essens-Tagebuch › „Übersicht für den Arzttermin“ fasst Beschwerden, mögliche Auslöser und
          Unverträgliches zusammen. Zeitraum wählen, dann drucken, als PDF sichern oder als Text teilen.
        </p>
      </Punkt>

      <Punkt titel="7. Feedback, Wünsche, Daten">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Profil › <b>Feedback zur App</b>: Fehler oder Ideen aufschreiben und an Philipp schicken.
          </li>
          <li>
            Profil › <b>Rezeptwünsche</b>: Daraus entstehen neue Rezepte.
          </li>
          <li>
            Profil › <b>Daten sichern / importieren</b>: Alles liegt nur auf deinem Handy, und wer das App-Symbol löscht, löscht auch
            alle Einträge. Die App erinnert dich deshalb etwa einmal im Monat ans Sichern. Mit der Datei holst du alles zurück,
            auch auf ein neues Handy.
          </li>
          <li>
            <b>Rezeptdatei bekommen?</b> Auf dem Handy speichern (iPhone: Teilen › „In Dateien sichern“), dann Profil ›
            „Daten importieren“ und die Datei auswählen. Deine eigenen Angaben bleiben unverändert. Histaminarme
            Rezepte erscheinen sofort, die übrigen, wenn „Histamin“ ausgeschaltet ist. Bei Fructose, Lactose und Gluten passt die App sie an. Eine neuere Datei ersetzt die alte. Bitte nicht öffentlich weitergeben.
          </li>
        </ul>
      </Punkt>

      <Punkt titel="Offline und Updates">
        <p>
          Nach dem ersten Öffnen funktioniert die App auch ohne Internet (nur Produktsuche per Barcode braucht Netz). Neue
          Versionen werden im Hintergrund geladen und gelten beim nächsten Start – oder sofort über den Hinweis „Update
          verfügbar“. Dort steht auch, was neu ist, zum Beispiel wie viele Rezepte dazugekommen sind. Nach dem Update zeigt
          die App die Neuerungen einmal an; nachlesen kannst du sie unten unter „Was ist neu?“ im Update-Verlauf.
        </p>
      </Punkt>
    </div>
  );
}
