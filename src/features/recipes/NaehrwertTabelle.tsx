import { Abschnitt } from '../../components/ui';
import { NAEHRWERTE, zutatName } from '../../data';
import { gramm, naehrwerteProPortion, ungefaehreZutaten } from '../../domain/naehrwerte';
import type { Rezept } from '../../domain/types';

export function NaehrwertTabelle({ rezept }: { rezept: Rezept }) {
  const n = naehrwerteProPortion(rezept, NAEHRWERTE);
  const ungefaehr = ungefaehreZutaten(rezept, NAEHRWERTE);
  const haupt = [
    ['Kalorien', `${Math.round(n.kcal)} kcal`],
    ['Eiweiß', gramm(n.eiweiss)],
    ['Kohlenhydrate', gramm(n.kh)],
    ['Fett', gramm(n.fett)],
  ];
  const weitere = [
    ['Zucker', gramm(n.zucker)],
    ['Gesättigte Fettsäuren', gramm(n.gesaettigt)],
    ['Ballaststoffe', gramm(n.ballast)],
    ['Salz', gramm(n.salz)],
  ];
  return (
    <Abschnitt titel="Nährwerte pro Portion">
      <div className="rounded-xl border border-stone-200 bg-flaeche p-3">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {haupt.map(([name, wert]) => (
            <div key={name}>
              <dt className="text-xs text-stone-500">{name}</dt>
              <dd className="font-semibold">{wert}</dd>
            </div>
          ))}
        </dl>
        <dl className="mt-3 space-y-1 border-t border-stone-100 pt-2 text-sm">
          {weitere.map(([name, wert]) => (
            <div key={name} className="flex justify-between gap-2">
              <dt className="text-stone-600">{name}</dt>
              <dd>{wert}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-1 text-xs text-stone-500">
        Berechnete Richtwerte ohne optionale Zutaten.
        {ungefaehr.length > 0 && ` Geschätzt nach einem ähnlichen Lebensmittel: ${ungefaehr.map(zutatName).join(', ')}.`} Daten:
        Bundeslebensmittelschlüssel 4.0, Max Rubner-Institut.
      </p>
    </Abschnitt>
  );
}
