import { afterEach, describe, expect, it, vi } from "vitest";
import { BOXES, adoptBoxes, boxesOf, dueCards, isDue, judgeCard, mergeBoxes, mixed, moveCard, pickCards, readBoxes, settled, startSession, writeBoxes, type Boxes, type FlashCard, type Session } from "@/lib/leitner";

const DAY = 86_400_000, now = 1_800_000_000_000;
const cards: FlashCard[] = ["a", "a", "b", "b", "c"].map((s, i) => ({ id: `${s}.${i}`, skill: s, q: `q${i}`, a: `r${i}` }));

describe("cartes mémo : révision espacée", () => {
  it("une carte sue revient de plus en plus tard, une carte ratée repart de la première boîte", () => {
    let b: Boxes = {};
    let day = now;
    for (let i = 1; i < BOXES.length; i++) { b = moveCard(b, "a.0", true, day); expect(b["a.0"]!.b).toBe(i); day += BOXES[i]! * DAY; }
    b = moveCard(b, "a.0", true, day); expect(b["a.0"]!.b).toBe(BOXES.length - 1);
    expect(isDue(b["a.0"], day + 20 * DAY)).toBe(false);
    expect(isDue(b["a.0"], day + 21 * DAY)).toBe(true);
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

describe("cartes mémo : défauts corrigés", () => {
  afterEach(() => vi.unstubAllGlobals());
  const play = (n: number, answer: (c: FlashCard, turn: number) => boolean) => {
    let s: Session = startSession(cards.slice(0, n)); const order: string[] = [];
    for (let i = 0; s.queue.length; i++) { if (i > 60) throw new Error("séance sans fin"); order.push(s.queue[0]!.id); s = judgeCard(s, answer(s.queue[0]!, i)); }
    return { s, order };
  };
  it("rater toujours la dernière carte termine la séance au lieu de la reposer sans fin", () => {
    for (const n of [1, 2, 5]) {
      const { s, order } = play(n, () => false);
      expect(s.left.length).toBe(n); expect(settled(s)).toBe(n);
      expect(order.some((id, i) => i > 0 && order[i - 1] === id), order.join()).toBe(false);
    }
  });
  it("une carte ratée revient plus loin, et une carte retrouvée ensuite n'est pas comptée deux fois", () => {
    const { s, order } = play(5, (c, i) => !(c.id === "a.0" && i === 0));
    expect(order).toEqual(["a.0", "a.1", "b.2", "b.3", "a.0", "c.4"]);
    expect([s.first, s.later, s.left.length, settled(s)]).toEqual([4, 1, 0, 5]);
  });
  it("« Revoir quand même » le même soir ne repousse pas la carte de trois semaines", () => {
    let b = moveCard({}, "a.0", true, now);
    for (let i = 1; i <= 4; i++) b = moveCard(b, "a.0", true, now + i * 60_000);
    expect(b["a.0"]).toEqual({ b: 1, at: now });
    expect(moveCard(b, "a.0", false, now + 60_000)["a.0"]).toEqual({ b: 0, at: now + 60_000 });
  });
  it("sans rien de dû, deux séances de suite ne montrent pas les mêmes cartes", () => {
    const many: FlashCard[] = Array.from({ length: 10 }, (_, i) => ({ id: `k${i}`, skill: `s${i % 3}`, q: `${i}`, a: `${i}` }));
    const b = many.reduce<Boxes>((x, c) => moveCard(x, c.id, true, now), {});
    const one = pickCards(many, b, now, 5).map((c) => c.id), two = pickCards(many, b, now, 5, new Set(one)).map((c) => c.id);
    expect(new Set([...one, ...two]).size).toBe(10);
  });
  it("stockage refusé : la séance garde sa mémoire et le dit", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } });
    let mine: Boxes = {};
    for (const c of cards) { mine = moveCard(mergeBoxes(mine, readBoxes("u")), c.id, true, now); expect(writeBoxes("u", mine)).toBe(false); }
    expect(dueCards(cards, mine, now)).toEqual([]);
  });
  it("deux onglets : le rangement le plus récent l'emporte, carte par carte", () => {
    expect(mergeBoxes({ x: { b: 1, at: 5 }, y: { b: 2, at: 9 } }, { x: { b: 0, at: 7 }, y: { b: 0, at: 3 }, z: { b: 1, at: 1 } })).toEqual({ x: { b: 0, at: 7 }, y: { b: 2, at: 9 }, z: { b: 1, at: 1 } });
  });
  it("les révisions rangées sous l'ancien numéro suivent leur carte", () => {
    const now2: FlashCard[] = [{ id: "volume.cab", old: "volume.0", skill: "v", q: "q", a: "a" }, { id: "volume.ccd", skill: "v", q: "r", a: "s" }];
    const next = adoptBoxes({ "volume.0": { b: 3, at: 4 }, autre: { b: 1, at: 1 } }, now2);
    expect(next).toEqual({ "volume.cab": { b: 3, at: 4 }, autre: { b: 1, at: 1 } });
    expect(adoptBoxes(next, now2)).toBe(next);
  });
});
