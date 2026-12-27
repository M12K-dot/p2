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
// Physique et chimie : de quoi faire réagir un plateau sous les doigts. Lois et écritures seulement, aucune réponse.
export { GATES, solveCircuit, type CompKind, type Gate, type Placed } from "./circuit";
export { VALENCE, parseMol, type Mol } from "./molecule";
export type { LabView } from "./labo";
export { fighterOf, shortName, type Fighter, type Look } from "./fighters";
export { auraOf } from "./tournament";
