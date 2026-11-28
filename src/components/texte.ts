import type { HistaminStufe, Vertraeglichkeit, Warnmarke } from '../domain/types';

export const STUFEN_TEXT: Record<HistaminStufe, string> = {
  0: 'gut verträglich',
  1: 'meist ok',
  2: 'oft unverträglich',
  3: 'meiden',
};

export const WARNMARKEN_TEXT: Record<Warnmarke, string> = {
  H: 'histaminreich oder schnell verderblich',
  L: 'Liberator: kann körpereigenes Histamin freisetzen',
  A: 'enthält andere biogene Amine',
  B: 'hemmt den Histaminabbau (DAO)',
};

export const VERTRAEGLICHKEIT_TEXT: Record<Vertraeglichkeit, string> = {
  gut: 'gut vertragen',
  mittel: 'leichte Beschwerden',
  schlecht: 'Beschwerden',
};

export function datumKurz(ms: number): string {
  return new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
}
