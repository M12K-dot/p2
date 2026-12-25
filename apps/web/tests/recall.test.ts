import { describe, expect, it } from "vitest";
import { BASE_NAMES, FOND } from "@p2/pedagogy";
import { memoSkill } from "@/server/memo/service";
import { pickCards, staggered } from "@/lib/leitner";
import { sheetCards, talkCards } from "@/lib/memo-ways";
import { quizOf, sameAnswer, typable } from "@/lib/recall";

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Les mémos des derniers lots n'ont pas encore de cartes de fond.
const all = (["fr", "en"] as const).map((l) => BASE_NAMES.filter((n) => FOND[n]).map((n) => memoSkill(n, l, true)));

describe("façons d'interroger une carte", () => {
  it("une question fermée a une seule bonne réponse, et ses leurres sont de vraies réponses d'autres cartes", () => {
    const seen = new Set<string>();
    for (const book of all) for (const { cards } of book) for (const c of cards) for (const box of [null, 0, 1, 2, 4]) for (let turn = 0; turn < 3; turn++) {
      const q = quizOf(c, cards, { box, turn, back: false, random: rng(turn + 7) });
      seen.add(q.way);
      if (!c.short) { expect(q.way, c.q).toBe("carte"); continue; }
      if (q.way === "choix" || q.way === "envers") {
        const k = q.way === "choix" ? "a" : "q";
        expect(q.good).toBe(c[k]); expect(q.options).toHaveLength(4); expect(new Set(q.options).size, c.q).toBe(4);
        expect(q.options.filter((o) => o === q.good)).toHaveLength(1);
        for (const o of q.options) expect(cards.some((x) => x.short && x[k] === o)).toBe(true);
      }
      if (q.way === "vrai") expect(q.good, c.q).toBe(q.shown === c.a);
      if (q.way === "ecrire") { expect(typable(c.a)).toBe(true); expect(sameAnswer(c.a, c.a), c.a).toBe(true); }
    }
    expect([...seen].sort()).toEqual(["carte", "choix", "ecrire", "envers", "vrai"]);
  });
  it("une carte ratée revient toujours à retourner, et une carte neuve ne demande jamais d'écrire", () => {
    const cards = all[0]![2]!.cards;
    for (const c of cards) for (let turn = 0; turn < 6; turn++) {
      expect(quizOf(c, cards, { box: 3, turn, back: true }).way).toBe("carte");
      expect(["carte", "choix", "vrai"]).toContain(quizOf(c, cards, { box: null, turn, back: false }).way);
    }
  });
  it("la réponse écrite est jugée sur sa valeur, pas sur ses espaces, sa virgule ou son unité", () => {
    for (const [typed, answer] of [["1000", "1 000 m"], ["1 000m", "1 000 m"], ["2.5", "2,5"], ["2,5", "2.5"], ["-6", "−6"], ["x=8", "x = 8"], ["8", "x = 8"], ["7 / 12", "7/12"], ["1000", "1,000 F"], ["denominateur", "dénominateur"], ["30", "30 cm²"], ["60", "60°"], ["25", "25 %"]] as const) expect(sameAnswer(typed, answer), `${typed} / ${answer}`).toBe(true);
    for (const [typed, answer] of [["", "5"], ["6", "−6"], ["100", "1 000 m"], ["25", "2,5"], ["12/7", "7/12"], ["30 cm", "30 cm²"], ["5", "x = 8"], ["3", "3/4"]] as const) expect(sameAnswer(typed, answer), `${typed} / ${answer}`).toBe(false);
  });
  it("dans un même paquet, écrire la réponse d'une autre carte n'est jamais compté juste", () => {
    for (const book of all) for (const { id, cards } of book) for (const c of cards) if (c.short && typable(c.a)) for (const o of cards) if (o.short && o.id !== c.id && typable(o.a)) expect(sameAnswer(o.a, c.a) && !/\p{L}/u.test(o.a + c.a), `${id} : ${o.a} / ${c.a}`).toBe(false);
  });
});

describe("cartes de fond dans les activités", () => {
  it("le sens ouvre le paquet, l'erreur à trouver le ferme, et chaque carte de fond dit pourquoi", () => {
    for (const book of all) for (const { id, cards } of book) {
      expect(cards[0]!.kind === "s" || cards[0]!.kind === undefined, id).toBe(true); expect(cards.at(-1)!.kind, id).toBe("p");
      for (const c of cards) { if (c.kind) expect(c.why && c.label, c.q).toBeTruthy(); if (c.kind === "p") expect(c.ask).toBe(c.label); }
    }
  });
  it("une première séance mêle définitions, calculs et exemples, sans perdre une carte", () => {
    for (const book of all) { const deck = staggered(book), first = pickCards(deck, {}, Date.now(), 12); expect(new Set(deck.map((c) => c.id)).size).toBe(book.reduce((n, k) => n + k.cards.length, 0)); expect(new Set(first.map((c) => c.kind ?? "carte")).size).toBeGreaterThanOrEqual(2); expect(first.filter((c) => c.kind === "s").length).toBeLessThanOrEqual(5); }
  });
  it("la feuille blanche ne demande pas de deviner une erreur ; la minute d'explication en montre une", () => {
    for (const { id, cards } of all[0]!) {
      const sheet = sheetCards(cards); expect(sheet.length, id).toBeGreaterThanOrEqual(6); expect(sheet.some((c) => c.kind === "p")).toBe(false);
      const talk = talkCards(cards, (left, n) => left.slice(0, n), 5); expect(talk, id).toHaveLength(5); expect(new Set(talk).size).toBe(5); expect(talk.some((c) => c.kind === "p"), id).toBe(true);
    }
  });
});
