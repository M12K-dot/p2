/** Les quatre salles du Comptoir, dans l'ordre où on les traverse. */
export const SALLES = [
  ["place", ["le-capital-initial", "le-marche-fluctuant", "l-investissement-risque", "le-grand-jeu-financier"]],
  ["guichets", ["la-dette", "la-banque", "le-contrat-dangereux", "le-dernier-solvable"]],
  ["salle", ["la-vente-aux-encheres", "la-double-ou-rien", "la-course-au-million", "le-marche-noir"]],
  ["cour", ["le-jeu-des-allumettes", "le-travail-force", "la-crise-economique"]],
] as const satisfies readonly (readonly [string, readonly string[]])[];
/** Ce que coûte une réponse ratée, mode par mode : rien, une part de sa mise, ou ce qui n'était pas à l'abri. */
export const MISE = new Set<string>(["le-capital-initial", "la-vente-aux-encheres", "l-investissement-risque"]), VERROU = new Set<string>(["la-course-au-million", "la-double-ou-rien"]);
/** La phrase de la fiche qui dit ce que coûte une réponse ratée. */
export const rateDe = (mode: string): "rate" | "rateMise" | "rateVerrou" | "rateFacture" => (MISE.has(mode) ? "rateMise" : VERROU.has(mode) ? "rateVerrou" : mode === "le-dernier-solvable" ? "rateFacture" : "rate");
