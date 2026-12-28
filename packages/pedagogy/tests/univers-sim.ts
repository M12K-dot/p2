import { Rng } from "../src/rng";
import { SHAPES, botScore, holdBack, type Engine, type Ev, type Move, type Outcome, type Fact, type Topic } from "../src/univers";

export const TOPICS: Topic[] = [["MATH", "Fractions"], ["MATH", "Aires"], ["HIST", "Royaumes"], ["PHYSICS", "Forces"], ["PHYSICS", "Ondes"], ["CHEMISTRY", "Acides"], ["FR", "Accords"]].map(([subject, label], i) => ({ id: `t${i}`, subject: subject!, label: label!, shapes: SHAPES.filter((_, k) => (k + i) % 2 === 0 || k === i % 5) }));
/** De quoi poser des affirmations : autant qu'un mode en demande, avec des réponses qui se ressemblent. */
export const FACTS: Fact[] = Array.from({ length: 160 }, (_, i) => { const t = TOPICS[i % TOPICS.length]!; return { subject: t.subject, topic: t.label, ask: `Contexte ${i}`, left: `Terme ${i}`, right: `Vrai ${i}`, wrong: [`Faux ${i}a`, `Faux ${i}b`] }; });
export type Played = { outcome: Outcome; events: Ev[]; states: unknown[]; turns: number };
/** Joue une partie entière avec des guerriers de niveau `skill`. */
export function play(e: Engine, o: { seed: number; seats: number; skill: number | number[]; variant?: string; short?: boolean; difficulty?: 1 | 2 | 3; topics?: Topic[]; rules?: object; eleves?: number[] }): Played {
  const r = new Rng(o.seed * 7919 + 1), skill = (i: number) => (Array.isArray(o.skill) ? o.skill[i % o.skill.length]! : o.skill);
  let s = e.setup({ seed: o.seed, seats: Array.from({ length: o.seats }, (_, i) => ({ bot: !o.eleves?.includes(i), skill: skill(i), team: e.teams ? i % 2 : 0 })), topics: o.topics ?? TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: o.difficulty ?? 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: o.seed, facts: FACTS });
  const events: Ev[] = [], states = [s];
  for (let turn = 1; turn < 200; turn++) {
    const moves: Move<unknown>[] = [];
    for (let i = 0; i < o.seats; i++) if (e.active(s, i)) {
      const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = d ? botScore(skill(i), d.difficulty, r) : 1;
      moves.push({ seat: i, choice: c, score, strength: score });
    }
    // `eleves` : ces places sont tenues par de vrais élèves, la règle du raté s'applique à leur camp
    const kept = o.eleves ? holdBack(e, s, moves, Array.from({ length: o.seats }, (_, i) => ({ student: o.eleves!.includes(i), real: o.eleves!.includes(i), team: e.teams ? i % 2 : 0 }))) : { moves, events: [] };
    const out = e.resolve(s, kept.moves, r);
    s = out.state; events.push(...kept.events, ...out.events); states.push(s);
    if (out.outcome) return { outcome: out.outcome, events, states, turns: turn };
  }
  throw new Error("partie sans fin");
}
