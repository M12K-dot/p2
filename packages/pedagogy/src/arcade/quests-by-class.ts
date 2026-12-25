/**
 * Les jeux ajoutés après coup à chaque chapitre : quêtes en cinq étapes, graphiques à construire,
 * copies à corriger et affirmations à juger.
 *
 * Ils se rangent TOUJOURS après les jeux de classes.ts : le code d'un jeu vient de sa place, et un
 * jeu publié ne change jamais de code. Pour en ajouter, on complète la fin d'une liste.
 * Même règle de niveau que classes.ts : « :2 » plafonne quand le niveau 3 sort du programme.
 */
import type { GameSpec } from "./classes";
import type { QuestName } from "./gen-quetes";

type Quest = QuestName | `${QuestName}:${1 | 2}`;

/** Nom d'une quête, dans la langue de la classe. */
export const QUEST_TITLES: Readonly<Record<QuestName, readonly [fr: string, en: string]>> = {
  course: ["La course des deux tarifs", "The race of the two fares"],
  enclos: ["L'enclos de l'éleveur", "The farmer's pen"],
  epargne: ["La tirelire qui grandit", "The growing money box"],
  depistage: ["Le test qui se trompe", "The test that gets it wrong"],
  tresor: ["Le trésor du fromager", "The treasure of the silk-cotton tree"],
  antenne: ["L'antenne à dresser", "Raising the mast"],
  couture: ["L'atelier de couture", "The sewing workshop"],
  manege: ["La grande roue", "The big wheel"],
  navire: ["Le bateau et le phare", "The boat and the lighthouse"],
  nuage: ["Les ventes de demain", "Tomorrow's sales"],
  fete: ["La fête de l'école", "The school party"],
  jardin: ["Le grand jardin", "The big garden"],
  cadenas: ["Le cadenas oublié", "The forgotten padlock"],
  trajet: ["Le train qui démarre", "The train pulls out"],
  routes: ["Le chemin le plus court", "The shortest path"],
  boutique: ["Les prix de la boutique", "Prices at the shop"],
  magie: ["Le tour de magie", "The magic trick"],
  marche: ["Mangues et avocats", "Mangoes and avocados"],
  notes: ["Le bulletin du trimestre", "The term report"],
  colonie: ["La colonie qui double", "The colony that doubles"],
};

export const MORE_GAMES: Readonly<Record<string, readonly (Quest | GameSpec)[]>> = {
  // ───────────── Primaire ─────────────
  "CM2/mesures": ["jardin"],
  "CM2/problemes": ["fete", ["loupe", "La copie du marchand", ["copie-proportion"]]],
  "CLASS_6/measures": ["jardin"],
  "CLASS_6/daily-problems": ["fete", ["loupe", "Mark the trader's work", ["copie-proportion"]]],

  // ───────────── Premier cycle francophone ─────────────
  "SIXIEME/divisibilite": [["loupe", "Le procès des multiples", ["proces-divisibilite", "proces-premiers:2"]]],
  "SIXIEME/mesures": ["jardin"],
  "CINQUIEME/relatifs": [["loupe", "Le stylo rouge des relatifs", ["copie-relatifs"]]],
  "CINQUIEME/fractions": [["loupe", "La copie aux fractions", ["copie-fractions"]]],
  "CINQUIEME/arithmetique": [["loupe", "Le procès des nombres premiers", ["proces-premiers"]]],
  "CINQUIEME/proportionnalite": ["fete", ["loupe", "La recette ratée", ["copie-proportion"]]],
  "CINQUIEME/geometrie": ["jardin", ["atelier", "Le terrain à dessiner", ["figure-aire"]]],
  "CINQUIEME/litteral": [["loupe", "L'équation mal résolue", ["copie-equation:1"]]],
  "QUATRIEME/puissances": [["loupe", "Trois copies à corriger", ["copie-puissances", "copie-fractions", "copie-relatifs"]], ["loupe", "Le procès des carrés", ["proces-carres"]]],
  "QUATRIEME/calcul-litteral": ["magie:2", ["loupe", "Le développement suspect", ["copie-developper:2", "proces-identites:2"]]],
  "QUATRIEME/equations": [["loupe", "Première ligne fausse", ["copie-equation", "copie-inequation"]]],
  "QUATRIEME/geometrie": ["antenne", ["atelier", "L'équerre du maçon", ["figure-rectangle"]], ["loupe", "La copie de Pythagore", ["copie-pythagore"]]],
  "QUATRIEME/donnees": ["notes:2"],
  "TROISIEME/nombres": ["boutique", ["loupe", "Vrai pour tous les nombres ?", ["proces-racines", "proces-ordre", "proces-carres", "proces-premiers"]], ["loupe", "Le paquet de copies", ["copie-puissances", "copie-fractions", "copie-evolutions"]]],
  "TROISIEME/calcul-litteral": ["magie", ["loupe", "Le procès des identités", ["proces-identites", "copie-developper"]]],
  "TROISIEME/equations": ["marche", ["atelier", "Le croisement des droites", ["repere-systeme"]], ["loupe", "Le sens de l'inégalité", ["copie-inequation"]]],
  "TROISIEME/affines": ["course"],
  "TROISIEME/geometrie": ["antenne", "tresor:1", ["atelier", "Les points du géomètre", ["figure-milieu", "figure-vecteur:1", "figure-rectangle"]], ["atelier", "L'agrandisseur", ["figure-homothetie"]], ["loupe", "L'hypoténuse mal placée", ["copie-pythagore"]]],
  "TROISIEME/donnees-espace": ["notes"],

  // ───────────── Premier cycle anglophone ─────────────
  "FORM_1/factors": [["loupe", "The multiples on trial", ["proces-divisibilite", "proces-premiers:2"]]],
  "FORM_1/shapes": ["jardin"],
  "FORM_2/directed-numbers": [["loupe", "Red pen on directed numbers", ["copie-relatifs"]]],
  "FORM_2/fractions": [["loupe", "Mark the fractions", ["copie-fractions"]]],
  "FORM_2/ratio": ["fete", ["loupe", "The recipe that went wrong", ["copie-proportion"]]],
  "FORM_2/algebra": [["loupe", "The first wrong line", ["copie-equation:2"]]],
  "FORM_2/geometry": ["jardin", ["atelier", "Draw the plot of land", ["figure-aire"]]],
  "FORM_3/indices-bases": [["loupe", "Squares on trial", ["proces-carres", "copie-puissances"]]],
  "FORM_3/algebra": ["magie:2", ["loupe", "Two scripts to mark", ["copie-equation", "copie-inequation:2"]], ["loupe", "The suspicious expansion", ["copie-developper:2", "proces-identites:2"]]],
  "FORM_3/geometry": ["antenne", "jardin", ["atelier", "The builder's square", ["figure-rectangle", "figure-aire"]], ["loupe", "Mark Pythagoras", ["copie-pythagore"]]],
  "FORM_3/statistics": ["notes:2", ["atelier", "Grow the tree", ["arbre-tirage:1"]]],
  "FORM_4/indices-sets": [["loupe", "Powers under the red pen", ["copie-puissances", "proces-carres"]]],
  "FORM_4/algebra": ["marche", ["atelier", "Where the lines cross", ["repere-systeme"]]],
  "FORM_4/geometry": ["antenne", ["atelier", "The carpenter's right angle", ["figure-rectangle"]], ["loupe", "The misplaced hypotenuse", ["copie-pythagore"]]],
  "FORM_4/statistics": ["notes", ["atelier", "Branches and marbles", ["arbre-tirage"]]],
  "FORM_4/additional": [["atelier", "The sign table", ["tableau-produit:2"]], ["loupe", "The quadratic script", ["copie-trinome:2"]]],
  "FORM_5/arithmetic": ["boutique", "fete", ["loupe", "Money scripts to mark", ["copie-evolutions", "copie-proportion"]]],
  "FORM_5/algebra": ["marche", "magie", ["atelier", "The right side of the line", ["region-demi-plan"]], ["atelier", "The point they share", ["repere-systeme"]], ["loupe", "Algebra on trial", ["copie-developper", "copie-inequation", "proces-identites"]]],
  "FORM_5/geometry": ["antenne", ["atelier", "Mirror, turn, slide", ["figure-image"]], ["loupe", "One wrong square", ["copie-pythagore"]]],
  "FORM_5/matrices-vectors": ["tresor", ["atelier", "The vector builder", ["figure-vecteur"]]],
  "FORM_5/statistics": ["notes", ["atelier", "The tree of draws", ["arbre-tirage"]]],
  "FORM_5/additional": ["enclos", "cadenas", "trajet:2", ["atelier", "Signs and arrows", ["tableau-variations", "tableau-produit"]], ["atelier", "The area slider", ["aire-integrale:2", "aire-distance"]], ["atelier", "Spot the turning point", ["repere-extremum"]], ["loupe", "The discriminant script", ["copie-trinome"]]],

  // ───────────── Second cycle francophone ─────────────
  "SECONDE/reels-intervalles": [["loupe", "Le procès des réels", ["proces-ordre", "proces-absolue", "proces-racines"]]],
  "SECONDE/trinome": ["couture", "marche", ["atelier", "La région permise", ["region-systeme"]], ["atelier", "Le tableau de signes", ["tableau-produit"]], ["atelier", "Le point commun", ["repere-systeme"]], ["loupe", "Le discriminant de travers", ["copie-trinome"]]],
  "SECONDE/fonctions": ["course", ["atelier", "La chasse aux antécédents", ["repere-antecedent"]]],
  "SECONDE/vecteurs-droites": ["tresor", ["atelier", "Le bâtisseur de vecteurs", ["figure-vecteur", "figure-colineaire", "figure-milieu"]], ["atelier", "Miroirs et rotations", ["figure-image", "figure-homothetie"]], ["atelier", "Le centre de gravité", ["figure-barycentre"]]],
  "SECONDE/trigonometrie": ["manege:2"],
  "SECONDE/statistiques-espace": ["notes"],
  "PREMIERE/pourcentages": ["boutique", ["loupe", "La fausse promotion", ["copie-evolutions"]]],
  "PREMIERE/suites": ["epargne", ["loupe", "La somme mal comptée", ["copie-suite"]]],
  "PREMIERE/derivation": ["enclos", ["atelier", "Le tableau de variations", ["tableau-variations"]], ["atelier", "Les sommets de la courbe", ["repere-extremum"]]],
  "PREMIERE/equations": ["marche", ["atelier", "Signes en colonnes", ["tableau-produit"]], ["loupe", "Deux copies d'algèbre", ["copie-trinome", "copie-equation:2"]]],
  "PREMIERE/denombrement": ["cadenas", ["atelier", "L'arbre des tirages", ["arbre-tirage"]]],
  "PREMIERE/trigonometrie": ["manege"],
  "PREMIERE/produit-scalaire": ["routes", ["atelier", "L'angle par le calcul", ["figure-scalaire"]], ["atelier", "Le centre des masses", ["figure-barycentre", "figure-milieu"]], ["atelier", "La figure transformée", ["figure-image"]]],
  "PREMIERE/limites": [["atelier", "La double barre", ["tableau-quotient"]]],
  "TERMINALE/suites": ["epargne", "boutique", ["loupe", "Le compte des termes", ["copie-suite", "copie-evolutions"]]],
  "TERMINALE/fonctions": ["enclos", ["atelier", "Signes et flèches", ["tableau-variations"]], ["atelier", "La dérivée raconte", ["repere-extremum"]]],
  "TERMINALE/statistiques": ["nuage", "notes"],
  "TERMINALE/probabilites": ["cadenas", ["atelier", "Le sac de billes", ["arbre-tirage"]]],
  "TERMINALE/limites-derivees": [["atelier", "La valeur interdite", ["tableau-quotient"]], ["loupe", "La dérivée oubliée", ["copie-derivee"]]],
  "TERMINALE/ln-exp": ["colonie", ["loupe", "Le logarithme malmené", ["copie-ln"]]],
  "TERMINALE/integrales": ["trajet", ["atelier", "L'aire à la bonne taille", ["aire-integrale"]]],
  "TERMINALE/complexes": ["navire", ["atelier", "Le quart de tour", ["figure-complexe"]], ["loupe", "Le carré de i", ["copie-complexe"]]],
  "TERMINALE/probabilites-avancees": ["depistage", ["atelier", "L'arbre sachant que", ["arbre-conditionnel"]]],

  // ───────────── Second cycle anglophone ─────────────
  "LOWER_SIXTH/quadratics-polynomials": [["atelier", "Fill in the signs", ["tableau-produit"]], ["loupe", "The root of the mistake", ["copie-trinome"]]],
  "LOWER_SIXTH/differentiation": ["enclos", ["atelier", "Arrows of the function", ["tableau-variations"]], ["atelier", "Flat tangents", ["repere-extremum"]], ["loupe", "The forgotten factor", ["copie-derivee"]]],
  "LOWER_SIXTH/exp-logs": ["colonie", ["loupe", "Logs under the red pen", ["copie-ln"]]],
  "LOWER_SIXTH/sequences": ["epargne", "cadenas"],
  "LOWER_SIXTH/further": [["atelier", "Move the figure", ["figure-image"]]],
  "UPPER_SIXTH/series": [["loupe", "Count the terms", ["copie-suite"]]],
  "UPPER_SIXTH/integration": ["trajet", ["atelier", "The right amount of area", ["aire-integrale"]]],
  "UPPER_SIXTH/complex-numbers": ["navire", ["atelier", "A quarter turn", ["figure-complexe"]], ["loupe", "The square of i", ["copie-complexe"]]],
  "UPPER_SIXTH/vectors": ["routes", ["atelier", "The dot product builder", ["figure-scalaire"]]],
  "UPPER_SIXTH/mechanics": [["atelier", "Distance under the graph", ["aire-distance"]]],
  "UPPER_SIXTH/statistics": ["depistage", "nuage", ["atelier", "The tree of given that", ["arbre-conditionnel"]]],
  "UPPER_SIXTH/further": [["atelier", "Transform the figure", ["figure-image"]]],

  // ───────────── Technique ─────────────
  "CAP/calcul-professionnel": ["fete", ["loupe", "Le devis à corriger", ["copie-proportion", "copie-fractions"]]],
  "CAP/geometrie-atelier": ["antenne", "jardin", ["atelier", "L'équerre du chantier", ["figure-rectangle", "figure-aire"]], ["loupe", "Le plan mal calculé", ["copie-pythagore"]]],
  "CAP/equations": [["loupe", "La ligne qui cloche", ["copie-equation:2"]]],
  "PREMIERE_TECH/calcul-numerique": ["boutique", ["loupe", "Les calculs à relire", ["copie-evolutions", "copie-fractions"]]],
  "PREMIERE_TECH/fonctions-affines": ["course"],
  "PREMIERE_TECH/derivee": ["enclos", ["atelier", "Le tableau de variations", ["tableau-variations"]], ["atelier", "Les sommets de la courbe", ["repere-extremum"]]],
  "PREMIERE_TECH/statistiques": ["nuage", "notes"],
  "TERMINALE_TECH/complexes": ["navire", ["atelier", "Le quart de tour", ["figure-complexe"]], ["loupe", "Le carré de i", ["copie-complexe"]]],
  "TERMINALE_TECH/fonctions": ["enclos", ["atelier", "Signes et flèches", ["tableau-variations"]], ["atelier", "La dérivée raconte", ["repere-extremum"]]],
  "TERMINALE_TECH/statistiques": ["nuage", "notes"],
  "TERMINALE_TECH/finance": [["loupe", "Le compte des termes", ["copie-suite"]]],
  "BT/polynomes": [["atelier", "Le tableau de signes", ["tableau-produit"]], ["loupe", "Le discriminant de travers", ["copie-trinome"]]],
  "BT/complexes": ["navire", ["atelier", "Le quart de tour", ["figure-complexe"]], ["loupe", "Le carré de i", ["copie-complexe"]]],
  "BT/statistiques": ["nuage", "course"],
  "BT/fonctions": ["enclos", ["atelier", "Signes et flèches", ["tableau-variations", "repere-extremum"]]],

  // ───────────── Concours ─────────────
  "CONCOURS_BEPC/calcul-numerique": [["loupe", "Vrai ou piège ?", ["proces-carres", "proces-racines"]], ["loupe", "Les copies du concours", ["copie-fractions", "copie-puissances"]]],
  "CONCOURS_BEPC/equations": ["marche", ["atelier", "Le croisement des droites", ["repere-systeme"]], ["loupe", "Première ligne fausse", ["copie-equation"]]],
  "CONCOURS_BEPC/geometrie": ["antenne", ["atelier", "Les points du géomètre", ["figure-milieu", "figure-rectangle"]], ["loupe", "La copie de Pythagore", ["copie-pythagore"]]],
  "CONCOURS_BEPC/mesures": ["jardin", ["atelier", "Le terrain à dessiner", ["figure-aire"]]],
  "CONCOURS_BEPC/statistiques": ["notes"],
  "CONCOURS_BAC/analyse": ["enclos", "trajet", ["atelier", "Signes et flèches", ["tableau-variations", "repere-extremum"]], ["atelier", "L'aire à la bonne taille", ["aire-integrale"]], ["loupe", "La dérivée oubliée", ["copie-derivee"]]],
  "CONCOURS_BAC/suites": ["epargne", ["loupe", "Le compte des termes", ["copie-suite"]]],
  "CONCOURS_BAC/probabilites-statistiques": ["depistage", "nuage", ["atelier", "Les arbres du concours", ["arbre-conditionnel", "arbre-tirage"]]],
  "CONCOURS_BAC/calcul": ["colonie", "boutique", ["loupe", "Vrai ou piège ?", ["proces-carres", "proces-absolue"]], ["loupe", "Les copies du concours", ["copie-ln", "copie-evolutions", "copie-puissances"]]],
};
