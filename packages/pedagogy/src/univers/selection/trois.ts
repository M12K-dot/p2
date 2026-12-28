/**
 * Match 3 contre 3 (équipe). Le tir n'existe pas tant que les trois n'ont pas touché le ballon.
 *
 * Le porteur passe ; ses partenaires appellent ou lancent une course ; en face, on marque un
 * joueur ou on garde le but. Chaque relais de l'action a son sujet. Une passe vers quelqu'un qui
 * s'est trompé, et qu'un défenseur marquait juste, est interceptée. Au tir, l'équipe entière
 * pousse : la force du tir compte ceux qui ont réussi, celle du mur compte les gardiens.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { homeOf, justeOf, oneOf, rankBy, stars } from "./commun";

export const TroisRules = z.object({
  rounds: z.int().min(6).max(20).default(12), shortRounds: z.int().min(4).max(12).default(8), goal: z.int().min(5).max(60).default(30), touch: z.int().min(0).max(20).default(5), steal: z.int().min(0).max(30).default(8), save: z.int().min(0).max(30).default(8),
});
type R = z.infer<typeof TroisRules>;
export type TroisState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; team: number[]; ball: number; chain: number[]; boost: boolean; topics: Topic[]; pool: Topic[]; goals: [number, number]; hits: [number, number]; points: number[]; right: number[]; action: number; /** Les places tenues par un vrai élève. */ pupils: boolean[] };
export type TroisChoice = { pass: number } | { shoot: true } | { act: "appel" | "course" } | { mark: number } | { guard: true };
export type TroisRole = "porteur" | "appui" | "defense";
export type TroisView = {
  round: number; rounds: number; role: TroisRole | null; ball: number; side: number; chain: number[]; need: number; boost: boolean; ready: boolean; goals: [number, number]; hits: [number, number];
  /** Les sujets de l'action : un par relais, puis celui du tir. */ topics: { topic: string; subject: string }[]; step: number; points: number[]; action: number;
};
const side = (s: TroisState) => s.team[s.ball]!;
const mates = (s: TroisState, i: number) => s.team.flatMap((t, k) => (t === s.team[i] && k !== i ? [k] : []));
const foes = (s: TroisState) => s.team.flatMap((t, k) => (t === side(s) ? [k] : []));
const needOf = (s: TroisState) => Math.min(3, s.team.filter((t) => t === side(s)).length);
const ready = (s: TroisState) => s.chain.length >= needOf(s);
const roleOf = (s: TroisState, i: number): TroisRole => (i === s.ball ? "porteur" : s.team[i] === side(s) ? "appui" : "defense");
/** L'équipe à domicile : la seule qui compte un élève, face à des guerriers seulement. */
const home = (s: TroisState) => homeOf(s.pupils, s.team);
const stepOf = (s: TroisState) => Math.min(s.topics.length - 1, s.chain.length - 1);

export const trois: Engine<TroisState, TroisChoice, TroisView, R> = {
  rules: TroisRules, variants: ["classique", "une-touche"], seats: { min: 4, max: 6, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), team = o.seats.map((x) => x.team), pool = drawTopics(o.topics, Math.min(12, Math.max(3, o.topics.length)), r), first = team.flatMap((t, i) => (t === 0 ? [i] : []));
    const ball = first.length ? r.pick(first) : 0;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, team, ball, chain: [ball], boost: false, topics: r.shuffle(pool).slice(0, 3), pool, goals: [0, 0], hits: [0, 0], points: team.map(() => 0), right: team.map(() => 0), action: 1, pupils: o.seats.map((x) => !x.bot) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const role = roleOf(s, i);
    if (role === "porteur") {
      if (field(raw, "shoot") === true) { if (!ready(s)) throw new RuleError("action-pas-prete"); return { shoot: true }; }
      const to = asIndex(field(raw, "pass"), s.team.length); if (!mates(s, i).includes(to)) throw new RuleError("pas-un-partenaire"); return { pass: to };
    }
    if (role === "appui") return { act: oneOf(raw, "act", ["appel", "course"] as const) };
    if (field(raw, "guard") === true) return { guard: true };
    const on = asIndex(field(raw, "mark"), s.team.length); if (s.team[on] !== side(s)) throw new RuleError("pas-un-adversaire"); return { mark: on };
  },
  demand: (s, _i, c) => ({ topic: s.topics[stepOf(s)]!.id, difficulty: levelOf(s.base + ("shoot" in c || ("act" in c && c.act === "course") ? 1 : 0)) }),
  bot(s, i, r) {
    const role = roleOf(s, i);
    if (role === "porteur") { const m = mates(s, i), fresh = m.filter((x) => !s.chain.includes(x)); return ready(s) && r.next() < 0.9 ? { shoot: true } : { pass: r.pick(fresh.length ? fresh : m) }; }
    if (role === "appui") return { act: r.next() < 0.25 ? "course" : "appel" };
    if (ready(s) && r.next() < 0.6) return { guard: true };
    const open = foes(s).filter((x) => x !== s.ball && !s.chain.includes(x)); return { mark: r.next() < 0.7 && open.length ? r.pick(open) : s.ball };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), ok = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); }, atk = side(prev), def = 1 - atk;
    for (const m of moves) if (m.choice && hit(m)) { s.right[m.seat]!++; s.hits[s.team[m.seat] as 0 | 1]++; }
    // un geste raté loin du ballon se voit aussi
    for (const m of moves) if (m.choice && !hit(m) && m.seat !== prev.ball && !("pass" in (by.get(prev.ball)?.choice ?? {}) && ok(prev.ball) && (by.get(prev.ball)!.choice as { pass: number }).pass === m.seat)) ev.push({ k: "loupe", s: m.seat });
    const marking = (on: number) => moves.filter((m) => m.choice && "mark" in m.choice && m.choice.mark === on && hit(m)).map((m) => m.seat);
    const take = (to: number) => { s.ball = to; s.chain = [to]; s.boost = false; s.action++; s.topics = r.shuffle(s.pool).slice(0, 3); };
    const from = prev.ball, c = by.get(from)?.choice ?? null;
    if (c && "shoot" in c) {
      const push = foes(prev).filter((i) => i !== from && ok(i)), wall = moves.filter((m) => m.choice && "guard" in m.choice && hit(m)).map((m) => m.seat), power = 1 + push.length + (s.boost ? 1 : 0) + (home(s) === atk ? 1 : 0), heads = s.team.flatMap((t, i) => (t === def ? [i] : []));
      // raté : aucun tir ne part. Le ballon reste là, sauf si un défenseur a réussi son geste
      if (!ok(from)) { ev.push({ k: "tir-rate", s: from }); const x = heads.find((i) => ok(i)); if (x !== undefined) { s.points[x]! += s.r.steal; ev.push({ k: "recupere", s: x, o: from }); take(x); } }
      else if (power > wall.length) { s.goals[atk as 0 | 1]++; s.points[from]! += s.r.goal; for (const i of push) s.points[i]! += Math.round(s.r.goal / 3); ev.push({ k: "but", s: from, t: atk, n: power }); take(r.pick(heads)); }
      else { for (const i of wall) s.points[i]! += s.r.save; ev.push({ k: "arret", s: wall[0]!, o: from, n: wall.length }); take(wall[0]!); }
    } else {
      const to = c && "pass" in c ? c.pass : null, near = marking(from);
      if (to === null || !ok(from)) {
        const x = near[0] ?? (to !== null && s.variant === "une-touche" ? s.team.findIndex((t, i) => t === def && ok(i)) : -1);
        if (x >= 0) { s.points[x]! += s.r.steal; ev.push({ k: "recupere", s: x, o: from }); take(x); } else ev.push({ k: to === null ? "temps" : "passe-ratee", s: from });
      } else if (ok(to)) {
        s.ball = to; if (!s.chain.includes(to)) { s.chain.push(to); s.points[to]! += s.r.touch; } s.points[from]! += s.r.touch;
        const run = by.get(to)!.choice!; if ("act" in run && run.act === "course") s.boost = true;
        ev.push({ k: s.boost && !prev.boost ? "passe-lancee" : "passe", s: from, o: to, n: s.chain.length }); if (!ready(prev) && ready(s)) ev.push({ k: "tir-ouvert", t: atk });
      } else {
        const cut = marking(to);
        if (cut.length) { s.points[cut[0]!]! += s.r.steal; ev.push({ k: "interception", s: cut[0]!, o: to }); take(cut[0]!); } else { s.ball = to; ev.push({ k: "controle-rate", s: from, o: to }); }
      }
    }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, role: seat === null ? null : roleOf(s, seat), ball: s.ball, side: side(s), chain: [...s.chain], need: needOf(s), boost: s.boost, ready: ready(s), goals: [...s.goals], hits: [...s.hits], topics: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), step: stepOf(s), points: [...s.points], action: s.action }),
};

function end(s: TroisState): Outcome {
  // à égalité de buts, l'équipe qui a répondu le plus juste
  const d = s.goals[0] - s.goals[1] || justeOf(s.pupils, s.team, s.right, 0) - justeOf(s.pupils, s.team, s.right, 1), team = d === 0 ? null : d > 0 ? 0 : 1, ranks = rankBy(s.points.map((p, i) => [s.team[i] === team ? 1 : 0, p, s.right[i]!]));
  return { won: team !== null, reason: team === null ? "egalite" : s.goals[0] === s.goals[1] ? "au-plus-juste" : "match-gagne", results: s.points.map((p, i) => { const won = s.team[i] === team; return { seat: i, won, rank: ranks[i]!, score: p + 4 * s.right[i]!, stars: team === null ? 1 : stars(won, s.right[i]! >= s.rounds * 0.6, p >= s.r.goal) }; }) };
}
