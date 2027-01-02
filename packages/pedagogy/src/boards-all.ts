/** Les deux familles de plateaux vues ensemble : ce qu'on envoie au navigateur, puis la bonne réponse après la correction. */
import { boardOf, solutionOf, type Board, type BoardSolution, type BoardSpec } from "./boards";
import { PLUS_TYPES, plusBoardOf, plusSolutionOf, type PlusBoard, type PlusSolution, type PlusSpec } from "./boards-plus";

export type AnyBoardSpec = BoardSpec | PlusSpec;
export type AnyBoard = Board | PlusBoard;
export type AnySolution = BoardSolution | PlusSolution;
const PLUS = new Set<string>(PLUS_TYPES);
export const isPlus = (s: { type: string }): s is PlusSpec => PLUS.has(s.type);
export const anyBoardOf = (s: AnyBoardSpec): AnyBoard => (isPlus(s) ? plusBoardOf(s) : boardOf(s));
export const anySolutionOf = (s: AnyBoardSpec): AnySolution => (isPlus(s) ? plusSolutionOf(s) : solutionOf(s));
