import type { Rezept, Zutat } from '../src/domain/types';

export function zutat(teil: Partial<Zutat> & Pick<Zutat, 'id'>): Zutat {
  return {
    name: teil.id,
    synonyme: [],
    kategorie: 'Test',
    histamin: 0,
    warnmarken: [],
    fodmap: { ampel: 'gruen' },
    sicherheit: 'gut_belegt',
    quellen: ['reese2017'],
    ...teil,
  };
}

export function rezept(id: string, zutaten: Rezept['zutaten'], teil: Partial<Rezept> = {}): Rezept {
  return { id, titel: id, portionen: 2, minuten: 30, mahlzeit: 'mittag', zutaten, schritte: ['x'], tags: [], ...teil };
}
