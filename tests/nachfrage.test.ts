import { describe, expect, it } from 'vitest';
import { offeneNachfragen, wannText } from '../src/domain/nachfrage';

const H = 3600000;
const jetzt = new Date('2026-12-21T20:00').getTime();
const koch = (id: number, rezeptId: string, vorH: number, nachgefragt?: boolean) => ({ id, rezeptId, am: jetzt - vorH * H, nachgefragt });

describe('offeneNachfragen', () => {
  it('fragt erst nach ein paar Stunden und nicht mehr nach Tagen', () => {
    expect(offeneNachfragen([koch(1, 'a', 1), koch(2, 'b', 5), koch(3, 'c', 100)], [], jetzt).map((n) => n.rezeptId)).toEqual(['b']);
  });
  it('fragt nicht noch einmal, wenn die Verträglichkeit schon da ist oder die Frage erledigt wurde', () => {
    const f = { id: 9, ziel: 'rezept' as const, zielId: 'a', datum: jetzt - 4 * H, vertraeglichkeit: 'gut' as const };
    expect(offeneNachfragen([koch(1, 'a', 5), koch(2, 'b', 5, true)], [f], jetzt)).toEqual([]);
  });
  it('ergänzt eine Bewertung, bei der nur der Geschmack eingetragen ist, und beachtet alte Bewertungen nicht', () => {
    const f = [
      { id: 9, ziel: 'rezept' as const, zielId: 'a', datum: jetzt - 5 * H, geschmack: 4 as const },
      { id: 8, ziel: 'rezept' as const, zielId: 'b', datum: jetzt - 200 * H, vertraeglichkeit: 'gut' as const },
    ];
    const n = offeneNachfragen([koch(1, 'a', 5), koch(2, 'b', 6)], f, jetzt);
    expect(n.map((x) => x.feedbackId)).toEqual([9, undefined]);
  });
  it('fragt bei mehrfach Gekochtem nur nach dem letzten Mal', () => {
    expect(offeneNachfragen([koch(1, 'a', 30), koch(2, 'a', 5)], [], jetzt).map((n) => n.gekochtId)).toEqual([2]);
    expect(offeneNachfragen([koch(1, 'a', 30), koch(2, 'a', 1)], [], jetzt)).toEqual([]);
  });
  it('nennt die Mahlzeit verständlich', () => {
    expect(wannText(new Date('2026-12-21T12:30').getTime(), jetzt)).toBe('heute Mittag');
    expect(wannText(new Date('2026-12-20T19:00').getTime(), jetzt)).toBe('gestern Abend');
    expect(wannText(new Date('2026-12-19T19:00').getTime(), jetzt)).toBe('am Samstag');
  });
});
