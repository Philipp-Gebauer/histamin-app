/**
 * Motiv eines Rezepts: die Frucht oder Zutat, die es am besten zeigt (Bild und Farben je Motiv in src/motive.css,
 * genutzt vom Design „Fruit“). Wird berechnet statt gespeichert, gilt also auch für eigene und importierte Rezepte.
 */
import type { Rezept } from './types';

interface Motiv {
  id: string;
  zutaten: string[];
  /** So steht es im Titel. Zählt nur, wenn die Zutat auch wirklich im Rezept ist („ohne Tomate“). */
  titel: RegExp;
}

/** Obst und Gemüse: farbenfroh, deshalb bevorzugt. */
const BUNT: Motiv[] = [
  { id: 'karotte', zutaten: ['karotte'], titel: /karotte|möhre/ },
  { id: 'kuerbis', zutaten: ['hokkaido', 'butternut'], titel: /kürbis|butternut/ },
  { id: 'suesskartoffel', zutaten: ['suesskartoffel'], titel: /süßkartoffel/ },
  { id: 'kartoffel', zutaten: ['kartoffel'], titel: /kartoffel|gnocchi|rösti/ },
  { id: 'gurke', zutaten: ['zucchini', 'gurke', 'essiggurke'], titel: /zucchini|gurke/ },
  { id: 'brokkoli', zutaten: ['brokkoli'], titel: /brokkoli/ },
  { id: 'blumenkohl', zutaten: ['blumenkohl'], titel: /blumenkohl/ },
  {
    id: 'blatt',
    zutaten: ['spinat', 'mangold', 'rucola', 'feldsalat', 'kopfsalat', 'romanasalat', 'eisbergsalat', 'pak-choi', 'chinakohl', 'gruenkohl', 'rosenkohl', 'spitzkohl', 'weisskohl', 'wirsing', 'staengelkohl', 'chicoree'],
    titel: /spinat|mangold|rucola|salat|grünkohl|rosenkohl|spitzkohl|weißkohl|wirsing|pak.?choi/,
  },
  { id: 'rote-bete', zutaten: ['rote-bete', 'rotkohl', 'radieschen'], titel: /rote[rn]? bete|rotkohl|radieschen/ },
  { id: 'mais', zutaten: ['mais', 'polenta'], titel: /mais|polenta/ },
  { id: 'paprika', zutaten: ['paprika-rot', 'paprika-gruen'], titel: /paprika/ },
  { id: 'tomate', zutaten: ['tomate', 'passata', 'tomate-getrocknet'], titel: /tomate/ },
  { id: 'avocado', zutaten: ['avocado'], titel: /avocado|guacamole/ },
  { id: 'pilz', zutaten: ['champignon', 'austernpilz', 'kraeuterseitling', 'steinpilze-getrocknet'], titel: /pilz|champignon/ },
  { id: 'schote', zutaten: ['gruene-bohnen', 'edamame', 'erbsen'], titel: /grüne[nr]? bohnen|edamame|erbsen(?!-)/ },
  { id: 'spargel', zutaten: ['spargel'], titel: /spargel/ },
  { id: 'apfel', zutaten: ['apfel', 'apfelmus', 'apfelsaft'], titel: /apfel|äpfel/ },
  { id: 'birne', zutaten: ['birne'], titel: /birne/ },
  { id: 'heidelbeere', zutaten: ['heidelbeere', 'brombeere'], titel: /heidelbeer|blaubeer|brombeer/ },
  { id: 'erdbeere', zutaten: ['erdbeere', 'himbeere'], titel: /erdbeer|himbeer/ },
  { id: 'kirsche', zutaten: ['kirsche', 'sauerkirsche', 'johannisbeere'], titel: /kirsch|johannisbeer/ },
  { id: 'aprikose', zutaten: ['aprikose', 'pfirsich', 'nektarine', 'kaki'], titel: /aprikose|pfirsich|nektarine|kaki/ },
  { id: 'mango', zutaten: ['mango', 'papaya'], titel: /mango|papaya/ },
  { id: 'melone', zutaten: ['honigmelone'], titel: /melone/ },
  { id: 'wassermelone', zutaten: ['wassermelone'], titel: /wassermelone/ },
  { id: 'banane', zutaten: ['banane'], titel: /banane/ },
  { id: 'orange', zutaten: ['orange', 'mandarine', 'grapefruit', 'orangensaft'], titel: /orange|mandarine/ },
  { id: 'zitrone', zutaten: ['zitrone', 'limette'], titel: /zitrone|limette/ },
];

/** Alles andere, was einem Rezept den Namen geben kann. */
const REST: Motiv[] = [
  { id: 'huhn', zutaten: ['haehnchenbrust', 'haehnchenschenkel', 'putenbrust', 'entenbrust', 'gefluegelhack', 'gefluegelaufschnitt'], titel: /hähnchen|huhn|hühner|chicken|pute|ente/ },
  { id: 'fleisch', zutaten: ['rindfleisch', 'rinderhack', 'schweinefleisch', 'kalbfleisch', 'lamm', 'wild', 'kasseler', 'bratwurst', 'bruehwurst'], titel: /rind|schwein|kalb|lamm|filet|bolognese/ },
  { id: 'fisch', zutaten: ['lachs', 'weissfisch', 'forelle', 'karpfen', 'fischstaebchen', 'garnelen'], titel: /lachs|fisch|forelle|karpfen|garnele/ },
  { id: 'ei', zutaten: ['ei'], titel: /\beier|rührei|spiegelei|omelett/ },
  { id: 'schoko', zutaten: ['schokolade', 'kakao'], titel: /schoko|kakao|brownie/ },
  { id: 'kokos', zutaten: ['kokosmilch', 'kokosraspeln', 'kokosmehl'], titel: /kokos/ },
  { id: 'nuss', zutaten: ['mandel', 'cashew', 'pistazie', 'walnuss', 'haselnuss', 'pekannuss', 'maronen', 'erdnussmus'], titel: /mandel|cashew|pistazie|nuss|nüsse|maronen/ },
  { id: 'tofu', zutaten: ['tofu', 'seidentofu', 'tempeh'], titel: /tofu|tempeh/ },
  { id: 'huelse', zutaten: ['kichererbsen', 'linsen', 'linsen-rot', 'kidneybohnen', 'weisse-bohnen', 'schwarze-bohnen', 'baked-beans'], titel: /kichererbse|linsen|bohnen|hummus|falafel/ },
  { id: 'nudel', zutaten: ['nudeln', 'nudeln-glutenfrei', 'nudeln-vollkorn', 'nudeln-huelsenfrucht', 'reisnudeln', 'eiernudeln', 'glasnudeln', 'ramen-nudeln', 'udon-nudeln'], titel: /nudel|pasta|spaghetti|tortellini|lasagne|ramen/ },
  { id: 'reis', zutaten: ['reis', 'naturreis', 'milchreis', 'quinoa', 'hirse', 'couscous', 'bulgur'], titel: /reis|risotto|quinoa|hirse|couscous/ },
  { id: 'kaese', zutaten: ['mozzarella', 'ricotta', 'butterkaese', 'emmentaler', 'feta', 'parmesan', 'camembert', 'raclettekaese', 'burrata', 'veganer-kaese'], titel: /käse|mozzarella|ricotta|feta|raclette/ },
  { id: 'zwiebel', zutaten: ['zwiebel', 'knoblauch', 'lauch'], titel: /zwiebel|knoblauch|lauch/ },
  { id: 'getreide', zutaten: ['haferflocken', 'hirseflocken', 'weizenmehl', 'dinkelmehl', 'griess', 'weissbrot', 'roggenbrot', 'dinkel-sauerteigbrot', 'laugengebaeck', 'tortilla-weizen', 'blaetterteig'], titel: /hafer|porridge|brot|brötchen|kekse|kuchen|granola/ },
  { id: 'milch', zutaten: ['milch', 'milch-laktosefrei', 'joghurt', 'joghurt-laktosefrei', 'joghurt-griechisch', 'skyr', 'quark', 'sahne', 'sojajoghurt'], titel: /milch|joghurt|skyr|quark|pudding/ },
];

const OHNE_GEWICHT = new Set(['wasser', 'gemuesebruehe', 'fleischbruehe']);
/** Ab diesem Anteil am Gewicht prägt Obst oder Gemüse das Gericht, auch wenn es nicht im Titel steht. */
const MIN_ANTEIL = 0.12;

/** Passt nichts, steht ein Kräuterzweig für das Rezept. */
export const MOTIV_SONST = 'kraeuter';
export const MOTIV_IDS = [...BUNT, ...REST].map((m) => m.id).concat(MOTIV_SONST);

export function motivFuer(r: Pick<Rezept, 'titel' | 'zutaten'>): string {
  const titel = r.titel.toLowerCase();
  const menge = new Map(r.zutaten.filter((z) => !z.optional).map((z) => [z.id, OHNE_GEWICHT.has(z.id) ? 0 : z.mengeG]));
  const gesamt = [...menge.values()].reduce((s, g) => s + g, 0);

  const drin = new Set(r.zutaten.map((z) => z.id));
  /** Was im Titel zuerst genannt wird und wirklich drin ist (auch als optionale Zutat). */
  const ausTitel = (liste: Motiv[]) =>
    liste
      .filter((m) => m.zutaten.some((id) => drin.has(id)))
      .map((m) => ({ id: m.id, stelle: titel.search(m.titel) }))
      .filter((m) => m.stelle >= 0)
      .sort((a, b) => a.stelle - b.stelle)[0]?.id;
  /** Wovon am meisten drin ist. */
  const ausMenge = (liste: Motiv[], min: number) =>
    liste
      .map((m) => ({ id: m.id, g: m.zutaten.reduce((s, id) => s + (menge.get(id) ?? 0), 0) }))
      .filter((m) => m.g > 0 && m.g >= min)
      .sort((a, b) => b.g - a.g)[0]?.id;

  return ausTitel(BUNT) ?? ausMenge(BUNT, gesamt * MIN_ANTEIL) ?? ausTitel(REST) ?? ausMenge(REST, 0) ?? MOTIV_SONST;
}
