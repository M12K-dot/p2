export { ARCADE_NAMES, BASE_NAMES, MALIN_NAMES, JUGE_NAMES, MANIP_NAMES, PLATEAU_NAMES, QUETE_NAMES, SITU_NAMES, VARIANT_NAMES, arcadeKey, baseOf, baseOfKey, isArcadeKey, type ArcadeKey, type ArcadeName, type BaseName } from "./registry";
export { FOND, FOND_KINDS, fondNote, isShort, type FondKind } from "./memos-fond";
export { MEMOS, MEMO_KINDS, askOf, cardId, cardText, gameCards, memoOf, tipText, type Memo, type MemoCard, type MemoKind, type MemoTip } from "./memos";
export type { Loc } from "./core";
export type { Curve, Figure, Layout } from "./figures";
export { CLASSES, type ClassSpec, type Scene } from "./classes";
export { MORE_GAMES, QUEST_TITLES } from "./quests-by-class";
// Les chapitres construits (ARCADE_CHAPTERS) ne sont pas ici : ils ne servent qu'au
// chargement de la base, voir « @p2/pedagogy/arcade-content ».
export type { ArcadeChapter, ArcadeExercise, ArcadeGame } from "./build";
export { SKILL_NAMES } from "./skills";
export * from "./rewards";
export { ARCADE_PREFIX, isExtraChapter, isMemoChapter } from "./prefix";
