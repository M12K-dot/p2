import { ecoleEn } from "./ecole-en";
import { ecoleFr } from "./ecole-fr";

/** Textes du Lycée Sang-Froid. Les phrases à trous s'écrivent « {a} répond à {b} » : `mets` les remplit. */
export { ecoleEn, ecoleFr };
export type EcoleTextes = typeof ecoleFr;
export const mets = (phrase: string, trous: Record<string, string | number>) => phrase.replace(/\{(\w+)\}/g, (_, k: string) => String(trous[k] ?? ""));
/** Pluriel simple : « {n} partie(s) » perd ou garde ce qui est entre parenthèses. */
export const nombre = (phrase: string, n: number, un: (n: number) => boolean) => phrase.replace(/\((\p{L}+)\)/gu, (_, s: string) => (un(n) ? "" : s)).replaceAll("{n}", String(n));
