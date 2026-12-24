/**
 * Dictionnaire des erreurs reconnues. Chaque code est détecté par calcul
 * dans validate.ts ; ici on ne fait qu'expliquer, en français simple.
 */
type Vars = Record<string, string>;
type Entry = { label: string; explain: (v: Vars) => string; method: string };

const FORMULE = "Δ = b² − 4ac, puis si Δ > 0 : x₁ = (−b − √Δ)/(2a) et x₂ = (−b + √Δ)/(2a) ; si Δ = 0 : x₀ = −b/(2a) ; si Δ < 0 : aucune solution réelle.";

export const ERRORS = {
  APPROXIMATION: {
    label: "Valeur approchée au lieu de la valeur exacte",
    explain: (v) => `Ta valeur est proche, mais c'est une approximation. La valeur exacte est ${v.expected}. Garde la racine carrée sous forme exacte.`,
    method: "Simplifie √Δ (par exemple √12 = 2√3) au lieu de la remplacer par un nombre à virgule.",
  },
  SIGN_ERROR: {
    label: "Erreur de signe",
    explain: (v) => `Tu as le bon nombre mais avec le mauvais signe. La bonne réponse est ${v.expected}.`,
    method: "Relis chaque signe « − », surtout devant une parenthèse.",
  },
  DELTA_SIGN: {
    label: "Δ calculé avec + 4ac",
    explain: (v) => `Tu as additionné 4ac au lieu de le soustraire. Avec a = ${v.a}, b = ${v.b}, c = ${v.c} : Δ = b² − 4ac = ${v.delta}.`,
    method: "Δ = b² − 4ac : c'est toujours une soustraction, puis on applique la règle des signes au produit 4ac.",
  },
  SQUARE_OF_NEGATIVE: {
    label: "Carré d'un nombre négatif mal calculé",
    explain: (v) => `Quand b est négatif, b² est positif. Ici b = ${v.b}, donc b² = (${v.b})² est positif, et Δ = ${v.delta}.`,
    method: "Écris toujours b² avec des parenthèses : (−3)² = 9, alors que −3² = −9.",
  },
  FORGOT_SQUARE: {
    label: "b non élevé au carré",
    explain: (v) => `Tu as utilisé b au lieu de b². Avec b = ${v.b}, Δ = ${v.delta}.`,
    method: "Le premier terme de Δ est b², le carré du coefficient de x.",
  },
  DELTA_FACTOR: {
    label: "Facteur 4 oublié dans Δ",
    explain: (v) => `Le terme à soustraire est 4ac, pas 2ac. Ici Δ = ${v.delta}.`,
    method: "Δ = b² − 4·a·c.",
  },
  COUNT_RULE: {
    label: "Nombre de solutions mal déduit du signe de Δ",
    explain: (v) => `Ici Δ = ${v.delta}, qui est ${v.sign}. ${v.sign === "positif" ? "Il y a donc deux solutions distinctes." : v.sign === "nul" ? "Il y a donc une seule solution (dite double)." : "Il n'y a donc aucune solution réelle."}`,
    method: "Δ > 0 : deux solutions ; Δ = 0 : une solution ; Δ < 0 : aucune solution réelle.",
  },
  MISSED_ROOTS: {
    label: "Solutions oubliées",
    explain: (v) => `Tu as répondu qu'il n'y a pas de solution, mais ${v.delta !== undefined ? `Δ = ${v.delta} ≥ 0, donc` : ""} l'équation en a : ${v.expected}.`,
    method: "Calcule toujours Δ avant de conclure. Seul Δ < 0 donne S = ∅.",
  },
  ROOTS_WITH_NEGATIVE_DELTA: {
    label: "Solutions données alors que Δ < 0",
    explain: (v) => `${v.delta !== undefined ? `Ici Δ = ${v.delta} est négatif : ` : ""}on ne peut pas prendre la racine carrée d'un nombre négatif, donc il n'y a aucune solution réelle (S = ∅).`,
    method: "Si Δ < 0, on s'arrête : S = ∅.",
  },
  MISSING_ROOT: {
    label: "Une solution manque",
    explain: (v) => `Ce que tu as trouvé est juste, mais il manque une solution. L'ensemble complet est ${v.expected}.`,
    method: "Si Δ > 0, il y a deux solutions : calcule x₁ avec −√Δ et x₂ avec +√Δ.",
  },
  EXTRA_ROOT: {
    label: "Valeur en trop",
    explain: (v) => `Tu as donné une valeur qui n'est pas solution. L'ensemble des solutions est ${v.expected}.`,
    method: "Vérifie chaque valeur en la remplaçant dans l'équation : le résultat doit être 0.",
  },
  SIGN_ERROR_B: {
    label: "−b oublié dans la formule",
    explain: (v) => `Tes valeurs sont les opposées des bonnes : tu as utilisé b au lieu de −b. La bonne réponse est ${v.expected}.`,
    method: FORMULE,
  },
  FORGOT_2A: {
    label: "Division par a au lieu de 2a",
    explain: (v) => `Tu as divisé par a au lieu de 2a. La bonne réponse est ${v.expected}.`,
    method: FORMULE,
  },
  FORGOT_SQRT: {
    label: "Δ utilisé à la place de √Δ",
    explain: (v) => `Dans la formule, on utilise la racine carrée de Δ, pas Δ lui-même. La bonne réponse est ${v.expected}.`,
    method: FORMULE,
  },
  A_ZERO: {
    label: "a ne peut pas être nul",
    explain: () => "Si a = 0, l'équation n'est plus du second degré. a est le coefficient de x².",
    method: "Mets l'équation sous la forme ax² + bx + c = 0, puis lis a devant x², b devant x et c seul.",
  },
  ORDER_COEFF: {
    label: "a et c inversés",
    explain: () => "Tu as échangé a et c. a est le coefficient de x², c est le terme sans x.",
    method: "Range d'abord l'équation dans l'ordre x², puis x, puis le nombre seul.",
  },
  SIGN_COEFF: {
    label: "Signe d'un coefficient",
    explain: (v) => `Le signe est faux pour ${v.which}. Le signe « − » devant un terme fait partie du coefficient.`,
    method: "Dans x² − 5x + 6 = 0, b = −5 (et non 5).",
  },
  INVALID_IN_CONTEXT: {
    label: "Solution de l'équation, mais pas du problème",
    explain: (v) => `Cette valeur vérifie bien l'équation, mais elle ne convient pas au problème : ${v.reason} La réponse est ${v.expected}.`,
    method: "Après avoir résolu l'équation, relis la question et garde seulement les solutions qui ont un sens (longueur positive, nombre entier…).",
  },
  NOT_EQUIVALENT: {
    label: "Expression non équivalente",
    explain: (v) => `Ton expression n'est pas égale à celle attendue (${v.expected}).`,
    method: "Développe et réduis chaque expression, puis compare terme à terme.",
  },
  SWAPPED_XY: {
    label: "Abscisse et ordonnée inversées",
    explain: (v) => `Tu as échangé les deux coordonnées. Le point est ${v.expected}.`,
    method: "On avance d'abord sur l'axe horizontal (abscisse), puis on monte ou on descend (ordonnée).",
  },
} satisfies Record<string, Entry>;

export type ErrorCode = keyof typeof ERRORS;
