/** Bibliothèque de l'arcade : chaque générateur existe en français et en anglais, sous la même clé. */
import { type Body, type Difficulty, type Gen, type Loc, type Rng, makeCtx } from "./core";
import { nombres } from "./gen-nombres";
import { college } from "./gen-college";
import { lycee } from "./gen-lycee";

const LIB = { ...nombres, ...college, ...lycee };
export type ArcadeName = keyof typeof LIB & string;
export type ArcadeKey = `${ArcadeName}.${Loc}.v1`;
export const ARCADE_NAMES = Object.keys(LIB) as ArcadeName[];

const split = (k: string) => /^(.+)\.(fr|en)\.v1$/.exec(k);
export function isArcadeKey(k: string): k is ArcadeKey {
  const m = split(k);
  return m !== null && Object.hasOwn(LIB, m[1]!);
}
export const arcadeKey = (name: ArcadeName, l: Loc): ArcadeKey => `${name}.${l}.v1`;
/** En anglais, « ; » entre deux coordonnées ou deux bornes devient une virgule. */
const english = <T>(x: T): T =>
  (typeof x === "string" ? x.replace(/ ; /g, ", ").replace(/ %/g, "%")
    : Array.isArray(x) ? x.map(english)
    : x !== null && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, english(v)]))
    : x) as T;
export function runArcade(k: ArcadeKey, r: Rng, d: Difficulty): Body {
  const m = split(k)!;
  const body = (LIB[m[1] as ArcadeName] as Gen)(r, d, makeCtx(m[2] as Loc));
  const once = { ...body, solution: body.solution.filter((x, i) => body.solution.indexOf(x) === i) };
  return m[2] === "en" ? english(once) : once;
}
export const ARCADE_GENERATORS: readonly ArcadeKey[] = ARCADE_NAMES.flatMap((n) => [arcadeKey(n, "fr"), arcadeKey(n, "en")]);
