import { describe, expect, it } from "vitest";
import { BOXES, boxesOf, dueCards, isDue, mixed, moveCard, type Boxes, type FlashCard } from "@/lib/leitner";

const DAY = 86_400_000, now = 1_800_000_000_000;
const cards: FlashCard[] = ["a", "a", "b", "b", "c"].map((s, i) => ({ id: `${s}.${i}`, skill: s, q: `q${i}`, a: `r${i}` }));

describe("cartes mémo : révision espacée", () => {
  it("une carte sue revient de plus en plus tard, une carte ratée repart de la première boîte", () => {
    let b: Boxes = {};
    for (let i = 1; i < BOXES.length; i++) { b = moveCard(b, "a.0", true, now); expect(b["a.0"]!.b).toBe(i); }
    b = moveCard(b, "a.0", true, now); expect(b["a.0"]!.b).toBe(BOXES.length - 1);
    expect(isDue(b["a.0"], now + 20 * DAY)).toBe(false);
    expect(isDue(b["a.0"], now + 21 * DAY)).toBe(true);
    b = moveCard(b, "a.0", false, now); expect(b["a.0"]!.b).toBe(0);
    expect(isDue(b["a.0"], now)).toBe(true);
  });
  it("les cartes déjà commencées passent avant les nouvelles, et les compétences alternent", () => {
    const b = moveCard({}, "b.3", false, now - DAY);
    expect(dueCards(cards, b, now).map((c) => c.id)).toEqual(["b.3", "a.0", "b.2", "c.4", "a.1"]);
    expect(mixed(cards).slice(0, 3).map((c) => c.skill)).toEqual(["a", "b", "c"]);
  });
  it("chaque carte est comptée dans une seule boîte", () => {
    const b = moveCard(moveCard({}, "a.0", true, now), "inconnue", true, now);
    expect(boxesOf(cards, b)).toEqual([4, 1, 0, 0, 0]);
  });
});
