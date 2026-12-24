export { ARCADE_NAMES, arcadeKey, isArcadeKey, type ArcadeKey, type ArcadeName } from "./registry";
export type { Loc } from "./core";
export type { Curve, Figure, Layout } from "./figures";
export { CLASSES, type ClassSpec, type Scene } from "./classes";
// Les chapitres construits (ARCADE_CHAPTERS) ne sont pas ici : ils ne servent qu'au
// chargement de la base, voir « @p2/pedagogy/arcade-content ».
export type { ArcadeChapter, ArcadeExercise, ArcadeGame } from "./build";
export { SKILL_NAMES } from "./skills";
export * from "./rewards";
export { ARCADE_PREFIX } from "./prefix";
