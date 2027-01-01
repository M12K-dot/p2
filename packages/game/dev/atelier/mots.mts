/** Les vrais mots de la scène, comme le site les donne. Un mot absent s'affiche en clair et se signale. LANGUE=en pour l'anglais. */
import { atelierFr } from "../../../../apps/web/src/i18n/atelier";
import { atelierEn } from "../../../../apps/web/src/i18n/atelier-en";
const vrais: Record<string, string> = (process.env.LANGUE === "en" ? atelierEn : atelierFr).mots;
export const MOTS: Record<string, string> = new Proxy(vrais, { get(t, k) { if (typeof k !== "string" || k === "toJSON") return undefined; if (t[k] === undefined) console.error(`MOT ABSENT : ${k}`); return t[k] ?? `«${k} {n}»`; } });
