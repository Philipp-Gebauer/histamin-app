import { zutatName } from '../data';
import { teilLink, type TeilArt } from '../domain/teilen';
import { zeigeMeldung } from './meldung';

/** Teilen-Link erzeugen und über das Teilen-Menü (oder die Zwischenablage) verschicken. */
export async function teileListe(art: TeilArt, ids: string[]): Promise<void> {
  const link = teilLink(window.location.href, art, ids);
  const titel = art === 'einkauf' ? 'Einkaufsliste' : 'Vorrat';
  const text = `${titel} aus der Histamin-App:\n${ids.map((id) => `• ${zutatName(id)}`).join('\n')}\n\nIn die App übernehmen:`;
  if (navigator.share) {
    try {
      await navigator.share({ text, url: link });
    } catch {
      /* abgebrochen */
    }
  } else {
    await navigator.clipboard.writeText(`${text}\n${link}`);
    zeigeMeldung('Link kopiert – jetzt in eine Nachricht einfügen');
  }
}

/** Text über das Teilen-Menü, sonst in die Zwischenablage. */
export async function teileText(text: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // abgebrochen
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    zeigeMeldung('Text kopiert');
  } catch {
    zeigeMeldung('Teilen ist auf diesem Gerät nicht möglich');
  }
}
