/**
 * Vol de Talent (combat, un contre un, plusieurs matchs). Chacun arrive avec une technique à lui.
 *
 * Un match dure quelques échanges : attaquer ou garder, avec ou sans une technique. Chaque
 * technique ne sert qu'une fois par match. Gagner donne une copie de la technique du battu, pour
 * tous les matchs suivants. On retrouve toujours quelqu'un qui a gagné à peu près autant que soi.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Move, type Outcome, type Topic } from "../moteur";
import { oneOf, rankBy, stars } from "./commun";

export const TALENTS = ["seche", "miroir", "ancre", "rafale", "plane", "brouillard", "souffle", "crochet"] as const;
export type Talent = (typeof TALENTS)[number];
export const VolRules = z.object({
  matches: z.int().min(2).max(8).default(4), shortMatches: z.int().min(2).max(5).default(3), exchanges: z.int().min(1).max(5).default(3), attack: z.int().min(1).max(10).default(3), guarded: z.int().min(0).max(5).default(1), kept: z.int().min(0).max(5).default(1),
});
type R = z.infer<typeof VolRules>;
type Player = { sign: Talent; bag: Talent[]; used: Talent[]; foe: number; score: number; streak: number; wins: number; points: number; right: number; strong: number };
export type VolState = { r: R; variant: string; base: Difficulty; match: number; matches: number; turn: number; turns: number; pool: Topic[]; topics: [Topic, Topic]; players: Player[] };
export type VolChoice = { act: "attaque" | "garde"; tech: Talent | null };
export type VolView = {
  match: number; matches: number; turn: number; turns: number; foe: number | null; attaque: { topic: string; subject: string }; garde: { topic: string; subject: string }; bag: { id: Talent; used: boolean }[]; theirs: { id: Talent; used: boolean }[]; sign: Talent | null;
  /** Victoires qu'il faut pour gagner la partie. */ need: number; players: { sign: Talent; bag: number; foe: number; score: number; wins: number }[];
};
const needOf = (s: VolState) => Math.floor(s.matches / 2) + 1;
/** Chacun rencontre quelqu'un de son niveau de victoires, sans rejouer la même personne quand c'est possible. */
function pair(s: VolState, r: Rng, last: number[]): void {
  const order = r.shuffle(s.players.map((_, i) => i)).sort((a, b) => s.players[b]!.wins - s.players[a]!.wins);
  while (order.length > 1) { const a = order.shift()!, k = Math.max(0, order.findIndex((x) => x !== last[a])), b = order.splice(k, 1)[0]!; s.players[a]!.foe = b; s.players[b]!.foe = a; }
  // un siège impair joue contre le premier, qui n'en sait rien
  if (order.length) s.players[order[0]!]!.foe = order[0] === 0 ? 1 : 0;
}
const deal = (pool: Topic[], r: Rng): [Topic, Topic] => { const [a, b] = r.shuffle(pool); return [a!, b ?? a!]; };

export const vol: Engine<VolState, VolChoice, VolView, R> = {
  rules: VolRules, variants: ["classique", "voile"], seats: { min: 2, max: 40, fill: 8 }, teams: 0,
  room: (n) => Math.max(8, n + (n % 2)),
  setup(o) {
    const r = new Rng(o.seed), pool = drawTopics(o.topics, Math.min(12, Math.max(2, o.topics.length)), r), deck = r.shuffle(TALENTS);
    const s: VolState = { r: o.rules, variant: o.variant, base: o.difficulty, match: 1, matches: o.short ? o.rules.shortMatches : o.rules.matches, turn: 1, turns: o.short ? Math.max(1, o.rules.exchanges - 1) : o.rules.exchanges, pool, topics: deal(pool, r), players: o.seats.map((_, i) => ({ sign: deck[i % deck.length]!, bag: [deck[i % deck.length]!], used: [], foe: 0, score: 0, streak: 0, wins: 0, points: 0, right: 0, strong: 0 })) };
    pair(s, r, []); return s;
  },
  clock: (s) => ({ round: (s.match - 1) * s.turns + s.turn, rounds: s.matches * s.turns }),
  active: () => true,
  check(s, i, raw) {
    const act = oneOf(raw, "act", ["attaque", "garde"] as const), t = field(raw, "tech") ?? null, p = s.players[i]!;
    if (t === null) return { act, tech: null };
    if (!p.bag.includes(t as Talent)) throw new RuleError("pas-ta-technique"); if (p.used.includes(t as Talent)) throw new RuleError("deja-servie");
    return { act, tech: t as Talent };
  },
  demand: (s, _i, c) => ({ topic: s.topics[c.act === "attaque" ? 0 : 1].id, difficulty: levelOf(s.base - (c.tech === "plane" ? 1 : 0)) }),
  bot(s, i, r) { const p = s.players[i]!, free = p.bag.filter((t) => !p.used.includes(t)), act = r.next() < 0.68 ? "attaque" : "garde"; return { act, tech: free.length && r.next() < 0.6 ? r.pick(free) : null }; },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map<number, Move<VolChoice>>(moves.map((m) => [m.seat, m])), foe = (i: number) => prev.players[i]!.foe, tech = (i: number) => by.get(i)?.choice?.tech ?? null;
    // une technique ne sert que si l'on répond juste ; ratée, on la garde. Le brouillard passe en premier
    const ok = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); }, live = (i: number) => { const t = ok(i) ? tech(i) : null; return t && t !== "brouillard" && tech(foe(i)) === "brouillard" && ok(foe(i)) && foe(foe(i)) === i ? null : t; }, act = (i: number) => by.get(i)?.choice?.act ?? null;
    const gain = prev.players.map((p, i) => {
      const t = live(i), f = p.foe, pts = !ok(i) ? 0 : act(i) === "garde" ? s.r.kept : act(f) === "garde" && ok(f) && t !== "crochet" ? s.r.guarded : s.r.attack; let n = pts;
      if (ok(i) && t === "seche" && act(i) === "attaque") n += 2; if (ok(i) && t === "rafale") n += p.streak + 1; if (ok(i) && t === "souffle" && s.turn > 1 && p.streak === 0) n += 3;
      return act(i) === "attaque" && live(f) === "ancre" && foe(f) === i ? 0 : n;
    });
    prev.players.forEach((p, i) => { if (live(i) === "miroir" && ok(i) && ok(p.foe) && act(p.foe) === "attaque") gain[i]! += Math.max(1, gain[p.foe]!); });
    s.players.forEach((p, i) => {
      const m = by.get(i), t = ok(i) ? tech(i) : null; if (t) { p.used.push(t); ev.push({ k: live(i) ? "technique" : "eteinte", s: i, o: p.foe, x: t }); }
      if (m?.choice && hit(m)) { p.right++; p.strong += m.strength; p.streak++; } else p.streak = 0;
      p.score += gain[i]!; p.points += gain[i]!;
      if (m?.choice) ev.push(gain[i]! > 0 ? { k: act(i) === "garde" ? "garde" : "touche", s: i, o: p.foe, n: gain[i]! } : { k: ok(i) ? "bloque" : "rate", s: i, o: p.foe });
    });
    if (s.turn < s.turns) { s.turn++; s.topics = deal(s.pool, r); return { state: s, events: ev, outcome: null }; }
    // fin du match : à égalité, le plus juste, puis le moins aidé
    const beats = (a: Player, b: Player) => a.score - b.score || a.right - b.right || a.strong - b.strong, before = s.players.map((p) => ({ ...p, bag: [...p.bag] }));
    s.players.forEach((p, i) => {
      const f = before[p.foe]!; if (beats(before[i]!, f) <= 0 || before[i]!.score <= 0) return;
      p.wins++; const loot = [f.sign, ...f.bag].find((t) => !p.bag.includes(t)); ev.push({ k: "gagne", s: i, o: p.foe, n: before[i]!.score, t: f.score });
      if (loot) { p.bag.push(loot); ev.push({ k: "vole", s: i, o: p.foe, x: loot }); } else { p.points += 3; ev.push({ k: "tout-pris", s: i, o: p.foe }); }
    });
    before.forEach((p, i) => { if (foe(p.foe) === i && i < p.foe && beats(p, before[p.foe]!) === 0) ev.push({ k: "nul", s: i, o: p.foe }); });
    if (s.match >= s.matches) return { state: s, events: ev, outcome: end(s) };
    const last = s.players.map((p) => p.foe); s.match++; s.turn = 1; s.topics = deal(s.pool, r); for (const p of s.players) Object.assign(p, { used: [], score: 0, streak: 0 }); pair(s, r, last); ev.push({ k: "match", n: s.match });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.players[seat]!, foe = me ? s.players[me.foe]! : null, bag = (p: Player) => p.bag.map((id) => ({ id, used: p.used.includes(id) })), t = (x: Topic) => ({ topic: x.label, subject: x.subject });
    return {
      match: s.match, matches: s.matches, turn: s.turn, turns: s.turns, foe: me?.foe ?? null, attaque: t(s.topics[0]), garde: t(s.topics[1]), bag: me ? bag(me) : [], sign: me?.sign ?? null, need: needOf(s),
      // voilé : on ne connaît d'en face que la technique avec laquelle il est arrivé
      theirs: foe ? (s.variant === "voile" ? bag(foe).filter((x) => x.id === foe.sign) : bag(foe)) : [], players: s.players.map((p) => ({ sign: p.sign, bag: p.bag.length, foe: p.foe, score: p.score, wins: p.wins })),
    };
  },
};

function end(s: VolState): Outcome {
  const need = needOf(s), ranks = rankBy(s.players.map((p) => [p.wins, p.bag.length, p.points])), won = (p: Player) => p.wins >= need && p.right > 0;
  return { won: s.players.some(won), reason: "talents-pris", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.wins * 20 + p.points, stars: stars(won(p), p.wins === s.matches, p.right >= s.matches * s.turns * 0.75) })) };
}
