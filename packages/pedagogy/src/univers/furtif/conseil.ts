/**
 * Conseil des Élites (ligue). Cinq champions derrière une table, chacun dans sa matière et avec
 * son caractère. On les affronte l'un après l'autre, à son rythme ; à plusieurs, c'est une course.
 *
 * Avant chaque échange, le champion prend une posture. On choisit sa botte. La force, question
 * plus dure, marque deux points et perce la garde. La finesse en marque un, et retourne l'élan du
 * champion contre lui. La patience, question facile, bloque son échange et prépare la botte
 * suivante. Se tromper ne marque rien, et le champion, lui, continue. S'il arrive à quatre le
 * premier, on recule de moitié et on reprend : on n'est jamais renvoyé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { starsOf } from "./equipe";

export const ConseilRules = z.object({
  rounds: z.int().min(8).max(30).default(17), shortRounds: z.int().min(5).max(18).default(10), champions: z.int().min(3).max(5).default(5), shortChampions: z.int().min(2).max(4).default(3),
  goal: z.int().min(2).max(8).default(4), /** Justesse d'un champion, en plus ou en moins de la sienne. */ nerve: z.number().min(-0.4).max(0.4).default(0),
  win: z.int().default(20), first: z.int().default(8), touch: z.int().default(4),
});
type R = z.infer<typeof ConseilRules>;
/**
 * Les cinq caractères. `basalte` : il faut un point de plus. `rafale` : son élan compte triple,
 * mais elle se fatigue. `miroir` : la même botte deux fois de suite ne vaut plus rien.
 * `ortie` : elle cache sa posture. `doyenne` : ses questions sont plus dures.
 */
export const CHAMPIONS = [{ code: "basalte", skill: 0.5 }, { code: "rafale", skill: 0.85 }, { code: "miroir", skill: 0.6 }, { code: "ortie", skill: 0.62 }, { code: "doyenne", skill: 0.72 }] as const;
export const STANCES = ["garde", "elan", "repos"] as const;
export type Stance = (typeof STANCES)[number];
export const MOVES = ["force", "finesse", "patience"] as const;
export type Thrust = (typeof MOVES)[number];
type Climb = { at: number; mine: number; his: number; stance: Stance; set: boolean; last: Thrust | null; turns: number; points: number; falls: number; done: number | null; right: number };
export type ConseilState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; beaten: (number | null)[]; climbs: Climb[] };
export type ConseilChoice = { play: Thrust };
export type ConseilView = {
  round: number; rounds: number; goal: number; champions: { code: string; topic: string; subject: string; goal: number; /** Premier à l'avoir battu. */ first: number | null }[];
  me: { at: number; mine: number; his: number; stance: Stance | null; set: boolean; last: Thrust | null; done: boolean } | null; climbs: { at: number; points: number; mine: number; his: number; done: boolean }[];
};
const goalOf = (s: ConseilState, k: number) => s.r.goal + (CHAMPIONS[k]!.code === "basalte" ? 1 : 0);
/** Une posture nouvelle : jamais trois fois la même. */
const pose = (r: Rng, last?: Stance): Stance => { const x = r.next(), s: Stance = x < 0.38 ? "garde" : x < 0.76 ? "elan" : "repos"; return s === last ? r.pick(STANCES) : s; };
/** Ce que vaut une botte réussie face à une posture. */
export function worth(play: Thrust, stance: Stance, set: boolean): number {
  if (play === "patience") return 0;
  const base = play === "force" ? (stance === "repos" ? 3 : 2) : stance === "garde" ? 0 : stance === "elan" ? 2 : 1;
  return base + (set && base ? 1 : 0);
}

export const conseil: Engine<ConseilState, ConseilChoice, ConseilView, R> = {
  rules: ConseilRules, variants: ["table", "muet"], seats: { min: 1, max: 30, fill: 1 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), k = o.short ? o.rules.shortChampions : o.rules.champions;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, k, r), beaten: Array.from({ length: k }, () => null), climbs: o.seats.map(() => ({ at: 0, mine: 0, his: 0, stance: pose(r), set: false, last: null, turns: 0, points: 0, falls: 0, done: null, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.climbs[i]!.done === null,
  camp: () => null,
  check(_s, _i, raw) { const play = field(raw, "play"); if (typeof play !== "string" || !MOVES.includes(play as Thrust)) throw new RuleError("invalide"); return { play: play as Thrust }; },
  demand(s, i, c) { const k = s.climbs[i]!.at; return { topic: s.topics[k]!.id, difficulty: levelOf(s.base + (c.play === "force" ? 1 : c.play === "patience" ? -1 : 0) + (CHAMPIONS[k]!.code === "doyenne" ? 1 : 0)) }; },
  bot(s, i, r) {
    const c = s.climbs[i]!, code = CHAMPIONS[c.at]!.code, best = [...MOVES].sort((a, b) => worth(b, c.stance, c.set) - worth(a, c.stance, c.set)).filter((m) => !(code === "miroir" && m === c.last));
    return { play: c.his >= s.r.goal - 1 && c.stance === "elan" && !c.set && r.next() < 0.3 ? "patience" : r.next() < 0.8 ? best[0]! : r.pick(best) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    // chaque duel a ses propres dés, tirés dans l'ordre des sièges
    for (const m of [...moves].sort((a, b) => a.seat - b.seat)) {
      const c = s.climbs[m.seat]!, who = CHAMPIONS[c.at]!, tired = who.code === "rafale" ? 0.14 * c.turns : 0, known = s.beaten[c.at] !== null ? 0.08 : 0, luck = r.next(), fresh = pose(r, c.stance);
      if (m.choice === null) continue; // pas de réponse : le duel attend
      const play = m.choice.play, good = hit(m), copied = who.code === "miroir" && play === c.last; let took = 0;
      if (good) {
        c.right++; took = copied ? 0 : worth(play, c.stance, c.set); const bonus = c.set && took > 0;
        if (play === "patience") { c.set = true; c.points += s.r.touch; ev.push({ k: "patience", s: m.seat, t: c.at }); } else if (took) { c.mine += took; c.points += s.r.touch * took; if (bonus) c.set = false; ev.push({ k: play === "finesse" && c.stance === "elan" ? "contre" : "botte", s: m.seat, t: c.at, n: took }); } else ev.push({ k: copied ? "copie" : "pare", s: m.seat, t: c.at });
      } else ev.push({ k: "rate", s: m.seat });
      c.turns++; c.last = play;
      const blocked = good && (play === "patience" || (play === "finesse" && c.stance === "elan")), goal = goalOf(s, c.at);
      if (c.mine >= goal) {
        c.points += s.r.win; if (s.beaten[c.at] === null) { s.beaten[c.at] = m.seat; if (s.climbs.length > 1) c.points += s.r.first; }
        ev.push({ k: "battu", s: m.seat, t: c.at }); c.at++; c.mine = c.his = c.turns = 0; c.last = null; c.set = false;
        if (c.at === s.topics.length) { c.at--; c.done = s.round; ev.push({ k: "sommet", s: m.seat }); }
      } else {
        const gain = c.stance === "elan" ? (who.code === "rafale" ? 3 : 2) : c.stance === "garde" ? 1 : 0;
        if (gain && !blocked && luck < who.skill + s.r.nerve - tired - known) { c.his += gain; ev.push({ k: "champion", s: m.seat, t: c.at, n: gain }); if (c.his >= s.r.goal) { c.mine = Math.floor(c.mine / 2); c.his = c.turns = 0; c.last = null; c.falls++; ev.push({ k: "repousse", s: m.seat, t: c.at }); } }
      }
      c.stance = fresh;
    }
    const over = s.climbs.every((c) => c.done !== null) || s.round >= s.rounds;
    if (!over) s.round++;
    return { state: s, events: ev, outcome: over ? end(s) : null };
  },
  view(s, seat) {
    const c = seat === null ? null : s.climbs[seat]!;
    return {
      round: s.round, rounds: s.rounds, goal: s.r.goal, champions: s.topics.map((t, k) => ({ code: CHAMPIONS[k]!.code, topic: t.label, subject: t.subject, goal: goalOf(s, k), first: s.beaten[k]! })),
      me: c ? { at: c.at, mine: c.mine, his: c.his, set: c.set, last: c.last, done: c.done !== null, stance: s.variant === "muet" || CHAMPIONS[c.at]!.code === "ortie" ? null : c.stance } : null,
      climbs: s.climbs.map((x) => ({ at: x.at + Number(x.done !== null), points: x.points, mine: x.mine, his: x.his, done: x.done !== null })),
    };
  },
};
function end(s: ConseilState): Outcome {
  const all = s.climbs.some((c) => c.done !== null), key = (c: Climb) => (c.done !== null ? 1e6 - c.done * 1e3 : c.at * 1e3) + c.points, ks = s.climbs.map(key);
  return { won: all, reason: all ? "conseil-battu" : "conseil-debout", results: s.climbs.map((c, i) => ({ seat: i, won: c.done !== null, rank: 1 + ks.filter((k) => k > ks[i]!).length, score: c.points, stars: starsOf(c.done !== null, c.falls === 0, c.done !== null && c.done <= Math.ceil(s.rounds * 0.75)) })) };
}
