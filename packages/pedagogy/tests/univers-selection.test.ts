/** La Sélection : ce que chaque mode promet dans sa règle. Les garanties communes à tous les moteurs sont dans univers.test.ts. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { holdBack, ENGINES, RuleError, SELECTION, engineOf, reach, type Engine, type Ev, type Move } from "../src/univers";
import { stepLevel } from "../src/univers";
import type { CentView, ClassementView, DeuxView, DoubleView, EgosView, EveilView, PacteView, PremiereView, PuitsView, RoiView, TroisView, VolView, CinqView, ContratView, DernierView, GenieView, LigueView, RevancheView } from "../src/univers";
import { TOPICS, play } from "./univers-sim";

const get = (m: string) => engineOf("selection", m)!;
const setup = (e: Engine, n: number, o: { seed?: number; variant?: string; short?: boolean; people?: number } = {}) => e.setup({ seed: o.seed ?? 4, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= (o.people ?? 1), skill: 0.6, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1 });
/** Une manche où l'on décide de tout : le choix et la réussite de chaque siège. Sans précision, le guerrier choisit et rate. */
function step(e: Engine, s: unknown, plan: Record<number, [unknown, boolean]>, seed = 3) {
  const r = new Rng(seed), moves: Move<unknown>[] = [], n = (e.view(s, null) as { players?: unknown[]; order?: unknown[]; points?: unknown[]; clubs?: unknown[] }), seats = (n.players ?? n.clubs ?? n.order ?? n.points)!.length;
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
  it("plus le tir est dur, plus il ouvre ; un tir raté ne fait rien tomber", () => {
    const s = setup(e, 1), falls = ([0, 1, 2] as const).map((tir) => 100 - solid(v(step(e, s, { 0: [{ at: 55, tir }, true] }).state).wall!));
    expect(falls).toEqual([9, 21, 37]); expect([0, 1, 2].map((t) => e.demand(s, 0, { at: 55, tir: t })!.difficulty)).toEqual([1, 2, 3]);
    expect(100 - solid(v(step(e, s, { 0: [{ at: 55, tir: 2 }, false] }).state).wall!)).toBe(0);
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

describe("Roi contre Tous", () => {
  const e = get("roi-contre-tous"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as RoiView, hold = (t = 0) => ({ act: "garde", terrain: t }), storm = { act: "assaut" }, wind = { act: "elan" };
  it("un guerrier règne d'abord, le joueur est en tête de file ; avec la couronne, c'est lui le roi", () => {
    const s = setup(e, 8); expect(v(s).king).not.toBe(0); expect(v(s)).toMatchObject({ role: "ligne", shards: 3, front: 3, offers: [] }); expect(v(s).queue[0]).toBe(0);
    const k = setup(e, 8, { variant: "couronne" }); expect(v(k)).toMatchObject({ role: "roi", king: 0 }); expect(v(k).offers).toHaveLength(3); expect(code(() => e.check(k, 0, { act: "assaut" }))).toBe("invalide"); expect(code(() => e.check(k, 0, { act: "garde" }))).toBe("invalide");
  });
  it("le roi choisit le prochain terrain ; juste, il tient ; faux, sa couronne se casse, et le premier assaut réussi prend le trône", () => {
    let s = setup(e, 8, { variant: "couronne" }); const next = v(s).offers[2]!, [a, b, c] = v(s).queue as [number, number, number];
    const one = step(e, s, { 0: [hold(2), true], [a]: [storm, true], [b]: [storm, true], [c]: [storm, true] }); expect(v(one.state).shards).toBe(3); expect(v(one.state).topic).toBe(next.topic); expect(has(one.events, "tient", 0)).toBe(true);
    s = step(e, s, { 0: [hold(), false], [a]: [storm, false], [b]: [storm, true], [c]: [storm, true] }).state; expect(v(s).shards).toBe(1);
    const [x, y] = v(s).queue as [number, number], end = step(e, s, { 0: [hold(), false], [x]: [storm, true], [y]: [storm, true] }); expect(has(end.events, "sacre", x)).toBe(true); expect(v(end.state)).toMatchObject({ king: x, shards: 3, role: "file" }); expect(v(end.state).queue.at(-1)).toBe(0);
  });
  it("l'élan rend l'assaut plus fort et la question plus facile ; un défi réussi recolle une pointe", () => {
    let s = setup(e, 8, { variant: "couronne" }); const [a] = v(s).queue as [number]; expect([wind, storm].map((c) => e.demand(s, a, c)!.difficulty)).toEqual([1, 1]); expect(e.demand(s, 0, { act: "defi", terrain: 0 })!.difficulty).toBe(2);
    s = step(e, s, { 0: [hold(), true], [a]: [wind, true] }).state; expect(v(s).players[a]!.elan).toBe(1); s = step(e, s, { 0: [hold(), false], [a]: [storm, true] }).state; expect(v(s).shards).toBe(1);
    const m = step(e, s, { 0: [{ act: "defi", terrain: 0 }, true] }); expect(v(m.state).shards).toBe(2); expect(has(m.events, "recolle", 0)).toBe(true);
  });
});

describe("Zone des Repêchés", () => {
  const e = get("zone-des-repeches"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as PuitsView, up = { act: "grimper" }, leap = { act: "bondir" };
  it("grimper vaut une prise, bondir deux ; un raté laisse sur place ; la corde fait monter les deux si l'autre réussit", () => {
    const s = setup(e, 4), at = (r: { state: unknown }, i: number) => v(r.state).players[i]!.at, go = (p: Record<number, [unknown, boolean]>) => step(e, s, { 1: [up, false], 2: [up, false], 3: [up, false], ...p });
    expect([at(go({ 0: [up, true] }), 0), at(go({ 0: [leap, true] }), 0), at(go({ 0: [leap, false] }), 0), at(go({ 0: [up, false] }), 0)]).toEqual([2, 3, 1, 1]);
    const alone = go({ 0: [{ corde: 1 }, true] }), both = go({ 0: [{ corde: 1 }, true], 1: [up, true] }); expect([at(alone, 0), at(alone, 1)]).toEqual([1, 2]); expect([at(both, 0), at(both, 1)]).toEqual([2, 3]);
    expect(code(() => e.check(go({ 1: [leap, true] }).state, 0, { corde: 1 }))).toBe("au-dessus"); expect(code(() => e.check(s, 0, { corde: 0 }))).toBe("soi-meme");
  });
  it("la cendre repêche une fois, puis engloutit ; les portes sont comptées", () => {
    let s = setup(e, 8); const seen: string[] = []; for (let i = 0; i < 9 && e.active(s, 0); i++) { const r = step(e, s, { 0: [up, false] }, i + 1); s = r.state; seen.push(...r.events.filter((x) => x.s === 0).map((x) => x.k)); if (r.outcome) break; }
    expect(seen.filter((k) => k === "repeche")).toHaveLength(1); expect(seen).toContain("englouti");
    s = setup(e, 8); expect(v(s).places).toBe(3); const all = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, [leap, true] as [unknown, boolean]])); let out = null; for (let i = 0; i < 9 && !out; i++) { const r = step(e, s, all); s = r.state; out = r.outcome; } expect(out!.results.filter((r) => r.won)).toHaveLength(3);
  });
});

describe("Test d'Éveil", () => {
  const e = get("test-d-eveil"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as EveilView, go = { act: "monter", voie: 0 };
  it("plus haut, plus dur ; trois réussites de suite éveillent, et la montée suivante vaut deux paliers", () => {
    expect([1, 5, 8, 12].map((k) => stepLevel(k, 1))).toEqual([1, 2, 2, 3]); expect(stepLevel(6, 3)).toBe(3);
    let s = setup(e, 1); for (let i = 0; i < 3; i++) s = step(e, s, { 0: [go, true] }).state; expect(v(s).mine).toMatchObject({ at: 3, awake: true }); s = step(e, s, { 0: [go, true] }).state; expect(v(s).mine).toMatchObject({ at: 5, awake: false });
  });
  it("un raté coûte un souffle sans faire descendre ; l'ancre retient le premier ; à zéro, c'est la limite", () => {
    let s = setup(e, 1); expect(code(() => e.check(s, 0, { act: "ancrer" }))).toBe("deja-ancre"); expect(code(() => e.check(s, 0, { act: "souffler" }))).toBe("souffle-plein");
    for (const c of [go, go, { act: "ancrer" }]) s = step(e, s, { 0: [c, true] }).state; expect(v(s).mine).toMatchObject({ at: 2, anchor: 2, awake: true });
    const held = step(e, s, { 0: [go, false] }); expect(v(held.state).mine).toMatchObject({ at: 2, hearts: 3, anchor: 0, awake: false }); const r = step(e, held.state, { 0: [go, false] }); expect(v(r.state).mine).toMatchObject({ at: 2, hearts: 2 }); const rest = step(e, r.state, { 0: [{ act: "souffler" }, true] }); expect(e.demand(r.state, 0, { act: "souffler" })).toBeNull(); expect(v(rest.state).mine).toMatchObject({ hearts: 3, rests: 1 });
    const end = step(e, step(e, r.state, { 0: [go, false] }).state, { 0: [go, false] }); expect(has(end.events, "limite", 0)).toBe(true); expect(end.outcome).not.toBeNull();
  });
  it("au-dessus du sixième palier, une réponse juste avec indice ne passe pas", () => {
    let s = setup(e, 1); while (v(s).mine!.at < 6) s = step(e, s, { 0: [go, true] }).state; expect(v(s).mine!.bare).toBe(true);
    const r = e.resolve(s, [{ seat: 0, choice: go, score: 1, strength: 0.75 }], new Rng(1)); expect(has(r.events, "indice", 0)).toBe(true); expect((r.state as { players: { hearts: number }[] }).players[0]!.hearts).toBe(2);
  });
});

describe("Vol de Talent", () => {
  const e = get("vol-de-talent"), v = (s: unknown, i = 0) => e.view(s, i) as VolView, hit1 = (tech: string | null = null) => ({ act: "attaque", tech }), block = (tech: string | null = null) => ({ act: "garde", tech });
  const rig = (mine: string, theirs: string) => { const s = setup(e, 8) as { players: { sign: string; bag: string[]; foe: number }[] }, foe = s.players[0]!.foe; Object.assign(s.players[0]!, { sign: mine, bag: [mine] }); Object.assign(s.players[foe]!, { sign: theirs, bag: [theirs] }); return { s, foe }; };
  const pts = (mine: string, theirs: string, a: [unknown, boolean], b: [unknown, boolean]) => { const { s, foe } = rig(mine, theirs), r = v(step(e, s, { 0: a, [foe]: b }).state); return [r.players[0]!.score, r.players[foe]!.score]; };
  it("chaque technique fait ce qu'elle promet", () => {
    expect(pts("seche", "plane", [hit1(), true], [hit1(), false])).toEqual([3, 0]); expect(pts("seche", "plane", [hit1("seche"), true], [hit1(), false])).toEqual([5, 0]); expect(pts("seche", "plane", [hit1(), true], [block(), true])).toEqual([1, 1]);
    expect(pts("crochet", "plane", [hit1("crochet"), true], [block(), true])).toEqual([3, 1]); expect(pts("miroir", "plane", [block("miroir"), true], [hit1(), true])[0]).toBe(2); expect(pts("ancre", "plane", [hit1("ancre"), true], [hit1(), true])).toEqual([3, 0]); expect(pts("ancre", "plane", [hit1("ancre"), false], [hit1(), true])).toEqual([0, 3]);
    expect(pts("souffle", "plane", [hit1("souffle"), false], [hit1(), false])).toEqual([0, 0]); expect(pts("seche", "brouillard", [hit1("seche"), true], [hit1("brouillard"), true])).toEqual([3, 3]); expect(pts("seche", "brouillard", [hit1("seche"), true], [hit1("brouillard"), false])).toEqual([5, 0]);
    { const { s, foe } = rig("souffle", "plane"), a = step(e, s, { 0: [hit1("souffle"), false], [foe]: [hit1(), false] }).state; expect(v(a).bag[0]!.used).toBe(false); expect(v(step(e, a, { 0: [hit1("souffle"), true], [foe]: [hit1(), false] }).state).players[0]!.score).toBe(6); }
    const { s } = rig("plane", "seche"); s.players[0]!.bag = ["plane"]; expect(e.demand({ ...s, base: 2 }, 0, hit1("plane"))!.difficulty).toBe(1);
  });
  it("gagner un match copie la technique d'en face, une technique sert une fois par match, et l'on change d'adversaire", () => {
    const { s: s0, foe } = rig("seche", "ancre"); let s: unknown = s0; s = step(e, s, { 0: [hit1("seche"), true], [foe]: [hit1(), false] }).state; expect(code(() => e.check(s, 0, hit1("seche")))).toBe("deja-servie"); expect(code(() => e.check(s, 0, hit1("miroir")))).toBe("pas-ta-technique");
    for (let i = 0; i < 2; i++) s = step(e, s, { 0: [hit1(), true], [foe]: [hit1(), false] }).state;
    expect(v(s).match).toBe(2); expect(v(s).bag).toEqual([{ id: "seche", used: false }, { id: "ancre", used: false }]); expect(v(s).players[0]!.wins).toBe(1); expect(v(s).foe).not.toBe(foe); expect(v(s, foe).bag.map((x) => x.id)).toContain("ancre");
  });
});

describe("Double Élimination", () => {
  const e = get("double-elimination"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as DoubleView, shot = (tir: number, garde: number, fort = false) => ({ tir, garde, fort });
  it("un tir juste rentre, sauf si le gardien a choisi ce coin et répond juste ; un tir appuyé passe toujours et coûte plus cher", () => {
    const s = setup(e, 8), foe = v(s).foe!, res = (a: [unknown, boolean], b: [unknown, boolean]) => v(step(e, s, { 0: a, [foe]: b }).state).score;
    expect(res([shot(0, 1), true], [shot(2, 1), false])).toEqual([1, 0]); expect(res([shot(0, 1), true], [shot(2, 0), true])).toEqual([0, 1]); expect(res([shot(0, 1), true], [shot(2, 0), false])).toEqual([1, 0]); expect(res([shot(0, 1, true), true], [shot(2, 0), true])).toEqual([1, 1]);
    expect([false, true].map((f) => e.demand(s, 0, shot(0, 0, f))!.difficulty)).toEqual([1, 2]); expect(e.demand(s, 0, shot(2, 0))!.topic).toBe(TOPICS.find((t) => t.label === v(s).corners[2]!.topic)!.id);
  });
  it("une défaite fait descendre, deux font sortir, et il ne reste qu'une personne", () => {
    let s = setup(e, 8), out = null, last = -1; const lost: Record<number, number> = {};
    for (let i = 0; i < 60 && !out; i++) { const n = v(s); expect(n.high.length + n.low.length + n.gone.length).toBe(8); for (const x of n.high) expect(n.players[x]!.losses).toBe(0); for (const x of n.low) expect(n.players[x]!.losses).toBe(1); const r = step(e, s, Object.fromEntries(n.players.map((_, k) => [k, [shot(k % 3, (k + i) % 3), (k * 7 + i) % 3 > 0] as [unknown, boolean]]).filter(([k]) => e.active(s, k as number))), i + 1); for (const x of r.events) if (x.k === "gagne" || x.k === "au-souffle") { lost[x.o!] = (lost[x.o!] ?? 0) + 1; last = x.s!; } s = r.state; out = r.outcome; }
    expect(out!.results.filter((r) => r.rank === 1).map((r) => r.seat)).toEqual([last]); expect(Object.values(lost).filter((n) => n === 2)).toHaveLength(7); expect(Math.max(...Object.values(lost))).toBe(2);
  });
});

describe("Alliance Temporaire", () => {
  const e = get("alliance-temporaire"), v = (s: unknown, i = 0) => e.view(s, i) as PacteView, pact = (s: unknown, i: number) => step(e, s, { 0: [{ avec: i }, true], [i]: [{ avec: 0 }, true] }).state;
  it("deux mains tendues font un pacte sans question, et pas deux fois de suite avec la même personne", () => {
    let s = setup(e, 6); expect(e.demand(s, 0, { avec: 2 })).toBeNull(); s = pact(s, 2); expect(v(s)).toMatchObject({ phase: "match", ally: 2 }); expect(e.shares!(s, 0, 2)).toBe(true); expect(e.shares!(s, 0, 1)).toBe(false);
    s = step(e, s, {}).state; s = step(e, s, {}).state; expect(v(s).phase).toBe("pacte"); expect(v(s).hands).not.toContain(2); expect(code(() => e.check(s, 0, { avec: 2 }))).toBe("deja-allies");
  });
  it("fidèles, on partage ; un traître juste prend tout ; qui rate ne touche rien ; deux traîtres brisent le pot", () => {
    const full = step(e, pact(setup(e, 6), 2), { 0: [{ act: "ose" }, true], 2: [{ act: "ose" }, true] }).state, F = { act: "fidele" }, T = { act: "trahir" }, pot = v(full).pot, r = (a: [unknown, boolean], b: [unknown, boolean]) => { const s = step(e, full, { 0: a, 2: b }).state; return [v(s).players[0]!.score, v(s).players[2]!.score]; };
    expect(pot).toBe(42); expect(r([F, true], [F, true])).toEqual([25, 25]); expect(r([T, true], [F, true])).toEqual([42, 4]); expect(r([T, false], [F, true])).toEqual([0, 42]); expect(r([T, false], [F, false])).toEqual([0, 0]); expect(r([F, true], [F, false])).toEqual([25, 0]); expect(r([T, true], [F, false])).toEqual([42, 0]); expect(r([T, true], [T, true])).toEqual([0, 0]); expect(r([T, true], [T, false])).toEqual([21, 0]);
    expect(e.demand(full, 0, T)!.difficulty).toBe(2); expect(v(step(e, full, { 0: [T, true], 2: [F, true] }).state).players[0]!.betrayals).toBe(1);
  });
  it("le sort ne réunit deux fois de suite les mêmes que si tous les autres se sont choisis", () => {
    let forced = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const n = [6, 7, 8, 11, 12][seed % 5]!, r = new Rng(seed); let s = setup(e, n, { seed });
      for (let t = 0; t < 12; t++) {
        const before = v(s), last = (s as { players: { last: number | null }[] }).players.map((p) => p.last), moves: Move<unknown>[] = Array.from({ length: n }, (_, i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: 1, strength: 1 })), out = e.resolve(s, moves, r); s = out.state; if (out.outcome) break; if (before.phase !== "pacte") continue;
        const ally = v(s).players.map((p) => p.ally); expect(ally.filter((a) => a === null)).toHaveLength(n % 2); ally.forEach((a, i) => { if (a !== null) expect(ally[a]).toBe(i); });
        const same = ally.flatMap((a, i) => (a !== null && a === last[i] && i < a ? [i] : [])); if (same.length) { forced++; expect(same).toHaveLength(1); expect(out.events.filter((x) => x.k === "pacte"), `graine ${seed}`).toHaveLength(Math.floor(n / 2) - 1); expect(n % 2).toBe(0); }
      }
    }
    expect(forced).toBeLessThan(40);
  });
  it("dans l'ombre, personne ne voit qui a trahi", () => { expect(v(setup(e, 6, { variant: "ombre" })).players.every((p) => p.betrayals === null)).toBe(true); });
});

describe("Ligue des Académies", () => {
  const e = get("ligue-des-academies"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as LigueView, join = (n = 8, o = {}) => step(e, setup(e, n, o), { 0: [{ academie: 0 }, true], 1: [{ academie: 0 }, true], 2: [{ academie: 1 }, true], 3: [{ academie: 1 }, true], 4: [{ academie: 2 }, true], 5: [{ academie: 2 }, true], 6: [{ academie: 3 }, true], 7: [{ academie: 3 }, true] }).state;
  it("on choisit son académie ; pleine, elle envoie vers la moins remplie ; jamais plus d'un quart des joueurs", () => {
    expect(v(join()).members).toEqual([[0, 1], [2, 3], [4, 5], [6, 7]]); const all = v(step(e, setup(e, 8), Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, [{ academie: 2 }, true]]))).state); expect(all.members.map((m) => m.length)).toEqual([2, 2, 2, 2]);
  });
  it("chaque maison a son style : Harmattan plus facile, Foudre plus dure et plus forte, Monolithe garde, Marée grossit", () => {
    const s = join(), S = { act: "style" }, d = (i: number) => e.demand(s, i, S)!.difficulty; expect([d(0), d(2), d(4), d(6)]).toEqual([1, 1, 1, 2]);
    const all = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, [S, true]])) as Record<number, [unknown, boolean]>, a = v(step(e, s, all).state).clubs; expect(a[3]!.atk).toBeGreaterThan(a[0]!.atk); expect(a[1]!.atk).toBe(0); expect(a[1]!.grd).toBeGreaterThan(a[0]!.grd);
    const b = v(step(e, step(e, s, all).state, all).state).clubs; expect(b[2]!.atk - a[2]!.atk).toBeGreaterThan(a[2]!.atk);
  });
  it("trois journées, chacun rencontre les trois autres ; la meilleure académie gagne, toute l'équipe avec", () => {
    let s = join(8, { short: true }); const rivals: number[] = []; for (;;) { if (v(s).turn === 1) rivals.push(v(s).rival!); const r = step(e, s, { 0: [{ act: "style" }, true], 1: [{ act: "but" }, true] }); s = r.state; if (r.outcome) { expect(r.outcome.results.map((x) => x.won)).toEqual([true, true, false, false, false, false, false, false]); break; } } expect([...rivals].sort()).toEqual([1, 2, 3]);
  });
});

describe("Contrat des Académies", () => {
  const e = get("contrat-des-academies"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as ContratView;
  it("une offre ne part que sur une bonne réponse ; seul qui signe paie ; on ne mise pas ce qu'on n'a pas", () => {
    const s = setup(e, 4), r = step(e, s, { 0: [{ lot: 0, mise: 8 }, true], 1: [{ lot: 0, mise: 10 }, false], 2: [{ lot: 1, mise: 0 }, true], 3: [{ lot: 1, mise: 0 }, true] }), w = v(r.state);
    expect(w.team).toHaveLength(3); expect(w.purse).toBe(16); expect(v(r.state, 1).purse).toBe(24); expect(has(r.events, "invendue")).toBe(true); expect(code(() => e.check(r.state, 0, { lot: 1, mise: 17 }))).toBe("trop-cher");
  });
  it("au match, une recrue ne joue que sur une bonne réponse ; une recrue alignée se repose jusqu'à ce que toutes aient joué", () => {
    let s = setup(e, 4, { short: true }); while (v(s).phase === "vente") s = step(e, s, { 0: [{ lot: 0, mise: 0 }, true], 1: [{ lot: 0, mise: 0 }, true], 2: [{ lot: 0, mise: 0 }, true], 3: [{ lot: 0, mise: 0 }, true] }).state;
    const foe = v(s).foe!, r = step(e, s, { 0: [{ joue: 0 }, true], [foe]: [{ joue: 0 }, false] }); expect(has(r.events, "bat", 0)).toBe(true); expect(v(r.state).clubs[0]!.points).toBe(3); expect(code(() => e.check(r.state, 0, { joue: 0 }))).toBe("deja-aligne"); expect(v(step(e, r.state, { 0: [{ joue: 1 }, true] }).state).team.every((x) => !x.used)).toBe(true);
  });
  it("à l'aveugle, la force reste cachée pendant la vente, jamais dans son équipe", () => { const w = v(setup(e, 4, { variant: "sans-force" })); expect(w.lots.every((x) => x.force === null)).toBe(true); expect(w.team.every((x) => x.force !== null)).toBe(true); });
});

describe("Match des 5 Meilleurs", () => {
  const e = get("match-des-5-meilleurs"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as CinqView;
  const race = (o = {}) => { let s = setup(e, 10, { short: true, ...o }); while (v(s).phase === "course") s = step(e, s, Object.fromEntries([0, 1, 2, 3, 4].map((i) => [i, [{ allure: 3 }, true]]))).state; return s; };
  it("les cinq premiers de la course jouent ensemble contre tous les autres", () => { const w = v(race()); expect(w.elite).toEqual([0, 1, 2, 3, 4]); expect(w.rest).toHaveLength(5); expect(w.top).toBe(true); expect(v(race(), 7).top).toBe(false); });
  it("un couloir va au camp qui y réussit la plus grande part ; les trois d'un coup donnent une prime", () => {
    const s = race(), L = (k: number): [unknown, boolean] => [{ couloir: k }, true], one = step(e, s, { 0: L(0), 1: L(1), 2: L(2), 5: L(0), 6: L(0) }); expect(v(one.state).last).toEqual([1, 0, 0]); expect(v(one.state).score).toEqual([2, 1]);
    const all = step(e, s, { 0: L(0), 1: L(1), 2: L(2), 5: [{ couloir: 0 }, true] }); expect(v(all.state).score).toEqual([4, 0]); expect(has(all.events, "rafle-elite")).toBe(true);
  });
  it("on voit où va son camp, jamais où va l'autre ; dans le brouillard, personne", () => { const s = race(); expect(e.shares!(s, 0, 3)).toBe(true); expect(e.shares!(s, 0, 7)).toBe(false); expect(e.shares!(race({ variant: "brouillard-de-guerre" }), 0, 3)).toBe(false); });
});

describe("Dernier Ego", () => {
  const e = get("dernier-ego"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as DernierView, to = (h: string) => { let s = setup(e, 4, { short: true }); while (v(s).heat !== h) s = step(e, s, {}).state; return s; }, heats = (r: ReturnType<typeof step>) => r.events.filter((x) => x.k === "couronne").map((x) => x.s);
  it("cinq manches, cinq règles, la dernière vaut double", () => { const w = v(setup(e, 4)); expect(w.order).toEqual(["sprint", "briques", "duel", "silence", "tir"]); expect(v(to("tir")).worth).toBe(2); expect(v(setup(e, 4, { variant: "melangees" })).order.at(-1)).toBe("tir"); });
  it("sprint : l'allure donne la difficulté ; briques : à deux sur la même, rien", () => {
    const s = to("sprint"); expect([1, 2, 3].map((k) => e.demand(s, 0, { allure: k })!.difficulty)).toEqual([1, 2, 3]); expect(heats(step(e, s, { 0: [{ allure: 2 }, true], 1: [{ allure: 3 }, true] }))).toEqual([1]);
    const b = step(e, to("briques"), { 0: [{ brique: 5 }, true], 1: [{ brique: 5 }, true], 2: [{ brique: 1 }, true] }); expect(heats(b)).toEqual([2]); expect(has(b.events, "se-genent", 0)).toBe(true);
  });
  it("duel : trois si l'autre rate, un s'il tient ; silence : une réponse aidée ne compte pas", () => {
    const d = step(e, to("duel"), { 0: [{ sur: 1 }, true], 2: [{ sur: 3 }, true], 3: [{ sur: 0 }, true] }); expect(d.events.find((x) => x.k === "prend" && x.s === 0)!.n).toBe(3); expect(d.events.find((x) => x.k === "tenu" && x.s === 2)!.n).toBe(1); expect(code(() => e.check(to("duel"), 0, { sur: 0 }))).toBe("soi-meme");
    const s = to("silence"), r = e.resolve(s, [{ seat: 0, choice: { voie: 0 }, score: 1, strength: 0.85 }, { seat: 1, choice: { voie: 1 }, score: 1, strength: 1 }], new Rng(1)); expect(has(r.events, "pas-parfait", 0)).toBe(true); expect(has(r.events, "parfait", 1)).toBe(true);
  });
});

describe("Défi du Génie", () => {
  const e = get("defi-du-genie"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as GenieView, open = (s: unknown) => v(s).faces.flatMap((f, i) => (f.open ? [i] : [])), Q = { question: true };
  it("chaque face demande sa façon de répondre ; la question est toujours la même, au plus haut niveau", () => {
    const s = setup(e, 1), k = open(s)[0]!; expect(e.demand(s, 0, { face: k })!.shape).toBe(v(s).faces[k]!.shape); const q = e.demand(s, 0, Q)!; expect(q).toMatchObject({ difficulty: 3, same: "la-question" }); expect(e.demand(step(e, s, { 0: [{ face: k }, true] }).state, 0, Q)).toEqual(q);
  });
  it("les fissures renforcent le coup ; un essai manqué ne change rien au masque ; après les essais, plus de question", () => {
    let s = setup(e, 1); const b0 = v(s).blow, k = open(s)[0]!; s = step(e, s, { 0: [{ face: k }, true] }).state; expect(v(s).blow).toBeGreaterThan(b0); const hit = step(e, s, { 0: [Q, true] }); expect(v(hit.state).hp).toBe(v(s).hp - v(s).blow);
    const miss = step(e, s, { 0: [Q, false] }); expect(v(miss.state).faces).toEqual(v(s).faces); expect(v(miss.state).tries).toBe(1); expect(v(miss.state).hp).toBe(v(s).hp); const spent = step(e, miss.state, { 0: [Q, false] }).state; expect(code(() => e.check(spent, 0, Q))).toBe("plus-d-essai");
    const shut = v(s).faces.findIndex((f) => !f.open); if (shut >= 0) expect(code(() => e.check(s, 0, { face: shut }))).toBe("face-lisse");
  });
  it("seul, une préparation complète puis la question brise le masque", () => {
    let s = setup(e, 1), end: { won: boolean; reason: string } | null = null; for (let i = 0; !end; i++) { const w = v(s), soft = w.faces.findIndex((f) => f.open && f.crack < w.depth), r = step(e, s, { 0: [soft >= 0 ? { face: soft } : w.tries ? Q : { face: open(s)[0] }, true] }); s = r.state; end = r.outcome; expect(i).toBeLessThan(20); } expect(end).toMatchObject({ won: true, reason: "masque-brise" });
  });
});

describe("Revanche", () => {
  const e = get("revanche"), v = (s: unknown, i: number | null = 0) => e.view(s, i) as RevancheView, leg = (ok: (k: number) => boolean, o = {}) => { let s = setup(e, 2, { short: true, ...o }); for (let k = 0; k < 3; k++) s = step(e, s, { 0: [{ notion: k, act: "place" }, ok(k)], 1: [{ notion: k, act: "place" }, true] }).state; return s; };
  it("au retour, seules mes notions ratées sont ouvertes, et elles valent double", () => {
    const s = leg((k) => k === 0), w = v(s); expect(w.leg).toBe(2); expect(w.open).toEqual([{ at: 1, double: true }, { at: 2, double: true }]); expect(code(() => e.check(s, 0, { notion: 0, act: "place" }))).toBe("notion-fermee"); expect(v(step(e, s, { 0: [{ notion: 1, act: "force" }, true] }).state).players[0]!.back).toBe(6); expect(e.demand(s, 0, { notion: 1, act: "force" })!.difficulty).toBe(2);
  });
  it("rien raté : on joue les notions de l'autre, au prix simple", () => { const s = leg(() => false); expect(v(s, 1).open).toEqual([0, 1, 2].map((at) => ({ at, double: false }))); });
  it("dans le miroir, chacun reprend aussi les erreurs de l'autre", () => { expect(v(leg((k) => k > 0, { variant: "miroir-des-erreurs" }), 1).open).toEqual([{ at: 0, double: true }]); });
  it("les vraies erreurs récentes entrent d'abord sur le terrain", () => { const s = e.setup({ seed: 5, seats: [0, 1].map(() => ({ bot: false, skill: 0.5, team: 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: "classique", short: true, week: 1, missed: [TOPICS[6]!.id] }); expect(v(s).known).toBe(1); expect(v(s).notions.map((n) => n.topic)).toContain(TOPICS[6]!.label); });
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

/** La règle de maek : un raté ne lance rien, n'enlève rien et ne rapporte rien. */
describe("une réponse ratée ne fait rien partir", () => {
  /** Ce qui se compte dans chaque mode : quand tout le monde rate, rien de tout cela ne bouge. */
  const COUNTS: Record<string, (w: never) => unknown> = {
    "premiere-selection": (w: PremiereView) => w.players.map((p) => p.ego), "selection-des-100": (w: CentView) => w.players.map((p) => p.down), "match-3-contre-3": (w: TroisView) => [w.goals, w.points, w.chain.length], "duel-2-contre-2": (w: DeuxView) => [w.warm, w.players.map((p) => p.points)],
    "duel-des-egos": (w: EgosView) => w.players.map((p) => p.ego), "classement-des-egos": (w: ClassementView) => [w.order, w.points, w.press], "roi-contre-tous": (w: RoiView) => [w.king, w.shards, w.queue, w.players], "test-d-eveil": (w: EveilView) => w.players.map((p) => [p.at, p.best]),
    "vol-de-talent": (w: VolView) => w.players.map((p) => [p.score, p.wins]), "alliance-temporaire": (w: PacteView) => w.players.map((p) => p.score), "ligue-des-academies": (w: LigueView) => w.clubs.map((c) => [c.points, c.goals, c.atk, c.grd]), "contrat-des-academies": (w: ContratView) => w.clubs.map((c) => [c.purse, c.points, c.size]),
    "match-des-5-meilleurs": (w: CinqView) => [w.score, w.players.map((p) => [p.heat, p.lanes])], "dernier-ego": (w: DernierView) => w.players.map((p) => [p.heat, p.crowns]), "defi-du-genie": (w: GenieView) => [w.hp, w.faces, w.blow], revanche: (w: RevancheView) => w.players.map((p) => [p.first, p.back]),
  };
  const ACTS = new Set(["tir", "enflamme", "passe", "attrape", "but", "but-appuye", "arret", "contre", "attaque", "duo", "touche", "tient", "depasse", "assaut", "eclat", "grimpe", "bond", "corde", "cordee", "monte", "envol", "garde", "vole", "remplit", "partage", "trahit", "demasque", "seul-garde", "frappe", "verrou", "style", "offre", "signe", "aligne", "bat", "court", "pousse", "couloir-elite", "couloir-reste", "vise", "brique", "prend", "tenu", "couronne", "fissure", "ecaille", "perce", "place", "force", "reprend"]);
  it.each(Object.keys(SELECTION).map((k) => k.split("/").at(-1)!))("%s : tout le monde rate, rien ne bouge", (mode) => {
    const e = get(mode); for (const variant of e.variants) for (const n of [e.seats.min, e.seats.fill]) {
      let s = setup(e, e.room?.(n) ?? Math.max(n, e.teams ? 2 : 1), { variant }), out = null as unknown; const count = COUNTS[mode], zero = count && JSON.stringify(count(e.view(s, null) as never));
      for (let t = 0; t < 60 && !out; t++) {
        const r = step(e, s, {}, t + 1), quiet = r.events.filter((x) => ACTS.has(x.k)); expect(quiet, `${mode}/${variant}`).toEqual([]);
        s = r.state; out = r.outcome; if (count && mode !== "duel-2-contre-2") expect(JSON.stringify(count(e.view(s, null) as never)), `${mode}/${variant}`).toBe(zero);
      }
      expect(out).not.toBeNull();
    }
  });
  it.each(Object.keys(SELECTION).map((k) => k.split("/").at(-1)!))("%s : rater ou ne pas répondre, c'est pareil pour les autres", (mode) => {
    const e = get(mode), others = (w: unknown) => { const x = w as { players?: unknown[]; clubs?: unknown[] }; return JSON.stringify([(x.players ?? x.clubs ?? []).slice(1), (w as { goals?: unknown }).goals, (w as { hp?: unknown }).hp, (w as { score?: unknown }).score, (w as { shards?: unknown }).shards]); };
    for (let seed = 1; seed < 12; seed++) {
      let s = setup(e, e.room?.(e.seats.fill) ?? Math.max(e.seats.fill, 2), { seed }); const r = new Rng(seed), n = e.room?.(e.seats.fill) ?? Math.max(e.seats.fill, 2);
      for (let t = 0; t < 8; t++) {
        if (!e.active(s, 0)) break; const c = e.check(s, 0, e.bot(s, 0, r)), asks = !!e.demand(s, 0, c), rest: Move<unknown>[] = []; for (let i = 1; i < n; i++) if (e.active(s, i)) { const ok = r.next() < 0.6 ? 1 : 0; rest.push({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: ok, strength: ok }); }
        const miss = e.resolve(s, [{ seat: 0, choice: c, score: 0, strength: 0 }, ...rest], new Rng(9)), gone = e.resolve(s, [{ seat: 0, choice: null, score: 0, strength: 0 }, ...rest], new Rng(9));
        // trahir sans réussir laisse le pot au fidèle qui a réussi : c'est lui qui agit
        if (asks && (c as { act?: string }).act !== "trahir") expect(others(e.view(miss.state, null)), `${mode} tour ${t}`).toBe(others(e.view(gone.state, null))); s = miss.state; if (miss.outcome) break;
      }
    }
  });
  it.each(Object.keys(SELECTION).map((k) => k.split("/").at(-1)!))("%s : je rate, mes alliés guerriers attendent ; je réussis, ils jouent", (mode) => {
    const e = get(mode); let waited = 0;
    for (let seed = 1; seed < 10; seed++) {
      const n = e.room?.(e.seats.fill) ?? Math.max(e.seats.fill, 2), r = new Rng(seed), side = (i: number) => (e.teams ? i % 2 : 0), who = Array.from({ length: n }, (_, i) => ({ student: i === 0, real: i === 0, team: side(i) }));
      let s = e.setup({ seed, topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: seed, seats: who.map((w) => ({ bot: !w.student, skill: 0.7, team: w.team })) });
      for (let t = 0; t < 40; t++) {
        const ok = r.next() < 0.5, moves: Move<unknown>[] = []; for (let i = 0; i < n; i++) if (e.active(s, i)) { const c = e.check(s, i, e.bot(s, i, r)), v = i === 0 && !ok ? 0 : 1; moves.push({ seat: i, choice: c, score: v, strength: v }); }
        const camp = (i: number) => (e.camp ? e.camp(s, i) : side(i)), mine = camp(0), crew = who.flatMap((_, i) => (i === 0 || (mine !== null && camp(i) === mine) ? [i] : [])), asks = moves.some((m) => m.seat === 0 && e.demand(s, 0, m.choice)), kept = holdBack(e, s, moves, who), out = e.resolve(s, kept.moves, r);
        if (asks && !ok) { const acts = out.events.filter((x) => ACTS.has(x.k) && x.s !== undefined && crew.includes(x.s) && !["trahit", "tient", "elite"].includes(x.k)); expect(acts, `${mode} tour ${t}`).toEqual([]); if (kept.events.length) { waited++; expect(kept.events).toEqual([{ k: "retenue", to: [0] }]); } }
        if (asks && ok) expect(kept.events).toEqual([]);
        s = out.state; if (out.outcome) break;
      }
    }
    expect(waited > 0, mode).toBe(["match-3-contre-3", "duel-2-contre-2", "alliance-temporaire", "ligue-des-academies", "match-des-5-meilleurs", "defi-du-genie"].includes(mode));
  });
  it.each(["match-3-contre-3", "duel-2-contre-2", "ligue-des-academies", "match-des-5-meilleurs", "defi-du-genie", "alliance-temporaire", "duel-des-egos", "dernier-ego"])("%s : deux élèves, un juste et un faux, seul le premier agit", (mode) => {
    const e = get(mode);
    for (let seed = 1; seed < 8; seed++) {
      const n = e.room?.(e.seats.fill) ?? Math.max(e.seats.fill, 2), r = new Rng(seed); let s = e.setup({ seed, topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: seed, seats: Array.from({ length: n }, (_, i) => ({ bot: i > 1, skill: 0.7, team: e.teams ? i % 2 : 0 })) });
      for (let t = 0; t < 40; t++) {
        const moves: Move<unknown>[] = []; let asked = false; for (let i = 0; i < n; i++) if (e.active(s, i)) { const c = e.check(s, i, e.bot(s, i, r)), v = i === 1 ? 0 : 1; if (i === 1) asked = !!e.demand(s, 1, c); moves.push({ seat: i, choice: c, score: v, strength: v }); }
        const out = e.resolve(s, moves, r); if (asked) expect(out.events.filter((x) => ACTS.has(x.k) && x.s === 1 && !["trahit", "tient", "elite"].includes(x.k)), `${mode} tour ${t}`).toEqual([]);
        s = out.state; if (out.outcome) break;
      }
    }
  });
});
