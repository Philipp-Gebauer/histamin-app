import { describe, expect, it } from 'vitest';
import { leseGeteilt, teilLink } from '../src/domain/teilen';

describe('Teilen per Link', () => {
  it('baut einen Link ohne doppelte IDs und ersetzt einen alten Hash', () => {
    expect(teilLink('https://x.github.io/histamin-app/#/einkauf', 'einkauf', ['reis', 'karotte', 'reis'])).toBe(
      'https://x.github.io/histamin-app/#/teilen/einkauf/reis,karotte',
    );
  });

  it('liest nur bekannte Zutaten und gültige Arten', () => {
    const bekannt = (id: string) => ['reis', 'karotte'].includes(id);
    expect(leseGeteilt('vorrat', 'reis,unbekannt,,karotte', bekannt)).toEqual({ art: 'vorrat', ids: ['reis', 'karotte'] });
    expect(leseGeteilt('anderes', 'reis', bekannt)).toBeUndefined();
    expect(leseGeteilt('einkauf', undefined, bekannt)).toEqual({ art: 'einkauf', ids: [] });
  });
});
