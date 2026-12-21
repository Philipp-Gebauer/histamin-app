import { exportiere, speichereProfil } from '../db/dexie';

/** Speichert oder teilt alle Daten als Datei. false = abgebrochen. */
export async function sichereDaten(): Promise<boolean> {
  const blob = new Blob([JSON.stringify(await exportiere(), null, 2)], { type: 'application/json' });
  const name = `histamin-app-export-${new Date().toISOString().slice(0, 10)}.json`;
  if (!(await gebeDateiWeiter(blob, name))) return false;
  await speichereProfil({ gesichertAm: Date.now() });
  return true;
}

async function gebeDateiWeiter(blob: Blob, name: string): Promise<boolean> {
  // Handy: Teilen-Menü (Dateien, WhatsApp, Mail). Auf dem iPhone geht das Herunterladen in der installierten App oft nicht.
  const datei = new File([blob], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) {
    try {
      await navigator.share({ files: [datei] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false; // abgebrochen
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
