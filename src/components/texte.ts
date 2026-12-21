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
  F: 'enthält Fructose (Fruchtzucker), auch als Teil von Haushaltszucker',
  S: 'enthält Sorbit oder Mannit, die die Aufnahme von Fructose zusätzlich stören können',
  M: 'enthält Lactose (Milchzucker)',
  G: 'enthält Gluten oder Spuren davon – auf „glutenfrei“ achten',
  K: 'enthält Fruktane oder Galactane: kann zusätzlich blähen',
};

export const VERTRAEGLICHKEIT_TEXT: Record<Vertraeglichkeit, string> = {
  gut: 'gut vertragen',
  mittel: 'leichte Beschwerden',
  schlecht: 'Beschwerden',
};

export function datumKurz(ms: number): string {
  return new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export const FRISCHE_FARBE: Record<'ok' | 'bald' | 'heute' | 'abgelaufen', string> = {
  ok: 'text-stone-500',
  bald: 'frische-bald',
  heute: 'frische-heute font-medium',
  abgelaufen: 'frische-abgelaufen font-medium',
};

/** „24.12.“, bei mehr als einem halben Jahr Abstand mit Jahr */
export function tagMonat(ms: number): string {
  const d = new Date(ms);
  const weitWeg = Math.abs(ms - Date.now()) > 180 * 86400000;
  return `${d.getDate()}.${d.getMonth() + 1}.${weitWeg ? d.getFullYear() : ''}`;
}
