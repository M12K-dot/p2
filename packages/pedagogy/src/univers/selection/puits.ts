/**
 * Zone des Repêchés (ligue). Tout le monde ici est déjà éliminé. Il reste un puits, une échelle de
 * roche, et quelques places en haut.
 *
 * Grimper est sûr, bondir gagne deux prises mais un raté en fait perdre une. Lancer une corde à
 * quelqu'un plus bas le remonte, et vous remonte aussi s'il réussit son geste au même moment. La
 * cendre monte derrière. Elle vous rattrape une fois : on vous repêche. La deuxième, c'est fini.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { oneOf, rankBy, stars } from "./commun";

export const PuitsRules = z.object({
  rounds: z.int().min(5).max(20).default(11), shortRounds: z.int().min(4).max(12).default(8), height: z.int().min(4).max(16).default(8), shortHeight: z.int().min(3).max(12).default(6),
  /** Part des grimpeurs qui peuvent sortir. */ exits: z.number().min(0.1).max(1).default(0.4), calm: z.int().min(0).max(6).default(2), lives: z.int().min(0).max(3).default(1),
});
type R = z.infer<typeof PuitsRules>;
type Player = { at: number; lives: number; out: boolean; exit: number; right: number; helped: number };
export type PuitsState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; height: number; places: number; ash: number; loose: number; routes: Topic[]; pool: Topic[]; players: Player[] };
export type PuitsChoice = { act: "grimper" | "bondir" } | { corde: number };
export type PuitsView = {
  round: number; rounds: number; height: number; places: number; left: number; ash: number; /** La cendre monte-t-elle à la fin de ce tour ? */ rising: boolean; /** Prise qui s'effrite, ou -1. */ loose: number;
  routes: { topic: string; subject: string }[]; ropes: number[]; players: { at: number; lives: number; out: boolean; exit: number; helped: number }[];
};
const climbing = (p: Player) => !p.out && !p.exit;
const ropes = (s: PuitsState, i: number) => (climbing(s.players[i]!) ? s.players.flatMap((p, k) => (k !== i && climbing(p) && p.at <= s.players[i]!.at ? [k] : [])) : []);
const crumble = (s: PuitsState, r: Rng) => (s.variant === "eboulis" ? r.int(Math.min(s.height - 1, s.ash + 1), s.height - 1) : -1);

export const puits: Engine<PuitsState, PuitsChoice, PuitsView, R> = {
  rules: PuitsRules, variants: ["classique", "eboulis"], seats: { min: 2, max: 40, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, pool = drawTopics(o.topics, Math.min(12, Math.max(3, o.topics.length)), r);
    const s: PuitsState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, height: o.short ? o.rules.shortHeight : o.rules.height, places: Math.max(1, Math.round(n * o.rules.exits)), ash: 0, loose: -1, routes: r.shuffle(pool).slice(0, 3), pool, players: o.seats.map(() => ({ at: 1, lives: o.rules.lives, out: false, exit: 0, right: 0, helped: 0 })) };
    s.loose = crumble(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => climbing(s.players[i]!),
  check(s, i, raw) {
    if (field(raw, "corde") === undefined) return { act: oneOf(raw, "act", ["grimper", "bondir"] as const) };
    const on = asIndex(field(raw, "corde"), s.players.length); if (on === i) throw new RuleError("soi-meme"); if (!ropes(s, i).includes(on)) throw new RuleError("au-dessus"); return { corde: on };
  },
  demand: (s, _i, c) => ({ topic: s.routes["corde" in c ? 2 : c.act === "grimper" ? 0 : 1]!.id, difficulty: levelOf(s.base + ("act" in c && c.act === "bondir" ? 1 : 0)) }),
  bot(s, i, r) {
    const p = s.players[i]!, low = ropes(s, i), risk = p.at - s.ash, x = r.next();
    if (low.length && x < 0.18) return { corde: r.pick(low) };
    return { act: x > (risk <= 1 ? 0.45 : 0.62) ? "bondir" : "grimper" };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), good = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); };
    for (const m of moves) {
      const p = s.players[m.seat]!, c = m.choice; if (!climbing(prev.players[m.seat]!) || !c) continue; const ok = hit(m); if (ok) p.right++;
      if ("corde" in c) {
        const o = s.players[c.corde]!; if (!ok) { ev.push({ k: "corde-ratee", s: m.seat, o: c.corde }); continue; }
        o.at++; p.helped++; const both = good(c.corde); if (both) p.at++; ev.push({ k: both ? "cordee" : "corde", s: m.seat, o: c.corde }); continue;
      }
      if (ok) { const n = c.act === "bondir" ? 2 : 1; p.at += n; ev.push({ k: c.act === "bondir" ? "bond" : "grimpe", s: m.seat, n }); }
      else { const slip = (c.act === "bondir" ? 1 : 0) + (prev.players[m.seat]!.at === s.loose ? 1 : 0); p.at = Math.max(0, p.at - slip); ev.push({ k: slip ? "glisse" : "rate", s: m.seat, n: slip }); }
    }
    // les premiers en haut sortent, tant qu'il reste des places
    const top = s.players.map((p, i) => ({ p, i })).filter(({ p }) => climbing(p) && p.at >= s.height).sort((a, b) => b.p.at - a.p.at || b.p.right - a.p.right || b.p.helped - a.p.helped || a.i - b.i);
    let left = s.places - s.players.filter((p) => p.exit).length;
    for (const { p, i } of top) if (left > 0) { left--; p.exit = s.places - left; p.at = s.height; ev.push({ k: "sort", s: i, n: p.exit }); } else { p.at = s.height - 1; ev.push({ k: "plein", s: i }); }
    if (s.round > s.r.calm) { s.ash++; ev.push({ k: "cendre", n: s.ash }); }
    for (const [i, p] of s.players.entries()) if (climbing(p) && p.at < s.ash) { if (p.lives > 0) { p.lives--; p.at = Math.min(s.height - 1, s.ash + 1); ev.push({ k: "repeche", s: i }); } else { p.out = true; ev.push({ k: "englouti", s: i }); } }
    if (left <= 0 || s.round >= s.rounds || !s.players.some(climbing)) return { state: s, events: ev, outcome: end(s) };
    s.round++; s.routes = r.shuffle(s.pool).slice(0, 3); s.loose = crumble(s, r);
    return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({
    round: s.round, rounds: s.rounds, height: s.height, places: s.places, left: s.places - s.players.filter((p) => p.exit).length, ash: s.ash, rising: s.round > s.r.calm, loose: s.loose, routes: s.routes.map((t) => ({ topic: t.label, subject: t.subject })), ropes: seat === null ? [] : ropes(s, seat),
    players: s.players.map((p) => ({ at: p.at, lives: p.lives, out: p.out, exit: p.exit, helped: p.helped })),
  }),
};

function end(s: PuitsState): Outcome {
  const ranks = rankBy(s.players.map((p) => [p.exit ? 100 - p.exit : p.out ? -1 : p.at, p.right]));
  return { won: s.players.some((p) => p.exit), reason: s.players.some((p) => p.exit) ? "sorties" : "puits-ferme", results: s.players.map((p, i) => ({ seat: i, won: p.exit > 0, rank: ranks[i]!, score: p.at * 5 + p.right * 4 + p.helped * 3, stars: stars(p.exit > 0, p.lives >= s.r.lives, p.exit === 1 || p.helped > 1) })) };
}
