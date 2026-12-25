/**
 * Point d'entrée pour le navigateur : lire et réécrire une saisie, rien
 * d'autre. Les générateurs et les réponses attendues restent sur le serveur.
 */
export { evalPoly } from "./expr";
export { formatPoly, formatReal } from "./format";
export { parseRootSet, parseSingle } from "./answers";
export { formatDecimal, readError, readThousands } from "./reading";
export { arity, tryClaim, type Claim, type Trial } from "./claims";
export { ARCADE_PREFIX, isExtraChapter } from "./arcade/prefix";
