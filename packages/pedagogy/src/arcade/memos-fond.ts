/**
 * Cartes de fond : ce que les cartes de calcul ne disent pas. Pour chaque
 * compétence, le sens d'un mot (s), quand se servir de l'outil (q), une erreur
 * fréquente à corriger (p), un exemple traité (e) ou une formule (f). Chacune
 * porte une phrase d'explication, montrée avec la réponse.
 *
 * Une carte « p » montre une affirmation FAUSSE : sa réponse est la correction.
 * Rien ne dépasse le niveau 2 des compétences qui ont une partie `plus`.
 * Les exemples et formules entrent aussi dans les jeux de mémo ; les autres non,
 * car leur réponse est une phrase à redire avec ses mots.
 */
import type { BaseName } from "./registry";
import type { MemoCard } from "./memos";
import { FOND_1 } from "./memos-fond-1";
import { FOND_2 } from "./memos-fond-2";
import { FOND_3 } from "./memos-fond-3";

/** s : sens · q : quand, comment · p : piège · e : exemple · f : formule ou fait. */
export const FOND_KINDS = {
  s: ["Le sens", "What it means"], q: ["Quand l'utiliser", "When to use it"], p: ["Trouve l'erreur", "Find the mistake"],
  e: ["Exemple", "Example"], f: ["À savoir", "Know this"],
} as const satisfies Record<string, readonly [fr: string, en: string]>;
export type FondKind = keyof typeof FOND_KINDS;
export type FondCard = readonly [kind: FondKind, cueFr: string, answerFr: string, whyFr: string, cueEn: string, answerEn: string, whyEn: string];

export const FOND: Partial<Record<BaseName, readonly FondCard[]>> = { ...FOND_1, ...FOND_2, ...FOND_3 };

const asCard = (c: FondCard): MemoCard => [c[1], c[2], c[4], c[5]];
const NOTES = new Map<MemoCard, FondCard>();
const cards = Object.fromEntries(Object.entries(FOND).map(([n, list]) => [n, list.map((c) => { const m = asCard(c); NOTES.set(m, c); return m; })])) as Partial<Record<BaseName, MemoCard[]>>;
/** Cartes de fond d'une compétence, au format commun. */
export const fondOf = (name: BaseName): readonly MemoCard[] => cards[name] ?? [];
/** Nature d'une carte de fond et son explication ; null pour une carte ordinaire. */
export function fondNote(c: MemoCard, l: "fr" | "en"): { kind: FondKind; label: string; why: string } | null {
  const f = NOTES.get(c);
  return f ? { kind: f[0], label: FOND_KINDS[f[0]][l === "fr" ? 0 : 1], why: l === "fr" ? f[3] : f[6].replace(/ ; /g, ", ").replace(/ %/g, "%") } : null;
}
/** Une réponse courte, qu'un jeu peut proposer parmi d'autres sans ambiguïté. */
export const isShort = (c: MemoCard) => { const f = NOTES.get(c); return !f || f[0] === "e" || f[0] === "f"; };
