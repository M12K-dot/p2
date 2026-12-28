/**
 * Double Élimination (ligue). Deux tableaux qui avancent ensemble : le haut pour ceux qui n'ont
 * jamais perdu, le bas pour ceux qui ont perdu une fois. Deux défaites, et l'on sort.
 *
 * Chaque match est une séance de tirs au but. À chaque tir, on choisit son coin et celui que l'on
 * garde. Le coin visé décide de la matière. Le tir rentre si l'on répond juste, sauf quand le
 * gardien a choisi ce coin et répondu juste lui aussi. Un tir appuyé pose une question plus dure :
 * le gardien le touche mais ne l'arrête pas, et il départage les égalités.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, rankBy, stars } from "./commun";

export const DoubleRules = z.object({ shots: z.int().min(1).max(5).default(3), shortShots: z.int().min(1).max(4).default(2), stopped: z.int().min(0).max(2).default(1) });
type R = z.infer<typeof DoubleRules>;
type Player = { losses: number; out: number; foe: number | null; goals: number; right: number; strong: number; total: number; saves: number; all: number };
export type DoubleState = { r: R; variant: string; base: Difficulty; day: number; days: number; shot: number; shots: number; pool: Topic[]; corners: Topic[]; players: Player[]; seeds: number[] };
export type DoubleChoice = { tir: number; garde: number; fort: boolean };
export type DoubleView = {
  day: number; days: number; shot: number; shots: number; foe: number | null; /** Le match décide du titre. */ final: boolean; rest: boolean; corners: { topic: string; subject: string }[]; score: [number, number] | null; mine: { losses: number; out: number } | null;
  high: number[]; low: number[]; gone: number[]; players: { losses: number; out: number; foe: number | null; goals: number; saves: number }[];
};
const inn = (s: DoubleState, losses?: number) => s.players.flatMap((p, i) => (p.losses < 2 && (losses === undefined || p.losses === losses) ? [i] : []));
/** Journées qu'il faut pour vider les deux tableaux : la finale se rejoue si l'invaincu tombe. */
export function daysFor(n: number): number { let a = n, b = 0, d = 0; while (a + b > 1) { d++; if (a <= 1 && b <= 1) { d += b === 1 && a === 1 ? 1 : 0; break; } const x = a > 1 ? Math.floor(a / 2) : 0, y = b > 1 ? Math.floor(b / 2) : 0; b = b - y + x; a -= x; } return d; }
function draw(s: DoubleState, r: Rng): void {
  for (const p of s.players) Object.assign(p, { foe: null, goals: 0, right: 0, strong: 0 });
  const high = inn(s, 0), low = inn(s, 1), link = (a: number, b: number) => { s.players[a]!.foe = b; s.players[b]!.foe = a; };
  if (high.length === 1 && low.length === 1) link(high[0]!, low[0]!);
  else for (const t of [high, low]) {
    // celui qui s'est déjà reposé rejoue d'abord ; le sort fait le reste
    const q = r.shuffle(t).sort((a, b) => s.players[b]!.all - s.players[a]!.all).reverse(); if (q.length > 1) while (q.length > 1) link(q.shift()!, q.shift()!);
  }
  s.corners = r.shuffle(s.pool).slice(0, 3); while (s.corners.length < 3) s.corners.push(s.pool[0]!); s.shot = 1;
}

export const double: Engine<DoubleState, DoubleChoice, DoubleView, R> = {
  rules: DoubleRules, variants: ["classique", "contre"], seats: { min: 2, max: 32, fill: 8 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, pool = drawTopics(o.topics, Math.min(12, Math.max(3, o.topics.length)), r);
    const s: DoubleState = { r: o.rules, variant: o.variant, base: o.difficulty, day: 1, days: daysFor(n), shot: 1, shots: o.short ? o.rules.shortShots : o.rules.shots, pool, corners: [], seeds: r.shuffle(o.seats.map((_, i) => i)), players: o.seats.map(() => ({ losses: 0, out: 0, foe: null, goals: 0, right: 0, strong: 0, total: 0, saves: 0, all: 0 })) };
    draw(s, r); return s;
  },
  clock: (s) => ({ round: (s.day - 1) * s.shots + s.shot, rounds: Math.max(s.days, s.day) * s.shots }),
  active: (s, i) => s.players[i]!.losses < 2 && s.players[i]!.foe !== null,
  check: (_s, _i, raw) => ({ tir: between(raw, "tir", 0, 2), garde: between(raw, "garde", 0, 2), fort: field(raw, "fort") === true }),
  demand: (s, _i, c) => ({ topic: s.corners[c.tir]!.id, difficulty: levelOf(s.base + (c.fort ? 1 : 0)) }),
  bot: (_s, _i, r) => ({ tir: r.int(0, 2), garde: r.int(0, 2), fort: r.next() < 0.35 }),
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), ok = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); };
    for (const [i, p] of s.players.entries()) {
      const m = by.get(i), f = p.foe; if (f === null || p.losses >= 2) continue; p.all++;
      if (!m?.choice) { ev.push({ k: "absent", s: i, o: f }); continue; }
      if (!ok(i)) { ev.push({ k: "a-cote", s: i, o: f, t: m.choice.tir }); continue; }
      p.right++; p.strong += m.strength * (m.choice.fort ? 2 : 1); p.total++;
      const g = by.get(f)?.choice; if (g && ok(f) && g.garde === m.choice.tir && !m.choice.fort) { const x = s.players[f]!; x.saves++; if (s.variant === "contre") x.goals += s.r.stopped; ev.push({ k: s.variant === "contre" ? "contre" : "arret", s: f, o: i, t: m.choice.tir }); }
      else { p.goals++; ev.push({ k: m.choice.fort ? "but-appuye" : "but", s: i, o: f, t: m.choice.tir }); }
    }
    if (s.shot < s.shots) { s.shot++; return { state: s, events: ev, outcome: null }; }
    const key = (i: number) => { const p = s.players[i]!; return [p.goals, p.right, p.strong, p.total + p.saves, -s.seeds[i]!]; }, better = (a: number, b: number) => { const x = key(a), y = key(b); for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k]! > y[k]!; return a < b; };
    for (const [a, p] of prev.players.entries()) {
      const b = p.foe; if (b === null || p.losses >= 2 || a > b) continue; const [w, l] = better(a, b) ? [a, b] : [b, a], L = s.players[l]!;
      L.losses++; ev.push({ k: s.players[w]!.goals === L.goals ? "au-souffle" : "gagne", s: w, o: l, n: s.players[w]!.goals, t: L.goals });
      if (L.losses === 1) ev.push({ k: "descend", s: l }); else { L.out = s.day; ev.push({ k: "sorti", s: l }); }
    }
    if (inn(s).length <= 1) return { state: s, events: ev, outcome: end(s) };
    s.day++; s.days = Math.max(s.days, s.day); draw(s, r); const alive = inn(s); ev.push({ k: alive.length === 2 ? "finale" : "journee", n: s.day }); for (const i of alive) if (s.players[i]!.foe === null) ev.push({ k: "repos", s: i });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const p = seat === null ? null : s.players[seat]!;
    return {
      day: s.day, days: s.days, shot: s.shot, shots: s.shots, foe: p && p.losses < 2 ? p.foe : null, final: inn(s).length === 2, rest: !!p && p.losses < 2 && p.foe === null, corners: s.corners.map((t) => ({ topic: t.label, subject: t.subject })), score: p?.foe != null ? [p.goals, s.players[p.foe]!.goals] : null, mine: p ? { losses: p.losses, out: p.out } : null,
      high: inn(s, 0), low: inn(s, 1), gone: s.players.flatMap((x, i) => (x.losses >= 2 ? [i] : [])).sort((a, b) => s.players[b]!.out - s.players[a]!.out), players: s.players.map((x) => ({ losses: x.losses, out: x.out, foe: x.foe, goals: x.goals, saves: x.saves })),
    };
  },
};

function end(s: DoubleState): Outcome {
  const last = Math.max(...s.players.map((p) => p.out)), won = (p: Player) => p.losses < 2 && p.total > 0, ranks = rankBy(s.players.map((p) => [p.losses < 2 ? 999 : p.out, p.total + p.saves]));
  return { won: s.players.some(won), reason: "deux-tableaux", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.total * 6 + p.saves * 4, stars: won(p) ? stars(true, p.losses === 0, p.saves > 1) : p.out === last && p.total > 0 ? 1 : 0 })) };
}
