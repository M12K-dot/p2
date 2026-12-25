/** Toutes les situations (voir gen-situ-kit.ts). Leur compétence de base sert de lien avec la leçon. */
import type { Gen } from "./core";
import type { BaseName } from "./registry";
import type { SituEntry } from "./gen-situ-kit";
import { SITU_1 } from "./gen-situ-1";
import { SITU_2 } from "./gen-situ-2";
import { SITU_3 } from "./gen-situ-3";
import { SITU_4 } from "./gen-situ-4";
import { SITU_5 } from "./gen-situ-5";

const ALL = { ...SITU_1, ...SITU_2, ...SITU_3, ...SITU_4, ...SITU_5 } satisfies Record<`situ-${string}`, SituEntry>;
export type SituName = keyof typeof ALL & string;
export const situGens = Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.gen])) as Record<SituName, Gen>;
export const SITU_BASE = Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.base])) as Record<SituName, BaseName>;
/** Nombre de situations différentes par type de question. */
export const SITU_CASES = Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.cases])) as Record<SituName, number>;
