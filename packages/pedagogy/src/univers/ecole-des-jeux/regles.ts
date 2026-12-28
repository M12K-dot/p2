/** Les noms de règles et les calculs sans secret : la seule partie des modes que le navigateur charge. */
export const GESTES = ["tenir", "relancer", "retirer"] as const;
export type Geste = (typeof GESTES)[number];
/** `f` : famille (matière), `v` : valeur de 1 à 9. */
export type CarteMain = { f: number; v: number };
export const FIGURES = ["haute", "paire", "double", "suite", "brelan", "famille", "pleine", "carre"] as const;
export type Figure = (typeof FIGURES)[number];
export const POINTS: Readonly<Record<Figure, number>> = { haute: 6, paire: 16, double: 26, suite: 32, brelan: 36, famille: 42, pleine: 54, carre: 64 };
/** La meilleure figure de deux à cinq cartes. Suite et famille demandent quatre cartes. */
export function figure(cards: readonly CarteMain[]): Figure {
  const many = (k: "f" | "v") => { const m = new Map<number, number>(); for (const c of cards) m.set(c[k], (m.get(c[k]) ?? 0) + 1); return [...m.values()].sort((a, b) => b - a); };
  const v = many("v"), vals = [...new Set(cards.map((c) => c.v))].sort((a, b) => a - b); let run = 1, best = 1;
  for (let i = 1; i < vals.length; i++) { run = vals[i] === vals[i - 1]! + 1 ? run + 1 : 1; best = Math.max(best, run); }
  return v[0]! >= 4 ? "carre" : v[0] === 3 && (v[1] ?? 0) >= 2 ? "pleine" : many("f")[0]! >= 4 ? "famille" : v[0] === 3 ? "brelan" : best >= 4 ? "suite" : v[0] === 2 && v[1] === 2 ? "double" : v[0] === 2 ? "paire" : "haute";
}
export const force = (own: readonly CarteMain[], common: readonly CarteMain[]) => POINTS[figure([...own, ...common])] + own.reduce((n, c) => n + c.v, 0);
export const CONTRATS = [{ capital: 20, delai: 2 }, { capital: 40, delai: 3 }, { capital: 60, delai: 4 }] as const;
export const DETTE_ACTES = ["projet", "mission", "renegocier"] as const;
export const LOIS = ["double", "audace", "treve", "solidaire", "etude"] as const;
export type Loi = (typeof LOIS)[number];
export const BASTIONS = ["cour", "bibliotheque", "tribune", "observatoire", "palais"] as const;
export type Bastion = (typeof BASTIONS)[number];
export const BANNIERES = 3;
export const TABLE_MENSONGES = 5;
/** discipline : matière imposée ; exigence : plus dur ; filet : rater coûte ; indice : sans indice ; inverse : le moindre effort gagne ; penurie : l'énergie coûte double et se regagne ; handicap : aide les derniers ; sablier : répondre vite. */
export const CONTRAINTES = ["discipline", "exigence", "filet", "indice", "inverse", "penurie", "handicap", "sablier"] as const;
export type Contrainte = (typeof CONTRAINTES)[number];
/** indice : les indices ne coûtent rien ; matiere : choisir sa matière ; chance : épreuve plus facile d'un cran ; double : points doublés ; brouillage : épreuve plus dure pour le premier ; temps : prime de rapidité assurée ; regle : une réussite est payée un niveau au-dessus. */
export const LOTS = ["indice", "matiere", "chance", "double", "brouillage", "temps", "regle"] as const;
export type Lot = (typeof LOTS)[number];
/** avance : points en plus d'une réussite ; facile : épreuve d'un niveau plus bas ; dur : plus haut mais plus payée ; filet : si le camp réussit, il touche au moins cette part des points ; indice : indices gratuits ; temps : prime si la réponse est rapide. */
export const AVANTAGES = ["avance", "facile", "dur", "filet", "indice", "temps"] as const;
export type Avantage = (typeof AVANTAGES)[number];
export const OBJECTIFS = ["fidele", "diplomate", "traitre", "solitaire"] as const;
export type Objectif = (typeof OBJECTIFS)[number];
export const PARTAGES = ["egal", "merite", "fideles"] as const;
export type Partage = (typeof PARTAGES)[number];
export const CADRANS = 4, CRANS = 4;
/** Les crans encore possibles d'un cadran, d'après des indices. */
export const possibles = (list: readonly { f: number; o: number }[], f: number) => Array.from({ length: CRANS }, (_, o) => o).filter((o) => !list.some((x) => x.f === f && x.o === o));
export const DOUBLE_GESTES = ["engager", "moitie", "garder", "arreter"] as const;
export const JEUX = ["voile", "compas", "balance", "loupe", "couronne"] as const;
export type Jeu = (typeof JEUX)[number];
export const POSTURES = ["assaut", "feinte", "garde"] as const;
/** L'assaut perce la feinte, la feinte tourne la garde, la garde arrête l'assaut. */
export const domine = (a: number, b: number) => (a + 1) % 3 === b;
export const PHASES = ["qualification", "individuelle", "cachee", "encheres", "alliance", "bluff1", "bluff2", "savoir", "demi1", "demi2", "finale1", "finale2"] as const;
export type ReinePhase = (typeof PHASES)[number];
export const PRIX = ["avance", "chance", "lecture"] as const;

/** La vitrine : douze insignes gravés, à prix fixe et connu. On voit ce qu'on prend ; rien n'est tiré au sort. */
export const INSIGNES = ["plume", "compas", "sablier", "clef", "chouette", "panthere", "calebasse", "balance", "lanterne", "tambour", "baobab", "couronne"] as const;
export type Insigne = (typeof INSIGNES)[number];
export const PRIX_INSIGNES: Readonly<Record<Insigne, number>> = { plume: 40, compas: 40, sablier: 60, clef: 60, lanterne: 80, calebasse: 80, chouette: 120, balance: 120, tambour: 160, panthere: 200, baobab: 260, couronne: 400 };
