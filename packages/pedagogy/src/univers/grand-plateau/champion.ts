/**
 * Le Grand maître du territoire. Le championnat de l'univers.
 *
 * Quatre étapes sur quatre plateaux, avec quatre règles différentes, tirées au sort. Chaque étape
 * donne des points selon la place ; la dernière compte double, donc rien n'est joué avant la fin.
 * Personne n'est éliminé. Ce mode ne réécrit aucune règle : il fait jouer les vrais moteurs des
 * autres modes, en plus court. « Semaine » : tout le monde joue les mêmes étapes cette semaine.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clamp, clone, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import type { Difficulty } from "../../rng";
import { COULEURS, parQuatre } from "./commun";
import { conquete } from "./conquete";
import { frontieres } from "./frontieres";
import { mysterieux } from "./mysterieux";
import { sacrifice } from "./sacrifice";
import { vivant } from "./vivant";
import { zones } from "./zones";

/** Les étapes possibles : des modes à quatre couleurs, chacun pour soi. */
export const ETAPES: Readonly<Record<string, Engine>> = { "la-conquete": conquete as unknown as Engine, "le-plateau-mysterieux": mysterieux as unknown as Engine, "les-zones-speciales": zones as unknown as Engine, "le-plateau-vivant": vivant as unknown as Engine, "le-sacrifice-strategique": sacrifice as unknown as Engine, "la-guerre-des-frontieres": frontieres as unknown as Engine };
export const ChampionRules = z.object({ legs: z.int().min(2).max(6).default(4), shortLegs: z.int().min(2).max(4).default(3), /** Manches d'une étape. */ rounds: z.int().min(2).max(6).default(3), shortRounds: z.int().min(2).max(4).default(2), /** Points de la première place ; les autres suivent. */ first: z.int().min(3).max(12).default(5), /** Multiplicateur de la dernière étape. */ last: z.int().min(1).max(4).default(2) });
type R = z.infer<typeof ChampionRules>;
export type ChampionState = { r: R; legs: string[]; leg: number; turn: number; per: number; sub: unknown; total: number[]; past: { mode: string; gain: number[] }[]; col: number[]; bot: boolean[]; right: number[]; topics: Topic[]; base: Difficulty; seed: number };
export type ChampionView = { round: number; rounds: number; legs: string[]; leg: number; /** Points de chaque couleur. */ total: number[]; past: { mode: string; gain: number[] }[]; cols: number[]; mine: number | null; last: boolean; times: number; /** Le plateau de l'étape, vu par le mode qui le tient. */ sub: { mode: string; world: unknown } };

const engine = (s: Pick<ChampionState, "legs" | "leg">) => ETAPES[s.legs[s.leg]!]!;
function deal(s: ChampionState): unknown {
  const e = engine(s); return e.setup({ seed: s.seed + 97 * s.leg, seats: s.col.map((c, i) => ({ bot: s.bot[i]!, skill: 0.6, team: 0 * c })), topics: s.topics, rules: { ...(e.rules.parse({}) as object), rounds: s.per, shortRounds: s.per }, difficulty: s.base, variant: e.variants[0]!, short: false, week: 0 });
}
const kinds = (s: ChampionState) => Math.max(...s.col) + 1;
/** Le score de chaque couleur sur le plateau de l'étape, lu dans la vue du mode. */
const board = (s: ChampionState) => (engine(s).view(s.sub, null) as { scores: number[] }).scores;

export const champion: Engine<ChampionState, unknown, ChampionView, R> = {
  rules: ChampionRules, variants: ["classique", "semaine"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const n = o.short ? o.rules.shortLegs : o.rules.legs, order = new Rng(o.variant === "semaine" ? 7001 + o.week : o.seed).shuffle(Object.keys(ETAPES)), col = o.seats.map((_, i) => i % COULEURS);
    const s: ChampionState = { r: o.rules, legs: Array.from({ length: n }, (_, k) => order[k % order.length]!), leg: 0, turn: 1, per: o.short ? o.rules.shortRounds : o.rules.rounds, sub: null, total: [], past: [], col, bot: o.seats.map((x) => x.bot), right: o.seats.map(() => 0), topics: o.topics, base: o.difficulty, seed: o.seed };
    s.total = Array.from({ length: kinds(s) }, () => 0); s.sub = deal(s); return s;
  },
  clock: (s) => ({ round: s.leg * s.per + s.turn, rounds: s.legs.length * s.per }), active: (s, i) => engine(s).active(s.sub, i),
  camp: (s, i) => s.col[i]!, shares: (s, a, b) => s.col[a] === s.col[b],
  check: (s, i, raw) => engine(s).check(s.sub, i, raw), demand: (s, i, c) => engine(s).demand(s.sub, i, c), bot: (s, i, r) => engine(s).bot(s.sub, i, r),
  resolve(prev, moves, r) {
    const s = clone(prev), out = engine(s).resolve(s.sub, moves, r), ev: Ev[] = [...out.events]; s.sub = out.state; s.right = s.right.map((n, i) => n + (moves.some((m) => m.seat === i && m.choice !== null && m.score >= 0.6) ? 1 : 0));
    if (!out.outcome) { s.turn++; return { state: s, events: ev, outcome: null }; }
    const sc = board(s), rank = ranked(sc), times = s.leg === s.legs.length - 1 ? s.r.last : 1, ladder = [s.r.first, Math.max(2, s.r.first - 2), Math.max(1, s.r.first - 3), 1], gain = rank.map((k) => ladder[k - 1]! * times);
    s.total = s.total.map((t, c) => t + gain[c]!); s.past.push({ mode: s.legs[s.leg]!, gain }); gain.forEach((n, c) => ev.push({ k: "etape", o: c, t: rank[c]!, n }));
    if (s.leg < s.legs.length - 1) { s.leg++; s.turn = 1; s.sub = deal(s); ev.push({ k: "etape-suivante", x: s.legs[s.leg]!, n: s.leg + 1 }); return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: end(s) };
  },
  view: (s, i) => ({ round: s.leg * s.per + s.turn, rounds: s.legs.length * s.per, legs: [...s.legs], leg: s.leg, total: [...s.total], past: s.past.map((p) => ({ mode: p.mode, gain: [...p.gain] })), cols: [...s.col], mine: i === null ? null : s.col[i]!, last: s.leg === s.legs.length - 1, times: s.r.last, sub: { mode: s.legs[s.leg]!, world: engine(s).view(s.sub, i) } }),
};
function end(s: ChampionState): Outcome {
  const top = Math.max(...s.total), tie = s.total.filter((x) => x === top).length, turns = s.legs.length * s.per, others = s.total.filter((x) => x < top), lead = others.length ? top - Math.max(...others) : 0, ranks = ranked(s.col.map((c) => s.total[c]!)), draw = tie === s.total.length;
  return { won: !draw, reason: draw ? "egalite" : tie > 1 ? "ex-aequo" : "champion", results: s.col.map((c, i) => { const won = !draw && s.total[c] === top; return { seat: i, won, rank: ranks[i]!, score: s.total[c]!, stars: (won ? clamp(1 + Number(s.right[i]! >= turns * 0.6) + Number(lead >= 4), 1, 3) : draw ? 1 : 0) as 0 | 1 | 2 | 3 }; }) };
}
