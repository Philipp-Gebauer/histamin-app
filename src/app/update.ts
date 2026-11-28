import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Updates laden im Hintergrund und gelten beim nächsten Start der App.
 * Kein automatisches Neuladen mitten in der Benutzung (das hat Eingaben verschluckt).
 * Wer will, kann über den Hinweis sofort aktualisieren.
 */
let updateBereit = false;
const hoerer = new Set<() => void>();

const aktualisieren = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateBereit = true;
    hoerer.forEach((h) => h());
  },
});

export function jetztAktualisieren(): void {
  void aktualisieren(true);
}

export function useUpdateBereit(): boolean {
  return useSyncExternalStore(
    (cb) => {
      hoerer.add(cb);
      return () => hoerer.delete(cb);
    },
    () => updateBereit,
  );
}
