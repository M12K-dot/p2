/**
 * Duel 2 contre 2 (équipe). Le vainqueur recrute un joueur du camp battu.
 *
 * Quatre duos. À chaque tour, on attaque ou on soutient : une attaque soutenue vaut bien plus que
 * deux attaques seules, avec une question un peu plus dure pour l'attaque. Le duo gagnant choisit une
 * recrue chez les battus et devient un trio, puis un quatuor. Ceux qui restent s'échauffent
 * (chaque réussite compte pour la fin), et
 * se retrouvent tous ensemble pour la dernière bataille : personne n'est jamais vraiment sorti.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { best, oneOf, rankBy, stars } from "./commun";

export const DeuxRules = z.object({
  legs: z.int().min(2).max(5).default(3), shortLegs: z.int().min(1).max(3).default(2), attack: z.int().min(1).max(6).default(3), support: z.int().min(0).max(4).default(1), combo: z.int().min(0).max(6).default(2), warm: z.number().min(0).max(4).default(0.5), lead: z.int().min(0).max(12).default(4),
});
type R = z.infer<typeof DeuxRules>;
type Player = { points: number; right: number; leg: number };
export type DeuxState = { r: R; variant: string; base: Difficulty; turn: number; turns: number; phase: "duel" | "recrue"; leg: number; legs: number; squads: number[][]; bench: number[]; warm: number; final: boolean; score: number[]; topics: Topic[]; players: Player[]; hired: number[] };
export type DeuxChoice = { act: "attaque" | "soutien" } | { recrue: number };
export type DeuxView = {
  turn: number; turns: number; phase: "duel" | "recrue"; leg: number; legs: number; final: boolean; squads: number[][]; bench: number[]; warm: number; score: number[]; topic: string; subject: string;
  /** Joueurs que mon équipe peut recruter maintenant. */ offers: number[]; players: { points: number; right: number; hired: boolean }[];
};
/** Équipes qui s'affrontent : la première contre la deuxième, la troisième contre la quatrième. */
const foe = (k: number) => k ^ 1;
const squadOf = (s: DeuxState, i: number) => s.squads.findIndex((q) => q.includes(i));
const wins = (s: DeuxState, k: number) => { const f = foe(k); if (!s.squads[f]) return true; const d = s.score[k]! - s.score[f]!; if (d) return d > 0; const sum = (q: number[]) => q.reduce((n, i) => n + s.players[i]!.leg, 0) / q.length, e = sum(s.squads[k]!) - sum(s.squads[f]!); return e ? e > 0 : k < f; };
const offers = (s: DeuxState, i: number) => { const k = squadOf(s, i); return s.phase === "recrue" && k >= 0 && wins(s, k) ? s.squads[foe(k)] ?? [] : []; };

export const deux: Engine<DeuxState, DeuxChoice, DeuxView, R> = {
  rules: DeuxRules, variants: ["classique", "discret"], seats: { min: 4, max: 8, fill: 8 }, teams: 0,
  room: (n) => (n <= 8 ? 8 : n),
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, legs = o.short ? o.rules.shortLegs : o.rules.legs, squads: number[][] = [];
    const order = Array.from({ length: n }, (_, i) => i), count = n >= 8 ? 4 : 2;
    for (let k = 0; k < count; k++) squads.push(order.filter((i) => Math.floor((i * count) / n) === k));
    const stages = count === 4 ? 2 : 1, turns = (stages + 1) * legs + stages;
    return { r: o.rules, variant: o.variant, base: o.difficulty, turn: 1, turns, phase: "duel", leg: 1, legs, squads, bench: [], warm: 0, final: false, score: squads.map(() => 0), topics: drawTopics(o.topics, turns, r), players: o.seats.map(() => ({ points: 0, right: 0, leg: 0 })), hired: [] };
  },
  clock: (s) => ({ round: s.turn, rounds: s.turns }),
  active: (s, i) => s.phase === "duel" || offers(s, i).length > 0,
  check(s, i, raw) {
    if (s.phase === "duel") return { act: oneOf(raw, "act", ["attaque", "soutien"] as const) };
    const on = asIndex(field(raw, "recrue"), s.players.length); if (!offers(s, i).includes(on)) throw new RuleError("pas-battu"); return { recrue: on };
  },
  demand: (s, _i, c) => ("recrue" in c ? null : { topic: s.topics[s.turn - 1]!.id, difficulty: levelOf(s.base + (c.act === "attaque" ? 1 : 0)) }),
  bot(s, i, r) {
    if (s.phase === "recrue") { const o = offers(s, i); return { recrue: [...o].sort((a, b) => s.players[b]!.points - s.players[a]!.points)[0]! }; }
    // un duo se règle sur sa position : le premier frappe, le dernier soutient, avec des surprises
    const q = s.squads[squadOf(s, i)] ?? s.bench, first = q.indexOf(i) % 2 === 0; return { act: r.next() < 0.78 === first ? "attaque" : "soutien" };
  },
  shares: (s, a, b) => squadOf(s, a) >= 0 && squadOf(s, a) === squadOf(s, b),
  /** Une paire avance ensemble ; sur le banc, chacun pour soi. */ camp: (s, i) => { const k = squadOf(s, i); return k < 0 ? null : k; },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    const next = () => { s.turn++; };
    if (s.phase === "recrue") {
      const winners = s.squads.map((_, k) => k).filter((k) => wins(prev, k)), squads: number[][] = [], bench = [...s.bench];
      for (const k of winners) {
        const q = s.squads[k]!, lost = s.squads[foe(k)] ?? []; if (!lost.length) { squads.push(q); continue; }
        const votes = moves.filter((m) => q.includes(m.seat) && m.choice && "recrue" in m.choice).map((m) => ({ s: m.seat, on: (m.choice as { recrue: number }).recrue })), tally = lost.map((x) => votes.filter((v) => v.on === x).length + (votes.length ? 0 : s.players[x]!.points / 1e4));
        const captain = [...votes].sort((a, b) => s.players[b.s]!.points - s.players[a.s]!.points)[0], top = Math.max(...tally), tied = lost.filter((_, j) => tally[j] === top), pick = captain && tied.includes(captain.on) ? captain.on : tied[0]!;
        squads.push([...q, pick]); s.hired.push(pick); ev.push({ k: "recrute", s: captain?.s ?? q[0]!, o: pick, t: squads.length - 1 });
        for (const x of lost) if (x !== pick) { bench.push(x); ev.push({ k: "au-banc", s: x }); }
      }
      s.final = squads.length === 1; s.squads = s.final ? [squads[0]!, bench] : squads; s.bench = s.final ? [] : bench; s.score = s.squads.map(() => 0);
      // l'élan des vainqueurs contre l'échauffement des autres
      if (s.final) { s.score[0] = s.r.lead * s.hired.length; s.score[1] = Math.round(s.warm); ev.push({ k: "finale", n: s.score[0]!, t: s.score[1]! }); }
      s.phase = "duel"; s.leg = 1; for (const p of s.players) p.leg = 0;
      next(); return { state: s, events: ev, outcome: null };
    }
    const got = (list: number[], a: "attaque" | "soutien", good: boolean) => moves.filter((m) => list.includes(m.seat) && m.choice && "act" in m.choice && m.choice.act === a && hit(m) === good).map((m) => m.seat);
    for (const m of moves) if (m.choice && hit(m)) { const p = s.players[m.seat]!; p.right++; p.leg += m.strength; }
    const size = Math.max(...s.squads.map((q) => q.length));
    s.squads.forEach((q, k) => {
      if (!s.squads[foe(k)]) return;
      const A = got(q, "attaque", true), S = got(q, "soutien", true), X = got(q, "attaque", false), pairs = Math.min(A.length, S.length), n = Math.round(((A.length * s.r.attack + S.length * s.r.support + pairs * s.r.combo) * size) / q.length);
      for (const [j, i] of A.entries()) { const v = s.r.attack + (j < pairs ? s.r.combo : 0); s.players[i]!.points += v; ev.push({ k: j < pairs ? "duo" : "attaque", s: i, ...(j < pairs ? { o: S[j]! } : {}), t: k, n: v }); }
      for (const [j, i] of S.entries()) { s.players[i]!.points += s.r.support + (j < pairs ? s.r.combo : 0); if (j >= pairs) ev.push({ k: "soutien", s: i, t: k }); }
      s.score[k]! += n; for (const i of X) ev.push({ k: "perdu", s: i, t: k });
    });
    for (const m of moves) if (m.choice && !hit(m) && "act" in m.choice && (m.choice.act === "soutien" || s.bench.includes(m.seat))) ev.push({ k: "loupe", s: m.seat });
    const hot = moves.filter((m) => s.bench.includes(m.seat) && m.choice && hit(m)); if (hot.length) { s.warm += hot.length * s.r.warm; for (const m of hot) { s.players[m.seat]!.points += 1; ev.push({ k: "echauffe", s: m.seat }); } }
    if (s.leg < s.legs) { s.leg++; next(); return { state: s, events: ev, outcome: null }; }
    if (s.final) return { state: s, events: ev, outcome: end(s) };
    s.squads.forEach((_, k) => { if (s.squads[foe(k)] && wins(s, k)) ev.push({ k: "duel-gagne", t: k, n: s.score[k]! }); });
    s.phase = "recrue"; next();
    void r; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({
    turn: s.turn, turns: s.turns, phase: s.phase, leg: s.leg, legs: s.legs, final: s.final, squads: s.squads.map((q) => [...q]), bench: [...s.bench], warm: Math.round(s.warm), score: [...s.score], topic: s.topics[Math.min(s.turn, s.turns) - 1]!.label, subject: s.topics[Math.min(s.turn, s.turns) - 1]!.subject,
    offers: seat === null ? [] : [...offers(s, seat)],
    // « discret » : on recrute sans voir les chiffres, à l'œil
    players: s.players.map((p, i) => ({ points: s.variant === "discret" && i !== seat ? -1 : p.points, right: s.variant === "discret" && i !== seat ? -1 : p.right, hired: s.hired.includes(i) })),
  }),
};

function end(s: DeuxState): Outcome {
  const k = wins(s, 0) ? 0 : 1, team = s.squads[k]!, top = best(s.players.map((p, i) => (team.includes(i) ? p.points : -1)))[0], ranks = rankBy(s.players.map((p, i) => [team.includes(i) ? 1 : 0, p.points]));
  return { won: true, reason: k ? "les-restants" : "les-recruteurs", results: s.players.map((p, i) => { const won = team.includes(i); return { seat: i, won, rank: ranks[i]!, score: 5 * p.points + 2 * p.right, stars: stars(won, p.right >= s.legs * 1.8, i === top && p.points > 0) }; }) };
}
