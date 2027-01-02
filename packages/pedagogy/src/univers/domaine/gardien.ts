/**
 * Le Gardien (un contre tous). Un joueur veille, les autres traversent le jardin.
 *
 * Cinq rangées de quatre haies, de la serre à la grille. Les évadés avancent d'une case, ou
 * COURENT de deux au risque d'être vus deux fois. Le gardien allume une RANGÉE ou une COLONNE,
 * ou de temps en temps son GRAND PHARE sur deux rangées. Seul celui qui bouge se fait voir : qui
 * reste immobile est une ombre. Une lampe qui vient de servir refroidit une manche. Chacun joue
 * à l'aveugle, en même temps.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, flag, lieu, rate, tire, type Agent, type Lieu } from "./commun";

export const GardienRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(12).default(8), /** Part des évadés qui doit sortir. */ out: z.number().min(0.2).max(1).default(0.5),
  phare: z.int().min(1).max(6).default(4), caught: z.int().min(0).max(20).default(6), exit: z.int().min(0).max(40).default(15),
});
type R = z.infer<typeof GardienRules>;
export const COLS = 4, ROWS = 5;
/** Lignes de lampes : 0 à 2, les rangées du milieu ; 3 à 6, les colonnes. */
export const LAMPES = 7;
export const eclaire = (line: number, cell: number): boolean => (line < 3 ? Math.floor(cell / COLS) === line + 1 : cell % COLS === line - 3 && Math.floor(cell / COLS) >= 1 && Math.floor(cell / COLS) < ROWS);
type Pawn = Agent & { at: number | null; out: boolean; caught: number };
export type GardienState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; guard: number; topics: Topic[]; hot: number[]; phare: number; agents: Pawn[] };
export type GardienChoice = { vers: number; court: boolean } | { ombre: true } | { lampe: number } | { phare: number };
export type GardienView = { round: number; rounds: number; guard: number; mine: boolean; need: number; out: number; cells: Lieu[]; hot: number[]; /** Manches avant le prochain grand phare. */ phare: number; at: number | null; near: number[]; far: number[]; agents: { at: number | null; out: boolean; caught: number }[] };
const topicOf = (s: GardienState, cell: number) => s.topics[cell % s.topics.length]!;
const near = (c: number) => [...(c % COLS ? [c - 1] : []), ...(c % COLS < COLS - 1 ? [c + 1] : []), ...(c >= COLS ? [c - COLS] : []), ...(c < COLS * (ROWS - 1) ? [c + COLS] : [])];
const far = (c: number) => (c < COLS * (ROWS - 2) ? [c + 2 * COLS] : []);
const runners = (s: GardienState) => s.agents.filter((a) => a.at !== null || a.out);
const need = (s: GardienState) => Math.max(1, Math.ceil(runners(s).length * s.r.out - 0.001));

export const gardien: Engine<GardienState, GardienChoice, GardienView, R> = {
  rules: GardienRules, variants: ["evade", "veilleur"], seats: { min: 2, max: 13, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), people = o.seats.flatMap((x, i) => (x.bot ? [] : [i])), bots = o.seats.flatMap((x, i) => (x.bot ? [i] : []));
    const guard = r.pick(o.variant === "veilleur" ? (people.length ? people : bots) : bots.length ? bots : people), starts = r.shuffle([0, 1, 2, 3]); let k = 0;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) + (people.length === 1 ? (guard === people[0] ? -1 : 2) : 0), guard, topics: drawTopics(o.topics, 7, r), hot: [], phare: 2, agents: agents(o.seats).map((a, i) => ({ ...a, at: i === guard ? null : starts[k++ % COLS]!, out: false, caught: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.agents[i]!.out,
  camp: (s, i) => (i === s.guard ? 1 : 0),
  check(s, i, raw) {
    if (i === s.guard) {
      if (field(raw, "phare") !== undefined) { if (s.phare > 0) throw new RuleError("phare-froid"); return { phare: asIndex(field(raw, "phare"), 2) }; }
      const lampe = asIndex(field(raw, "lampe"), LAMPES); if (s.hot.includes(lampe)) throw new RuleError("lampe-chaude"); return { lampe };
    }
    if (flag(raw, "ombre")) return { ombre: true };
    const at = s.agents[i]!.at!, court = field(raw, "court") === true, vers = asIndex(field(raw, "vers"), COLS * ROWS);
    if (!(court ? far(at) : near(at)).includes(vers)) throw new RuleError("trop-loin");
    return { vers, court };
  },
  demand(s, _i, c) {
    if ("ombre" in c) return null;
    if ("vers" in c) return { topic: topicOf(s, c.vers).id, difficulty: levelOf(s.base + (c.court ? 1 : 0)) };
    return { topic: s.topics["phare" in c ? c.phare : c.lampe]!.id, difficulty: levelOf(s.base + ("phare" in c ? 1 : 0)) };
  },
  bot(s, i, r) {
    if (i === s.guard) {
      const load = (cells: (c: number) => boolean) => s.agents.reduce((n, a) => n + (a.at !== null && !a.out ? (cells(a.at + COLS) ? 1.5 : 0) + (cells(a.at) ? 0.5 : 0) + (a.at >= COLS * 3 ? 0.6 : 0) : 0), 0);
      if (s.phare <= 0 && r.next() < 0.7) return { phare: load((c) => eclaire(0, c) || eclaire(1, c)) >= load((c) => eclaire(1, c) || eclaire(2, c)) ? 0 : 1 };
      return { lampe: tire([0, 1, 2, 3, 4, 5, 6].filter((l) => !s.hot.includes(l)), (l) => 0.7 + load((c) => eclaire(l, c)), r.next()) };
    }
    const at = s.agents[i]!.at!, up = near(at), late = s.rounds - s.round < ROWS - 1 - Math.floor(at / COLS);
    if (far(at).length && r.next() < (late ? 0.5 : 0.16)) return { vers: far(at)[0]!, court: true };
    return { vers: tire(up, (c) => (c > at + 1 ? 8 : c < at - 1 ? 0.05 : 1.1) * (s.hot.some((l) => eclaire(l, c)) ? 1.6 : 1), r.next()), court: false };
  },
  shares: (s, a, b) => a !== s.guard && b !== s.guard,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], g = s.agents[s.guard]!, seen = new Map<number, number[]>();
    let beam: number[] = [], big: number | null = null;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c || "ombre" in c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "vers" in c ? c.vers : undefined)); continue; }
      a.right++;
      if ("lampe" in c) { beam = [c.lampe]; a.given += 2; ev.push({ k: "lampe", s: m.seat, t: c.lampe }); }
      else if ("phare" in c) { big = c.phare; beam = [c.phare, c.phare + 1]; a.given += 2; ev.push({ k: "phare", s: m.seat, t: c.phare }); }
      else if ("vers" in c) { seen.set(m.seat, c.court ? [a.at! + COLS, c.vers] : [c.vers]); a.at = c.vers; a.given += c.vers > prev.agents[m.seat]!.at! ? 3 : 1; ev.push({ k: c.court ? "court" : "glisse", s: m.seat, t: c.vers }); }
    }
    for (const [i, cells] of seen) {
      const a = s.agents[i]!, lit = cells.find((c) => c < COLS * (ROWS - 1) && beam.some((l) => eclaire(l, c)));
      if (lit !== undefined) { a.at = i % COLS; a.caught++; g.given += s.r.caught; ev.push({ k: "vu", s: i, t: lit }); }
      else if (a.at! >= COLS * (ROWS - 1)) { ev.push({ k: "dehors", s: i, t: a.at! }); a.out = true; a.at = null; a.given += s.r.exit; }
    }
    s.hot = big === null ? beam : []; s.phare = big === null ? Math.max(0, s.phare - 1) : s.r.phare;
    const out = s.agents.filter((a) => a.out).length, total = runners(prev).length, won = out >= need(prev);
    if (out === total || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, won) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const at = seat === null ? null : s.agents[seat]!.at;
    return { round: s.round, rounds: s.rounds, guard: s.guard, mine: seat === s.guard, need: need(s), out: s.agents.filter((a) => a.out).length, cells: Array.from({ length: COLS * ROWS }, (_, c) => lieu(topicOf(s, c))), hot: [...s.hot], phare: s.phare, at, near: at === null ? [] : near(at), far: at === null ? [] : far(at), agents: s.agents.map((a) => ({ at: a.at, out: a.out, caught: a.caught })) };
  },
};
function end(s: GardienState, freed: boolean) {
  return bilan({
    reason: freed ? "jardin-traverse" : "jardin-garde", scores: s.agents.map((a) => a.given), won: (i) => (i === s.guard ? !freed : freed),
    more: (i) => (i === s.guard ? Number(s.agents.filter((a) => a.out).length === 0) + Number(s.agents[i]!.right >= s.round * 0.7) : Number(s.agents[i]!.out) + Number(s.agents[i]!.caught === 0 && s.agents[i]!.right > 0)), close: (i) => s.agents[i]!.out || (i === s.guard && s.agents[i]!.right >= s.round * 0.7),
  });
}
