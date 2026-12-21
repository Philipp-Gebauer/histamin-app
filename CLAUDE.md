# Histamin-App – Projektanleitung für Claude Code

Private Progressive Web App (PWA) für histaminarmes Kochen in einer Familie
(6–10 Geräte, iPhone und Android), FODMAP optional.
Nicht öffentlich im App Store, Betrieb 0 €. Sprache der App: nur Deutsch.

Planungsdokument (Quelle aller Entscheidungen):
https://claude.ai/artifact/DLEmNZM5aZTBjJCu7HArxU

## Grundsatzentscheidungen

- Fünf einzeln schaltbare Kriterien (`src/domain/modus.ts`, Wahl beim ersten Start und im Profil): **Histamin**, **FODMAP**,
  **Fructose/Sorbit**, **Lactose**, **Gluten** (die letzten drei in `src/domain/hannah.ts`). **Noah** (Histamin + FODMAP), **Hannah** (Fructose, Lactose,
  Gluten) und **Nina** (nichts) sind nur Presets, dazu „Eigene“. Logik fragt immer die `Kriterien` ab, nie den Preset-Namen; jede Kombination muss funktionieren.
- Hauptkriterium der App ist **Histamin** (Stufen 0–3).
- Daten: eigene, kuratierte Liste aus Fachliteratur. KEINE Daten aus der
  Monash-App oder der SIGHI-Liste kopieren (urheberrechtlich geschützt).
  Nur die Methodik (Stufen 0–3, Warnmarken) ist übernommen.
- Keine Konten, kein Backend, keine persönlichen Daten auf einem Server.
  Vorrat, Profil, Favoriten, persönliche Ausnahmen liegen lokal (IndexedDB).
- Keine Push-Nachrichten, kein App Store.
- Hinweis in der App: ersetzt keine ärztliche Beratung, Verträglichkeit ist individuell.

## Tech-Stack

- React + TypeScript, Vite
- vite-plugin-pwa (installierbar, offline, Auto-Update)
- Tailwind CSS
- Fuse.js für unscharfe Suche (Tippfehler, Synonyme)
- Dexie.js (IndexedDB) für lokalen Speicher
- zxing-wasm (Barcode/QR-Scan, .wasm lokal ausgeliefert), Open Food Facts API (nur Barcode-Nummer)
- qrcode für QR-Codes beim Teilen von Vorrat und Einkaufsliste
- tesseract.js für Kassenbons (Texterkennung auf dem Gerät; Programm und Sprachdaten beim ersten Mal vom CDN, danach gecacht)
- Hosting: GitHub Pages via GitHub Actions (Vite `base` auf den Repo-Namen setzen)

## Ordnerstruktur

```
src/
  data/            foods.json, dishes.json, recipes.json, nina-rezepte.json, hannah-rezepte.json, naehrwerte.json, zuckerwerte.json, neuigkeiten.json, sources.json
  domain/          types.ts, rating.ts (Bewertungsregeln), pantry.ts (Vorratslogik),
                   learning.ts (Lernen aus Bewertungen), search.ts (Fuse-Suche)
  db/              dexie.ts (Profil, Vorrat, Favoriten, Ausnahmen)
  features/
    recipes/       Rezepte-Reiter
    check/         Check-Reiter (Zutat / Produkt / Restaurantgericht)
    pantry/        Vorrat-Reiter
    knowledge/     Wissen & Quellen
    profile/       Profil, Bewertungen, Lernvorschläge, Export
  components/      gemeinsame UI (StufenBadge, FodmapAmpel, BottomNav …)
tests/             Vitest-Tests für domain/
```

## Datenmodell (src/domain/types.ts)

```ts
type HistaminStufe = 0 | 1 | 2 | 3;
// 0 gut verträglich · 1 in üblichen Mengen meist ok · 2 oft unverträglich · 3 meiden
type Warnmarke = 'H' | 'L' | 'A' | 'B';
// H histaminreich/verderblich · L Liberator · A andere biogene Amine · B DAO-Hemmer
type Ampel = 'gruen' | 'gelb' | 'rot';
type Sicherheit = 'gut_belegt' | 'uneinheitlich';

interface Zutat {
  id: string;                 // 'karotte'
  name: string;               // 'Karotte'
  synonyme: string[];         // ['Möhre', 'Rüebli']
  kategorie: string;          // 'Gemüse'
  histamin: HistaminStufe;
  warnmarken: Warnmarke[];
  fodmap: { ampel: Ampel; gruenBisG?: number; rotAbG?: number };
  sicherheit: Sicherheit;
  notiz?: string;             // 'nur frisch', 'gegart besser verträglich'
  ersatzgruppe?: string;      // 'getreide-beilage' → Reis ↔ Hirse
  quellen: string[];          // IDs aus sources.json
}

interface Gericht {           // Fertigprodukt oder Restaurantgericht
  id: string; name: string;
  art: 'fertigprodukt' | 'restaurant';
  zutaten: string[];          // Zutat-IDs, typische Zusammensetzung
  bestelltipps: string[];     // 'ohne Parmesan bestellen'
  alternativen: string[];     // Gericht- oder Rezept-IDs
}

interface Rezept {
  id: string; titel: string; portionen: number; minuten: number;
  mahlzeit: 'fruehstueck' | 'mittag' | 'abend' | 'snack';
  zutaten: { id: string; mengeG: number; optional?: boolean }[];
  schritte: string[];
  tags: string[];             // 'mild', 'schnell', 'resteverwertung'
}

interface Quelle { id: string; autoren: string; jahr: number; titel: string;
  zeitschrift: string; link: string; }
```

Stufen von Rezepten und Gerichten werden NIE gespeichert, immer berechnet.

## Bewertungsregeln (src/domain/rating.ts)

1. Histaminstufe eines Rezepts/Gerichts = MAXIMUM der Zutaten-Stufen (kein Durchschnitt).
2. Warnmarken aller Zutaten werden vereinigt angezeigt.
3. FODMAP-Ampel = schlechteste Ampel bei Rezeptmenge pro Portion (nur wenn FODMAP an).
4. Persönliche Ausnahmen ('vertrage ich' / 'vertrage ich nicht') überschreiben die Standardstufe.
5. Rezepte mit Fleisch/Fisch zeigen Frische-Hinweis (frisch kaufen, Reste einfrieren).
6. Jede Bewertung zeigt ihre Sicherheit und die Quellen.

## Vorratslogik (src/domain/pantry.ts)

1. Grundvorrat (Salz, Öl, Wasser, Zucker + vom Nutzer gewählte Basics) gilt als vorhanden.
2. Rezepte mit Stufe ≥ 2 oder persönlichem 'vertrage ich nicht' fallen raus;
   bei FODMAP an auch rote Ampel.
3. Abdeckung = Anteil vorhandener Pflichtzutaten (optionale zählen nicht).
4. 'Jetzt kochbar' = 100 % Abdeckung; Sortierung „Empfohlen“ (`src/domain/vielfalt.ts`): gut Bewertetes, Favoriten und selten Gekochtes oben,
   gerade Gekochtes macht 21 Tage Pause, unter drei Sternen oder schlecht vertragen ans Ende; dazu tägliche Mischung.
5. 'Fast kochbar' = genau 1–2 fehlende Zutaten, fehlende werden genannt.
6. Einkaufstipp: pro fehlender Zutat zählen, wie viele Rezepte sie freischaltet.
7. Ersatz über `ersatzgruppe`: Rezept zählt als kochbar mit Hinweis.
8. Jede Packung einer Zutat hat ihr eigenes Datum (`src/domain/packungen.ts`); verbraucht wird zuerst, was am ehesten abläuft.

Alles läuft im Browser, kein Server.

## Lernen & Bewertung (src/domain/learning.ts)

Alles lokal, ohne KI im Betrieb. Vorschläge werden nie automatisch übernommen.

1. Feedback zu Rezept oder Gericht: Geschmack 1–5, Verträglichkeit gut/mittel/schlecht, Notiz.
2. Persönliche Bewertung eines Rezepts = Durchschnitt Geschmack, Abzug für schlecht vertragen;
   fließt in die Sortierung ein.
3. Möglicher Auslöser: Zutat in ≥ 2 schlecht vertragenen Mahlzeiten und in ≥ 50 % ihrer
   Bewertungen (Grundvorrat ausgenommen) → Vorschlag 'vertrage ich nicht'.
4. Gut vertragen: Zutat mit Stufe ≥ 1, ≥ 3-mal gut, nie schlecht → Vorschlag 'vertrage ich'.
5. Eigene Rezepte (Dexie) zählen wie feste Rezepte; Rezeptwünsche als Freitext.
6. Einkaufsliste: abgehakt → in den Vorrat, Kaufzähler steigt; häufig Gekauftes wird vorgeschlagen.
7. Export als JSON (Bewertungen, Wünsche, eigene Rezepte) → wer die App betreut, wertet mit Claude aus,
   neue Rezepte kommen per Update in recipes.json.

## Rezeptregeln

- Rezepte mild würzen; kräftige Würzung höchstens als optionale Zutat.
- Keine Rezepte mit Erbsen.
- Schwerpunkte: Reis mit Hühnchen, Nudeln (z. B. Tortellini), Kartoffelgerichte, Porridge.
- Tortellini: Warnung, gekaufte Füllungen enthalten oft Rohschinken oder
  gereiften Käse; selbstgemachte Füllung als Alternative anbieten.
- Nina-Rezepte (`src/data/nina-rezepte.json`, nur im Nina-Modus sichtbar) sind von den Histamin-, Mild- und Erbsen-Regeln ausgenommen.
- Histaminarme Rezepte aus Ninas Sammlung liegen in `recipes.json`: unverändert Verträgliches mit `histaminarm: true`, Umbauten als eigenes Rezept mit `varianteVon: <id des Originals>` (Links auf der Rezeptseite). In privaten Rezeptdateien macht `histaminarm: true` ein Rezept ohne Nina-Modus sichtbar.
- Fructose, Lactose, Gluten: Stufen aus der Menge pro Portion (Summe über alle Zutaten, Grenzen in `teilstufen`). `passeAn` tauscht Zutaten beim Anzeigen (gleiche Rezept-ID, nie speichern). Nur wo das nicht reicht: eigenes Rezept in `src/data/hannah-rezepte.json` mit `varianteVon`, muss Stufe ≤ 1 haben. Nicht für HFI und Zöliakie geeignet, Hinweise dazu stehen lassen.
- Rezepte aus gekauften Büchern nie ins Repo: Sie liegen in `*.local.json` (Format `Rezeptpaket`, `src/domain/rezeptpaket.ts`) und werden per „Daten importieren“ übernommen.
- Persönliche Angaben zur Zielperson stehen in CLAUDE.local.md (nicht im Repo).

## Fahrplan

1. **Datenbasis:** ca. 200 Zutaten, 30 Gerichte, 40 Rezepte, sources.json.
   Jede Zutat mit Quellen-ID. Unsichere Einträge als `uneinheitlich` markieren.
   Prüfpunkt: Die Liste wird von den Nutzern gegengelesen.
2. **Grundgerüst (MVP):** fünf Reiter (Rezepte, Check, Vorrat, Profil, Wissen) mit Bewertung und Einkaufsliste funktionsfähig, schlichtes Layout, PWA, offline.
   Prüfpunkt: Test auf iPhone (Safari → Zum Home-Bildschirm) und Android.
3. **Grafisches Design:** Entwürfe abstimmen, dann umsetzen.
4. **Launch & Extras:** GitHub Pages, Installation bei der Familie;
   optional Barcode-Scan, Vorrat zwischen Geräten per Link/QR teilen.

## Konventionen

- Code und Bezeichner auf Deutsch, wo es um Fachbegriffe geht (Zutat, Stufe),
  sonst übliches Englisch; UI-Texte nur Deutsch.
- `domain/` ist reine Logik ohne React und hat Vitest-Tests.
- Vor jedem Commit: `npm run lint`, `npm run test`, `npm run build`.
- Keine neuen Abhängigkeiten ohne Rückfrage.
- Anleitung in der App (`src/features/knowledge/Anleitung.tsx`, Reiter Wissen) bei jedem neuen
  oder geänderten Feature im selben Commit mit aktualisieren.
- Bei jedem Update mit sichtbarer Änderung oben in `src/data/neuigkeiten.json` einen Eintrag mit der nächsten `nr`
  ergänzen (kurz, für die Familie verständlich). Neue Rezepte NICHT eintragen, die App zählt sie selbst.
- Zutaten heißen so, wie man sie im Alltag nennt („Ei“ statt „Hühnerei“); weitere Suchwörter und Oberbegriffe stehen in `src/data/suchbegriffe.json`.
- Hinweise beim Öffnen laufen alle über `src/components/Starthinweise.tsx`: höchstens einer je Öffnen.
- Vorschläge im Wochenplan (`src/domain/planvorschlag.ts`) sind normale Planeinträge mit `vorschlag: true`; von Hand Geplantes nie ändern.
- Design „Fruit“: Bild und Farben eines Rezepts kommen aus seiner wichtigsten Zutat (`src/domain/motiv.ts`, Werte in `src/motive.css`); neue prägende Zutaten dort einem Motiv zuordnen.
- Jede neue Zutat braucht Werte in `src/data/zuckerwerte.json` (Modus Hannah: Fructose, Glucose, Saccharose, Sorbit, Mannit, Lactose je 100 g, `gluten` = Anteil glutenhaltiges Getreide, übliche `portion`; Schätzungen mit `geschaetzt`), einen englischen Namen in `src/data/englisch.json` (Restaurantkarte) und Nährwerte in `src/data/naehrwerte.json` (BLS 4.0, je 100 g, mit BLS-Schlüssel).

## Wissenschaftliche Grundlage (für Wissen & Quellen und sources.json)

- Reese I. et al. (2017), Allergo J Int 26:72–79 – Leitlinie Histamin
- Maintz L., Novak N. (2007), Am J Clin Nutr 85:1185–1196
- Comas-Basté O. et al. (2020), Biomolecules 10:1181
- Sánchez-Pérez S. et al. (2021), Nutrients 13:1395
- Hrubisko M. et al. (2021), Nutrients 13:2228
- Gibson P.R., Shepherd S.J. (2010), J Gastroenterol Hepatol 25:252–258
- Muir J.G. et al. (2007), J Agric Food Chem 55:6619–6627
- Biesiekierski J.R. et al. (2011), J Hum Nutr Diet 24:154–176
- Halmos E.P. et al. (2014), Gastroenterology 146:67–75

DOIs/Links vor Übernahme in sources.json einzeln prüfen.
