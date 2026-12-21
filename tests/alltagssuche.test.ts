import { describe, expect, it } from 'vitest';
import { sucheRezepte } from '../src/app/rezeptsuche';
import { gerichteSuche, NINA_REZEPTE, REZEPTE, zutatById, ZUTATEN, zutatenSuche } from '../src/data';
import begriffeJson from '../src/data/suchbegriffe.json';
import { erkenneZutat } from '../src/domain/search';

const ids = (q: string, max = 5) => zutatenSuche.suche(q, max).flatMap((t) => (t.art === 'zutat' ? [t.zutat.id] : []));
const begriffe = begriffeJson.begriffe as Record<string, string[]>;
const gruppen = begriffeJson.gruppen as Record<string, string[]>;

describe('Suchbegriffe', () => {
  it('verweisen nur auf vorhandene Zutaten und sind eindeutig', () => {
    const gesehen = new Map<string, string>();
    for (const z of ZUTATEN) for (const n of [z.name, ...z.synonyme]) gesehen.set(n.toLowerCase(), z.id);
    for (const [id, liste] of Object.entries(begriffe)) {
      expect(zutatById.has(id), id).toBe(true);
      for (const b of liste) {
        expect(gesehen.get(b.toLowerCase()), `${b} (${id})`).toBeUndefined();
        gesehen.set(b.toLowerCase(), id);
      }
    }
    for (const [name, liste] of Object.entries(gruppen)) for (const id of liste) expect(zutatById.has(id), `${name} → ${id}`).toBe(true);
  });

  it('jeder Name, jedes Synonym und jeder Alltagsbegriff findet seine Zutat weit oben', () => {
    const verfehlt = ZUTATEN.flatMap((z) =>
      [z.name, ...z.synonyme, ...(begriffe[z.id] ?? [])].filter((n) => !ids(n, 12).includes(z.id)).map((n) => `${n} → ${z.id}`),
    );
    expect(verfehlt).toEqual([]);
  }, 60_000);

  it('jeder Oberbegriff findet alle seine Zutaten', () => {
    for (const [name, liste] of Object.entries(gruppen)) expect(ids(name, 40), name).toEqual(expect.arrayContaining(liste));
  });
});

describe('Suche, wie man spricht', () => {
  it.each([
    ['Ei', 'ei'], ['Eier', 'ei'], ['Hühnereier', 'ei'], ['frische Bio-Eier', 'ei'], ['eier', 'ei'],
    ['Huhn', 'haehnchenbrust'], ['Hühnchen', 'haehnchenbrust'], ['Hänchen', 'haehnchenbrust'], ['Hähnchenbrustfilet', 'haehnchenbrust'],
    ['Äpfel', 'apfel'], ['Birnen', 'birne'], ['Bananen', 'banane'], ['Möhren', 'karotte'], ['Zwiebeln', 'zwiebel'], ['Gurken', 'gurke'],
    ['Milch', 'milch'], ['Weidemilch', 'milch'], ['Gouda', 'butterkaese'], ['Nudel', 'nudeln'], ['Spagetti', 'nudeln'],
    ['Brokoli', 'brokkoli'], ['Zuchini', 'zucchini'], ['Jogurt', 'joghurt'], ['Mozarella', 'mozzarella'], ['Tomatensauce', 'passata'],
    ['Pommes', 'kartoffel'], ['Creme fraiche', 'creme-fraiche'], ['Mehl', 'weizenmehl'], ['Öl', 'rapsoel'], ['Kräuter', 'petersilie'],
    ['Reis', 'reis'], ['Steak', 'rindfleisch'], ['Hack', 'rinderhack'], ['Cocktailtomaten', 'tomate'], ['Mais aus der Dose', 'mais'],
  ])('%s → %s steht ganz oben', (eingabe, id) => expect(ids(eingabe)[0]).toBe(id));

  it('findet Teile von Namen und liefert bei Unsinn nichts', () => {
    expect(ids('Brust', 10)).toEqual(expect.arrayContaining(['haehnchenbrust', 'putenbrust', 'entenbrust']));
    expect(ids('xyzq')).toEqual([]);
  });

  it('erkennt Produkte vom Etikett', () => {
    expect(erkenneZutat(zutatenSuche, 'JA! Eier Bodenhaltung 10er')?.id).toBe('ei');
    expect(erkenneZutat(zutatenSuche, 'Schlagrahm')?.id).toBe('sahne');
  });

  it('findet Restaurantgerichte über Alltagsbegriffe', () => {
    expect(gerichteSuche('Eier').map((g) => g.id)).toContain('spaghetti-carbonara');
  });
});

describe('Rezeptsuche', () => {
  const alle = [...REZEPTE, ...NINA_REZEPTE];
  const hat = (q: string) => sucheRezepte(alle, q);
  it('„Ei“ findet Rezepte mit Ei, nicht jeden Reis', () => {
    const treffer = hat('Eier');
    expect(treffer.length).toBeGreaterThan(10);
    expect(hat('Ei').some((r) => r.id === 'reis-haehnchen-karotten')).toBe(false);
  });
  it('versteht mehrere Wörter, andere Namen und Tippfehler', () => {
    const reisHuhn = hat('Reis Huhn');
    expect(reisHuhn.length).toBeGreaterThan(3);
    for (const r of reisHuhn) expect(r.zutaten.some((z) => /reis/.test(z.id)) || /reis/i.test(r.titel), r.id).toBe(true);
    expect(hat('Möhren').length).toBeGreaterThan(3);
    expect(hat('Porrige').length).toBeGreaterThan(0);
    expect(hat('vegan').length).toBeGreaterThan(10);
    expect(hat('')).toHaveLength(alle.length);
  });
});
