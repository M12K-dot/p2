import { ecoleEn } from "../../../../apps/web/src/i18n/ecole-en";
import { ecoleFr } from "../../../../apps/web/src/i18n/ecole-fr";

/** Les vrais mots des scènes (LANGUE=en pour l'anglais). Un mot absent s'affiche en clair et se signale. */
const vrais = (process.env.LANGUE === "en" ? ecoleEn : ecoleFr).mots as Record<string, string>;
export const MOTS: Record<string, string> = new Proxy(vrais, { get(t, k) { if (typeof k !== "string" || k === "toJSON") return undefined; if (t[k] === undefined) console.error(`MOT ABSENT : ${k}`); return t[k] ?? `«${k}»`; } });
