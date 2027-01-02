import { describe, expect, it } from "vitest";
import { generate, grade } from "@p2/pedagogy";
import { ARCADE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { memoryStart, ownerOf, touchCard, type MemoryState, type Move } from "@/lib/memory-board";

const parts = ["p1", "p2", "p3"], empty = { p1: "", p2: "", p3: "" };
type V = Record<string, string>;
/** Une partie : on touche des cartes à la suite, comme un doigt sur l'écran. */
function play(ids: readonly string[], cards: readonly string[], v: V = Object.fromEntries(ids.map((p) => [p, ""])), s: MemoryState = memoryStart(ids, v)) {
  const moves: Move[] = [];
  for (const c of cards) { const r = touchCard(ids, v, s, c); v = r.values; s = r.state; moves.push(r.move); }
  return { v, s, moves };
}

describe("plateau de cartes mémo", () => {
  it("toucher retourne la carte, la toucher encore la choisit ; la question suivante prend la main", () => {
    const one = play(parts, ["r2"]); expect(one.v).toEqual(empty); expect(one.s).toEqual({ picked: "p1", open: ["r2"] });
    const two = play(parts, ["r2", "r2"]); expect(two.v).toEqual({ ...empty, p1: "r2" }); expect(two.s.picked).toBe("p2"); expect(two.moves).toEqual(["ouverte", "posee"]);
  });
  it("retourner une autre carte ne referme pas la première : les deux restent à choisir", () => {
    const { v, s } = play(parts, ["r1", "r2", "r3"]); expect(s.open).toEqual(["r1", "r2", "r3"]); expect(v).toEqual(empty);
    expect(play(parts, ["r1", "r2", "r3", "r1"]).v.p1).toBe("r1");
  });
  it("une carte déjà posée va à la question en main ; celle qui la perd passe en main", () => {
    const { v, s, moves } = play(parts, ["r2", "r2", "r2"]); expect(v).toEqual({ ...empty, p2: "r2" }); expect(s.picked).toBe("p1"); expect(moves[2]).toBe("reprise");
    const full = { p1: "r1", p2: "r2", p3: "r3" }, back = play(parts, ["r2"], full, memoryStart(parts, full));
    expect(back.v).toEqual({ ...full, p2: "" }); expect(back.s.picked).toBe("p2"); // tout était placé : on la reprend
    expect(play(parts, ["r1"], full, { picked: "p1", open: ["r1", "r2", "r3"] }).v.p1).toBe(""); // sa propre carte : pareil
  });
  it("changer la carte d'une question rend l'ancienne, et une carte n'a jamais deux questions", () => {
    const v = { p1: "r1", p2: "", p3: "" }, s = { picked: "p1", open: ["r1", "r3"] }, r = touchCard(parts, v, s, "r3");
    expect(r.values).toEqual({ p1: "r3", p2: "", p3: "" }); expect(ownerOf(parts, r.values, "r1")).toBeNull();
  });
  it("aucun appui n'est sans effet, quel que soit l'ordre des gestes", () => {
    let seed = 5; const rnd = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n; };
    for (let game = 0; game < 200; game++) {
      let v: V = empty, s = memoryStart(parts, v);
      for (let k = 0; k < 30; k++) {
        const card = `r${1 + rnd(3)}`, before = JSON.stringify([v, s.open]), r = touchCard(parts, v, s, card);
        expect(JSON.stringify([r.values, r.state.open]), card).not.toBe(before);
        v = r.values; s = r.state;
        const used = Object.values(v).filter(Boolean); expect(new Set(used).size).toBe(used.length);
        expect(s.picked === null).toBe(used.length === 3);
      }
    }
  });
  it("reprendre une partie garde visibles les cartes déjà posées", () => {
    expect(memoryStart(parts, { p1: "r1", p2: "", p3: "" })).toEqual({ picked: "p2", open: ["r1"] });
    expect(memoryStart(parts, { p1: "r1", p2: "r2", p3: "r3" }).picked).toBeNull();
  });
});

describe("parties entières, sur les vrais plateaux de toutes les classes", () => {
  const keys = [...new Set(ARCADE_CHAPTERS.flatMap((c) => c.pool.map((e) => e.generator)).filter((g) => g.startsWith("memo-")))];
  it("jouer juste est toujours compté juste, par n'importe quel chemin ; se tromper d'une paire ne l'est pas", () => {
    let boards = 0;
    for (const key of keys) for (let seed = 1; seed <= 6; seed++) {
      const g = generate(key, seed, 1); if (g.layout !== "memory" || g.spec.type !== "MULTI_STEP") continue;
      boards++;
      const steps = g.spec.parts, ids = steps.map((p) => p.id), choices = (steps[0]!.spec as { options: { id: string; label: string }[] }).options;
      expect(ids).toHaveLength(4); expect(new Set(steps.map((p) => p.label)).size, key).toBe(4); expect(new Set(choices.map((c) => c.label)).size, key).toBe(4);
      const right = Object.fromEntries(steps.map((p) => [p.id, (p.spec as { correct: string }).correct])) as V;
      const want = ids.map((p) => right[p]!);
      // tout retourner puis choisir ; retourner et choisir une à une ; se tromper puis se reprendre
      const ways = [[...choices.map((c) => c.id), ...want], want.flatMap((c) => [c, c]), [want[1]!, want[1]!, want[1]!, want[0]!, want[0]!, want[2]!, want[2]!, want[3]!, want[3]!]];
      for (const w of ways) { let { v, s } = play(ids, w); if (Object.values(v).some((x) => !x)) ({ v, s } = play(ids, ids.filter((p) => !v[p]).map((p) => right[p]!), v, s)); const r = grade(g.spec, v); expect(r.status === "graded" && r.correct, `${key} ${seed} ${JSON.stringify(v)}`).toBe(true); }
      const wrong = grade(g.spec, { ...right, [ids[0]!]: want[1]!, [ids[1]!]: want[0]! }); expect(wrong.status === "graded" && wrong.correct, key).toBe(false);
    }
    expect(boards).toBeGreaterThan(200);
  });
});
