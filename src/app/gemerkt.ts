import { useState } from 'react';

const speicher = new Map<string, unknown>();

/** Wie useState, der Wert übersteht aber das Öffnen einer anderen Seite (nicht den Neustart der App). */
export function useGemerkt<T>(schluessel: string, start: T): [T, (neu: T) => void] {
  const [wert, setWert] = useState<T>(() => (speicher.has(schluessel) ? (speicher.get(schluessel) as T) : start));
  return [
    wert,
    (neu) => {
      speicher.set(schluessel, neu);
      setWert(neu);
    },
  ];
}
