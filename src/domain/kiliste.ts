/**
 * Vorratsliste von einer KI: Die Person fotografiert ihre Vorräte in einer eigenen KI-App und fügt deren Antwort
 * hier ein, je Zeile „Name; Menge; Haltbar bis“. Gelesen wird nachsichtig, KIs halten sich nicht immer genau daran.
 */
import type { Posten } from './einkauf';
import { STUECK_G } from './mengen';

export interface KiZeile {
  name: string;
  menge?: string;
  haltbarBis?: number;
}

const ZAHL = String.raw`\d+(?:[.,]\d+)?`;
const EINHEIT = String.raw`(kg|g|gramm|ml|l|liter|cl)`;
const GEWICHT = new RegExp(String.raw`(${ZAHL})\s*${EINHEIT}(?![a-zäöüß])`, 'i');
/** „2 x 500 g“, „2 Becher à 200 g“ */
const MEHRFACH = new RegExp(String.raw`(\d+)\s*(?:x|×|\*|mal|[a-zäöüß]+\.?\s*(?:à|je|zu))\s*(${ZAHL})\s*${EINHEIT}(?![a-zäöüß])`, 'i');
const STUECK = new RegExp(String.raw`^(${ZAHL})\s*(?:x|×|st|stk|stck|stück|stücke|er(?:[\s-].*)?)?\.?$`, 'i');
const FAKTOR: Record<string, number> = { kg: 1000, l: 1000, liter: 1000, cl: 10 };

function gramm(zahl: string, einheit: string): number {
  const faktor = FAKTOR[einheit.toLowerCase()] ?? 1;
  // „1.500 g“ ist ein Tausenderpunkt, „1.5 kg“ ein Komma
  const n = faktor === 1 && /^\d{1,3}\.\d{3}$/.test(zahl) ? Number(zahl.replace('.', '')) : Number(zahl.replace(',', '.'));
  return n * faktor;
}

/** Menge in Gramm (≈ ml). Stückzahlen nur bei Zutaten mit bekanntem Stückgewicht, „1 Packung“ bleibt unbekannt. */
export function mengeAusText(text: string | undefined, zutatId?: string): number | undefined {
  const t = (text ?? '')
    .replace(/(\d)\s*½/g, '$1,5')
    .replace(/½/g, '0,5')
    .replace(/^\s*(ca\.?|circa|etwa|ungefähr|rund|~|≈)\s*/i, '')
    .trim();
  const mehrfach = MEHRFACH.exec(t);
  const einfach = GEWICHT.exec(t);
  const stueck = STUECK.exec(t);
  const g = mehrfach
    ? Number(mehrfach[1]) * gramm(mehrfach[2], mehrfach[3])
    : einfach
      ? gramm(einfach[1], einfach[2])
      : stueck && zutatId && STUECK_G[zutatId]
        ? Number(stueck[1].replace(',', '.')) * STUECK_G[zutatId]
        : 0;
  return g > 0 ? Math.round(g) : undefined;
}

/** 7.1.2027, 07.01.27, 7.1., 01/2027 (Monatsende) oder 2027-01-07 als Zeitpunkt mittags. */
export function datumAusText(text: string, jetzt: number): number | undefined {
  const t = text.trim().replace(/^(mhd|haltbar bis|bis)\s*:?\s*/i, '');
  const mittag = (j: number, m: number, tag: number) => {
    const d = new Date(j, m - 1, tag, 12);
    return d.getMonth() === m - 1 && d.getDate() === tag ? d.getTime() : undefined;
  };
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) return mittag(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const monat = /^(\d{1,2})[./](\d{4})$/.exec(t);
  if (monat) return Number(monat[1]) >= 1 && Number(monat[1]) <= 12 ? new Date(Number(monat[2]), Number(monat[1]), 0, 12).getTime() : undefined;
  const tag = /^(\d{1,2})[./]\s?(\d{1,2})(?:[./]\s?(\d{4}|\d{2})?)$/.exec(t);
  if (!tag) return undefined;
  if (tag[3]) return mittag(Number(tag[3]) + (tag[3].length === 2 ? 2000 : 0), Number(tag[2]), Number(tag[1]));
  // Ohne Jahr: das Jahr, das am nächsten an heute liegt
  const jahr = new Date(jetzt).getFullYear();
  return [jahr - 1, jahr, jahr + 1]
    .flatMap((j) => mittag(j, Number(tag[2]), Number(tag[1])) ?? [])
    .sort((a, b) => Math.abs(a - jetzt) - Math.abs(b - jetzt))[0];
}

const KOPFZEILE = /^(name|zutat|zutaten|lebensmittel|artikel|produkt)$/i;
const VORNE = new RegExp(String.raw`^((?:\d+\s*(?:x|×)\s*)?${ZAHL}\s*(?:${EINHEIT}|x|×|stk\.?|stück)?)\s+(?!%)(\D.*)$`, 'i');
const HINTEN = new RegExp(String.raw`^(.*?\D)[\s,:(–-]+((?:\d+\s*(?:x|×)\s*)?${ZAHL}\s*(?:${EINHEIT}|stk\.?|stück))\)?$`, 'i');

const sauber = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/^[\s,:–-]+|[\s,:–-]+$/g, '');

/** Zerlegt die eingefügte Antwort. Einleitung, Überschriften und Tabellenrahmen fallen weg. */
export function leseKiListe(text: string, jetzt: number): KiZeile[] {
  return text.split(/\r?\n/).flatMap((roh) => {
    const z = roh
      .trim()
      .replace(/^\|\s*|\s*\|$/g, '')
      .replace(/^([-*•–]|\d+[.)])\s+/, '');
    if (!/[a-zäöüß]{2}/i.test(z) || /^(#|```)/.test(z)) return [];
    const teile = z.split(/[;|\t]/).map((s) => s.trim());
    let name = sauber(teile[0]);
    if (teile.length > 1) {
      if (!/[a-zäöüß]{2}/i.test(name) || KOPFZEILE.test(name)) return [];
      let haltbarBis: number | undefined;
      let menge: string | undefined;
      for (const s of teile.slice(1).map(sauber)) {
        const d = datumAusText(s, jetzt);
        if (d !== undefined) haltbarBis ??= d;
        else if (/\d|½/.test(s)) menge ??= s;
      }
      return [{ name, ...(menge && { menge }), ...(haltbarBis !== undefined && { haltbarBis }) }];
    }
    // Ohne Trennzeichen: nur kurze Zeilen, keine Sätze
    if (/[:.!?]$/.test(z) || z.split(/\s+/).length > 5) return [];
    const vorne = VORNE.exec(name);
    const hinten = vorne ? null : HINTEN.exec(name);
    const menge = vorne?.[1] ?? hinten?.[2];
    if (vorne) name = vorne[3];
    else if (hinten) name = hinten[1];
    return [{ name: sauber(name), ...(menge && { menge }) }];
  });
}

/**
 * Macht daraus Einträge zum Prüfen. Was schon im Vorrat ist, bleibt abgewählt: Wer seine Vorräte
 * fotografiert, hätte sonst alles doppelt.
 */
export function kiPosten(
  zeilen: KiZeile[],
  erkenne: (name: string) => string | undefined,
  imVorrat: (zutatId: string) => boolean,
  kennung: string,
): Posten[] {
  return zeilen.map((z, i) => {
    const zutatId = erkenne(z.name);
    return {
      schluessel: `ki-${kennung}-${i}`,
      ki: true,
      status: 'ok',
      produkt: `KI: ${[z.name, z.menge].filter(Boolean).join(' · ')}`,
      zutatId,
      mengeG: mengeAusText(z.menge, zutatId),
      haltbarBis: z.haltbarBis,
      an: !!zutatId && !imVorrat(zutatId),
    };
  });
}

/** Auftrag für die KI, wird mit dem Foto zusammen abgeschickt. */
export function kiAuftrag(namen: string[], stueckNamen: string[]): string {
  return `Auf den Fotos siehst du meine Lebensmittelvorräte. Schreibe alle Lebensmittel auf, die du sicher erkennst.

Antworte nur mit der Liste, ohne Einleitung und ohne Tabelle. Eine Zeile je Lebensmittel in genau dieser Form:
Name; Menge; Haltbar bis

Beispiel:
Karotte; 500 g; 
Ei; 6 Stück; 07.01.2027
Milch; 1 l; 

Regeln:
- Name: genau wie in der Liste unten. Fehlt etwas dort, nimm den üblichen deutschen Namen ohne Marke.
- Menge: in g, kg, ml oder l, von der Packung abgelesen oder geschätzt. In Stück nur bei: ${stueckNamen.join(', ')}. Wenn du sie nicht einschätzen kannst, leer lassen.
- Haltbar bis: nur wenn das Datum auf der Packung lesbar ist (TT.MM.JJJJ), sonst leer lassen. Nichts erfinden.
- Mehrere gleiche Packungen mit demselben Datum zu einer Zeile zusammenzählen.

Liste der Namen:
${namen.join(', ')}`;
}
