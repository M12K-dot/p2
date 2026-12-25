/**
 * Jeux de mémo : retrouver de tête, avant de regarder, ce qu'il faut savoir par
 * cœur. Trois niveaux : retourner les cartes, remonter de la réponse à la
 * question, puis trancher entre vrai et faux.
 *
 * Aucune réponse n'est inventée ici : un leurre est toujours la bonne réponse
 * d'une AUTRE carte, et son explication dit laquelle.
 */
import { type Body, type Ctx, type Gen, type Rng, choice, pairs, sort } from "./core";
import { MEMOS, askOf, cardText, gameCards, memoOf } from "./memos";
import type { BaseName } from "./registry";

type Pair = readonly [cue: string, answer: string];
/** La consigne du paquet devant la question : « √12 » seul ne dit pas qu'il faut simplifier. */
const asked = (ask: string | null, question: string) => (ask ? `${ask}${/\?$/.test(ask) ? "" : "."} ${question}` : question);
const quote = (c: Ctx, s: string) => c.t(`« ${s} »`, `"${s}"`);

function memory(r: Rng, c: Ctx, deck: readonly Pair[], hints: string[], ask: string | null): Body {
  const four = r.shuffle(deck).slice(0, 4);
  return {
    statement: c.t("Pour chaque carte, cherche la réponse de tête AVANT de retourner les cartes du bas.", "For each card, find the answer in your head BEFORE you turn over the cards below."),
    question: asked(ask, c.t("Quelle réponse va avec chaque carte ?", "Which answer goes with each card?")), ...pairs(r, four), layout: "memory",
    solution: four.map(([q, a]) => `${q} → ${a}`), hints,
  };
}
function recall(r: Rng, c: Ctx, deck: readonly Pair[], hints: string[], back: boolean, ask: string | null): Body {
  const [good, ...rest] = r.shuffle(deck) as [Pair, ...Pair[]], k = back ? 0 : 1, shown = good[back ? 1 : 0];
  return {
    statement: quote(c, shown),
    question: back ? c.t("À quelle question cette réponse correspond-elle ?", "Which question does this answer belong to?") : asked(ask, c.t("Quelle est la réponse à savoir par cœur ?", "Which answer should you know by heart?")),
    ...choice(r, good[k], rest.map((p) => [p[k], back ? c.t(`La réponse serait ${quote(c, p[1])}.`, `The answer would be ${quote(c, p[1])}.`) : c.t(`C'est la réponse à ${quote(c, p[0])}.`, `That is the answer to ${quote(c, p[0])}.`)] as const)),
    solution: [`${good[0]} → ${good[1]}`, ...hints.slice(0, 1)], hints,
  };
}
function trueFalse(r: Rng, c: Ctx, deck: readonly Pair[], hints: string[]): Body {
  const five = r.shuffle(deck).slice(0, 5), wrong = r.int(2, five.length - 2);
  // Les réponses des cartes fausses tournent entre elles : aucune ne retombe sur la sienne.
  const items = five.map((p, i): [string, number] => (i < wrong ? [`${p[0]} → ${five[(i + 1) % wrong]![1]}`, 1] : [`${p[0]} → ${p[1]}`, 0]));
  return {
    statement: c.t("Certaines cartes ont été mélangées.", "Some of the cards have been mixed up."), question: c.t("Vrai ou faux ? Range chaque affirmation.", "True or false? Sort each statement."), ...sort(r, items, [c.t("Vrai", "True"), c.t("Faux", "False")]),
    solution: five.map(([q, a]) => `${q} → ${a}`), hints,
  };
}

const make = (name: BaseName, base: boolean): Gen => (r, d, c) => {
  const m = memoOf(name, base), deck = gameCards(name, base).map((x) => cardText(x, c.l)), hints = m.tips.map((t) => c.t(t[1], t[2])), ask = askOf(name, c.l);
  if (d === 1) return r.next() < 0.6 ? memory(r, c, deck, hints, ask) : recall(r, c, deck, hints, false, ask);
  if (d === 2) return recall(r, c, deck, hints, r.next() < 0.6, ask);
  return trueFalse(r, c, deck, hints);
};

export type MemoName = `memo-${BaseName}` | `memo-${BaseName}-base`;
/** « memo-volume », et « memo-volume-base » pour une classe qui s'arrête au niveau 2. */
export const memoGens = Object.fromEntries((Object.keys(MEMOS) as BaseName[]).flatMap((n) => [
  [`memo-${n}`, make(n, false)] as const, ...(MEMOS[n].plus ? [[`memo-${n}-base`, make(n, true)] as const] : []),
])) as Record<MemoName, Gen>;
export const memoName = (n: BaseName, capped: boolean): MemoName => (capped && MEMOS[n].plus ? `memo-${n}-base` : `memo-${n}`);
