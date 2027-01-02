/** Bibliothèque de l'arcade : chaque générateur existe en français et en anglais, sous la même clé. */
import { type Body, type Difficulty, type Gen, type Loc, type Rng, makeCtx } from "./core";
import { nombres } from "./gen-nombres";
import { college } from "./gen-college";
import { lycee } from "./gen-lycee";
import { mental } from "./gen-mental";
import { programmes } from "./gen-programmes";
import { type EtapeName, etapeGens } from "./gen-etapes";
import { type MemoName, memoGens } from "./gen-memo";
import { MANIP_BASE, type ManipName, manip } from "./gen-manip";
import { PLATEAU_BASE, type PlateauName, plateaux } from "./gen-plateaux";
import { JUGE_BASE, type JugeName, juge } from "./gen-juge";
import { QUETE_BASE, type QueteName, quetes } from "./gen-quetes";
import { SCIENCES, SCIENCE_NAMES, type ScienceName } from "./sciences";
import { MALIN_BASE, type MalinName, malinGens } from "./gen-malin";
import { SITU_BASE, type SituName, situGens } from "./gen-situ";

/** Les types de question « de base » : un par compétence. */
const BASE = { ...nombres, ...college, ...lycee, ...mental, ...programmes };
export type BaseName = keyof typeof BASE & string;
/** Variantes d'une compétence : cartes mémo, étapes à remettre dans l'ordre, manipulations. */
export type VariantName = MemoName | EtapeName | ManipName | MalinName | PlateauName | JugeName | QueteName | SituName;
/** Jeux de maths seulement : ceux qui ont une fiche mémo et une compétence dans skills.ts. */
export type MathName = BaseName | VariantName;
export type ArcadeName = MathName | ScienceName;
/** Physique et chimie : même moteur, mais sans carte mémo ni compétence de maths associée. */
const sciences = Object.fromEntries(SCIENCE_NAMES.map((n) => [n, SCIENCES[n]!.gen])) as Record<ScienceName, Gen>;
const LIB: Record<ArcadeName, Gen> = { ...BASE, ...memoGens, ...etapeGens, ...manip, ...malinGens, ...plateaux, ...juge, ...quetes, ...situGens, ...sciences };
export type ArcadeKey = `${ArcadeName}.${Loc}.v1`;
export const BASE_NAMES = Object.keys(BASE) as BaseName[];
export const VARIANT_NAMES = [...Object.keys(memoGens), ...Object.keys(etapeGens), ...Object.keys(manip), ...Object.keys(malinGens), ...Object.keys(plateaux), ...Object.keys(juge), ...Object.keys(quetes), ...Object.keys(situGens)] as VariantName[];
export const MALIN_NAMES = Object.keys(malinGens) as MalinName[];
export const PLATEAU_NAMES = Object.keys(plateaux) as PlateauName[];
export const JUGE_NAMES = Object.keys(juge) as JugeName[];
export const QUETE_NAMES = Object.keys(quetes) as QueteName[];
export const MANIP_NAMES = Object.keys(manip) as ManipName[];
export const SITU_NAMES = Object.keys(situGens) as SituName[];
export const ARCADE_NAMES = Object.keys(LIB) as ArcadeName[];
/** Compétence travaillée par un type de question : « memo-volume-base » et « volume » travaillent la même. */
const VARIANT_BASE: Readonly<Record<string, BaseName>> = { ...MANIP_BASE, ...MALIN_BASE, ...PLATEAU_BASE, ...JUGE_BASE, ...QUETE_BASE, ...SITU_BASE };
export const baseOf = (n: MathName): BaseName =>
  (Object.hasOwn(BASE, n) ? n : Object.hasOwn(VARIANT_BASE, n) ? VARIANT_BASE[n] : n.replace(/^(memo|etapes)-/, "").replace(/-base$/, "")) as BaseName;

const split = (k: string) => /^(.+)\.(fr|en)\.v1$/.exec(k);
export function isArcadeKey(k: string): k is ArcadeKey {
  const m = split(k);
  return m !== null && Object.hasOwn(LIB, m[1]!);
}
const isScience = (n: string): n is ScienceName => Object.hasOwn(SCIENCES, n);
/** Compétence de maths d'une clé de générateur, ou null (autre générateur, physique, chimie). */
export const baseOfKey = (k: string): BaseName | null => { const n = isArcadeKey(k) ? split(k)![1]! : null; return n === null || isScience(n) ? null : baseOf(n as MathName); };
export const arcadeKey = (name: ArcadeName, l: Loc): ArcadeKey => `${name}.${l}.v1`;
/** En anglais, « ; » entre deux coordonnées ou deux bornes devient une virgule. */
const english = <T>(x: T): T =>
  (typeof x === "string" ? x.replace(/ ; /g, ", ").replace(/ %/g, "%")
    : Array.isArray(x) ? x.map(english)
    : x !== null && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, english(v)]))
    : x) as T;
/** Un tirage peut tomber sur un énoncé impossible : on retire à la suite, et les autres tirages ne changent pas. */
function encore<T>(draw: () => T): T { for (let i = 0; ; i++) { try { return draw(); } catch (e) { if (i === 30) throw e; } } }
export function runArcade(k: ArcadeKey, r: Rng, d: Difficulty): Body {
  const m = split(k)!;
  const body = encore(() => LIB[m[1] as ArcadeName]!(r, d, makeCtx(m[2] as Loc)));
  const once = { ...body, solution: body.solution.filter((x, i) => body.solution.indexOf(x) === i) };
  return m[2] === "en" ? english(once) : once;
}
export const ARCADE_GENERATORS: readonly ArcadeKey[] = ARCADE_NAMES.flatMap((n) => [arcadeKey(n, "fr"), arcadeKey(n, "en")]);
