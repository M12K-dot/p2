import { describe, expect, it } from "vitest";
import { keepSeen, memoryStart, ownerOf, takeBack, touchCard } from "@/lib/memory-board";

const parts = ["p1", "p2", "p3"], empty = { p1: "", p2: "", p3: "" };
describe("plateau de cartes mémo", () => {
  it("chercher, retourner, poser : la question suivante sans carte prend la main", () => {
    let v: Record<string, string> = empty, s = memoryStart(parts, v);
    s = touchCard(parts, v, s, "r2"); expect(s).toEqual({ picked: "p1", seen: "r2" });
    expect(touchCard(parts, v, s, "r2").seen).toBeNull();
    ({ values: v, state: s } = keepSeen(parts, v, s));
    expect(v).toEqual({ p1: "r2", p2: "", p3: "" }); expect(s).toEqual({ picked: "p2", seen: null });
  });
  it("toucher une carte déjà posée ne l'enlève pas : on voit à qui elle est, puis on choisit de la retirer", () => {
    const v = { p1: "r2", p2: "", p3: "" }, s = touchCard(parts, v, { picked: "p2", seen: null }, "r2");
    expect(s).toEqual({ picked: "p1", seen: null }); expect(ownerOf(parts, v, "r2")).toBe("p1");
    expect(takeBack(v, s)).toEqual({ values: empty, state: { picked: "p1", seen: null } });
  });
  it("tout est posé : on peut encore échanger une carte, et une carte n'a jamais deux questions", () => {
    const v = { p1: "r1", p2: "r2", p3: "r3" }, s = touchCard(parts, v, { picked: null, seen: null }, "r4");
    expect(s).toEqual({ picked: "p1", seen: "r4" });
    expect(keepSeen(parts, v, s).values).toEqual({ p1: "r4", p2: "r2", p3: "r3" });
    expect(keepSeen(parts, { p1: "r1", p2: "", p3: "" }, { picked: "p2", seen: "r1" }).values).toEqual({ p1: "", p2: "r1", p3: "" });
  });
  it("reprendre une partie commence par la première question sans carte", () => {
    expect(memoryStart(parts, { p1: "r1", p2: "", p3: "" }).picked).toBe("p2");
    expect(memoryStart(parts, { p1: "r1", p2: "r2", p3: "r3" }).picked).toBeNull();
  });
});
