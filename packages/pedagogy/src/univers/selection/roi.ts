/**
 * Roi contre Tous (ligue). Un trône, trois éclats de couronne, et une file qui n'attend que ça.
 *
 * Le roi répond contre la première ligne de la file. Il garde (sûr) ou il défie la file (plus dur,
 * et un éclat se recolle), et il choisit la matière du tour suivant. Les trois premiers de la file
 * donnent l'assaut ou prennent leur élan ; les autres remontent. Quand la dernière pointe saute,
 * le mieux placé de ceux qui ont réussi leur assaut monte sur le trône, et le roi part au bout.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { clamp, clone, drawTopics, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, oneOf, rankBy, stars } from "./commun";

export const RoiRules = z.object({
  rounds: z.int().min(5).max(20).default(11), shortRounds: z.int().min(4).max(12).default(8), shards: z.int().min(1).max(6).default(3), front: z.int().min(1).max(6).default(3),
  throne: z.int().min(0).max(8).default(3), throneBold: z.int().min(0).max(8).default(2), elan: z.int().min(0).max(5).default(2), reign: z.int().min(1).max(40).default(10), chip: z.int().min(0).max(20).default(4),
});
type R = z.infer<typeof RoiRules>;
type Player = { elan: number; reign: number; score: number; right: number };
export type RoiState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; king: number; shards: number; queue: number[]; ground: Topic; offers: Topic[]; pool: Topic[]; players: Player[] };
export type RoiChoice = { act: "garde" | "defi"; terrain: number } | { act: "assaut" | "elan" };
export type RoiView = {
  round: number; rounds: number; king: number; shards: number; max: number; queue: number[]; front: number; role: "roi" | "ligne" | "file" | null; topic: string; subject: string;
  /** Les terrains que le roi peut choisir pour la suite. */ offers: { topic: string; subject: string }[]; players: { elan: number; reign: number; score: number }[];
};
const line = (s: RoiState) => s.queue.slice(0, s.r.front);
const offers = (pool: Topic[], not: Topic, r: Rng) => { const o = r.shuffle(pool.filter((t) => t !== not && t.id !== not.id)); return [...o, not, not, not].slice(0, 3); };

export const roi: Engine<RoiState, RoiChoice, RoiView, R> = {
  rules: RoiRules, variants: ["classique", "couronne"], seats: { min: 2, max: 40, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, pool = drawTopics(o.topics, Math.min(12, Math.max(4, o.topics.length)), r), people = r.shuffle(o.seats.flatMap((x, i) => (x.bot ? [] : [i]))), bots = r.shuffle(o.seats.flatMap((x, i) => (x.bot ? [i] : [])));
    // un guerrier tient le trône à l'ouverture, sauf si l'on demande à commencer avec la couronne
    const king = o.variant === "couronne" ? people[0] ?? bots[0]! : bots[0] ?? people[0]!, queue = [...people, ...bots].filter((i) => i !== king), ground = pool[0]!;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, king, shards: o.rules.shards, queue, ground, offers: offers(pool, ground, r), pool, players: Array.from({ length: n }, () => ({ elan: 0, reign: 0, score: 0, right: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check: (s, i, raw) => (i === s.king ? { act: oneOf(raw, "act", ["garde", "defi"] as const), terrain: between(raw, "terrain", 0, s.offers.length - 1) } : { act: oneOf(raw, "act", ["assaut", "elan"] as const) }),
  demand: (s, _i, c) => ({ topic: s.ground.id, difficulty: levelOf(s.base + (c.act === "defi" ? 1 : c.act === "elan" ? -1 : 0)) }),
  bot(s, i, r) {
    if (i === s.king) return { act: s.shards < s.r.shards && r.next() < 0.45 ? "defi" : "garde", terrain: r.int(0, s.offers.length - 1) };
    const p = s.players[i]!, at = line(s).includes(i); return { act: r.next() < (at ? (p.elan >= s.r.elan ? 0.95 : 0.62) : 0.4) ? "assaut" : "elan" };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), good = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); }, act = (i: number) => by.get(i)?.choice?.act ?? null, K = s.players[s.king]!;
    for (const m of moves) if (m.choice && hit(m)) { s.players[m.seat]!.right++; s.players[m.seat]!.score += 2; }
    const front = line(s), strikes = front.filter((i) => act(i) === "assaut" && good(i)), power = strikes.reduce((n, i) => n + 1 + s.players[i]!.elan, 0), kc = by.get(s.king)?.choice, wall = !good(s.king) ? 0 : act(s.king) === "defi" ? s.r.throneBold : s.r.throne;
    for (const i of front) if (act(i) === "assaut" && !good(i)) ev.push({ k: "assaut-rate", s: i });
    for (const i of strikes) { s.players[i]!.score += s.r.chip; ev.push({ k: "assaut", s: i, o: s.king, n: 1 + s.players[i]!.elan }); }
    for (const i of front) if (act(i) === "assaut" && good(i)) s.players[i]!.elan = 0;
    const lost = power > wall ? clamp(power - wall, 1, 2) : 0;
    if (good(s.king)) ev.push({ k: act(s.king) === "defi" ? "defie" : "tient", s: s.king, n: wall, t: power }); else ev.push({ k: "vacille", s: s.king });
    if (lost) { s.shards = Math.max(0, s.shards - lost); ev.push({ k: "eclat", s: s.king, n: lost, t: s.shards }); }
    else if (good(s.king) && act(s.king) === "defi" && s.shards < s.r.shards) { s.shards++; ev.push({ k: "recolle", s: s.king, t: s.shards }); }
    // un tour de règne ne compte que si le roi a répondu juste
    if (good(s.king)) { K.reign++; K.score += s.r.reign + (act(s.king) === "defi" ? 5 : 0); }
    // la file bouge : une réussite fait remonter, un raté ne bouge pas
    const from = [...s.queue], want = from.map((i, at) => { const ok = good(i), a = act(i), inFront = front.includes(i); if (a === "elan" && ok) s.players[i]!.elan = Math.min(s.r.elan, s.players[i]!.elan + 1); return { i, key: at + (a === "assaut" ? (ok && !inFront ? -2.5 : 0) : ok ? -1.5 : 0) }; });
    for (const i of from) if (act(i) === "elan" && good(i)) ev.push({ k: "elan", s: i, n: s.players[i]!.elan });
    s.queue = want.sort((a, b) => a.key - b.key).map((x) => x.i);
    if (s.shards === 0 && strikes.length) {
      const next = strikes[0]!, old = s.king; s.queue = [...s.queue.filter((i) => i !== next), old]; s.king = next; s.shards = s.r.shards; s.players[next]!.elan = 0; K.elan = 0; ev.push({ k: "sacre", s: next, o: old });
    }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.ground = s.offers[kc && "terrain" in kc ? kc.terrain : 0]!; s.offers = offers(s.pool, s.ground, r); s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({
    round: s.round, rounds: s.rounds, king: s.king, shards: s.shards, max: s.r.shards, queue: [...s.queue], front: Math.min(s.r.front, s.queue.length), role: seat === null ? null : seat === s.king ? "roi" : line(s).includes(seat) ? "ligne" : "file", topic: s.ground.label, subject: s.ground.subject,
    offers: seat === null || seat === s.king ? s.offers.map((t) => ({ topic: t.label, subject: t.subject })) : [], players: s.players.map((p) => ({ elan: p.elan, reign: p.reign, score: p.score })),
  }),
};

function end(s: RoiState): Outcome {
  // on gagne assis sur le trône, ou parce que personne n'a régné plus longtemps
  const top = Math.max(...s.players.map((p) => p.reign)), won = s.players.map((p, i) => p.right > 0 && (i === s.king || (top > 0 && p.reign === top))), ranks = rankBy(s.players.map((p, i) => [won[i] ? 1 : 0, p.reign, p.score]));
  return { won: won.some(Boolean), reason: "trone", results: s.players.map((p, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: p.score, stars: stars(won[i]!, i === s.king && p.reign === top, p.reign >= Math.ceil(s.rounds / 2)) })) };
}
