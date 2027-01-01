import { describe, expect, it } from "vitest";
import { Rng, botScore, botSkill, holdBack, ombres } from "../src/index";
import { doubtful, grounds, suspects } from "../src/univers/bureau-des-ombres/soupcon";
import { agrees } from "../src/univers/bureau-des-ombres/infiltre";
import type { Card, CriminelState } from "../src/univers/bureau-des-ombres/criminel";
import { TOPICS } from "./univers-sim";

/** Quand un élève est la personne cachée, la table doit enquêter pour de vrai, et le bilan dire juste. */
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const E = (code: string) => ombres.BUREAU_ENGINES[`${ombres.BUREAU}/${code}`]!;
const deal = (code: string, seed: number, n: number, skill: number[], short = false) => { const e = E(code); return e.setup({ seed, seats: skill.map((x, i) => ({ bot: i > 0, skill: x, team: 0 })).slice(0, n), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: "classique", short, week: 1 }) as Any; };
const c = (round: number, by: number, t: number, v: number, checked: boolean | null = null): Card => ({ round, by, t, v, checked });

/** Une partie du Criminel caché où le siège 0, seul élève, est le criminel et joue `play`. */
function rate(play: (s: CriminelState, r: Rng) => { piste: number; v: number }, games = 400) {
  const e = E("le-criminel-cache"); let free = 0, votes = 0, g = 0;
  for (let seed = 1; g < games; seed++) {
    const r = new Rng(seed * 7919 + 1), skill = Array.from({ length: 5 }, (_, i) => (i ? botSkill(r) : 0.8)); let s = deal("le-criminel-cache", seed, 5, skill); if (s.liar !== 0) continue; g++;
    for (let t = 0; t < 40; t++) {
      const mv = skill.map((_, i) => { const choice = e.check(s, i, i === 0 && s.phase === "enquete" ? play(s, r) : e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(skill[i]!, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; });
      const o = e.resolve(s, holdBack(e, s, mv, skill.map((_, i) => ({ student: i === 0, real: i === 0, team: 0 }))).moves, r); s = o.state as Any;
      if (o.outcome) { free += +o.outcome.results[0]!.won; votes += s.votes.filter((v: number | null, i: number) => i > 0 && v === 0).length; break; }
    }
  }
  return { free: free / games, votes: votes / games / 4 };
}
const wrong = (s: CriminelState, p: number, r: Rng) => (s.truth[p]! + r.int(1, 2)) % 3;

describe("Le Criminel caché : l'élève est le criminel", () => {
  it("le tableau d'une vraie partie, où ses fiches se contredisaient partout : presque toute la table le désigne", () => {
    // 28 décembre : cinq fausses fiches, deux voix sur quatre seulement
    const cards = [[1, 0, 1, 0], [1, 1, 0, 2], [1, 2, 0, 2], [1, 3, 3, 2], [2, 0, 0, 0], [2, 1, 4, 2], [2, 3, 4, 2], [2, 4, 4, 2], [3, 1, 2, 0], [3, 2, 2, 0], [3, 4, 2, 0], [4, 0, 2, 1], [4, 1, 3, 2], [4, 2, 3, 2], [4, 4, 0, 2], [5, 1, 2, 0], [5, 2, 0, 2], [5, 3, 4, 2], [5, 4, 3, 2], [6, 0, 1, 0], [6, 2, 4, 2], [6, 4, 2, 0], [7, 0, 4, 0], [7, 1, 4, 2], [7, 2, 3, 2], [7, 4, 2, 0]].map(([a, b, t, v]) => c(a!, b!, t!, v!));
    const e = E("le-criminel-cache"), s = { ...deal("le-criminel-cache", 1, 5, [1, 1, 1, 1, 1]), liar: 0, truth: [2, 1, 0, 2, 2], phase: "verdict", round: 7, lies: 5, cards, bots: [false, true, true, true, true] }; let hit = 0;
    for (let k = 1; k <= 200; k++) for (const i of [1, 2, 3, 4]) hit += +((e.bot(s, i, new Rng(k * 10 + i)) as Any).vote === 0);
    expect(hit / 800).toBeGreaterThan(0.95);
  });
  it("plus il ment à découvert, plus on le soupçonne ; mentir avec prudence laisse une vraie chance", () => {
    const always = rate((s, r) => { const p = r.int(0, 4); return { piste: p, v: wrong(s, p, r) }; }), honest = rate((s, r) => { const p = r.int(0, 4); return { piste: p, v: s.truth[p]! }; });
    const careful = rate((s, r) => { const mine = s.cards.filter((x) => x.by === 0 && x.v !== s.truth[x.t]), dark = [0, 1, 2, 3, 4].filter((t) => !s.cards.some((x) => x.t === t)); if (mine.length < 2 && dark.length) { const p = r.pick(dark); return { piste: p, v: wrong(s, p, r) }; } const p = r.pick([0, 1, 2, 3, 4].filter((t) => !mine.some((x) => x.t === t))); return { piste: p, v: s.truth[p]! }; });
    expect(always.votes).toBeGreaterThan(0.9); expect(always.free).toBeLessThan(0.1); expect(careful.votes).toBeLessThan(always.votes); expect(careful.free).toBeGreaterThan(0.25); expect(careful.free).toBeLessThan(0.6); expect(honest.votes).toBeLessThan(careful.votes);
  }, 30_000);
  it("les guerriers ne lisent que le tableau : le même tableau donne les mêmes votes, qui que soit le criminel parmi eux", () => {
    const e = E("le-criminel-cache"), s = { ...deal("le-criminel-cache", 3, 5, [1, 1, 1, 1, 1]), phase: "verdict", cards: [c(1, 1, 0, 1), c(1, 2, 1, 0), c(2, 3, 0, 2), c(2, 4, 0, 2), c(3, 1, 2, 1)] };
    for (let k = 1; k < 60; k++) expect(e.bot({ ...s, liar: 1, truth: [2, 0, 0, 0, 0] }, 2, new Rng(k))).toEqual(e.bot({ ...s, liar: 4, truth: [1, 1, 1, 1, 1] }, 2, new Rng(k)));
  });
  it("une contradiction à un contre un désigne deux personnes ; à deux contre un, une seule", () => {
    const one = [c(1, 1, 0, 1), c(1, 2, 0, 2)], w = suspects(one, 5, 0); expect(w.filter((a) => a.w > 0).map((a) => a.x)).toEqual([1, 2]);
    expect(suspects([...one, c(2, 3, 0, 2)], 5, 0).filter((a) => a.w > 0).map((a) => a.x)).toEqual([1]); expect(suspects([c(1, 0, 3, 1), c(1, 4, 3, 2)], 5, 0).filter((a) => a.w > 0).map((a) => a.x)).toEqual([4]);
  });
  it("le conseil vérifie la fiche la plus contredite, et chaque voix dit sa raison sans révéler plus que le tableau", () => {
    const cards = [c(1, 1, 0, 1), c(1, 2, 0, 2), c(2, 3, 0, 2), c(3, 1, 4, 1)]; expect(doubtful(cards, 1)).toEqual(cards[0]); expect(doubtful([c(1, 1, 0, 1), c(2, 1, 3, 1)], 1)!.round).toBe(2); expect(doubtful([], 1)).toBeNull();
    expect(grounds(cards, 5, 2, 1)).toEqual({ x: "contredit", t: 0 }); expect(grounds(cards, 5, 4, 1)).toEqual({ x: "autres", t: 0, n: 2 }); expect(grounds(cards, 5, 1, 2)).toBeNull(); expect(grounds([c(1, 1, 2, 1, false)], 5, 3, 1)).toEqual({ x: "verifiee", t: 2 });
  });
  it("le coupable du bilan est celui tiré au départ, et tout y est pour l'expliquer", () => {
    const e = E("le-criminel-cache");
    for (let seed = 1; seed <= 60; seed++) { const r = new Rng(seed), skill = [1, 1, 1, 1, 1]; let s = deal("le-criminel-cache", seed, 5, skill); const liar = s.liar, truth = s.truth;
      for (let t = 0; t < 40; t++) { s = JSON.parse(JSON.stringify(s)); expect((e.view(s, liar === 0 ? 1 : 0) as Any).liar).toBeNull(); const o = e.resolve(s, skill.map((_, i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: 1, strength: 1 })), r); s = o.state as Any; if (!o.outcome) continue;
        const w = e.view(s, 0) as Any, say = o.events.find((x) => x.k === "demasque" || x.k === "file")!; expect(w.liar).toBe(liar); expect(say.s).toBe(liar); expect(w.truth).toEqual(truth); expect(o.outcome.results.find((x) => x.seat === liar)!.won).toBe(say.k === "file"); expect(w.cards.filter((x: Card) => x.v !== truth[x.t]).every((x: Card) => x.by === liar)).toBe(true); break; } }
  });
});
describe("L'Infiltré : le bilan", () => {
  it("nomme l'infiltré tiré au départ, et montre ce qu'il a dit, vrai ou faux, seulement à la fin", () => {
    const e = E("l-infiltre");
    for (let seed = 1; seed <= 40; seed++) { const r = new Rng(seed), skill = [1, 1, 1, 1, 1, 1]; let s = deal("l-infiltre", seed, 6, skill); const spy = s.spy, den = s.den;
      for (let t = 0; t < 40; t++) { for (let i = 0; i < 6; i++) { const w = e.view(s, i) as Any; expect(w.told).toBeNull(); expect(w.spy).toBeNull(); } const o = e.resolve(s, skill.map((_, i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: 1, strength: 1 })), r); s = o.state as Any; if (!o.outcome) continue;
        const w = e.view(s, spy) as Any; expect(w.spy).toBe(spy); expect(w.den).toBe(den); expect(w.told).toHaveLength(s.tips.flat().filter((x: Any) => x.from === spy).length); expect(w.told.every((x: Any) => x.to !== spy && x.lie === !agrees(x, den))).toBe(true); break; } }
  });
});
