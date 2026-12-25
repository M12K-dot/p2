/**
 * Les jeux de chaque classe, en données : chapitres, jeux et boss.
 *
 * Les chapitres suivent les programmes de maths du dépôt (contenu/programmes).
 * Trois niveaux de difficulté par jeu ; « developper:2 » plafonne un type de
 * question au niveau 2 quand le niveau 3 sort du programme de la classe.
 * Le BTS n'a pas de programme de maths. Les classes de concours ont des jeux depuis le 25 déc. 2026
 * (« couvre toutes les leçons de tous les programmes ») mais restent fermées : leurs chapitres
 * ne sont pas publiés tant que le propriétaire du projet ne les ouvre pas.
 */
import type { ArcadeName } from "./registry";
import type { Loc } from "./core";

export type Scene = "portes" | "loupe" | "paires" | "forge" | "marche" | "pirogue" | "mont" | "tambours" | "cartes" | "danse" | "griot" | "atelier" | "quete";
export type GenRef = ArcadeName | `${ArcadeName}:${1 | 2}`;
export type GameSpec = readonly [scene: Scene, name: string, gens: readonly GenRef[]];
export type ChapterSpec = { slug: string; title: string; summary: string; gens: readonly GenRef[]; games: readonly GameSpec[]; tracks?: readonly string[]; subject?: string };
export type BossSpec = { slug: string; name: string; gens: readonly GenRef[]; tracks?: readonly string[] };
export type ClassSpec = {
  curriculum: "CM-FR" | "CM-EN" | "CM-TECH" | "CM-CONCOURS"; level: string; locale: Loc; name: string; subject: string;
  /** Aucun programme officiel de cette classe dans le dépôt : contenu à relire par un enseignant. */
  sansProgramme?: true;
  chapters: readonly ChapterSpec[]; bosses: readonly BossSpec[];
};

const SCI = ["C", "D", "E", "TI"] as const;

export const CLASSES: readonly ClassSpec[] = [
  // ───────────── Primaire ─────────────
  {
    curriculum: "CM-FR", level: "CM2", locale: "fr", name: "CM2", subject: "MATH",
    chapters: [
      { slug: "nombres-operations", title: "Grands nombres et opérations", summary: "Lire un grand nombre, poser les quatre opérations, choisir la bonne.", gens: ["numeration", "operations", "quelle-operation", "estimation", "calcul-mental"], games: [["mont", "L'ascension des grands nombres", ["numeration"]], ["pirogue", "La pirogue du Wouri", ["operations"]], ["paires", "Le bon calcul", ["quelle-operation"]], ["tambours", "Le calcul éclair", ["calcul-mental", "estimation"]]] },
      { slug: "fractions-decimaux", title: "Fractions et nombres décimaux", summary: "Lire, comparer et calculer avec des fractions et des décimaux.", gens: ["fraction-figure", "fraction-egales", "decimaux-ranger", "decimaux-calcul", "fraction-ranger", "fraction-quantite"], games: [["forge", "Les barres de chocolat", ["fraction-figure"]], ["paires", "Les fractions jumelles", ["fraction-egales"]], ["mont", "L'échelle des décimaux", ["decimaux-ranger", "decimaux-calcul"]], ["marche", "Les parts du gâteau de fête", ["fraction-quantite", "fraction-ranger"]]] },
      { slug: "mesures", title: "Mesures et géométrie", summary: "Convertir, calculer une durée, une aire.", gens: ["conversion", "duree", "perimetre-aire", "figures-planes"], games: [["portes", "En route pour Douala", ["duree", "conversion"]], ["forge", "Le plan de la cour", ["perimetre-aire", "conversion"]], ["paires", "Les figures en famille", ["figures-planes"]]] },
      { slug: "problemes", title: "Problèmes de la vie courante", summary: "Bénéfice, pourcentage, partage et proportion.", gens: ["commerce", "pourcentage", "partage", "proportion"], games: [["marche", "Marchand à Mokolo", ["commerce", "proportion"]], ["tambours", "Le partage du village", ["partage", "pourcentage"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Sage du baobab", gens: ["operations", "fraction-egales", "conversion", "commerce", "proportion", "decimaux-calcul", "partage"] }],
  },
  {
    curriculum: "CM-EN", level: "CLASS_6", locale: "en", name: "Class 6", subject: "MATH", sansProgramme: true,
    chapters: [
      { slug: "numbers-operations", title: "Large numbers and operations", summary: "Read a large number, use the four operations, choose the right one.", gens: ["numeration", "operations", "quelle-operation"], games: [["mont", "Climb Mount Fako", ["numeration"]], ["pirogue", "Canoe on the Mungo", ["operations"]], ["paires", "The right calculation", ["quelle-operation"]]] },
      { slug: "fractions-decimals", title: "Fractions and decimals", summary: "Read, compare and calculate with fractions and decimals.", gens: ["fraction-figure", "fraction-egales", "decimaux-ranger", "decimaux-calcul"], games: [["forge", "Chocolate bars", ["fraction-figure"]], ["paires", "Twin fractions", ["fraction-egales"]], ["mont", "The decimal ladder", ["decimaux-ranger", "decimaux-calcul"]]] },
      { slug: "measures", title: "Measures and shapes", summary: "Convert units, work out times and areas.", gens: ["conversion", "duree", "perimetre-aire"], games: [["portes", "The bus to Douala", ["duree", "conversion"]], ["forge", "Plan of the school yard", ["perimetre-aire", "conversion"]]] },
      { slug: "daily-problems", title: "Everyday problems", summary: "Profit, percentages, sharing and proportion.", gens: ["commerce", "pourcentage", "partage", "proportion"], games: [["marche", "Trader at Limbe market", ["commerce", "proportion"]], ["tambours", "Sharing the harvest", ["partage", "pourcentage"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Elder of the baobab", gens: ["operations", "fraction-egales", "conversion", "commerce", "proportion", "decimaux-calcul", "partage"] }],
  },
  // ───────────── Premier cycle francophone ─────────────
  {
    curriculum: "CM-FR", level: "SIXIEME", locale: "fr", name: "Sixième", subject: "MATH", sansProgramme: true,
    chapters: [
      { slug: "decimaux", title: "Entiers et décimaux", summary: "Comparer, calculer, respecter les priorités.", gens: ["decimaux-ranger", "decimaux-calcul", "priorites"], games: [["mont", "Les paliers du mont Manengouba", ["decimaux-ranger"]], ["portes", "Les trois portes du calcul", ["priorites", "decimaux-calcul"]]] },
      { slug: "fractions", title: "Fractions", summary: "Lire une fraction, trouver sa jumelle, l'appliquer à une somme.", gens: ["fraction-figure", "fraction-egales", "fraction-quantite"], games: [["paires", "Le bal des fractions", ["fraction-egales"]], ["marche", "Fractions au marché", ["fraction-quantite", "fraction-figure"]]] },
      { slug: "divisibilite", title: "Divisibilité", summary: "Reconnaître un multiple, un diviseur, un nombre premier.", gens: ["divisibilite", "premiers:2"], games: [["marche", "Le tri des multiples", ["divisibilite"]], ["loupe", "À la recherche des premiers", ["premiers:2", "divisibilite"]]] },
      { slug: "reperage", title: "Repérage et données", summary: "Placer un point, lire un diagramme.", gens: ["repere:2", "diagramme"], games: [["pirogue", "Le trésor de Kribi", ["repere:2"]], ["tambours", "Les bâtons qui parlent", ["diagramme"]]] },
      { slug: "mesures", title: "Mesures, aires et angles", summary: "Convertir, calculer une aire, un angle.", gens: ["conversion", "perimetre-aire", "angles"], games: [["forge", "L'atelier des mesures", ["conversion", "perimetre-aire"]], ["loupe", "L'angle caché", ["angles"]]] },
    ],
    bosses: [{ slug: "boss", name: "L'Éléphant de la Bénoué", gens: ["priorites", "fraction-egales", "divisibilite", "repere:2", "perimetre-aire", "decimaux-calcul", "angles"] }],
  },
  {
    curriculum: "CM-FR", level: "CINQUIEME", locale: "fr", name: "Cinquième", subject: "MATH", sansProgramme: true,
    chapters: [
      { slug: "relatifs", title: "Nombres relatifs", summary: "Ranger, additionner, soustraire et repérer.", gens: ["relatifs", "relatifs-ranger", "repere"], games: [["mont", "Du gel au soleil", ["relatifs-ranger"]], ["pirogue", "Cap sur les relatifs", ["repere"]], ["portes", "Le couloir des signes", ["relatifs"]]] },
      { slug: "fractions", title: "Fractions", summary: "Comparer et calculer avec des fractions.", gens: ["fraction-calcul", "fraction-ranger", "fraction-quantite"], games: [["forge", "La forge aux fractions", ["fraction-calcul"]], ["mont", "La montée des fractions", ["fraction-ranger", "fraction-quantite"]]] },
      { slug: "arithmetique", title: "Arithmétique", summary: "Nombres premiers, PGCD et PPCM.", gens: ["premiers", "pgcd-ppcm"], games: [["loupe", "Enquête sur les facteurs", ["premiers"]], ["tambours", "Deux tambours, un rythme", ["pgcd-ppcm"]]] },
      { slug: "proportionnalite", title: "Proportionnalité", summary: "Prix, échelles, pourcentages et partages.", gens: ["proportion", "pourcentage", "partage"], games: [["marche", "Les pagnes de Mokolo", ["proportion", "pourcentage"]], ["paires", "Le juste partage", ["partage"]]] },
      { slug: "geometrie", title: "Angles, aires et volumes", summary: "Triangle, rectangle, pavé et cylindre.", gens: ["angles", "perimetre-aire", "volume:2"], games: [["portes", "Le triangle secret", ["angles"]], ["forge", "La citerne du quartier", ["volume:2", "perimetre-aire"]]] },
      { slug: "litteral", title: "Premiers pas en calcul littéral", summary: "Remplacer x par un nombre, résoudre une équation simple.", gens: ["expression:2", "equation-1:1"], games: [["loupe", "Qui est x ?", ["equation-1:1", "expression:2"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Lion de Waza", gens: ["relatifs", "fraction-calcul", "pgcd-ppcm", "proportion", "angles", "fraction-ranger", "equation-1:1"] }],
  },
  {
    curriculum: "CM-FR", level: "QUATRIEME", locale: "fr", name: "Quatrième", subject: "MATH",
    chapters: [
      { slug: "puissances", title: "Puissances et nombres rationnels", summary: "Exposants, notation scientifique, fractions.", gens: ["puissances", "notation-scientifique", "fraction-calcul", "relatifs", "estimation"], games: [["mont", "Toujours plus haut", ["puissances", "notation-scientifique"]], ["forge", "Rationnels au feu", ["fraction-calcul", "relatifs"]], ["mont", "Le bon ordre de grandeur", ["estimation"]]] },
      { slug: "calcul-litteral", title: "Calcul littéral", summary: "Calculer, réduire, développer, factoriser.", gens: ["expression", "reduire", "developper:2", "factoriser:2"], games: [["portes", "Les portes de Foumban", ["expression", "reduire", "developper:2"]], ["paires", "Masques et formes factorisées", ["factoriser:2"]]] },
      { slug: "equations", title: "Équations et inéquations", summary: "Résoudre, et repérer l'erreur d'une copie.", gens: ["equation-1", "erreur-equation", "inequation"], games: [["pirogue", "La traversée des équations", ["equation-1", "inequation"]], ["loupe", "La copie piégée", ["erreur-equation"]], ["atelier", "La droite des solutions", ["manip-inequation"]]] },
      { slug: "geometrie", title: "Triangle rectangle et solides", summary: "Pythagore, angles et volumes.", gens: ["pythagore", "angles", "volume"], games: [["forge", "L'équerre du charpentier", ["pythagore"]], ["portes", "Les solides de Limbé", ["volume", "angles"]]] },
      { slug: "donnees", title: "Données et proportionnalité", summary: "Moyenne, diagramme, pourcentage.", gens: ["stats:2", "diagramme", "pourcentage", "frequences"], games: [["tambours", "Le carnet de notes", ["stats:2", "diagramme"]], ["marche", "Remises et hausses", ["pourcentage"]], ["loupe", "Effectifs cumulés", ["frequences"]], ["atelier", "Le diagramme à construire", ["manip-diagramme"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Maître des masques de Foumban", gens: ["puissances", "developper:2", "equation-1", "pythagore", "factoriser:2", "erreur-equation", "stats:2"] }],
  },
  {
    curriculum: "CM-FR", level: "TROISIEME", locale: "fr", name: "Troisième", subject: "MATH",
    chapters: [
      { slug: "nombres", title: "Nombres et racines carrées", summary: "PGCD, puissances, fractions et racines carrées.", gens: ["radicaux", "pgcd-ppcm", "puissances", "fraction-calcul", "premiers", "reels-ranger", "intervalles", "evolutions"], games: [["forge", "Racines à la forge", ["radicaux"]], ["tambours", "Le rythme des diviseurs", ["pgcd-ppcm", "puissances", "fraction-calcul"]], ["paires", "Crochets et inégalités", ["intervalles"]], ["mont", "La montée des réels", ["reels-ranger", "premiers"]], ["marche", "Hausses en cascade", ["evolutions"]]] },
      { slug: "calcul-litteral", title: "Calcul littéral", summary: "Développer, réduire, factoriser, identités remarquables.", gens: ["developper", "factoriser", "reduire", "fraction-rationnelle"], games: [["portes", "Le palais des identités", ["developper", "reduire"]], ["paires", "Déplié, replié", ["factoriser"]], ["loupe", "La valeur interdite", ["fraction-rationnelle"]]] },
      { slug: "equations", title: "Équations, inéquations, systèmes", summary: "Résoudre et mettre en équations.", gens: ["equation-produit", "inequation", "systeme", "systeme-marche"], games: [["marche", "Deux prix, deux équations", ["systeme-marche", "systeme"]], ["pirogue", "Les rapides de la Sanaga", ["equation-produit", "inequation"]]] },
      { slug: "affines", title: "Applications linéaires et affines", summary: "Reconnaître, calculer, lire une droite.", gens: ["affine-image", "droite-lecture", "tri-fonctions"], games: [["mont", "La pente du mont Cameroun", ["droite-lecture", "affine-image"]], ["marche", "Le tri des fonctions", ["tri-fonctions"]], ["atelier", "La droite à tracer", ["manip-droite"]]] },
      { slug: "geometrie", title: "Géométrie plane", summary: "Pythagore, Thalès, trigonométrie, cercle, repère.", gens: ["pythagore", "thales", "trigo-rapport", "angle-cercle", "vecteur-point:1", "droites-remarquables", "homothetie", "distance-milieu"], games: [["loupe", "L'ombre du minaret", ["thales", "trigo-rapport"]], ["forge", "La roue de Bandjoun", ["angle-cercle", "pythagore"]], ["pirogue", "Cap et vecteur", ["vecteur-point:1"]], ["paires", "Les quatre familles", ["droites-remarquables"]], ["pirogue", "Le projecteur de Douala", ["homothetie"]], ["portes", "Milieu et distance", ["distance-milieu"]]] },
      { slug: "donnees-espace", title: "Statistiques et espace", summary: "Moyenne, médiane, volumes.", gens: ["stats", "volume", "frequences", "positions-espace", "reduction"], games: [["tambours", "La classe en chiffres", ["stats"]], ["portes", "La case conique", ["volume"]], ["tambours", "Le tableau des effectifs", ["frequences"]], ["marche", "Les arêtes du cube", ["positions-espace"]], ["forge", "La pyramide coupée", ["reduction"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Gardien de la Lobé", gens: ["radicaux", "developper", "systeme", "affine-image", "thales", "equation-produit", "stats"] }],
  },
  // ───────────── Premier cycle anglophone ─────────────
  {
    curriculum: "CM-EN", level: "FORM_1", locale: "en", name: "Form 1", subject: "MATH", sansProgramme: true,
    chapters: [
      { slug: "numbers", title: "Whole numbers and decimals", summary: "Place value, operations, order of operations.", gens: ["numeration", "priorites", "decimaux-calcul", "decimaux-ranger"], games: [["mont", "Steps of Mount Oku", ["decimaux-ranger", "numeration"]], ["portes", "Three calculation doors", ["priorites", "decimaux-calcul"]]] },
      { slug: "fractions", title: "Fractions", summary: "Read, match and use fractions.", gens: ["fraction-figure", "fraction-egales", "fraction-quantite"], games: [["paires", "Fraction partners", ["fraction-egales"]], ["marche", "Fractions at the market", ["fraction-quantite", "fraction-figure"]]] },
      { slug: "factors", title: "Factors and multiples", summary: "Divisibility, primes, HCF and LCM.", gens: ["divisibilite", "premiers:2", "pgcd-ppcm"], games: [["marche", "Sort the multiples", ["divisibilite", "premiers:2"]], ["tambours", "Two drums, one beat", ["pgcd-ppcm"]]] },
      { slug: "shapes", title: "Measures and shapes", summary: "Units, areas and angles.", gens: ["conversion", "perimetre-aire", "angles"], games: [["forge", "The builder's workshop", ["conversion", "perimetre-aire"]], ["loupe", "The hidden angle", ["angles"]]] },
      { slug: "coordinates", title: "Coordinates and charts", summary: "Plot a point, read a chart.", gens: ["repere:2", "diagramme"], games: [["pirogue", "Treasure at Limbe beach", ["repere:2"]], ["tambours", "Talking bars", ["diagramme"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Elephant of Korup", gens: ["priorites", "fraction-egales", "divisibilite", "repere:2", "perimetre-aire", "decimaux-calcul", "angles"] }],
  },
  {
    curriculum: "CM-EN", level: "FORM_2", locale: "en", name: "Form 2", subject: "MATH", sansProgramme: true,
    chapters: [
      { slug: "directed-numbers", title: "Directed numbers", summary: "Order, add, subtract, multiply and plot.", gens: ["relatifs", "relatifs-ranger", "repere"], games: [["mont", "From frost to sunshine", ["relatifs-ranger"]], ["pirogue", "Set your course", ["repere"]], ["portes", "The corridor of signs", ["relatifs"]]] },
      { slug: "fractions", title: "Fractions", summary: "Compare and calculate with fractions.", gens: ["fraction-calcul", "fraction-ranger"], games: [["forge", "The fraction forge", ["fraction-calcul"]], ["mont", "Climbing fractions", ["fraction-ranger"]]] },
      { slug: "ratio", title: "Ratio, proportion and percentages", summary: "Prices, maps, sharing, profit and loss.", gens: ["proportion", "partage", "pourcentage", "commerce"], games: [["marche", "Cloth market in Bamenda", ["proportion", "commerce"]], ["tambours", "Fair shares", ["partage", "pourcentage"]]] },
      { slug: "algebra", title: "First steps in algebra", summary: "Substitute, simplify, solve.", gens: ["expression:2", "reduire:2", "equation-1:2"], games: [["loupe", "Who is x?", ["equation-1:2", "expression:2"]], ["portes", "The tidy room", ["reduire:2"]]] },
      { slug: "geometry", title: "Angles, areas and volumes", summary: "Triangles, rectangles, cuboids and cylinders.", gens: ["angles", "perimetre-aire", "volume:2"], games: [["forge", "The water tank", ["volume:2", "perimetre-aire"]], ["loupe", "The secret triangle", ["angles"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Leopard of Bafut", gens: ["relatifs", "fraction-calcul", "proportion", "equation-1:2", "angles", "fraction-ranger", "commerce"] }],
  },
  {
    curriculum: "CM-EN", level: "FORM_3", locale: "en", name: "Form 3", subject: "MATH",
    chapters: [
      { slug: "indices-bases", title: "Indices and number bases", summary: "Laws of indices, standard form, number bases.", gens: ["puissances", "notation-scientifique", "bases"], games: [["mont", "Power climb", ["puissances", "notation-scientifique"]], ["forge", "The base changer", ["bases"]]] },
      { slug: "sets", title: "Sets", summary: "Union, intersection and Venn diagrams.", gens: ["ensembles"], games: [["portes", "The two clubs", ["ensembles"]]] },
      { slug: "algebra", title: "Algebra", summary: "Simplify, expand, solve equations and inequalities.", gens: ["reduire", "developper:2", "equation-1", "inequation:2", "erreur-equation"], games: [["pirogue", "Crossing the Menchum", ["equation-1", "inequation:2"]], ["loupe", "Spot the slip", ["erreur-equation"]], ["portes", "Brackets palace", ["reduire", "developper:2"]]] },
      { slug: "geometry", title: "Pythagoras and mensuration", summary: "Right-angled triangles, areas and volumes.", gens: ["pythagore", "volume", "perimetre-aire"], games: [["forge", "The carpenter's square", ["pythagore"]], ["portes", "Solids of Kumbo", ["volume", "perimetre-aire"]]] },
      { slug: "statistics", title: "Statistics and probability", summary: "Mean, median, charts and simple probability.", gens: ["stats:2", "diagramme", "proba:2"], games: [["tambours", "The class in numbers", ["stats:2", "diagramme"]], ["marche", "The bag of counters", ["proba:2"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Mask of Oku", gens: ["puissances", "bases", "equation-1", "pythagore", "ensembles", "developper:2", "stats:2"] }],
  },
  {
    curriculum: "CM-EN", level: "FORM_4", locale: "en", name: "Form 4", subject: "MATH",
    chapters: [
      { slug: "indices-sets", title: "Indices, bases and sets", summary: "Indices, bases and Venn diagrams.", gens: ["puissances", "bases", "ensembles"], games: [["mont", "The base camp", ["bases", "puissances"]], ["portes", "Overlapping circles", ["ensembles"]]] },
      { slug: "algebra", title: "Algebra", summary: "Factorise, simultaneous equations, variation, formulae.", gens: ["factoriser", "systeme", "systeme-marche", "variation", "formule:2"], games: [["paires", "Folded and unfolded", ["factoriser"]], ["marche", "Two prices, two equations", ["systeme-marche", "systeme"]], ["forge", "Reshape the formula", ["formule:2", "variation"]]] },
      { slug: "geometry", title: "Geometry and trigonometry", summary: "Pythagoras, trigonometry, circle and polygons.", gens: ["pythagore", "trigo-rapport", "angle-cercle", "volume"], games: [["loupe", "The shadow of the palm tree", ["trigo-rapport", "pythagore"]], ["forge", "The wheel of Bali Nyonga", ["angle-cercle", "volume"]]] },
      { slug: "statistics", title: "Statistics and probability", summary: "Averages from a table, probability.", gens: ["stats", "proba"], games: [["tambours", "Beat of the averages", ["stats"]], ["marche", "Dice and counters", ["proba"]]] },
      { slug: "additional", title: "Additional mathematics: polynomials", summary: "Remainder theorem, roots and quadratic inequalities.", subject: "ADD_MATH", gens: ["reste-polynome:2", "somme-produit:2", "signe-trinome:2"], games: [["loupe", "The remainder hunt", ["reste-polynome:2", "somme-produit:2"]], ["pirogue", "Above or below the water", ["signe-trinome:2"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Keeper of Menchum Falls", gens: ["factoriser", "systeme", "trigo-rapport", "ensembles", "stats", "formule:2", "proba"] }],
  },
  {
    curriculum: "CM-EN", level: "FORM_5", locale: "en", name: "Form 5", subject: "MATH",
    chapters: [
      { slug: "arithmetic", title: "Number and arithmetic", summary: "Standard form, bases, interest and percentages.", gens: ["notation-scientifique", "bases", "interets", "evolutions", "pgcd-ppcm", "puissances", "logarithmes", "commerce", "proportion"], games: [["marche", "The savings group", ["interets", "evolutions"]], ["mont", "Very big, very small", ["notation-scientifique", "bases"]], ["tambours", "Common factors", ["pgcd-ppcm", "puissances"]], ["mont", "The log tables", ["logarithmes"]], ["marche", "Profit, loss and ratio", ["commerce", "proportion"]]] },
      { slug: "algebra", title: "Algebra", summary: "Quadratics, simultaneous equations, variation, formulae.", gens: ["equation-produit", "systeme", "variation", "formule", "developper", "factoriser", "systeme-marche", "inequation", "suite-terme:2"], games: [["pirogue", "Rapids of the Manyu", ["equation-produit", "systeme"]], ["forge", "Formula workshop", ["formule", "variation"]], ["portes", "The expanding corridor", ["developper"]], ["paires", "Factorise it", ["factoriser"]], ["marche", "Word problems", ["systeme-marche"]], ["pirogue", "Inequalities and sequences", ["inequation", "suite-terme:2"]]] },
      { slug: "geometry", title: "Geometry and trigonometry", summary: "Right-angled triangles, circles and solids.", gens: ["pythagore", "trigo-rapport", "angle-cercle", "volume", "relevements", "arc-secteur", "perimetre-aire", "transformations"], games: [["loupe", "Height of the tower", ["trigo-rapport", "pythagore"]], ["forge", "Cone and circle", ["volume", "angle-cercle"]], ["pirogue", "Bearings at sea", ["relevements"]], ["forge", "Slices of the circle", ["arc-secteur", "perimetre-aire"]], ["forge", "Move the shape", ["transformations"]]] },
      { slug: "matrices-vectors", title: "Matrices and vectors", summary: "Determinant, product, inverse, vectors on a grid.", gens: ["matrice-produit", "vecteur-point"], games: [["portes", "The matrix vault", ["matrice-produit"]], ["pirogue", "Navigator", ["vecteur-point"]]] },
      { slug: "statistics", title: "Statistics, probability and sets", summary: "Averages, probability and Venn diagrams.", gens: ["stats", "proba", "ensembles", "frequences"], games: [["tambours", "Survey of the village", ["stats", "ensembles"]], ["marche", "Lucky draw?", ["proba"]], ["tambours", "Cumulative frequency", ["frequences"]]] },
      { slug: "additional", title: "Additional mathematics", summary: "Polynomials, counting, calculus, motion.", subject: "ADD_MATH", gens: ["reste-polynome", "somme-produit", "denombrement", "derivee-poly", "integrale:2", "cinematique", "signe-trinome", "valeurs-trigo", "equation-trigo:2", "droite-lecture", "distance-milieu", "extremum"], games: [["loupe", "Roots and remainders", ["reste-polynome", "somme-produit"]], ["mont", "Slopes and areas", ["derivee-poly", "integrale:2"]], ["pirogue", "Full speed on the Mungo", ["cinematique"]], ["tambours", "Count the ways", ["denombrement"]], ["pirogue", "Above or below zero", ["signe-trinome"]], ["tambours", "Exact angles", ["valeurs-trigo", "equation-trigo:2"]], ["portes", "Lines and midpoints", ["droite-lecture", "distance-milieu"]], ["atelier", "Parallel lines", ["manip-parallele"]], ["mont", "Turning points", ["extremum"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Guardian of Mount Fako", gens: ["equation-produit", "interets", "trigo-rapport", "matrice-produit", "proba", "formule", "stats"] }],
  },
  // ───────────── Lycée francophone ─────────────
  {
    curriculum: "CM-FR", level: "SECONDE", locale: "fr", name: "Seconde", subject: "MATH",
    chapters: [
      { slug: "reels-intervalles", title: "Réels et intervalles", summary: "Comparer des réels, écrire et combiner des intervalles.", gens: ["intervalles", "reels-ranger", "radicaux", "valeur-absolue"], games: [["paires", "Crochets en couple", ["intervalles"]], ["mont", "La corniche des réels", ["reels-ranger", "radicaux"]], ["atelier", "Les crochets du géomètre", ["manip-intervalle"]], ["portes", "La distance au centre", ["valeur-absolue"]]] },
      { slug: "trinome", title: "Trinômes et systèmes", summary: "Somme et produit des racines, signe, systèmes.", gens: ["somme-produit", "signe-trinome", "factoriser", "systeme", "systeme-marche", "reste-polynome", "regionnement"], games: [["loupe", "Les racines cachées", ["somme-produit", "factoriser"]], ["pirogue", "Au-dessus de l'eau", ["signe-trinome"]], ["marche", "Le marché de Sandaga", ["systeme", "systeme-marche"]], ["atelier", "La règle des signes", ["manip-signe"]], ["loupe", "La racine évidente", ["reste-polynome"]], ["pirogue", "Les zones du plan", ["regionnement"]]] },
      { slug: "fonctions", title: "Fonctions de référence", summary: "Reconnaître une courbe, comparer, trouver une image.", gens: ["courbe-reference", "affine-image", "croissance-ranger", "parite"], games: [["loupe", "Qui a tracé cette courbe ?", ["courbe-reference"]], ["mont", "La course des fonctions", ["croissance-ranger", "affine-image"]], ["atelier", "Le sculpteur de paraboles", ["manip-parabole"]], ["marche", "Paire ou impaire ?", ["parite"]]] },
      { slug: "vecteurs-droites", title: "Vecteurs et droites", summary: "Placer un point, reconnaître la colinéarité, lire une droite.", gens: ["vecteur-point", "colinearite", "distance-milieu", "droite-lecture", "barycentre", "transformations", "homothetie"], games: [["pirogue", "Les vents de Kribi", ["vecteur-point"]], ["marche", "Même direction ?", ["colinearite"]], ["portes", "Le géomètre de Ngaoundéré", ["droite-lecture", "distance-milieu"]], ["atelier", "Les routes de Garoua", ["manip-droite", "manip-parallele"]], ["mont", "Le point d'équilibre", ["barycentre"]], ["tambours", "Tourner, glisser, renverser", ["transformations", "homothetie"]]] },
      { slug: "trigonometrie", title: "Cercle trigonométrique", summary: "Radians, points du cercle et valeurs remarquables.", gens: ["cercle-trigo:2", "radians:2", "valeurs-trigo:2"], games: [["tambours", "La ronde des angles", ["cercle-trigo:2", "radians:2"]], ["paires", "Cosinus et sinus", ["valeurs-trigo:2"]], ["atelier", "La boussole du cercle", ["manip-cercle:2"]]] },
      { slug: "statistiques-espace", title: "Statistiques et espace", summary: "Moyenne, écart type, droites et plans du cube.", gens: ["stats", "ecart-type", "positions-espace"], games: [["tambours", "Les notes du trimestre", ["stats", "ecart-type"]], ["marche", "Le cube de Bafoussam", ["positions-espace"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Colosse de Rhumsiki", gens: ["intervalles", "signe-trinome", "courbe-reference", "vecteur-point", "cercle-trigo:2", "somme-produit", "droite-lecture"] }],
  },
  {
    curriculum: "CM-FR", level: "PREMIERE", locale: "fr", name: "Première", subject: "MATH",
    chapters: [
      { slug: "pourcentages", title: "Pourcentages et évolutions", summary: "Coefficients multiplicateurs, évolutions successives, intérêts.", gens: ["evolutions", "interets", "pourcentage"], games: [["marche", "Les prix s'envolent", ["evolutions"]], ["tambours", "La tontine", ["interets", "evolutions"]], ["loupe", "Le bon pourcentage", ["pourcentage"]]] },
      { slug: "suites", title: "Suites numériques", summary: "Suites arithmétiques et géométriques.", gens: ["suite-terme", "suite-nature", "suite-somme"], games: [["mont", "De marche en marche", ["suite-terme", "suite-somme"]], ["marche", "Le tri des suites", ["suite-nature"]], ["atelier", "Les marches qui montent", ["manip-suite"]]] },
      { slug: "derivation", title: "Dérivation", summary: "Dériver un polynôme, tangente, extremum.", gens: ["derivee-poly", "tangente", "extremum", "rentabilite"], games: [["forge", "L'atelier de la dérivée", ["derivee-poly"]], ["mont", "Au sommet de la courbe", ["extremum", "tangente"]], ["atelier", "La tangente qui pivote", ["manip-tangente", "manip-sommet"]], ["marche", "Le seuil de rentabilité", ["rentabilite"]]] },
      { slug: "equations", title: "Équations et inéquations", summary: "Second degré et systèmes.", gens: ["somme-produit", "signe-trinome", "systeme", "equation-1:2", "systeme-marche"], games: [["pirogue", "Les eaux du Nyong", ["signe-trinome"]], ["loupe", "Somme, produit, racines", ["somme-produit", "systeme"]], ["atelier", "La droite des signes", ["manip-signe"]], ["marche", "Le problème du marché", ["systeme-marche", "equation-1:2"]]] },
      { slug: "denombrement", title: "Dénombrement et probabilités", summary: "Choisir l'outil, compter, calculer une probabilité.", gens: ["denombrement-outil", "denombrement", "proba"], games: [["marche", "Ordre ou pas ordre ?", ["denombrement-outil"]], ["tambours", "Combien de possibilités ?", ["denombrement", "proba"]], ["atelier", "Le triangle de Pascal", ["manip-pascal"]]] },
      { slug: "trigonometrie", title: "Trigonométrie", summary: "Mesure principale, valeurs remarquables, équations.", tracks: SCI, gens: ["cercle-trigo", "valeurs-trigo", "equation-trigo"], games: [["paires", "Le bal du cercle", ["valeurs-trigo"]], ["tambours", "Un tour de plus", ["cercle-trigo", "equation-trigo"]], ["atelier", "Les solutions sur le cercle", ["manip-equation-trigo", "manip-cercle"]]] },
      { slug: "produit-scalaire", title: "Produit scalaire et géométrie", summary: "Produit scalaire, distances, espace.", tracks: SCI, gens: ["scalaire", "distance-milieu", "vecteurs-3d:2", "barycentre", "transformations", "positions-espace", "sphere"], games: [["portes", "L'angle droit", ["scalaire"]], ["pirogue", "Cap dans l'espace", ["vecteurs-3d:2", "distance-milieu"]], ["mont", "Barycentres", ["barycentre"]], ["tambours", "Rotations", ["transformations"]], ["portes", "La sphère et le cube", ["sphere", "positions-espace"]]] },
      { slug: "limites", title: "Limites de fonctions", summary: "Polynômes et fonctions rationnelles.", tracks: SCI, gens: ["limites", "fonction-rationnelle"], games: [["loupe", "Loin, très loin", ["limites"]], ["pirogue", "Les asymptotes", ["fonction-rationnelle"]]] },
    ],
    bosses: [
      { slug: "boss", name: "Le Maître des suites", gens: ["evolutions", "suite-terme", "derivee-poly", "denombrement", "signe-trinome", "suite-somme", "extremum"] },
      { slug: "boss-sciences", name: "Le Gardien du cercle", tracks: SCI, gens: ["valeurs-trigo", "scalaire", "limites", "equation-trigo", "tangente", "cercle-trigo", "vecteurs-3d:2"] },
    ],
  },
  {
    curriculum: "CM-FR", level: "TERMINALE", locale: "fr", name: "Terminale", subject: "MATH",
    chapters: [
      { slug: "suites", title: "Suites et placements", summary: "Termes, sommes, intérêts et évolutions.", gens: ["suite-terme", "suite-somme", "interets", "evolutions", "suite-nature"], games: [["mont", "Les marches de Bandjoun", ["suite-terme", "suite-somme"]], ["marche", "Le banquier de Bafoussam", ["interets", "evolutions"]], ["atelier", "Les colonnes de la suite", ["manip-suite"]], ["mont", "Arithmétique ou géométrique ?", ["suite-nature", "suite-terme"]]] },
      { slug: "fonctions", title: "Étude de fonctions", summary: "Dérivée, tangente, extremum.", gens: ["derivee-poly", "tangente", "extremum", "rentabilite"], games: [["forge", "La lame de la dérivée", ["derivee-poly", "tangente"]], ["mont", "Crêtes et vallées", ["extremum"]], ["atelier", "Le pivot de la tangente", ["manip-tangente", "manip-sommet"]], ["marche", "Coût, recette, bénéfice", ["rentabilite"]]] },
      { slug: "statistiques", title: "Statistiques à deux variables", summary: "Point moyen, droite de Mayer, moyenne et médiane.", gens: ["point-moyen", "stats", "frequences", "ecart-type"], games: [["loupe", "Le nuage de points", ["point-moyen"]], ["tambours", "Le pouls des données", ["stats"]], ["marche", "Dispersion", ["ecart-type", "frequences"]]] },
      { slug: "probabilites", title: "Dénombrement et probabilités", summary: "Compter pour calculer une probabilité.", gens: ["denombrement-outil", "denombrement", "proba"], games: [["marche", "Quel outil ?", ["denombrement-outil"]], ["portes", "Les portes du hasard", ["denombrement", "proba"]], ["atelier", "Le triangle de Pascal", ["manip-pascal"]]] },
      { slug: "limites-derivees", title: "Limites et dérivées", summary: "Limites, dérivées de produits, quotients et composées.", tracks: SCI, gens: ["limites", "derivee-composee", "fonction-rationnelle", "tvi", "suite-limite"], games: [["pirogue", "Vers l'horizon", ["limites"]], ["forge", "La chaîne des dérivées", ["derivee-composee"]], ["loupe", "Asymptotes et branches", ["fonction-rationnelle"]], ["mont", "Il faut bien passer par là", ["tvi"]], ["pirogue", "Où va la suite ?", ["suite-limite"]]] },
      { slug: "ln-exp", title: "Logarithme et exponentielle", summary: "Propriétés, équations et ensemble de validité.", tracks: SCI, gens: ["ln-simplifier", "ln-exp-equation"], games: [["portes", "Les jumeaux ln et exp", ["ln-simplifier"]], ["loupe", "La racine interdite", ["ln-exp-equation"]], ["atelier", "Le domaine du logarithme", ["manip-ln"]]] },
      { slug: "integrales", title: "Primitives et intégrales", summary: "Trouver une primitive, calculer une aire.", tracks: SCI, gens: ["primitive", "integrale"], games: [["loupe", "Remonter le temps", ["primitive"]], ["forge", "L'aire sous la courbe", ["integrale"]], ["atelier", "La primitive au compas", ["manip-primitive"]]] },
      { slug: "complexes", title: "Nombres complexes", summary: "Placer, calculer, module et argument.", tracks: SCI, gens: ["complexe-point", "complexe-calcul", "module-argument", "racines-complexes"], games: [["pirogue", "Navigation complexe", ["complexe-point"]], ["paires", "Module et argument", ["module-argument"]], ["portes", "Le code de i", ["complexe-calcul"]], ["atelier", "La rose des arguments", ["manip-argument"]], ["forge", "Racines dans ℂ", ["racines-complexes"]]] },
      { slug: "geometrie-espace", title: "Géométrie de l'espace", summary: "Plans, vecteur normal, distance et produit vectoriel.", tracks: ["C", "D", "E", "TI"], gens: ["vecteurs-3d", "plans-3d"], games: [["pirogue", "Le plan et le point", ["plans-3d"]], ["portes", "Produit vectoriel", ["vecteurs-3d"]]] },
      { slug: "probabilites-avancees", title: "Probabilités conditionnelles et lois", summary: "Arbres, loi binomiale, espérance.", tracks: SCI, gens: ["arbre-proba", "binomiale", "esperance"], games: [["mont", "L'arbre à palabres", ["arbre-proba"]], ["tambours", "Succès ou échec", ["binomiale", "esperance"]], ["atelier", "Les chemins de l'arbre", ["manip-chemins"]]] },
      { slug: "equations-differentielles", title: "Équations différentielles", summary: "y′ = ay + b et y″ + ω²y = 0.", tracks: ["C", "D", "E"], gens: ["equa-diff"], games: [["tambours", "La fonction qui se dérive", ["equa-diff"]]] },
      { slug: "arithmetique-coniques", title: "Arithmétique et coniques", summary: "Congruences, ellipse, hyperbole et parabole.", tracks: ["C", "E"], gens: ["congruences", "coniques", "bezout", "similitude"], games: [["loupe", "Le reste ne ment pas", ["congruences"]], ["paires", "Ellipse ou hyperbole ?", ["coniques"]], ["tambours", "Bézout et Gauss", ["bezout"]], ["pirogue", "Tourner et agrandir", ["similitude"]]] },
      { slug: "algebre-lineaire", title: "Algèbre linéaire", summary: "Image, noyau et rang d'une application linéaire du plan.", tracks: ["C", "E"], gens: ["noyau-image"], games: [["forge", "Le noyau de f", ["noyau-image"]]] },
      { slug: "graphes", title: "Théorie des graphes", summary: "Degrés, chaînes eulériennes et matrice d'adjacence.", tracks: ["D"], gens: ["graphes"], games: [["marche", "Les routes du Nord", ["graphes"]]] },
    ],
    bosses: [
      { slug: "boss", name: "L'Ancien du palais de Foumban", gens: ["suite-terme", "extremum", "point-moyen", "denombrement", "evolutions", "derivee-poly", "suite-somme"] },
      { slug: "boss-sciences", name: "Le Dragon de l'infini", tracks: SCI, gens: ["limites", "ln-exp-equation", "integrale", "complexe-calcul", "arbre-proba", "derivee-composee", "module-argument"] },
    ],
  },
  // ───────────── Sixth Form ─────────────
  {
    curriculum: "CM-EN", level: "LOWER_SIXTH", locale: "en", name: "Lower Sixth", subject: "PURE_MATH",
    chapters: [
      { slug: "quadratics-polynomials", title: "Quadratics and polynomials", summary: "Roots, inequalities, remainder and factor theorems.", gens: ["somme-produit", "signe-trinome", "reste-polynome"], games: [["loupe", "Alpha and beta", ["somme-produit", "reste-polynome"]], ["pirogue", "Above the waterline", ["signe-trinome"]], ["atelier", "The sign line", ["manip-signe"]]] },
      { slug: "differentiation", title: "Differentiation", summary: "Rules, tangents, maxima and minima.", gens: ["derivee-poly", "derivee-composee", "tangente", "extremum"], games: [["forge", "Chain-rule forge", ["derivee-composee"]], ["mont", "Ridges and valleys", ["derivee-poly", "extremum", "tangente"]], ["atelier", "Turn the tangent", ["manip-tangente", "manip-sommet"]]] },
      { slug: "trigonometry", title: "Radians and trigonometry", summary: "Radians, arcs, exact values, equations.", gens: ["radians", "valeurs-trigo", "equation-trigo"], games: [["tambours", "Around the circle", ["radians", "equation-trigo"]], ["paires", "Exact partners", ["valeurs-trigo"]], ["atelier", "Solutions on the circle", ["manip-equation-trigo", "manip-radian"]]] },
      { slug: "exp-logs", title: "Exponentials and logarithms", summary: "Laws of logs, equations and domains.", gens: ["logarithmes", "ln-simplifier", "ln-exp-equation"], games: [["mont", "The log cabin", ["logarithmes", "ln-simplifier"]], ["portes", "The forbidden root", ["ln-exp-equation"]], ["atelier", "Where ln lives", ["manip-ln"]]] },
      { slug: "sequences", title: "Sequences and counting", summary: "Arithmetic and geometric sequences, permutations and combinations.", gens: ["suite-terme", "suite-nature", "denombrement"], games: [["marche", "Sort the sequences", ["suite-nature"]], ["tambours", "Term by term", ["suite-terme", "denombrement"]], ["atelier", "Build the sequence", ["manip-suite", "manip-pascal"]]] },
      { slug: "further", title: "Further mathematics: matrices and vectors", summary: "Determinant, inverse, vectors in 3D.", subject: "FURTHER_MATH", gens: ["matrice-produit", "vecteurs-3d", "plans-3d", "transformations"], games: [["portes", "The matrix gate", ["matrice-produit"]], ["pirogue", "Into the third dimension", ["vecteurs-3d"]], ["forge", "Planes and moves", ["plans-3d", "transformations"]]] },
      { slug: "numerical-logic", title: "Numerical methods and logic", summary: "Trap a root, home in on it, and reason with statements and relations.", gens: ["methodes-numeriques", "logique"], games: [["loupe", "Trap the root", ["methodes-numeriques"]], ["portes", "True or false gates", ["logique"]], ["mont", "Closer and closer", ["methodes-numeriques", "logique"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Sage of Lake Oku", gens: ["somme-produit", "derivee-composee", "valeurs-trigo", "logarithmes", "extremum", "ln-exp-equation", "radians"] }],
  },
  {
    curriculum: "CM-EN", level: "UPPER_SIXTH", locale: "en", name: "Upper Sixth", subject: "PURE_MATH",
    chapters: [
      { slug: "series", title: "Sequences, series and binomial", summary: "Sums, geometric series, binomial expansion.", gens: ["suite-somme", "serie-somme:2", "binome-newton"], games: [["mont", "Sum to the summit", ["suite-somme", "serie-somme:2"]], ["forge", "The coefficient press", ["binome-newton"]]] },
      { slug: "integration", title: "Integration and differential equations", summary: "Antiderivatives, areas, first-order equations.", gens: ["primitive", "integrale", "equa-diff:2"], games: [["loupe", "Run it backwards", ["primitive"]], ["forge", "Area under the curve", ["integrale"]], ["tambours", "Growth and decay", ["equa-diff:2"]], ["atelier", "Draw the antiderivative", ["manip-primitive"]]] },
      { slug: "complex-numbers", title: "Complex numbers", summary: "Argand diagram, products, modulus and argument.", gens: ["complexe-point", "complexe-calcul", "module-argument"], games: [["pirogue", "Argand navigator", ["complexe-point"]], ["paires", "Modulus and argument", ["module-argument"]], ["portes", "The secret of i", ["complexe-calcul"]], ["atelier", "The argument compass", ["manip-argument"]]] },
      { slug: "vectors", title: "Vectors", summary: "Scalar and vector products in 3D.", gens: ["vecteurs-3d", "scalaire"], games: [["pirogue", "Flight over Buea", ["vecteurs-3d", "scalaire"]]] },
      { slug: "mechanics", title: "Mechanics", summary: "Uniform acceleration, momentum and collisions.", subject: "PURE_MATH_MECH", gens: ["cinematique", "quantite-mouvement", "plan-incline", "projectile", "travail-energie", "moments"], games: [["pirogue", "Braking distance", ["cinematique"]], ["tambours", "Collision course", ["quantite-mouvement"]], ["mont", "Down the slope", ["plan-incline", "travail-energie"]], ["pirogue", "Through the air", ["projectile", "moments"]]] },
      { slug: "statistics", title: "Statistics", summary: "Conditional probability, binomial distribution, mean and variance.", subject: "PURE_MATH_STAT", gens: ["arbre-proba", "binomiale", "esperance", "loi-normale", "poisson", "intervalle-confiance", "point-moyen"], games: [["mont", "The probability tree", ["arbre-proba"]], ["marche", "Success or failure", ["binomiale", "esperance"]], ["atelier", "Paths of the tree", ["manip-chemins"]], ["loupe", "Under the bell", ["loi-normale", "intervalle-confiance"]], ["tambours", "Rare events", ["poisson", "loi-normale"]], ["marche", "Line of best fit", ["point-moyen", "loi-normale"]]] },
      { slug: "further", title: "Further mathematics", summary: "Finite series, second-order equations, inverse matrices.", subject: "FURTHER_MATH", gens: ["serie-somme", "equa-diff", "matrice-produit", "coordonnees-polaires", "mhs", "plans-3d", "transformations", "coniques"], games: [["tambours", "Simple harmonic beat", ["equa-diff"]], ["portes", "The series vault", ["serie-somme", "matrice-produit"]], ["forge", "Polar and oscillating", ["coordonnees-polaires", "mhs"]], ["loupe", "Planes and transformations", ["plans-3d", "transformations"]], ["loupe", "Conics, two ways", ["coniques", "coordonnees-polaires"]]] },
    ],
    bosses: [{ slug: "boss", name: "The Infinite Guardian", gens: ["binome-newton", "integrale", "module-argument", "primitive", "complexe-calcul", "vecteurs-3d", "equa-diff:2"] }],
  },
  // ───────────── Technique (classes fermées à l'inscription) ─────────────
  {
    curriculum: "CM-TECH", level: "CAP", locale: "fr", name: "CAP", subject: "MATH",
    chapters: [
      { slug: "calcul-professionnel", title: "Calcul professionnel", summary: "Fractions, pourcentages, proportions et conversions.", gens: ["fraction-calcul", "pourcentage", "proportion", "conversion"], games: [["forge", "L'établi du calcul", ["fraction-calcul", "conversion"]], ["marche", "Le devis du chantier", ["pourcentage", "proportion"]]] },
      { slug: "geometrie-atelier", title: "Géométrie d'atelier", summary: "Triangle rectangle, aires et volumes.", gens: ["pythagore", "trigo-rapport", "perimetre-aire", "volume"], games: [["forge", "Tout est d'équerre", ["pythagore", "trigo-rapport"]], ["portes", "Coffrage et béton", ["volume", "perimetre-aire"]]] },
      { slug: "gestion", title: "Commerce et gestion", summary: "Bénéfice, intérêts et amortissement.", gens: ["commerce", "interets:2", "amortissement"], games: [["marche", "La quincaillerie", ["commerce", "interets:2"]], ["tambours", "La machine vieillit", ["amortissement"]]] },
      { slug: "equations", title: "Équations", summary: "Résoudre et repérer une erreur.", gens: ["equation-1:2", "erreur-equation"], games: [["loupe", "Contrôle qualité", ["erreur-equation"]], ["portes", "L'inconnue du plan", ["equation-1:2"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Maître forgeron", gens: ["fraction-calcul", "pythagore", "commerce", "equation-1:2", "proportion", "volume", "amortissement"] }],
  },
  {
    curriculum: "CM-TECH", level: "PREMIERE_TECH", locale: "fr", name: "Première technique", subject: "MATH",
    chapters: [
      { slug: "calcul-numerique", title: "Calcul numérique", summary: "Fractions, pourcentages et évolutions.", gens: ["fraction-calcul", "evolutions"], games: [["forge", "Le banc d'essai", ["fraction-calcul"]], ["marche", "Hausse des matériaux", ["evolutions"]]] },
      { slug: "fonctions-affines", title: "Fonctions affines", summary: "Image, antécédent, lecture d'une droite.", gens: ["affine-image", "droite-lecture"], games: [["mont", "La rampe", ["droite-lecture", "affine-image"]]] },
      { slug: "trigonometrie", title: "Trigonométrie", summary: "Triangle rectangle et valeurs remarquables.", gens: ["trigo-rapport", "valeurs-trigo:2", "radians:2"], games: [["loupe", "La pente du toit", ["trigo-rapport"]], ["paires", "Angles et valeurs", ["valeurs-trigo:2"]]] },
      { slug: "interets", title: "Intérêts et amortissement", summary: "Intérêts simples et composés, amortissement.", gens: ["interets", "amortissement", "suite-terme:2"], games: [["marche", "Le prêt de l'atelier", ["interets", "amortissement"]], ["mont", "Mensualité après mensualité", ["suite-terme:2"]]] },
      { slug: "derivee", title: "Dérivée et optimum", summary: "Dériver, trouver un maximum ou un minimum.", gens: ["derivee-poly", "extremum"], games: [["forge", "Le meilleur réglage", ["extremum", "derivee-poly"]]] },
      { slug: "statistiques", title: "Statistiques", summary: "Moyenne, médiane, point moyen.", gens: ["stats", "point-moyen", "ecart-type"], games: [["tambours", "Les pièces contrôlées", ["stats", "point-moyen"]], ["tambours", "L'écart type", ["ecart-type"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Chef de chantier", gens: ["evolutions", "affine-image", "trigo-rapport", "interets", "derivee-poly", "stats", "extremum"] }],
  },
  {
    curriculum: "CM-TECH", level: "TERMINALE_TECH", locale: "fr", name: "Terminale technique", subject: "MATH",
    chapters: [
      { slug: "complexes", title: "Nombres complexes", summary: "Placer, calculer, module et argument.", gens: ["complexe-point", "complexe-calcul", "module-argument"], games: [["pirogue", "Le plan des signaux", ["complexe-point"]], ["paires", "Amplitude et phase", ["module-argument"]], ["portes", "Le circuit de i", ["complexe-calcul"]]] },
      { slug: "fonctions", title: "Étude de fonctions", summary: "Dérivée, tangente, optimum.", gens: ["derivee-poly", "tangente", "extremum"], games: [["mont", "Le point de réglage", ["extremum", "tangente"]], ["forge", "L'outil dérivée", ["derivee-poly"]]] },
      { slug: "statistiques", title: "Ajustement linéaire", summary: "Point moyen et droite de Mayer.", gens: ["point-moyen", "stats"], games: [["loupe", "La droite de Mayer", ["point-moyen", "stats"]]] },
      { slug: "finance", title: "Emprunts et placements", summary: "Intérêts, sommes et amortissement.", gens: ["interets", "suite-somme", "amortissement", "emprunt"], games: [["marche", "Investir dans l'atelier", ["interets", "amortissement"]], ["mont", "La somme des annuités", ["suite-somme"]], ["marche", "Le tableau d'amortissement", ["emprunt", "interets"]]] },
      { slug: "coniques", title: "Coniques", summary: "Reconnaître, foyers et excentricité.", gens: ["coniques"], games: [["forge", "La voûte elliptique", ["coniques"]]] },
    ],
    bosses: [{ slug: "boss", name: "L'Ingénieur en chef", gens: ["complexe-calcul", "extremum", "point-moyen", "interets", "module-argument", "coniques", "derivee-poly"] }],
  },
  {
    curriculum: "CM-TECH", level: "BT", locale: "fr", name: "Brevet de technicien", subject: "MATH",
    chapters: [
      { slug: "polynomes", title: "Polynômes", summary: "Racine évidente, reste, somme et produit, signe.", gens: ["reste-polynome", "somme-produit", "signe-trinome"], games: [["loupe", "La racine évidente", ["reste-polynome", "somme-produit"]], ["pirogue", "La ligne de flottaison", ["signe-trinome"]]] },
      { slug: "complexes", title: "Nombres complexes", summary: "Calculer, module et argument.", gens: ["complexe-calcul", "module-argument", "complexe-point"], games: [["portes", "Impédances", ["complexe-calcul", "complexe-point"]], ["paires", "Module et phase", ["module-argument"]]] },
      { slug: "coniques", title: "Coniques", summary: "Reconnaître, foyers et excentricité.", gens: ["coniques"], games: [["forge", "Le gabarit des courbes", ["coniques"]]] },
      { slug: "statistiques", title: "Statistique à deux variables", summary: "Point moyen, droite de Mayer.", gens: ["point-moyen", "affine-image"], games: [["tambours", "Le réglage de la presse", ["point-moyen", "affine-image"]]] },
      { slug: "fonctions", title: "Fonctions", summary: "Dérivée et optimum.", gens: ["derivee-poly", "extremum"], games: [["mont", "Le rendement maximal", ["extremum", "derivee-poly"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Gardien de l'usine", gens: ["reste-polynome", "complexe-calcul", "coniques", "point-moyen", "signe-trinome", "extremum", "module-argument"] }],
  },
  {
    curriculum: "CM-CONCOURS", level: "CONCOURS_BEPC", locale: "fr", name: "Concours niveau BEPC", subject: "MATH",
    chapters: [
      { slug: "calcul-numerique", title: "Calcul numérique", summary: "Fractions, puissances et racines carrées, vite et juste.", gens: ["fraction-calcul", "puissances", "radicaux"], games: [["portes", "Le calcul du concours", ["fraction-calcul", "puissances"]], ["forge", "Racines et puissances", ["radicaux", "puissances"]]] },
      { slug: "equations", title: "Équations et systèmes", summary: "Équations du premier degré, systèmes et problèmes.", gens: ["equation-1", "systeme", "systeme-marche"], games: [["pirogue", "L'équation du jour", ["equation-1", "systeme"]], ["marche", "Le problème du marché", ["systeme-marche", "equation-1"]]] },
      { slug: "geometrie", title: "Géométrie", summary: "Pythagore, Thalès, distances et milieux.", gens: ["pythagore", "thales", "distance-milieu"], games: [["loupe", "Triangles du concours", ["pythagore", "thales"]], ["forge", "Distances et milieux", ["distance-milieu", "pythagore"]]] },
      { slug: "mesures", title: "Aires, volumes et conversions", summary: "Périmètres, aires, volumes et unités.", gens: ["perimetre-aire", "volume", "conversion"], games: [["mont", "Le terrain et la citerne", ["perimetre-aire", "volume"]], ["tambours", "Les bonnes unités", ["conversion", "volume"]]] },
      { slug: "statistiques", title: "Statistiques", summary: "Moyenne, médiane, effectifs.", gens: ["stats"], games: [["paires", "Les notes du concours", ["stats"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Jury du concours", gens: ["fraction-calcul", "equation-1", "pythagore", "perimetre-aire", "stats", "radicaux", "systeme"] }],
  },
  {
    curriculum: "CM-CONCOURS", level: "CONCOURS_BAC", locale: "fr", name: "Concours niveau Bac", subject: "MATH",
    chapters: [
      { slug: "analyse", title: "Analyse", summary: "Limites, dérivées, extremums, primitives et intégrales.", gens: ["limites", "derivee-poly", "derivee-composee", "extremum", "primitive", "integrale"], games: [["mont", "La courbe du concours", ["limites", "derivee-composee", "extremum"]], ["forge", "Aires sous la courbe", ["primitive", "integrale", "derivee-poly"]]] },
      { slug: "suites", title: "Suites", summary: "Termes, sommes et limites.", gens: ["suite-terme", "suite-somme", "suite-limite"], games: [["marche", "La suite du concours", ["suite-terme", "suite-somme", "suite-limite"]]] },
      { slug: "complexes-equa-diff", title: "Complexes et équations différentielles", summary: "Module, argument, équations dans ℂ, y′ = ay + b.", gens: ["module-argument", "racines-complexes", "equa-diff"], games: [["portes", "Le plan complexe", ["module-argument", "racines-complexes"]], ["pirogue", "L'équation qui évolue", ["equa-diff", "module-argument"]]] },
      { slug: "geometrie", title: "Géométrie", summary: "Coniques, similitudes, plans de l'espace.", gens: ["coniques", "similitude", "plans-3d"], games: [["loupe", "Formes du concours", ["coniques", "similitude", "plans-3d"]]] },
      { slug: "arithmetique", title: "Arithmétique", summary: "Congruences, Bézout et Gauss.", gens: ["congruences", "bezout"], games: [["tambours", "Les restes du concours", ["congruences", "bezout"]]] },
      { slug: "probabilites-statistiques", title: "Probabilités et statistiques", summary: "Arbres, loi binomiale, écart type, ajustement.", gens: ["proba", "arbre-proba", "binomiale", "ecart-type", "point-moyen"], games: [["paires", "Le tirage du concours", ["proba", "arbre-proba", "binomiale"]], ["tambours", "Les chiffres du concours", ["ecart-type", "point-moyen"]]] },
      { slug: "calcul", title: "Calcul et algèbre", summary: "Calcul mental, estimation, pourcentages, valeur absolue, ln et exp, matrices.", gens: ["calcul-mental", "estimation", "puissances", "evolutions", "valeur-absolue", "ln-exp-equation", "matrice-produit"], games: [["portes", "Calcul rapide", ["calcul-mental", "estimation", "puissances"]], ["marche", "Hausses et baisses", ["evolutions", "valeur-absolue"]], ["forge", "Logarithmes et matrices", ["ln-exp-equation", "matrice-produit"]]] },
      { slug: "mathematiques-professionnelles", title: "Mathématiques professionnelles", summary: "Escompte, emprunts, douane, doses de soins.", gens: ["escompte", "emprunt", "interets", "douane", "doses-soins"], games: [["marche", "La banque et l'emprunt", ["escompte", "emprunt", "interets"]], ["portes", "Au poste de douane", ["douane", "escompte"]], ["loupe", "Le calcul de l'infirmier", ["doses-soins", "douane"]]] },
    ],
    bosses: [{ slug: "boss", name: "Le Grand Jury", gens: ["derivee-composee", "suite-limite", "module-argument", "binomiale", "congruences", "integrale", "emprunt"] }],
  },
];
