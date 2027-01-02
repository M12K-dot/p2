/**
 * Le Dernier détective (ligue). De petites affaires à la suite, et de moins en moins de monde.
 *
 * Chaque affaire a son alignement et dure trois manches. On suit une PISTE, qui ne parle qu'à soi,
 * ou on ACCUSE. Accuser à tort élimine sur-le-champ. Laisser passer deux affaires sans accuser
 * élimine aussi. Les éliminés deviennent des OMBRES : ils continuent de répondre, et chaque bonne
 * réponse leur permet de souffler un indice à tous ceux qui restent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { TRAITS, left, lineup, same, trail, type Clue, type Suspect } from "./affaire";

export const DernierRules = z.object({
  affairs: z.int().min(2).max(6).default(4), shortAffairs: z.int().min(2).max(5).default(3), turns: z.int().min(2).max(5).default(3), suspects: z.int().min(5).max(9).default(6), late: z.int().min(1).max(3).default(2),
  clue: z.int().min(0).max(20).default(2), solved: z.int().min(0).max(100).default(15), first: z.int().min(0).max(30).default(5), whisper: z.int().min(0).max(20).default(4), last: z.int().min(0).max(100).default(15),
});
type R = z.infer<typeof DernierRules>;
type Desk = { alive: boolean; late: number; seen: number[]; clues: Clue[]; done: boolean; solved: number; points: number; fell: number | null };
export type DernierState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; affair: number; affairs: number; turn: number; turns: number; suspects: Suspect[]; culprit: number; trails: [Clue, Clue][]; topics: Topic[]; pool: Topic[]; public: Clue[]; desks: Desk[]; last: { who: number; affair: number } | null; over: boolean };
export type DernierChoice = { piste: number } | { accuse: number } | { wait: true };
export type DernierView = {
  round: number; rounds: number; affair: number; affairs: number; turn: number; turns: number; suspects: Suspect[]; pistes: { topic: string; subject: string; seen: number }[]; clues: Clue[]; /** Indices soufflés par les ombres, connus de tous. */ shared: Clue[];
  me: { alive: boolean; late: number; done: boolean; solved: number } | null; maxLate: number; agents: { alive: boolean; done: boolean; solved: number; points: number }[]; last: { who: number; affair: number } | null;
};
/** Une affaire de plus : un suspect de plus à chaque fois. */
function brief(k: number, size: number, pool: readonly Topic[], r: Rng) { const { suspects, culprit } = lineup(Math.min(12, size + k), r); return { suspects, culprit, trails: TRAITS.map((_, t) => trail(t, suspects[culprit]!, r)), topics: drawTopics(pool, TRAITS.length, r), public: [] as Clue[] }; }
/** Retards permis : un de plus quand les affaires sont éclair. */
const lateOf = (s: DernierState) => s.r.late + Number(s.variant === "eclair");
const known = (s: DernierState, i: number) => [...s.desks[i]!.clues, ...s.public];

export const dernier: Engine<DernierState, DernierChoice, DernierView, R> = {
  rules: DernierRules, variants: ["classique", "eclair"], seats: { min: 2, max: 24, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), affairs = o.short ? o.rules.shortAffairs : o.rules.affairs, turns = Math.max(2, o.rules.turns - Number(o.variant === "eclair"));
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: affairs * turns, affair: 1, affairs, turn: 1, turns, pool: o.topics, ...brief(0, o.rules.suspects, o.topics, r), desks: o.seats.map(() => ({ alive: true, late: 0, seen: TRAITS.map(() => 0), clues: [], done: false, solved: 0, points: 0, fell: null })), last: null, over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const me = s.desks[i]!;
    if (field(raw, "accuse") !== undefined) { if (!me.alive || me.done) throw new RuleError("invalide"); return { accuse: asIndex(field(raw, "accuse"), s.suspects.length) }; }
    const piste = asIndex(field(raw, "piste"), TRAITS.length);
    if (me.alive && !me.done && me.seen[piste]! >= 1) throw new RuleError("piste-epuisee");
    return { piste };
  },
  demand: (s, _i, c) => ("piste" in c ? { topic: s.topics[c.piste]!.id, difficulty: s.base } : { topic: null, difficulty: levelOf(s.base + 1) }),
  bot(s, i, r) {
    const me = s.desks[i]!, ok = left(known(s, i), s.suspects), free = TRAITS.map((_, t) => t).filter((t) => !me.seen[t]);
    if (!me.alive || me.done) return { piste: r.int(0, TRAITS.length - 1) };
    const pressed = s.turn >= s.turns && me.late + 1 >= lateOf(s);
    if (ok.length === 1 || (ok.length === 2 && (pressed || (s.turn >= s.turns && r.next() < 0.45))) || (pressed && r.next() < 0.6) || !free.length) return { accuse: r.pick(ok) };
    return { piste: r.pick(free) };
  },
  camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], solvers: number[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice; if (!c || "wait" in c) continue;
      if ("accuse" in c) {
        if (!hit(m)) { ev.push({ k: "accusation-perdue", s: m.seat, to: [m.seat] }); continue; }
        if (c.accuse === s.culprit) { me.done = true; me.solved++; me.points += s.r.solved; solvers.push(m.seat); ev.push({ k: "bien-accuse", s: m.seat }); }
        else { me.alive = false; me.fell = s.round; ev.push({ k: "elimine", s: m.seat, n: s.suspects[c.accuse]!.who }); }
        continue;
      }
      // celui qui a trouvé, ou qui est tombé, souffle ce qu'il apprend à tout le monde
      const quiet = me.alive && !me.done;
      if (!hit(m)) { ev.push({ k: "piste-froide", s: m.seat, to: [m.seat] }); continue; }
      if (!quiet) { const step = s.trails[c.piste]!.find((x) => !s.public.some((p) => same(p, x))); if (!step) { ev.push({ k: "souffle-vide", s: m.seat, to: [m.seat] }); continue; } s.public.push(step); me.points += s.r.whisper; ev.push({ k: "souffle", s: m.seat, t: step.t, n: step.v, x: step.k }); continue; }
      // ici une piste dit tout du premier coup : le temps manque, pas les indices
      const clue = s.trails[c.piste]![1]; me.seen[c.piste]!++; me.clues.push(clue); me.points += s.r.clue; ev.push({ k: "indice", s: m.seat, t: clue.t, n: clue.v, x: clue.k, to: [m.seat] });
    }
    if (solvers.length === 1 && !prev.desks.some((d) => d.done)) { s.desks[solvers[0]!]!.points += s.r.first; }
    const running = s.desks.filter((d) => d.alive && !d.done).length, over = s.turn >= s.turns || !running;
    if (over) {
      s.last = { who: s.suspects[s.culprit]!.who, affair: s.affair }; ev.push({ k: "coupable", n: s.last.who });
      for (const [i, d] of s.desks.entries()) if (d.alive && !d.done) { d.late++; if (d.late >= lateOf(s)) { d.alive = false; d.fell = s.round; ev.push({ k: "trop-tard", s: i }); } else ev.push({ k: "en-retard", s: i, to: [i] }); }
    }
    const alive = s.desks.filter((d) => d.alive).length;
    if ((over && s.affair >= s.affairs) || alive === 0 || (over && alive === 1)) { s.over = true; ev.push({ k: alive ? "debout" : "personne", n: alive }); return { state: s, events: ev, outcome: end(s) }; }
    if (over) { s.affair++; s.turn = 1; s.round = (s.affair - 1) * s.turns + 1; Object.assign(s, brief(s.affair - 1, s.r.suspects, s.pool, r)); for (const d of s.desks) { d.seen = TRAITS.map(() => 0); d.clues = []; d.done = false; } ev.push({ k: "affaire-suivante", n: s.affair }); }
    else { s.turn++; s.round++; }
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!;
    return {
      round: s.round, rounds: s.rounds, affair: s.affair, affairs: s.affairs, turn: s.turn, turns: s.turns, suspects: clone(s.suspects), pistes: s.topics.map((t, i) => ({ topic: t.label, subject: t.subject, seen: me?.seen[i] ?? 0 })), clues: clone(me?.clues ?? []), shared: clone(s.public),
      me: me ? { alive: me.alive, late: me.late, done: me.done, solved: me.solved } : null, maxLate: lateOf(s), agents: s.desks.map((d) => ({ alive: d.alive, done: d.done, solved: d.solved, points: d.points })), last: clone(s.last),
    };
  },
};
function end(s: DernierState): Outcome {
  const pts = s.desks.map((d) => d.points + (d.alive ? s.r.last : 0)), best = Math.max(0, ...s.desks.filter((d) => d.alive).map((d) => d.solved)), ranks = ranked(pts);
  return { won: s.desks.some((d) => d.alive), reason: s.desks.some((d) => d.alive) ? "dernier-debout" : "tous-tombes", results: s.desks.map((d, i) => ({ seat: i, won: d.alive, rank: ranks[i]!, score: pts[i]!, stars: (d.alive ? 1 + Number(d.solved === best && d.solved >= 2) + Number(d.solved === best && d.solved >= s.affairs - 1 && d.late === 0) : 0) as 0 | 1 | 2 | 3 })) };
}
