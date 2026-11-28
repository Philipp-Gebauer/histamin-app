import { describe, expect, it } from 'vitest';
import { geraetKurz, rueckmeldungsText } from '../src/app/rueckmeldung';

describe('Feedback zur App', () => {
  it('erkennt das Gerät grob', () => {
    expect(geraetKurz('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36')).toBe('Android 15');
    expect(geraetKurz('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15')).toBe('iPhone iOS 18');
    expect(geraetKurz('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows');
    expect(geraetKurz('irgendwas')).toBe('unbekannt');
  });

  it('baut einen lesbaren Text mit Kontext', () => {
    const t = rueckmeldungsText({
      art: 'Fehler',
      bereich: 'Vorrat',
      text: '  Häkchen geht nicht  ',
      stand: '2026-11-28 10:00',
      geraet: 'Android 15',
      installiert: true,
    });
    expect(t).toBe(
      'An Philipp: Histamin-App – Feedback (Fehler)\nBereich: Vorrat\n\nHäkchen geht nicht\n\n— App-Stand 2026-11-28 10:00 · Android 15 · installiert',
    );
  });
});
