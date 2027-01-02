/** Les quatre salles de la Case aux Perles, et les modes qu'on y joue. */
export const SALLES = [
  ["regards", ["la-carte-manquante", "la-memoire-eclair", "le-memo-collectif", "le-tournoi-de-memoire"]],
  ["reflexes", ["le-signal", "le-duel-de-reflexes", "le-classement-eclair", "la-reconnaissance-sonore"]],
  ["tissage", ["le-jeu-de-correspondance", "la-carte-interdite", "la-serie-incomplete", "la-carte-surprise"]],
  ["natte", ["la-bataille-des-cartes", "le-champion-contre-tous", "le-grand-karuta"]],
] as const satisfies readonly (readonly [string, readonly string[]])[];
/** Modes où la salle entière avance ensemble : les guerriers n'y aident que si un élève réussit. */
export const ENSEMBLE = new Set<string>(["la-serie-incomplete", "le-memo-collectif", "la-bataille-des-cartes", "le-champion-contre-tous", "le-grand-karuta"]);
