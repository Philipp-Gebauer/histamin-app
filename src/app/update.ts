import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { istStand, type Stand } from '../domain/neuigkeiten';

/**
 * Updates laden im Hintergrund und gelten beim nächsten Start der App.
 * Kein automatisches Neuladen mitten in der Benutzung (das hat Eingaben verschluckt).
 * Wer will, kann über den Hinweis sofort aktualisieren.
 */
export interface Update {
  /** Beschreibung der neuen Version; fehlt, wenn sie nicht geladen werden konnte. */
  stand?: Stand;
}

let update: Update | null = null;
const hoerer = new Set<() => void>();

function setze(u: Update) {
  update = u;
  hoerer.forEach((h) => h());
}

/** Die Abfrage mit ?t= geht am Offline-Speicher der alten Version vorbei direkt ins Netz. */
async function ladeStand(): Promise<Stand | undefined> {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}neuigkeiten.json?t=${Date.now()}`, { cache: 'no-store' });
    const x: unknown = r.ok ? await r.json() : undefined;
    return istStand(x) ? x : undefined;
  } catch {
    return undefined;
  }
}

const aktualisieren = registerSW({
  immediate: true,
  onNeedRefresh() {
    setze({});
    void ladeStand().then((stand) => stand && setze({ stand }));
  },
});

export function jetztAktualisieren(): void {
  void aktualisieren(true);
  // Beim allerersten Besuch lädt die Bibliothek nicht selbst neu; sonst ist die Seite vorher schon weg
  setTimeout(() => window.location.reload(), 2000);
}

export function useUpdate(): Update | null {
  return useSyncExternalStore(
    (cb) => {
      hoerer.add(cb);
      return () => hoerer.delete(cb);
    },
    () => update,
  );
}
