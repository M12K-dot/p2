/** Bibliothèque de l'arcade : chaque générateur existe en français et en anglais, sous la même clé. */
import { type Body, type Difficulty, type Gen, type Loc, type Rng, makeCtx } from "./core";
import { nombres } from "./gen-nombres";
import { college } from "./gen-college";
import { lycee } from "./gen-lycee";
import { mental } from "./gen-mental";
import { type EtapeName, etapeGens } from "./gen-etapes";
import { type MemoName, memoGens } from "./gen-memo";

/** Les types de question « de base » : un par compétence. */
const BASE = { ...nombres, ...college, ...lycee, ...mental };
export type BaseName = keyof typeof BASE & string;
/** Variantes d'une compétence : cartes mémo et étapes à remettre dans l'ordre. */
export type VariantName = MemoName | EtapeName;
export type ArcadeName = BaseName | VariantName;
const LIB: Record<ArcadeName, Gen> = { ...BASE, ...memoGens, ...etapeGens };
export type ArcadeKey = `${ArcadeName}.${Loc}.v1`;
export const BASE_NAMES = Object.keys(BASE) as BaseName[];
export const VARIANT_NAMES = [...Object.keys(memoGens), ...Object.keys(etapeGens)] as VariantName[];
export const ARCADE_NAMES = Object.keys(LIB) as ArcadeName[];
/** Compétence travaillée par un type de question : « memo-volume-base » et « volume » travaillent la même. */
export const baseOf = (n: ArcadeName): BaseName => (Object.hasOwn(BASE, n) ? n : n.replace(/^(memo|etapes)-/, "").replace(/-base$/, "")) as BaseName;

const split = (k: string) => /^(.+)\.(fr|en)\.v1$/.exec(k);
export function isArcadeKey(k: string): k is ArcadeKey {
  const m = split(k);
  return m !== null && Object.hasOwn(LIB, m[1]!);
}
/** Compétence de base d'une clé de générateur, ou null si ce n'est pas un jeu de l'arcade. */
export const baseOfKey = (k: string): BaseName | null => (isArcadeKey(k) ? baseOf(split(k)![1] as ArcadeName) : null);
export const arcadeKey = (name: ArcadeName, l: Loc): ArcadeKey => `${name}.${l}.v1`;
/** En anglais, « ; » entre deux coordonnées ou deux bornes devient une virgule. */
const english = <T>(x: T): T =>
  (typeof x === "string" ? x.replace(/ ; /g, ", ").replace(/ %/g, "%")
    : Array.isArray(x) ? x.map(english)
    : x !== null && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, english(v)]))
    : x) as T;
export function runArcade(k: ArcadeKey, r: Rng, d: Difficulty): Body {
  const m = split(k)!;
  const body = LIB[m[1] as ArcadeName](r, d, makeCtx(m[2] as Loc));
  const once = { ...body, solution: body.solution.filter((x, i) => body.solution.indexOf(x) === i) };
  return m[2] === "en" ? english(once) : once;
}
export const ARCADE_GENERATORS: readonly ArcadeKey[] = ARCADE_NAMES.flatMap((n) => [arcadeKey(n, "fr"), arcadeKey(n, "en")]);
