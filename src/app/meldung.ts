import { useSyncExternalStore } from 'react';

/** Kurze Bestätigung unten am Bildschirm („Zucchini zum Vorrat hinzugefügt“). */
let text = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const hoerer = new Set<() => void>();
const melde = () => hoerer.forEach((h) => h());

export function zeigeMeldung(neu: string): void {
  text = neu;
  melde();
  clearTimeout(timer);
  timer = setTimeout(() => {
    text = '';
    melde();
  }, 2200);
}

export function useMeldung(): string {
  return useSyncExternalStore(
    (cb) => {
      hoerer.add(cb);
      return () => hoerer.delete(cb);
    },
    () => text,
  );
}
