/** Les quatre murs du Hangar, et les affiches collées sur chacun. */
export const MURS = [
  ["place", ["les-six-roles", "le-match-multidisciplinaire", "la-rotation", "le-remplacement"]],
  ["autre", ["la-passe-decisive", "le-passe-aveugle", "le-coach", "la-combinaison"]],
  ["point", ["le-service-decisif", "le-blocage", "la-reception", "la-synchronisation"]],
  ["match", ["la-remontee", "le-match-de-rivalite", "le-championnat-national"]],
] as const satisfies readonly (readonly [string, readonly string[]])[];
/** La phrase de la fiche qui dit ce que fait une réponse ratée. Au banc, les guerriers suivent un conseil, pas une réponse. */
export const rateDe = (mode: string): "rateCoach" | "rateEquipe" => (mode === "le-coach" ? "rateCoach" : "rateEquipe");
