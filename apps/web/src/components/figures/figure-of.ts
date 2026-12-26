import type { FigureName } from "./figures";

/** Le sujet d'une leçon se lit dans son adresse. L'ordre compte : la première règle qui convient gagne. */
const MATH: [RegExp, FigureName][] = [
  [/boss/, "epreuve"], [/integra/, "integrale"], [/ln-exp|exp-log/, "exponentielle"], [/equa(tions?)?-diff/, "exponentielle"],
  [/limites?$|analyse/, "limite"], [/deriv|different/, "derivee"], [/complex/, "complexes"], [/suites|sequences|series/, "suite"],
  [/coniques/, "conique"], [/second-degre|trinome|quadrat|polynom|fonctions$|additional|further/, "parabole"], [/affines|algebra$/, "affine"],
  [/trigono/, "trigonometrie"], [/graphes/, "graphe"], [/vecteurs|vectors|produit-scalaire/, "vecteurs"], [/matri|lineaire/, "matrice"],
  [/espace|geometrie-atelier/, "solide"], [/geometrie$|professionnelles/, "thales"], [/geometry|shapes/, "triangle"], [/reperage|coordinates/, "repere"],
  [/probab|denombrement/, "probabilites"], [/statisti|donnees/, "statistiques"], [/sets/, "ensembles"], [/intervalles/, "intervalle"],
  [/equations/, "balance"], [/litteral/, "aire"], [/pourcentage/, "pourcentage"], [/proportion|ratio|problem/, "proportion"], [/finance|interets|gestion/, "argent"],
  [/puissances|indices/, "puissances"], [/fractions-decim/, "decimaux"], [/fraction/, "fraction"], [/decimaux/, "decimaux"], [/arithmeti|divisib|factors/, "facteurs"],
  [/mesures|measures/, "mesures"], [/relatifs|directed/, "droite"], [/mechanics/, "forces"], [/logic/, "limite"],
];
const PHYSICS: [RegExp, FigureName][] = [
  [/boss|revision/, "epreuve"], [/cro$|option-3|basic-electronics|instrumentation/, "oscilloscope"], [/radio|atom|nucle|lumiere-et-atome|moderne/, "atome"],
  [/capaci|regime-variable|rlc/, "condensateur"], [/electrostat|coulomb|champs/, "charges"], [/magnet|induction/, "aimant"],
  [/wiring|circuit|electri|emf|power-in-ac|appliances|installation/, "circuit"], [/dispersion|spectr/, "prisme"], [/reflection|trajet/, "miroir"], [/lens|lentil|refraction|optique/, "lentille"],
  [/ondes?|wave|sound|communication|string/, "onde"], [/harmonic|vibration|circular/, "pendule"], [/hooke|elastic/, "ressort"],
  [/calori|chaleur|heat|temperatur|thermo|expansion/, "thermometre"], [/press|density|liquids|gases/, "pression"], [/machine|equilibre/, "levier"],
  [/dessin|drawing|plans|section|project|projet/, "dessin"], [/gravit/, "projectile"], [/kinemat|cinemat|motion$|mouvement$/, "mouvement"],
  [/newton|force|dynam|mouvements|mecani|momentum|chocs/, "forces"], [/energ|work|power|travail/, "energie"], [/mesur|quantit|units|laborato/, "mesures"], [/matiere|matter/, "gaz"], [/chimie/, "molecule"],
];
const CHEMISTRY: [RegExp, FigureName][] = [
  [/boss|revision/, "epreuve"], [/acid|bases|dosage|salts/, "dosage"], [/electro|piles|redox|electric|oxydo|aluminium/, "pile"], [/kinetic|vitesse|rates|equilibr|reversible/, "cinetique"],
  [/periodic|classification$|halogens|alkali|transition|elements$|chemical-elements/, "classification"], [/atom|structure-de/, "atome"], [/organi|hydrocarb|alcool|amine|polymer|esters|oxygenes/, "carbone"],
  [/bonding|metals|cristal/, "cristal"], [/gas|air|thermo|energetic|heat|oxygen|hydrogen|nitrogen/, "gaz"], [/mixture|substances|matiere$|agric/, "filtration"],
  [/mole|equation|reaction|formula|bilans/, "reaction"], [/solution|water|aqueu|laborato/, "becher"],
];
/** Leçons du primaire, CM2 et Class 6 : maths, puis sciences et technologies. */
const CEP: [RegExp, FigureName][] = [
  [/boss|blanches|mock/, "epreuve"], [/ensembles|sets/, "ensembles"], [/fractions/, "fraction"], [/mesures|measurement|everyday/, "mesures"], [/geometr/, "angle"], [/donnees|statistics/, "statistiques"],
  [/corps|body/, "coeur"], [/sante|healthy|community/, "sante"], [/plant/, "plante"], [/energ/, "circuit"], [/terre/, "volcan"], [/agriculture/, "semis"],
];
/** Autres matières du CM2 : la figure de la matière, sauf pour les chapitres qui en ont une plus juste. */
const LETTRES: Record<string, [RegExp, FigureName][]> = {
  fra: [[/conjugaison/, "conjugaison"], [/lecture|vocabulaire|orthographe|expression/, "lecture"], [/./, "phrase"]],
  his: [[/./, "frise"]], geo: [[/./, "carte"]], ecm: [[/./, "vote"]], ang: [[/./, "dialogue"]], tic: [[/./, "ordinateur"]], art: [[/./, "couleurs"]], eps: [[/./, "piste"]], cul: [[/./, "lecture"]],
  // Class 6
  eng: [[/words/, "phrase"], [/./, "lecture"]], fre: [[/grammar/, "conjugaison"], [/./, "dialogue"]], civ: [[/./, "vote"]],
};
const BY_SCENE: Record<string, FigureName> = { cartes: "cartes", danse: "etapes", griot: "malin", boss: "epreuve" };

/** La figure d'un chapitre (`slug`) ou d'un jeu de révision (`scene`) : ce que l'élève va vraiment travailler. */
export function figureOf(slug: string, scene?: string): FigureName {
  if (scene && BY_SCENE[scene]) return BY_SCENE[scene];
  const s = slug.replace(/^jeux-/, "").replace(/-\d+$/, "");
  const pick = (rules: [RegExp, FigureName][], other: FigureName) => rules.find(([r]) => r.test(s))?.[1] ?? other;
  if (s.startsWith("phy-") || s.startsWith("pct-")) return pick(PHYSICS, "mesures");
  if (s.startsWith("chi-")) return pick(CHEMISTRY, "molecule");
  if (s.startsWith("cep-") || s.startsWith("sci-")) return pick(CEP, "epreuve");
  const lettres = LETTRES[s.split("-")[0]!];
  if (lettres) return /blanches|mock|boss/.test(s) ? "epreuve" : pick(lettres, "epreuve");
  if (s.startsWith("memo")) return "cartes";
  return pick(MATH, "addition");
}
