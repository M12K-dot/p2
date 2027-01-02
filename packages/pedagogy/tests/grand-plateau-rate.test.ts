/** La règle de maek dans les quinze modes : un raté ne lance rien, n'enlève rien, et personne n'avance à sa place. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { hit, holdBack, type Engine, type Ev, type Move } from "../src/univers";
import { GRAND_PLATEAU } from "../src/univers/grand-plateau";
import { LIBRE } from "../src/univers/grand-plateau/plan";
import { TOPICS } from "./univers-sim";

/** Une table : `real` élèves, puis des guerriers, placés comme le serveur les place. */
function table(e: Engine, seed: number, real: number) {
  let n = Math.min(e.seats.max, e.room?.(real) ?? Math.max(e.seats.min, e.seats.fill)); if (e.teams && n % 2) n++; n = Math.max(n, real);
  const team = Array.from({ length: n }, (_, i) => (e.teams ? i % 2 : 0)), s = e.setup({ seed, seats: team.map((t, i) => ({ bot: i >= real, skill: 0.6, team: t })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: 0 });
  return { s, n, who: team.map((t, i) => ({ student: i < real, real: i < real, team: t })) };
}
type Table = ReturnType<typeof table>;
/** Une manche où `ok` dit qui réussit. Les choix sont ceux d'un bon joueur. */
function round(e: Engine, t: Table, s: unknown, r: Rng, ok: (i: number) => boolean) {
  const moves: Move<unknown>[] = []; for (let i = 0; i < t.n; i++) if (e.active(s, i)) { const score = Number(ok(i)); moves.push({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score, strength: score }); }
  const kept = holdBack(e, s, moves, t.who), o = e.resolve(s, kept.moves, r); return { state: o.state, outcome: o.outcome, events: [...kept.events, ...o.events] as Ev[], kept: kept.moves };
}
type World = { own: number[]; scores: number[]; points: number[]; mine: number | null; cols: number[] };
const world = (e: Engine, s: unknown, seat: number | null = 0): World => { const v = e.view(s, seat) as World & { sub?: { world: World } }; return v.sub?.world ?? v; };
/** Ce qui pose, prend ou rapporte. Un raté, un silence, une attente n'en font pas partie. */
const ACTS = new Set(["pose", "capture", "cale", "pousse", "bascule", "sommet", "sommet-pris", "sacrifice", "gemme", "sonde", "chantier", "contre", "lien", "renfort", "province", "ville", "source", "miroir", "eboulis", "pont", "phare", "forge", "bloc", "cle", "entraine", "main-dans-la-main", "rejoints", "devine", "garde", "borne", "borne-tient", "main", "traite", "caravane", "glisse", "tourne"]);
const ALONE = new Set(["le-duel-des-strateges"]);

describe.each(Object.entries(GRAND_PLATEAU))("%s", (mode, e) => {
  it("tout le monde rate : rien ne se pose, rien ne se perd, personne ne marque", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const t = table(e, seed, 1), r = new Rng(seed); let s = t.s;
      for (let k = 0; k < 3; k++) { const was = world(e, s, null), o = round(e, t, s, r, () => false); if (o.outcome || o.events.some((x) => x.k === "etape-suivante")) break; const now = world(e, o.state, null);
        // le vieux Socle joue son propre coup : les pierres du joueur, elles, n'avancent pas
        if (mode === "le-defi-du-maitre") { expect(now.own.filter((x) => x === 0).length).toBeLessThanOrEqual(was.own.filter((x) => x === 0).length); expect(now.points).toEqual(was.points); }
        else { expect(now.own).toEqual(was.own); expect(now.points).toEqual(was.points); if (mode !== "la-conquete-chronometree") expect(now.scores).toEqual(was.scores); }
        expect(o.events.filter((x) => ACTS.has(x.k))).toEqual([]); s = o.state; }
    }
  });
  it("l'élève rate, les guerriers sont infaillibles : son camp n'avance pas, et il l'apprend", () => {
    const real = e.teams || mode === "le-territoire-partage" || mode === "la-reconstruction" ? 1 : e.seats.max >= 8 ? 5 : 1; // cinq élèves, pour qu'une couleur se partage
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const t = table(e, seed, real), r = new Rng(seed), cols = world(e, t.s).cols, mine = (i: number) => (ALONE.has(mode) ? i === 0 : cols[i] === cols[0]), ok = (i: number) => i >= real || !mine(i), o = round(e, t, t.s, r, ok);
      expect(o.events.filter((x) => ACTS.has(x.k) && x.s !== undefined && mine(x.s))).toEqual([]); expect(o.events).toContainEqual({ k: "rate", s: 0 });
      const allies = t.who.some((x, i) => i >= real && mine(i) && e.active(t.s, i)); if (allies) { expect(o.events[0]).toMatchObject({ k: "retenue" }); expect(o.events[0]!.to).toContain(0); }
      const c = mode === "le-duel-des-strateges" ? 0 : cols[0]!, was = world(e, t.s).own, now = world(e, o.state).own; if (!o.events.some((x) => x.k === "glisse" || x.k === "tourne" || x.k === "etape-suivante")) now.forEach((x, i) => { if (x === c && mode !== "le-duel-des-strateges") expect(was[i]).toBe(c); });
    }
  });
  it("deux élèves du même camp, un juste et un faux : seul le premier agit", () => {
    if (e.seats.max < 2 || ALONE.has(mode)) return;
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const real = e.teams ? 3 : mode === "le-territoire-partage" || mode === "la-reconstruction" || mode === "le-defi-du-maitre" ? 2 : 5, mate = real - 1, t = table(e, seed, real), cols = world(e, t.s).cols; expect(cols[mate]).toBe(cols[0]);
      const o = round(e, t, t.s, new Rng(seed), (i) => i === mate); expect(o.events.filter((x) => ACTS.has(x.k) && x.s !== undefined && x.s !== mate)).toEqual([]); expect(o.events).toContainEqual({ k: "rate", s: 0 }); seen += o.events.filter((x) => ACTS.has(x.k) && x.s === mate).length;
    }
    expect(seen).toBeGreaterThan(3);
  });
  it("ne pas répondre n'est pas rater : aucune pierre, aucun reproche", () => {
    const t = table(e, 3, 1), r = new Rng(3), moves: Move<unknown>[] = []; for (let i = 0; i < t.n; i++) if (e.active(t.s, i)) moves.push({ seat: i, choice: null, score: 0, strength: 0 });
    const o = e.resolve(t.s, moves, r); expect(moves.every((m) => !hit(m))).toBe(true); expect(o.events.filter((x) => x.k === "rate" || ACTS.has(x.k))).toEqual([]); if (mode !== "le-defi-du-maitre") expect(world(e, o.state, null).own).toEqual(world(e, t.s, null).own); expect(world(e, t.s, null).own).toContain(LIBRE);
  });
});
