/**
 * Bataille Générale (combat et territoire, équipes). Toute la classe sur le plan de l'école.
 *
 * Cinq fronts, une matière chacun. Sur chacun, une ligne avance ou recule entre les deux camps.
 * On choisit son front et ce qu'on y fait : pousser la ligne, la tenir, ou rallier, question
 * facile qui renforce les poussées des siens au même endroit dans la même manche. Ce qui compte
 * est la part du camp qui réussit, donc une petite équipe vaut une grande. Une ligne au bout est
 * un front pris. Quatre fronts pris et c'est la déferlante ; sinon on compte à la cloche.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { done as doneOf, starsOf } from "./equipe";

export const BatailleRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(9).default(6),
  /** Force d'un camp entier au même endroit. À 5, un cinquième du camp avance la ligne d'un cran. */ power: z.number().min(2).max(12).default(5),
  hold: z.number().min(0.5).max(3).default(1.5), rally: z.number().min(0).max(2).default(0.6), sweep: z.int().min(3).max(5).default(4), ally: z.number().min(0.2).max(1).default(0.55),
  push: z.int().default(10), keep: z.int().default(8), call: z.int().default(5), take: z.int().default(12),
});
type R = z.infer<typeof BatailleRules>;
export const FRONTS = ["cour", "refectoire", "gymnase", "bibliotheque", "toit"] as const;
export type Front = (typeof FRONTS)[number];
export const EDGE = 3;
type Act = "pousser" | "tenir" | "rallier";
export const ACTS: readonly Act[] = ["pousser", "tenir", "rallier"];
type Agent = { points: number; right: number };
/** `line` : de -3 (pris par le camp 0) à 3 (pris par le camp 1). */
export type BatailleState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; line: number[]; team: number[]; /** Poids de chaque siège : un guerrier pèse moins qu'un élève. */ weight: number[]; agents: Agent[]; /** Dernière ligne vue par chaque camp, et quand. */ seen: { at: number; round: number }[][]; over: boolean };
export type BatailleChoice = { at: number; act: Act };
export type BatailleView = {
  round: number; rounds: number; sweep: number; fronts: { topic: string; subject: string; /** null : hors de vue. */ line: number | null; /** Ancienne nouvelle, quand la ligne est hors de vue. */ stale: number | null; age: number }[];
  held: [number, number]; team: number | null; points: number[];
};
const topicAt = (s: BatailleState, f: number) => s.topics[(f + 5 * (s.round > Math.ceil(s.rounds / 2) ? 1 : 0)) % s.topics.length]!;
const held = (line: readonly number[], t: number) => line.filter((x) => x === (t ? EDGE : -EDGE)).length;

export const bataille: Engine<BatailleState, BatailleChoice, BatailleView, R> = {
  rules: BatailleRules, variants: ["plan", "brouillard"], seats: { min: 2, max: 80, fill: 10 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), line = [0, 0, 0, 0, 0];
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, 10, r), line, team: o.seats.map((x) => x.team), weight: o.seats.map((x) => (x.bot ? o.rules.ally : 1)), agents: o.seats.map(() => ({ points: 0, right: 0 })), seen: [0, 1].map(() => line.map((at) => ({ at, round: 1 }))), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(_s, _i, raw) { const at = asIndex(field(raw, "at"), 5), act = field(raw, "act"); if (typeof act !== "string" || !ACTS.includes(act as Act)) throw new RuleError("invalide"); return { at, act: act as Act }; },
  demand: (s, _i, c) => ({ topic: topicAt(s, c.at).id, difficulty: levelOf(s.base - Number(c.act === "rallier")) }),
  bot(s, i, r) {
    const t = s.team[i]!, sign = t ? 1 : -1, mine = s.seen[t]!.map((x) => x.at * sign), want = mine.map((x) => (x === EDGE ? 0.35 : x === -EDGE ? 0.8 : 1 + (x > 0 ? 0.4 * x : 0.2)));
    let x = r.next() * sum(want), at = 4; for (let k = 0; k < 5; k++) { x -= want[k]!; if (x <= 0) { at = k; break; } }
    const y = r.next();
    return { at, act: mine[at]! >= 2 ? (y < 0.5 ? "tenir" : "pousser") : y < 0.68 ? "pousser" : y < 0.88 ? "tenir" : "rallier" };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], done = doneOf(moves), size = [0, 1].map((t) => sum(s.weight.filter((_, i) => s.team[i] === t)) || 1);
    for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat, t: m.choice.at });
    for (let f = 0; f < 5; f++) {
      const here = done.filter((m) => m.choice.at === f), of = (t: number, act: Act) => here.filter((m) => s.team[m.seat] === t && m.choice.act === act);
      if (!here.length) continue;
      const part = [0, 1].map((t) => { const call = of(t, "rallier").length ? 1 + s.r.rally : 1; return { push: (sum(of(t, "pousser").map((m) => m.strength * s.weight[m.seat]!)) / size[t]!) * s.r.power * call, keep: (sum(of(t, "tenir").map((m) => m.strength * s.weight[m.seat]!)) / size[t]!) * s.r.power * s.r.hold }; });
      for (const m of here) { const a = s.agents[m.seat]!, act = m.choice.act; a.right++; a.points += Math.round((act === "pousser" ? s.r.push : act === "tenir" ? s.r.keep : s.r.call) * m.strength); ev.push({ k: act === "pousser" ? "pousse" : act === "tenir" ? "tient" : "rallie", s: m.seat, t: f }); }
      const force = part.map((p, t) => Math.max(0, p.push - part[1 - t]!.keep)), move = clamp(Math.round(force[1]! - force[0]!), -2, 2), old = s.line[f]!, now = clamp(old + move, -EDGE, EDGE);
      if (now === old) { if (part.some((p) => p.push > 0)) ev.push({ k: "bloc", t: f }); continue; }
      s.line[f] = now; ev.push({ k: "ligne", t: f, n: now - old, o: now > old ? 1 : 0 });
      if (Math.abs(now) === EDGE) { const t = now > 0 ? 1 : 0; for (const m of of(t, "pousser")) s.agents[m.seat]!.points += s.r.take; ev.push({ k: "pris", t: f, o: t }); } else if (Math.abs(old) === EDGE) ev.push({ k: "rouvert", t: f, o: old > 0 ? 1 : 0 });
    }
    const sweep = [0, 1].findIndex((t) => held(s.line, t) >= s.r.sweep), over = sweep >= 0 || s.round >= s.rounds;
    // dans le brouillard, un camp ne voit que les fronts où il a envoyé quelqu'un
    for (const t of [0, 1]) for (let f = 0; f < 5; f++) if (over || s.variant !== "brouillard" || moves.some((m) => m.choice && s.team[m.seat] === t && m.choice.at === f)) s.seen[t]![f] = { at: s.line[f]!, round: s.round + 1 };
    if (s.variant === "brouillard" && !over) for (const e of ev) if (e.t !== undefined) { const f = e.t; e.to = s.team.flatMap((t, i) => (s.seen[t]![f]!.round === s.round + 1 ? [i] : [])); }
    if (over) { s.over = true; ev.push(sweep >= 0 ? { k: "deferlante", t: sweep } : { k: "cloche" }); return { state: s, events: ev, outcome: end(s, sweep) }; }
    s.round++; if (s.round === Math.ceil(s.rounds / 2) + 1) ev.push({ k: "matieres" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const t = seat === null ? null : s.team[seat]!, clear = s.over || s.variant !== "brouillard" || t === null;
    return {
      round: s.round, rounds: s.rounds, sweep: s.r.sweep, team: t, points: clear ? s.agents.map((a) => a.points) : s.agents.map((a, i) => (s.team[i] === t ? a.points : 0)),
      fronts: s.line.map((line, f) => { const x = topicAt(s, f), seen = t === null ? null : s.seen[t]![f]!, sees = clear || seen!.round === s.round; return { topic: x.label, subject: x.subject, line: sees ? line : null, stale: sees ? null : seen!.at, age: sees ? 0 : s.round - seen!.round }; }),
      held: clear ? [held(s.line, 0), held(s.line, 1)] : [0, 1].map((k) => held(s.seen[t!]!.map((x) => x.at), k)) as [number, number],
    };
  },
};
/** Fronts pris, puis terrain gagné. */
function end(s: BatailleState, sweep: number): Outcome {
  const a = held(s.line, 0), b = held(s.line, 1), ground = sum(s.line), team = sweep >= 0 ? sweep : a !== b ? (a > b ? 0 : 1) : ground ? (ground < 0 ? 0 : 1) : null, ranks = ranked(s.agents.map((x) => x.points));
  return { won: team !== null, reason: team === null ? "egalite" : sweep >= 0 ? "deferlante" : a !== b ? "fronts-pris" : "terrain", results: s.agents.map((x, i) => { const won = team !== null && s.team[i] === team; return { seat: i, won, rank: ranks[i]!, score: x.points, stars: team === null ? (x.right ? 1 : 0) : starsOf(won, x.right >= s.round * 0.6, x.right === s.round) }; }) };
}
