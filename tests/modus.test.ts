import { describe, expect, it } from 'vitest';
import { NINA_REZEPTE, REZEPTE, zutatById } from '../src/data';
import { berichtTexte } from '../src/domain/arztbericht';
import { passeAn, pruefeBegriff } from '../src/domain/hannah';
import { alleAus, KRITERIEN, NUR_HISTAMIN, PRESETS, schalteUm, waehleModus, wahlVon } from '../src/domain/modus';
import { passtZumProfil, type VorratKontext } from '../src/domain/pantry';
import { bewerteRezeptZutaten, bewerteZutaten, markenVon, rezeptAmpel, standardStufe } from '../src/domain/rating';
import { kartenTexte, restaurantkarte } from '../src/domain/restaurantkarte';
import type { Kriterien, Kriterium, Rezept } from '../src/domain/types';

const nur = (...an: Kriterium[]) => ({ ...PRESETS.nina, ...Object.fromEntries(an.map((x) => [x, true])) }) as Kriterien;
const z = (id: string) => zutatById.get(id)!;
const kontext = (k: Kriterien): VorratKontext => ({
  zutatById, vorrat: new Set(), grundvorrat: new Set(), ausnahmen: {}, abneigungen: new Set(), kriterien: k, fodmapAn: k.fodmap,
});
/** Alle 32 Kombinationen der fünf Schalter. */
const ALLE = Array.from({ length: 32 }, (_, n) => nur(...KRITERIEN.filter((_, i) => n & (1 << i)).map((k) => k.id)));

describe('Wahl speichern und lesen', () => {
  it('versteht ältere App-Stände', () => {
    expect(wahlVon({ ninaAn: true })).toEqual({ modus: 'nina', kriterien: PRESETS.nina });
    expect(wahlVon({ fodmapAn: true })).toEqual({ modus: 'noah', kriterien: PRESETS.noah });
    expect(wahlVon({ fodmapAn: false })).toEqual({ modus: 'eigen', kriterien: NUR_HISTAMIN });
    expect(wahlVon({ modus: 'noah', fodmapAn: false }).kriterien).toEqual(NUR_HISTAMIN);
    expect(wahlVon({ modus: 'hannah', fodmapAn: true }).kriterien).toEqual(PRESETS.hannah);
  });
  it('kommt mit einer unvollständigen eigenen Auswahl zurecht', () => {
    expect(wahlVon({ modus: 'eigen' }).kriterien).toEqual(PRESETS.nina);
    expect(wahlVon({ modus: 'eigen', kriterien: { lactose: true } }).kriterien).toEqual(nur('lactose'));
  });
  it('liest jede Kombination so zurück, wie sie gespeichert wurde', () => {
    for (const k of ALLE) expect(wahlVon(waehleModus('eigen', k)).kriterien).toEqual(k);
    for (const m of ['noah', 'hannah', 'nina'] as const) expect(wahlVon(waehleModus(m, NUR_HISTAMIN))).toEqual({ modus: m, kriterien: PRESETS[m] });
  });
  it('macht aus einem geänderten Preset eine eigene Auswahl', () => {
    expect(wahlVon(schalteUm('fodmap', PRESETS.hannah))).toEqual({ modus: 'eigen', kriterien: nur('fructose', 'lactose', 'gluten', 'fodmap') });
    expect(PRESETS.hannah.fodmap).toBe(false);
  });
  it('holt die letzte eigene Auswahl zurück', () => {
    expect(wahlVon(waehleModus('eigen', PRESETS.noah, nur('gluten'))).kriterien).toEqual(nur('gluten'));
    expect(wahlVon(waehleModus('eigen', PRESETS.noah)).kriterien).toEqual(PRESETS.noah);
  });
});

describe('Einzelne Schalter', () => {
  it('wirken unabhängig voneinander', () => {
    expect(standardStufe(z('milch'), nur('lactose'))).toBe(3);
    expect(standardStufe(z('milch'), nur('gluten'))).toBe(0);
    expect(standardStufe(z('nudeln'), nur('gluten'))).toBe(3);
    expect(standardStufe(z('nudeln'), nur('lactose'))).toBe(0);
    expect(standardStufe(z('parmesan'), nur('lactose'))).toBe(0);
    expect(standardStufe(z('parmesan'), nur('lactose', 'histamin'))).toBe(3);
    expect(markenVon(z('milch'), nur('gluten'))).toEqual([]);
    expect(pruefeBegriff('Weizenmehl', nur('lactose'))).toBeUndefined();
  });
  it('tauschen nur, was eingeschaltet ist', () => {
    const r: Rezept = { id: 'r', titel: 'R', portionen: 1, minuten: 5, mahlzeit: 'snack', schritte: ['x'], tags: [], zutaten: [{ id: 'milch', mengeG: 200 }, { id: 'weizenmehl', mengeG: 60 }, { id: 'zucker', mengeG: 40 }] };
    expect(passeAn(r, zutatById, {}, nur('lactose')).angepasst?.map((a) => a.von)).toEqual(['milch']);
    expect(passeAn(r, zutatById, {}, nur('gluten')).angepasst?.map((a) => a.von)).toEqual(['weizenmehl']);
    expect(passeAn(r, zutatById, {}, nur('fructose')).angepasst?.map((a) => a.von)).toEqual(['zucker']);
  });
  it('FODMAP allein filtert nach der Ampel und zeigt keine Histamin-Marken', () => {
    const k = nur('fodmap');
    for (const r of [...REZEPTE, ...NINA_REZEPTE]) {
      expect(passtZumProfil(r, kontext(k)), r.id).toBe(rezeptAmpel(r, zutatById) !== 'rot');
      expect(bewerteRezeptZutaten(r, zutatById, {}, k).stufe >= 2, r.id).toBe(rezeptAmpel(r, zutatById) === 'rot');
    }
    expect(bewerteZutaten([z('parmesan')], {}, k)).toMatchObject({ stufe: 0, warnmarken: [] });
  });
  it('jeder zusätzliche Schalter macht die Bewertung nie besser und die Auswahl nie größer', () => {
    const rezepte = REZEPTE.slice(0, 40);
    for (const k of ALLE.filter((x) => !alleAus(x) && !x.fodmap)) {
      for (const { id } of KRITERIEN.filter((x) => !k[x.id])) {
        const mehr = { ...k, [id]: true };
        for (const r of rezepte) {
          expect(bewerteRezeptZutaten(r, zutatById, {}, mehr).stufe).toBeGreaterThanOrEqual(bewerteRezeptZutaten(r, zutatById, {}, k).stufe);
          if (passtZumProfil(r, kontext(mehr))) expect(passtZumProfil(r, kontext(k)), r.id).toBe(true);
        }
      }
    }
  });
  it('ohne Schalter zählt nur Persönliches', () => {
    const k = kontext(PRESETS.nina);
    expect([...REZEPTE, ...NINA_REZEPTE].every((r) => passtZumProfil(r, k))).toBe(true);
    const r = REZEPTE[0];
    expect(passtZumProfil(r, { ...k, ausnahmen: { [r.zutaten[0].id]: 'vertraegt_nicht' } })).toBe(false);
  });
});

describe('Texte passend zur Auswahl', () => {
  const karte = (k: Kriterien) => restaurantkarte({ sprache: 'de', zutatById, englisch: {}, ausnahmen: {}, abneigungen: new Set(), fodmapAn: k.fodmap, ohne: [], kriterien: k });
  it('nennt auf der Restaurantkarte genau das Eingeschaltete', () => {
    expect(kartenTexte('de', nur('histamin', 'lactose')).einleitung).toContain('Histamin und Lactose (Milchzucker) schlecht');
    expect(kartenTexte('de', nur('gluten')).einleitung).toMatch(/^Ich esse glutenarm\. Das sind/);
    expect(kartenTexte('en', nur('fodmap')).einleitung).toMatch(/^I have an irritable bowel\./);
    expect(karte(nur('lactose')).gruppen.map((g) => g.id)).toEqual(['h-milch']);
    expect(karte(PRESETS.nina).gruppen).toEqual([]);
    for (const k of ALLE) expect(new Set(karte(k).gruppen.map((g) => g.id)).size).toBe(karte(k).gruppen.length);
  });
  it('betitelt den Arztbericht passend', () => {
    expect(berichtTexte(nur('histamin')).titel).toBe('Essens-Tagebuch zu Histamin');
    expect(berichtTexte(PRESETS.hannah).titel).toBe('Essens-Tagebuch zu Fructose, Lactose und Gluten');
  });
});
