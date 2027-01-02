import type { domaineFr } from "../../../i18n/domaine";

export type T = typeof domaineFr;
export const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** 1,4 en français, 1.4 en anglais. */
export const dec = (t: Pick<T, "lang">, n: number) => { const x = String(Math.round(n * 10) / 10); return t.lang === "en" ? x : x.replace(".", ","); };
/** Les rares mots qu'une scène écrit. */
export const sceneWords = (t: T): Record<string, string> => ({ talent: cap(t.mots.talent), you: t.play.you, virgule: t.lang === "en" ? "." : "," });
