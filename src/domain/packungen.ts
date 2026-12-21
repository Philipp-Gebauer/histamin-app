/**
 * Mehrere Packungen derselben Zutat mit eigener Haltbarkeit (5 Eier bis 24.12., 10 neue bis 7.1.).
 * Verbraucht wird immer zuerst, was am ehesten abläuft.
 */
import { TAG_MS, tageBis } from './frische';

export interface Packung {
  hinzugefuegtAm: number;
  /** Menge in Gramm (Flüssigkeit ≈ ml); fehlt = Menge unbekannt. */
  mengeG?: number;
  /** Eigenes Haltbarkeitsdatum (ms), überschreibt den Richtwert. */
  haltbarBis?: number;
}

/** Hält bis: Datum von der Packung, sonst Richtwert ab dem Eintragen. */
export function haeltBis(p: Packung, richtwertTage: number): number {
  return p.haltbarBis ?? p.hinzugefuegtAm + richtwertTage * TAG_MS;
}

/** Erkennt eine Packung in der Oberfläche und im Speicher wieder. */
export function packungSchluessel(p: Packung): string {
  return `${p.hinzugefuegtAm}|${p.haltbarBis ?? ''}|${p.mengeG === undefined ? '?' : 'g'}`;
}

function packung(p: Packung): Packung {
  return {
    hinzugefuegtAm: p.hinzugefuegtAm,
    ...(p.mengeG !== undefined && { mengeG: p.mengeG }),
    ...(p.haltbarBis !== undefined && { haltbarBis: p.haltbarBis }),
  };
}

/** Sortiert nach Ablauf und fasst zusammen, was am selben Tag abläuft (bekannte und unbekannte Mengen getrennt). */
export function ordnePackungen(liste: Packung[], richtwertTage: number): Packung[] {
  const sortiert = [...liste].sort((a, b) => haeltBis(a, richtwertTage) - haeltBis(b, richtwertTage));
  const ergebnis: Packung[] = [];
  for (const p of sortiert) {
    const gleich = ergebnis.find(
      (e) => (e.mengeG === undefined) === (p.mengeG === undefined) && tageBis(haeltBis(e, richtwertTage), haeltBis(p, richtwertTage)) === 0,
    );
    if (!gleich) ergebnis.push(packung(p));
    else if (gleich.mengeG !== undefined) gleich.mengeG += p.mengeG!;
  }
  return ergebnis;
}

/**
 * Neu Gekauftes dazulegen; das Vorhandene behält sein Datum.
 * Abgelaufenes ohne Mengenangabe gilt als ersetzt, sonst bliebe es für immer stehen.
 */
export function neuDazu(liste: Packung[], neu: Packung, richtwertTage: number): Packung[] {
  const bleibt = liste.filter((p) => p.mengeG !== undefined || tageBis(haeltBis(p, richtwertTage), neu.hinzugefuegtAm) >= 0);
  return ordnePackungen([...bleibt, neu], richtwertTage);
}

/** Summe aller Packungen; undefined, sobald eine Menge unbekannt ist. */
export function gesamtMenge(liste: Packung[]): number | undefined {
  return liste.some((p) => p.mengeG === undefined) ? undefined : liste.reduce((s, p) => s + (p.mengeG ?? 0), 0);
}

/**
 * Verbrauch abziehen, zuerst von der Packung, die am ehesten abläuft.
 * Bei unbekannter Menge endet die Rechnung dort; mit `aufgebraucht` wird diese Packung entfernt.
 */
export function verbrauche(liste: Packung[], g: number, aufgebraucht = false): Packung[] {
  if (aufgebraucht && gesamtMenge(liste) !== undefined) return [];
  let offen = g;
  let fertig = false;
  return liste.flatMap((p) => {
    if (fertig || (offen <= 0 && !aufgebraucht)) return [p];
    if (p.mengeG === undefined) {
      fertig = true;
      return aufgebraucht ? [] : [p];
    }
    const nimmt = Math.min(offen, p.mengeG);
    offen -= nimmt;
    const rest = p.mengeG - nimmt;
    return rest <= 0.5 ? [] : [{ ...p, mengeG: Math.round(rest) }];
  });
}

/** Gesamtmenge von Hand ändern: weniger geht vom Ältesten ab, mehr kommt zur neuesten Packung. */
export function setzeGesamt(liste: Packung[], neuG: number | undefined): Packung[] {
  const neueste = liste.at(-1);
  if (!neueste) return [];
  const gueltig = neuG !== undefined && neuG > 0 ? Math.round(neuG) : undefined;
  const alt = gesamtMenge(liste);
  if (gueltig === undefined || alt === undefined) {
    const { hinzugefuegtAm, haltbarBis } = neueste;
    return [packung({ hinzugefuegtAm, haltbarBis, mengeG: gueltig })];
  }
  if (gueltig < alt) return verbrauche(liste, alt - gueltig);
  return liste.map((p) => (p === neueste ? { ...p, mengeG: p.mengeG! + gueltig - alt } : p));
}
