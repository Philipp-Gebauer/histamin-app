import { useSyncExternalStore } from 'react';

function abonniere(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

/** Hash-Routing (#/rezept/abc): funktioniert offline und auf GitHub Pages ohne Server-Konfiguration. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(abonniere, () => window.location.hash);
  const pfad = decodeURIComponent(hash.replace(/^#\/?/, ''));
  return pfad ? pfad.split('/') : [];
}

export function href(...teile: string[]): string {
  return '#/' + teile.map(encodeURIComponent).join('/');
}

export function navigiere(...teile: string[]): void {
  window.location.hash = href(...teile);
}

export function zurueck(fallback: string[]): void {
  if (window.history.length > 1) window.history.back();
  else navigiere(...fallback);
}
