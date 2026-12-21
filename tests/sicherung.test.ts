import { describe, expect, it } from 'vitest';
import { sicherungFaellig, vorTagen } from '../src/domain/sicherung';

const TAG = 86400000;
const jetzt = new Date('2026-12-21T12:00').getTime();

describe('sicherungFaellig', () => {
  it('erinnert nicht, solange es nichts zu verlieren gibt oder alles neu ist', () => {
    expect(sicherungFaellig({}, jetzt)).toBe(false);
    expect(sicherungFaellig({ ersterEintrag: jetzt - 3 * TAG }, jetzt)).toBe(false);
  });
  it('erinnert nach einer Woche ohne Sicherung und danach monatlich', () => {
    expect(sicherungFaellig({ ersterEintrag: jetzt - 8 * TAG }, jetzt)).toBe(true);
    expect(sicherungFaellig({ ersterEintrag: jetzt - 90 * TAG, gesichertAm: jetzt - 29 * TAG }, jetzt)).toBe(false);
    expect(sicherungFaellig({ ersterEintrag: jetzt - 90 * TAG, gesichertAm: jetzt - 30 * TAG }, jetzt)).toBe(true);
  });
  it('gibt nach „Später“ Ruhe', () => {
    expect(sicherungFaellig({ ersterEintrag: jetzt - 90 * TAG, spaeterBis: jetzt + TAG }, jetzt)).toBe(false);
  });
  it('zählt Kalendertage', () => {
    expect(vorTagen(new Date('2026-12-20T23:00').getTime(), jetzt)).toBe('gestern');
    expect(vorTagen(jetzt, jetzt)).toBe('heute');
    expect(vorTagen(jetzt - 12 * TAG, jetzt)).toBe('vor 12 Tagen');
  });
});
