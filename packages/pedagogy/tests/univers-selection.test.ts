/** La Sélection : ce que chaque mode promet dans sa règle. Les garanties communes à tous les moteurs sont dans univers.test.ts. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { ENGINES, RuleError, SELECTION, engineOf, reach, type Engine, type Ev, type Move } from "../src/univers";
import type { CentView, ClassementView, DeuxView, EgosView, PremiereView, TroisView } from "../src/univers";
import { TOPICS, play } from "./univers-sim";

const get = (m: string) => engineOf("selection", m)!;
const setup = (e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; people?: number } = {}) => e.setup({ seed: o.seed ?? 4, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= (o.people ?? 1), skill: 0.6, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 });
/** Une manche où l'on décide de tout : le choix et la réussite de chaque siège. Sans précision, le guerrier choisit et rate. */
function step(e: Engine, s: unknown, plan: Record<number, [unknown, boolean]>, seed = 3) {
  const r = new Rng(seed), moves: Move<unknown>[] = [], n = (e.view(s, null) as { players?: unknown[]; order?: unknown[]; points?: unknown[] }), seats = (n.players ?? n.order ?? n.points)!.length;
  for (let i = 0; i < seats; i++) if (e.active(s, i)) { const [c, ok] = plan[i] ?? [e.bot(s, i, r), false]; moves.push({ seat: i, choice: e.check(s, i, c), score: ok ? 1 : 0, strength: ok ? 1 : 0 }); }
  return e.resolve(s, moves, r);
}
const has = (ev: Ev[], k: string, s?: number) => ev.some((x) => x.k === k && (s === undefined || x.s === s));
const code = (f: () => unknown) => { try { f(); return null; } catch (x) { return x instanceof RuleError ? x.code : "autre"; } };

describe("Première Sélection", () => {
  const e = get("premiere-selection"), v = (s: unknown, i: number | null = null) => e.view(s, i) as PremiereView;
  it("la balle passe sur une bonne réponse, reste sur une erreur, revient sur une parade", () => {
    const s = setup(e, 6), from = v(s).balls[0]!, to = v(s, from).targets[0]!;
    expect(v(step(e, s, { [from]: [{ on: to }, true], [to]: [{ act: "parer" }, false] }).state).balls).toEqual([to]);
    expect(v(step(e, s, { [from]: [{ on: to }, false] }).state).balls).toEqual([from]);
    const back = step(e, s, { [from]: [{ on: to }, true], [to]: [{ act: "parer" }, true] }); expect(v(back.state).balls).toEqual([from]); expect(has(back.events, "paree")).toBe(true);
    const grab = step(e, s, { [from]: [{ on: to }, true], [to]: [{ act: "provoquer" }, true] }); expect(v(grab.state).balls).toEqual([to]); expect(v(grab.state).players[to]!.ego).toBeGreaterThan(0);
  });
  it("s'éloigner met hors de portée au tour suivant ; le gong sort celui qui tient la balle", () => {
    let s = setup(e, 6); const from = v(s).balls[0]!, away = v(s, from).targets[1]!;
    s = step(e, s, { [from]: [{ on: v(s, from).targets[0]! }, false], [away]: [{ act: "loin" }, true] }).state; expect(v(s, from).targets).not.toContain(away); expect(code(() => e.check(s, from, { on: away }))).toBe("hors-de-portee");
    s = step(e, s, {}).state; const holder = v(s).balls[0]!, end = step(e, s, {}); expect(has(end.events, "gong")).toBe(true); expect(has(end.events, "sorti", holder)).toBe(true); expect(e.active(end.state, holder)).toBe(false); expect(v(end.state).room).toBe(2);
  });
  it("gong muet : personne n'apprend quand il sonnera", () => { expect(v(setup(e, 6, { variant: "gong-muet" }), 0).left).toBeNull(); });
});

describe("Sélection des 100", () => {
  const e = get("selection-des-100"), v = (s: unknown) => e.view(s, 0) as CentView, solid = (w: string) => [...w].filter((c) => c !== "0").length;
  it("plus le tir est dur, plus il ouvre ; un tir raté ne touche que la cible visée", () => {
    const s = setup(e, 1), falls = ([0, 1, 2] as const).map((tir) => 100 - solid(v(step(e, s, { 0: [{ at: 55, tir }, true] }).state).wall!));
    expect(falls).toEqual([9, 21, 37]); expect([0, 1, 2].map((t) => e.demand(s, 0, { at: 55, tir: t })!.difficulty)).toEqual([1, 2, 3]);
    expect(100 - solid(v(step(e, s, { 0: [{ at: 55, tir: 2 }, false] }).state).wall!)).toBe(1);
  });
  it("trois réussites enflamment le ballon, et le tir suivant est plus large ; une erreur l'éteint", () => {
    let s = setup(e, 1); for (const at of [0, 9, 90]) s = step(e, s, { 0: [{ at, tir: 0 }, true] }).state; expect(v(s).hot).toBe(true);
    expect(reach(55, 0, true).length).toBeGreaterThan(reach(55, 0, false).length); expect(v(step(e, s, { 0: [{ at: 55, tir: 0 }, false] }).state).hot).toBe(false);
  });
  it("le mur se tasse vers le bas, et un mur rasé fait passer au niveau suivant", () => {
    let s = setup(e, 1), top = 0; const r = new Rng(1);
    for (let i = 0; i < 10; i++) { const w = v(s).wall!; for (let x = 0; x < 10; x++) for (let y = 1; y < 10; y++) if (w[(y - 1) * 10 + x] !== "0") expect(w[y * 10 + x]).not.toBe("0"); const at = Array.from({ length: 100 }, (_, k) => k).sort((a, b) => reach(b, 2, v(s).hot).filter((c) => w[c] !== "0").length - reach(a, 2, v(s).hot).filter((c) => w[c] !== "0").length)[0]!; const o = step(e, s, { 0: [{ at, tir: 2 }, true] }); s = o.state; top = Math.max(top, v(s).players[0]!.level); if (o.outcome) { expect(o.outcome.results[0]!.won).toBe(true); break; } }
    expect(top).toBeGreaterThanOrEqual(2); void r;
  });
});

describe("Match 3 contre 3", () => {
  const e = get("match-3-contre-3"), v = (s: unknown, i: number | null = null) => e.view(s, i) as TroisView;
  it("pas de tir avant trois touches ; le but demande plus d'élan que de gardiens", () => {
    let s = setup(e, 6); const a = v(s).ball, [b, c] = [0, 1, 2, 3, 4, 5].filter((i) => i % 2 === v(s).side && i !== a) as [number, number];
    expect(code(() => e.check(s, a, { shoot: true }))).toBe("action-pas-prete"); expect(code(() => e.check(s, a, { pass: a ^ 1 }))).toBe("pas-un-partenaire");
    s = step(e, s, { [a]: [{ pass: b }, true], [b]: [{ act: "appel" }, true] }).state; expect(v(s).ball).toBe(b);
    const o = step(e, s, { [b]: [{ pass: c }, true], [c]: [{ act: "course" }, true] }); s = o.state; expect(v(s).ready).toBe(true); expect(has(o.events, "tir-ouvert")).toBe(true);
    const foes = [0, 1, 2, 3, 4, 5].filter((i) => i % 2 !== v(s).side), wall = Object.fromEntries(foes.map((i) => [i, [{ guard: true }, true] as [unknown, boolean]]));
    const goal = step(e, s, { [c]: [{ shoot: true }, true], [a]: [{ act: "appel" }, true], [b]: [{ act: "appel" }, true], ...wall }); expect(has(goal.events, "but", c)).toBe(true); expect(v(goal.state).goals[v(s).side as 0 | 1]).toBe(1); expect(v(goal.state).side).toBe(1 - v(s).side);
    expect(has(step(e, s, { [c]: [{ shoot: true }, true], ...wall }).events, "arret")).toBe(true);
  });
  it("une passe vers quelqu'un qui se trompe est coupée par celui qui le marquait juste", () => {
    const s = setup(e, 6), a = v(s).ball, b = [0, 1, 2, 3, 4, 5].find((i) => i % 2 === v(s).side && i !== a)!, d = [0, 1, 2, 3, 4, 5].find((i) => i % 2 !== v(s).side)!;
    const o = step(e, s, { [a]: [{ pass: b }, true], [b]: [{ act: "appel" }, false], [d]: [{ mark: b }, true] }); expect(has(o.events, "interception", d)).toBe(true); expect(v(o.state).ball).toBe(d);
  });
});

describe("Duel 2 contre 2", () => {
  const e = get("duel-2-contre-2"), v = (s: unknown, i: number | null = null) => e.view(s, i) as DeuxView;
  it("une attaque soutenue vaut mieux que deux attaques ; le vainqueur recrute, et tous les autres jouent la finale", () => {
    let s = setup(e, 8); const hit = (a: string, b: string) => v(step(e, s, { 0: [{ act: a }, true], 1: [{ act: b }, true], 2: [{ act: "soutien" }, false], 3: [{ act: "soutien" }, false] }).state).score[0]!;
    expect(hit("attaque", "soutien")).toBeGreaterThan(hit("soutien", "soutien") * 2); expect(hit("attaque", "soutien")).toBeGreaterThanOrEqual(hit("attaque", "attaque"));
    const win = { 0: [{ act: "attaque" }, true], 1: [{ act: "soutien" }, true], 4: [{ act: "attaque" }, true], 5: [{ act: "soutien" }, true] } as Record<number, [unknown, boolean]>;
    for (let k = 0; k < 3; k++) s = step(e, s, win).state;
    expect(v(s, 0)).toMatchObject({ phase: "recrue", offers: [2, 3] }); expect(e.active(s, 2)).toBe(false); expect(code(() => e.check(s, 0, { recrue: 5 }))).toBe("pas-battu"); expect(e.demand(s, 0, { recrue: 2 })).toBeNull();
    s = step(e, s, { 0: [{ recrue: 3 }, true], 1: [{ recrue: 3 }, true], 4: [{ recrue: 6 }, true], 5: [{ recrue: 6 }, true] }).state; expect(v(s).squads).toEqual([[0, 1, 3], [4, 5, 6]]); expect(v(s).bench.sort()).toEqual([2, 7]);
    for (let k = 0; k < 3; k++) s = step(e, s, win).state; s = step(e, s, {}).state;
    expect(v(s).final).toBe(true); expect(v(s).squads.flat().sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(v(s).squads[0]).toHaveLength(4);
  });
  it("le nombre de places suit toujours la règle des quatre duos", () => { expect([1, 3, 8].map((n) => e.room!(n))).toEqual([8, 8, 8]); });
});

describe("Duel des Égos", () => {
  const e = get("duel-des-egos"), v = (s: unknown, i = 0) => e.view(s, i) as EgosView;
  it("chacun affronte la matière forte de l'autre ; percer la fait tomber ; une grosse mise coûte plus cher au perdant", () => {
    let s = setup(e, 2); const forte = v(s, 1).offer[2]!; s = step(e, s, { 0: [{ forte: 0 }, true], 1: [{ forte: 2 }, true] }).state;
    expect(v(s).trap).toMatchObject({ topic: forte.topic, forte: true }); expect(e.demand(s, 0, { impose: 0, mise: 1 })!.topic).toBe(TOPICS.find((t) => t.label === forte.topic)!.id);
    const o = step(e, s, { 0: [{ impose: 1, mise: 3 }, true], 1: [{ impose: 1, mise: 1 }, false] }); expect(has(o.events, "percee", 0)).toBe(true); expect(v(o.state, 1).hand[0]!.pierced).toBe(true); expect(v(o.state).players[0]!.ego).toBeGreaterThan(v(o.state).players[1]!.ego);
    const big = v(step(e, o.state, { 0: [{ impose: 2, mise: 1 }, true], 1: [{ impose: 1, mise: 1 }, false] }).state).players[1]!.ego; expect(v(o.state).players[1]!.ego - big).toBeGreaterThanOrEqual(27);
    expect(e.demand(o.state, 1, { impose: 1, mise: 1 })!.difficulty).toBe(2);
  });
  it("la main de l'autre reste cachée, sauf cartes ouvertes ; les paires sont toujours complètes", () => {
    const go = (variant: string) => step(e, setup(e, 2, { variant }), { 0: [{ forte: 0 }, true], 1: [{ forte: 0 }, true] }).state;
    expect(v(go("classique")).rivalHand).toBeNull(); expect(v(go("ouvert")).rivalHand).toHaveLength(4); expect([1, 2, 5, 30].map((n) => e.room!(n))).toEqual([2, 2, 6, 30]);
  });
});

describe("Classement des Égos", () => {
  const e = get("classement-des-egos"), v = (s: unknown, i = 0) => e.view(s, i) as ClassementView;
  it("on entre en bas ; un défi réussi échange les places ; une garde réussie arrête tout", () => {
    const s = setup(e, 10), top = v(s).order; expect(v(s).mine).toBe(9); const foe = top[7]!;
    expect(v(step(e, s, { 0: [{ defi: 2 }, true] }).state).mine).toBe(7);
    const o = step(e, s, { 0: [{ defi: 2 }, true], [foe]: [{ garde: true }, true] }); expect(v(o.state).mine).toBe(9); expect(v(o.state).press[0]).toBe(1); expect(has(o.events, "repousse", 0)).toBe(true);
    expect([1, 2, 3].map((d) => e.demand(s, 0, { defi: d })!.difficulty)).toEqual([1, 2, 3]);
  });
  it("seul le haut de l'échelle est qualifié", () => { for (let seed = 1; seed < 9; seed++) { const { outcome } = play(e, { seed, seats: 10, skill: 0.6 }); expect(outcome.results.filter((r) => r.won)).toHaveLength(3); expect(outcome.results.map((r) => r.rank).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); } });
});

describe("La Sélection entière", () => {
  it("chaque moteur est inscrit une fois, et jouer mieux fait gagner plus souvent", () => {
    for (const [key, e] of Object.entries(SELECTION)) {
      expect(ENGINES[key]).toBe(e); if (e.teams) continue;
      const wins = (skill: number) => Array.from({ length: 40 }, (_, i) => play(e, { seed: i + 1, seats: e.room?.(1) ?? Math.max(e.seats.min, e.seats.fill), skill: [skill, 0.45, 0.6, 0.7, 0.5] })).filter((p) => p.outcome.results.find((r) => r.seat === 0)!.won).length;
      expect(wins(0.95), key).toBeGreaterThan(wins(0.3));
    }
  });
});
