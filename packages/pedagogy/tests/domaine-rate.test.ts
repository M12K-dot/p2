/**
 * La règle de maek dans Le Domaine, mode par mode : une réponse ratée ne lance rien, n'enlève rien
 * et ne rapporte rien. On joue des parties entières et, à chaque manche, on compare : rater doit
 * laisser la partie exactement comme si ce joueur n'avait rien fait. C'est ce qui garantit qu'on
 * n'est jamais repéré, ni affamé, à cause d'un raté.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { domaine, holdBack, type Engine, type Move } from "../src/univers";
import { TOPICS } from "./univers-sim";

const begin = (e: Engine, people: number, bots: number, seed: number, variant: string) => e.setup({ seed, seats: Array.from({ length: people + bots }, (_, i) => ({ bot: i >= people, skill: 0.7, team: 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 2, variant, short: seed % 2 === 0, week: seed });
const asked = (e: Engine, s: unknown, m: Move<unknown>) => m.choice !== null && e.demand(s, m.seat, m.choice) !== null;
const byseat = (ms: Move<unknown>[]) => [...ms].sort((a, b) => a.seat - b.seat);

describe.each(Object.entries(domaine.DOMAINE_ENGINES).map(([k, e]) => [k.split("/")[1]!, e] as const))("%s : rater ne fait rien", (_mode, e) => {
  it.each(e.variants.flatMap((x) => [2, 4, 9].map((n) => [x, Math.min(e.seats.max, Math.max(n, e.seats.min))] as const)))("%s à %i", (variant, n) => {
    let compared = 0;
    for (let seed = 1; seed <= 8; seed++) {
      let s = begin(e, n, 0, seed, variant); const r = new Rng(seed * 77);
      for (let turn = 0; turn < 60; turn++) {
        const moves: Move<unknown>[] = [];
        for (let i = 0; i < n; i++) if (e.active(s, i)) { const choice = e.check(s, i, e.bot(s, i, r)), score = e.demand(s, i, choice) === null || r.next() < 0.7 ? 1 : 0; moves.push({ seat: i, choice, score, strength: score }); }
        for (const m of moves) if (asked(e, s, m)) {
          const rest = moves.filter((x) => x !== m), missed = e.resolve(s, byseat([...rest, { ...m, score: 0.5, strength: 0.5 }]), new Rng(turn + 1)), nothing = e.resolve(s, byseat([...rest, { seat: m.seat, choice: null, score: 0, strength: 0 }]), new Rng(turn + 1));
          expect(missed.state).toEqual(nothing.state); expect(missed.outcome).toEqual(nothing.outcome); compared++;
          // le récit n'ajoute qu'un seul fait : le raté
          expect(missed.events.filter((x) => x.k !== "rate" || x.s !== m.seat)).toEqual(nothing.events); expect(missed.events.filter((x) => x.k === "rate" && x.s === m.seat)).toHaveLength(1);
        }
        const next = e.resolve(s, moves, new Rng(turn + 1)); s = next.state; if (next.outcome) break;
      }
    }
    expect(compared).toBeGreaterThan(25);
  });
  it("un élève rate, des guerriers infaillibles : rien ne bouge dans son camp ; il réussit, tous s'y mettent", () => {
    const n = Math.max(4, e.seats.min); let held = 0;
    for (const variant of e.variants) for (let seed = 1; seed <= 8; seed++) {
      let s = begin(e, 1, n - 1, seed, variant); const r = new Rng(seed), who = Array.from({ length: n }, (_, i) => ({ student: i === 0, real: i === 0, team: 0 })), camp = (i: number) => (e.camp ? e.camp(s, i) : 0);
      for (let turn = 0; turn < 60; turn++) {
        const moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((seat): Move<unknown> => ({ seat, choice: e.check(s, seat, e.bot(s, seat, r)), score: 1, strength: 1 })), me = moves.find((m) => m.seat === 0);
        if (me && asked(e, s, me)) {
          const kept = holdBack(e, s, moves.map((m) => (m === me ? { ...m, score: 0, strength: 0 } : m)), who), mates = moves.filter((m) => m.seat && camp(0) !== null && camp(m.seat) === camp(0) && asked(e, s, m)).map((m) => m.seat);
          for (const m of kept.moves) if (mates.includes(m.seat)) { expect(m.choice).toBeNull(); held++; }
          const out = e.resolve(s, kept.moves, new Rng(1)); for (const ev of out.events) if (ev.s !== undefined && ev.k !== "rate" && ev.k !== "vu") expect(mates).not.toContain(ev.s);
          expect(holdBack(e, s, moves, who).moves).toEqual(moves);
        }
        const next = e.resolve(s, moves, new Rng(turn + 1)); s = next.state; if (next.outcome) break;
      }
    }
    if (e.camp?.(begin(e, 1, n - 1, 1, e.variants[0]!), 0) !== null) expect(held).toBeGreaterThan(10);
  });
  it("deux élèves, un juste et un faux : seul le premier agit", () => {
    const n = Math.max(2, e.seats.min); let checked = 0;
    for (let seed = 1; seed <= 10; seed++) {
      let s = begin(e, n, 0, seed, e.variants[0]!); const r = new Rng(seed * 3);
      for (let turn = 0; turn < 30; turn++) {
        const moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((seat): Move<unknown> => { const choice = e.check(s, seat, e.bot(s, seat, r)), ok = seat === 0 || e.demand(s, seat, choice) === null; return { seat, choice, score: ok ? 1 : 0, strength: ok ? 1 : 0 }; });
        const next = e.resolve(s, moves, new Rng(turn + 1)); for (const m of moves) if (m.score === 0) { const said = next.events.filter((x) => x.s === m.seat); expect(said.map((x) => x.k)).toEqual(["rate"]); checked++; }
        s = next.state; if (next.outcome) break;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });
});
