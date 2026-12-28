/**
 * Première Sélection (ligue, tous contre tous). Une salle fermée, une balle brûlante, un gong.
 *
 * Qui tient la balle quand le gong sonne quitte la salle. Le porteur la passe à quelqu'un, dans
 * la matière de sa cible. Les autres parent (la balle reste au porteur), s'éloignent (on ne peut
 * plus les viser au tour suivant) ou provoquent : plus dur, plus d'ego, mais une provocation
 * réussie attrape la balle. Dans la salle suivante, elle va à celui qui a le moins d'ego.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { oneOf, rankBy, stars } from "./commun";

export const PremiereRules = z.object({
  rooms: z.int().min(2).max(8).default(4), shortRooms: z.int().min(2).max(5).default(3), turns: z.int().min(2).max(5).default(3),
  pass: z.int().min(0).max(30).default(5), parry: z.int().min(0).max(30).default(6), dare: z.int().min(0).max(40).default(12),
});
type R = z.infer<typeof PremiereRules>;
export const STANCES = ["parer", "loin", "provoquer"] as const;
type Player = { in: boolean; away: boolean; ego: number; right: number; out: number };
export type PremiereState = { r: R; variant: string; base: Difficulty; room: number; rooms: number; left: number; turns: number; topics: Topic[]; balls: number[]; players: Player[] };
export type PremiereChoice = { on: number } | { act: (typeof STANCES)[number] };
export type PremiereView = {
  room: number; rooms: number; /** Tours avant le gong ; null : personne ne le sait. */ left: number | null; turns: number; balls: number[]; targets: number[]; qualify: number;
  players: { in: boolean; away: boolean; ego: number; topic: string; subject: string }[];
};
const alive = (s: PremiereState) => s.players.flatMap((p, i) => (p.in ? [i] : []));
/** Ceux que le porteur peut viser : dans la salle, sans balle, et pas à l'écart, sauf si tout le monde l'est. */
const targetsOf = (s: PremiereState, seat: number) => { const free = alive(s).filter((i) => i !== seat && !s.balls.includes(i)), near = free.filter((i) => !s.players[i]!.away); return near.length ? near : free; };
const ballsFor = (n: number) => Math.max(1, Math.floor(n / 9));
const length = (s: PremiereState, r: Rng) => (s.variant === "gong-muet" ? r.int(s.turns - 1, s.turns + 1) : s.turns);

export const premiere: Engine<PremiereState, PremiereChoice, PremiereView, R> = {
  rules: PremiereRules, variants: ["classique", "gong-muet"], seats: { min: 3, max: 36, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, rooms = Math.max(1, Math.min(o.short ? o.rules.shortRooms : o.rules.rooms, Math.ceil((n - 2) / ballsFor(n))));
    const s: PremiereState = { r: o.rules, variant: o.variant, base: o.difficulty, room: 1, rooms, left: 0, turns: o.short ? Math.max(2, o.rules.turns - 1) : o.rules.turns, topics: drawTopics(o.topics, n, r), balls: [], players: o.seats.map(() => ({ in: true, away: false, ego: 0, right: 0, out: 0 })) };
    s.balls = r.shuffle(alive(s)).slice(0, ballsFor(n)); s.left = length(s, r);
    return s;
  },
  clock: (s) => ({ round: s.room, rounds: s.rooms }),
  active: (s, i) => s.players[i]!.in,
  check(s, i, raw) {
    if (!s.balls.includes(i)) return { act: oneOf(raw, "act", STANCES) };
    if (field(raw, "act") !== undefined) throw new RuleError("invalide");
    const on = asIndex(field(raw, "on"), s.players.length);
    if (on === i) throw new RuleError("soi-meme");
    if (!targetsOf(s, i).includes(on)) throw new RuleError(s.players[on]!.in ? "hors-de-portee" : "deja-sorti");
    return { on };
  },
  demand: (s, _i, c) => ("on" in c ? { topic: s.topics[c.on]!.id, difficulty: s.base } : { topic: null, difficulty: levelOf(s.base + (c.act === "loin" ? -1 : c.act === "provoquer" ? 1 : 0)) }),
  bot(s, i, r) {
    if (s.balls.includes(i)) { const t = targetsOf(s, i), top = [...t].sort((a, b) => s.players[b]!.ego - s.players[a]!.ego)[0]!; return { on: r.next() < 0.35 ? top : r.pick(t) }; }
    const x = r.next(), near = s.left <= 1;
    return { act: x < (near ? 0.6 : 0.45) ? "parer" : x < (near ? 0.95 : 0.78) ? "loin" : "provoquer" };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), act = (i: number) => { const c = by.get(i)?.choice; return c && "act" in c ? c.act : null; };
    for (const m of moves) if (m.choice && hit(m)) s.players[m.seat]!.right++;
    for (const [k, from] of prev.balls.entries()) {
      const m = by.get(from), c = m?.choice;
      if (!m || !c || !("on" in c)) { ev.push({ k: "garde", s: from }); continue; }
      const t = by.get(c.on), ok = !!t && !!t.choice && hit(t), how = act(c.on);
      if (!hit(m)) { ev.push({ k: "rate", s: from, o: c.on }); continue; }
      if (s.balls.includes(c.on)) { ev.push({ k: "rebond", s: from, o: c.on }); continue; }
      s.players[from]!.ego += s.r.pass;
      if (ok && how === "parer") { s.players[c.on]!.ego += s.r.parry; ev.push({ k: "paree", s: from, o: c.on }); continue; }
      s.balls[k] = c.on; ev.push({ k: ok && how === "provoquer" ? "attrape" : "passe", s: from, o: c.on });
    }
    for (const p of s.players) p.away = false;
    for (const m of moves) {
      const a = act(m.seat); if (!a) continue;
      if (a !== "provoquer" && !hit(m)) ev.push({ k: "loupe", s: m.seat });
      if (a === "loin" && hit(m) && !s.balls.includes(m.seat)) { s.players[m.seat]!.away = true; ev.push({ k: "loin", s: m.seat }); }
      if (a === "provoquer") { if (hit(m)) { s.players[m.seat]!.ego += s.r.dare; ev.push({ k: "provoque", s: m.seat, n: s.r.dare }); } else ev.push({ k: "provoque-rate", s: m.seat }); }
    }
    if (--s.left > 0) return { state: s, events: ev, outcome: null };
    ev.push({ k: "gong", n: s.room });
    for (const b of s.balls) { const p = s.players[b]!; p.in = false; p.out = s.room; ev.push({ k: "sorti", s: b }); }
    const rest = alive(s);
    if (s.room >= s.rooms || rest.length <= ballsFor(rest.length) + 1) return { state: s, events: ev, outcome: end(s) };
    s.room++; s.left = length(s, r);
    s.balls = [...r.shuffle(rest)].sort((a, b) => s.players[a]!.ego - s.players[b]!.ego).slice(0, ballsFor(rest.length));
    for (const p of s.players) p.away = false;
    ev.push({ k: "salle", n: s.room }); for (const b of s.balls) ev.push({ k: "balle", s: b });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const n = s.players.length, out = ballsFor(n);
    return {
      room: s.room, rooms: s.rooms, left: s.variant === "gong-muet" ? null : s.left, turns: s.turns, balls: [...s.balls], targets: seat !== null && s.balls.includes(seat) && s.players[seat]!.in ? targetsOf(s, seat) : [], qualify: Math.max(1, n - s.rooms * out),
      players: s.players.map((p, i) => ({ in: p.in, away: p.away, ego: p.ego, topic: s.topics[i]!.label, subject: s.topics[i]!.subject })),
    };
  },
};

function end(s: PremiereState): Outcome {
  const ranks = rankBy(s.players.map((p) => [p.in ? 99 : p.out, p.ego, p.right])), most = Math.max(...s.players.filter((p) => p.in).map((p) => p.ego), 1);
  // rester debout sans une seule réponse juste, c'est de la chance : la dernière porte reste fermée
  const won = (p: Player) => p.in && p.right > 0;
  return { won: s.players.some(won), reason: "salle-ouverte", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.ego + 4 * p.right, stars: stars(won(p), p.right >= s.rooms * 1.5, p.ego === most) })) };
}
