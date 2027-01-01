/**
 * Match des 5 Meilleurs (équipe). D'abord un classement, ensuite un match : le haut contre tous
 * les autres.
 *
 * Aux qualifications, chacun choisit son allure : plus elle est haute, plus la question est dure
 * et plus elle rapporte. Puis les cinq premiers affrontent le reste, sur trois couloirs. Chacun
 * choisit le sien. Un couloir va au camp qui y met la plus grande part de ses forces : les cinq
 * pèsent lourd chacun, les autres sont nombreux. À eux de se répartir.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { homeOf, justeOf, best, between, rankBy, stars } from "./commun";

export const CinqRules = z.object({ heats: z.int().min(1).max(6).default(3), shortHeats: z.int().min(1).max(4).default(2), fights: z.int().min(2).max(10).default(6), shortFights: z.int().min(2).max(6).default(4), elite: z.int().min(1).max(8).default(5), sweep: z.int().min(0).max(5).default(1) });
type R = z.infer<typeof CinqRules>;
type Player = { heat: number; top: boolean | null; lanes: number; right: number };
export type CinqState = { r: R; variant: string; base: Difficulty; phase: "course" | "match"; round: number; heats: number; fights: number; pool: Topic[]; topics: Topic[]; score: [number, number]; last: (0 | 1 | null)[]; players: Player[]; /** Les places tenues par un vrai élève. */ pupils: boolean[] };
export type CinqChoice = { allure: 1 | 2 | 3 } | { couloir: 0 | 1 | 2 };
export type CinqView = {
  phase: "course" | "match"; round: number; rounds: number; topics: { topic: string; subject: string }[]; /** Combien passeront dans les meilleurs. */ cut: number; top: boolean | null; score: [number, number]; last: (0 | 1 | null)[]; order: number[]; elite: number[]; rest: number[]; players: { heat: number; top: boolean | null; lanes: number }[];
};
const cutOf = (s: CinqState) => Math.max(1, Math.min(s.r.elite, Math.floor(s.players.length / 2)));
const order = (s: CinqState) => best(s.players.map((p) => p.heat * 100 + p.right));
const deal = (s: CinqState, r: Rng) => { const t = r.shuffle(s.pool); s.topics = [0, 1, 2].map((k) => t[k % t.length]!); };

export const cinq: Engine<CinqState, CinqChoice, CinqView, R> = {
  rules: CinqRules, variants: ["classique", "brouillard-de-guerre"], seats: { min: 4, max: 40, fill: 10 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), s: CinqState = { r: o.rules, variant: o.variant, base: o.difficulty, phase: "course", round: 1, heats: o.short ? o.rules.shortHeats : o.rules.heats, fights: o.short ? o.rules.shortFights : o.rules.fights, pool: drawTopics(o.topics, Math.min(12, Math.max(3, o.topics.length)), r), topics: [], score: [0, 0], last: [null, null, null], players: o.seats.map(() => ({ heat: 0, top: null, lanes: 0, right: 0 })), pupils: o.seats.map((x) => !x.bot) };
    deal(s, r); return s;
  },
  clock: (s) => ({ round: (s.phase === "course" ? 0 : s.heats) + s.round, rounds: s.heats + s.fights }),
  active: () => true,
  check(s, _i, raw) {
    if (s.phase === "course") return { allure: between(raw, "allure", 1, 3) as 1 | 2 | 3 };
    if (field(raw, "allure") !== undefined) throw new RuleError("invalide"); return { couloir: between(raw, "couloir", 0, 2) as 0 | 1 | 2 };
  },
  demand: (s, _i, c) => ("allure" in c ? { topic: s.topics[0]!.id, difficulty: c.allure } : { topic: s.topics[c.couloir]!.id, difficulty: s.base }),
  bot: (s, _i, r) => (s.phase === "course" ? { allure: (r.next() < 0.3 ? 1 : r.next() < 0.6 ? 2 : 3) as 1 | 2 | 3 } : { couloir: r.int(0, 2) as 0 | 1 | 2 }),
  shares: (s, a, b) => s.phase === "match" && s.variant !== "brouillard-de-guerre" && s.players[a]!.top === s.players[b]!.top,
  camp: (s, i) => (s.phase === "course" ? null : s.players[i]!.top ? 0 : 1),
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) if (m.choice && hit(m)) s.players[m.seat]!.right++;
    if (s.phase === "course") {
      for (const m of moves) { const c = m.choice; if (c && "allure" in c) { if (hit(m)) { s.players[m.seat]!.heat += c.allure; ev.push({ k: "court", s: m.seat, n: c.allure }); } else ev.push({ k: "trebuche", s: m.seat }); } }
      if (s.round < s.heats) { s.round++; deal(s, r); return { state: s, events: ev, outcome: null }; }
      const top = order(s).slice(0, cutOf(s)); s.players.forEach((p, i) => { p.top = top.includes(i); }); for (const i of top) ev.push({ k: "elite", s: i, n: top.indexOf(i) + 1 });
      s.phase = "match"; s.round = 1; deal(s, r); ev.push({ k: "coup-d-envoi", n: top.length }); return { state: s, events: ev, outcome: null };
    }
    const camps = s.players.map((p) => (p.top ? 0 : 1)), home = homeOf(s.pupils, camps), there = [0, 1].map((k) => moves.some((m) => m.choice && "couloir" in m.choice && hit(m) && camps[m.seat] === k));
    // à égalité, le couloir va au camp de l'élève s'il est seul à en compter un
    const size = [s.players.filter((p) => p.top).length, s.players.filter((p) => !p.top).length] as const, won: (0 | 1 | null)[] = [0, 1, 2].map((lane) => {
      const push = [0, 1].map((side) => moves.filter((m) => m.choice && "couloir" in m.choice && m.choice.couloir === lane && s.players[m.seat]!.top === (side === 0) && hit(m)).length / Math.max(1, size[side]!)), a = push[0]!, b = push[1]!;
      return Math.abs(a - b) < 1e-9 ? (a > 0 ? home : null) : a > b ? 0 : 1;
    });
    for (const m of moves) { const c = m.choice; if (!c || !("couloir" in c)) continue; const mine = s.players[m.seat]!.top ? 0 : 1; if (hit(m)) { ev.push({ k: "pousse", s: m.seat, t: c.couloir }); if (won[c.couloir] === mine) s.players[m.seat]!.lanes++; } else ev.push({ k: "cale", s: m.seat, t: c.couloir }); }
    won.forEach((w, lane) => { if (w === null) return; s.score[w]++; ev.push({ k: w === 0 ? "couloir-elite" : "couloir-reste", t: lane, n: s.score[w] }); });
    for (const side of [0, 1] as const) if (won.every((w) => w === side) && there[1 - side] && s.r.sweep) { s.score[side] += s.r.sweep; ev.push({ k: side === 0 ? "rafle-elite" : "rafle-reste", n: s.r.sweep }); }
    s.last = won; if (s.round >= s.fights) return { state: s, events: ev, outcome: end(s) };
    s.round++; deal(s, r); return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const o = order(s);
    return { phase: s.phase, round: s.round, rounds: s.phase === "course" ? s.heats : s.fights, topics: s.topics.slice(0, s.phase === "course" ? 1 : 3).map((t) => ({ topic: t.label, subject: t.subject })), cut: cutOf(s), top: seat === null ? null : s.players[seat]!.top, score: [...s.score], last: [...s.last], order: o, elite: s.phase === "match" ? o.filter((i) => s.players[i]!.top) : [], rest: s.phase === "match" ? o.filter((i) => !s.players[i]!.top) : [], players: s.players.map((p) => ({ heat: p.heat, top: p.top, lanes: p.lanes })) };
  },
};

function end(s: CinqState): Outcome {
  const juste = (k: number) => justeOf(s.pupils, s.players.map((p) => (p.top ? 0 : 1)), s.players.map((p) => p.right), k), d = s.score[0] - s.score[1] || Math.sign(juste(0) - juste(1)), side = d === 0 ? null : d > 0;
  const won = (p: Player) => side !== null && p.top === side && p.right > 0, ranks = rankBy(s.players.map((p) => [won(p) ? 1 : 0, p.lanes, p.right])), rounds = s.heats + s.fights;
  return { won: s.players.some(won), reason: side === null ? "egalite" : side ? "elite-gagne" : "reste-gagne", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.heat * 3 + p.lanes * 8 + p.right * 2, stars: side === null ? 1 : stars(won(p), p.right >= rounds * 0.65, p.lanes >= Math.ceil(s.fights * 0.6)) })) };
}
