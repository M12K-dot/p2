/**
 * La Carte incomplète (exploration, coopératif). Le plan du sous-sol est blanc : on le dessine.
 *
 * On DESSINE une case voisine de ce qui est déjà tracé : ses murs apparaissent, et le courant
 * d'air qu'on y sent dit si la sortie est loin, proche ou tout près. On peut aussi ÉCOUTER depuis
 * une case tracée : une flèche montre alors par où part le vrai chemin. Tracer tout coûte trop de
 * temps ; il faut choisir où aller.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, hit, levelOf, field, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, lieu, r2, rate, tire, verbe, type Agent, type Lieu } from "./commun";

export const CarteRules = z.object({ side: z.int().min(4).max(7).default(6), shortSide: z.int().min(3).max(6).default(5), /** Manches en plus du chemin le plus court. */ slack: z.number().min(0).max(14).default(4), loops: z.int().min(0).max(8).default(3), draw: z.int().default(5), found: z.int().default(15) });
type R = z.infer<typeof CarteRules>;
export type Cote = 0 | 1 | 2 | 3;
type Case = { /** Passages : haut, droite, bas, gauche. */ ways: boolean[]; topic: number; /** Traits déjà posés ; une grande équipe en demande plusieurs. */ ink: number; by: number | null; arrow: Cote | null };
export type CarteState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; side: number; start: number; exit: number; cells: Case[]; topics: Topic[]; crew: number; agents: Agent[] };
export type CarteChoice = { dessiner: number } | { ecouter: number };
export type CarteView = { round: number; rounds: number; side: number; start: number; exit: number | null; /** Traits qu'il faut pour une case. */ ink: number; edge: number[]; quiet: number[]; cells: (Lieu & { ways: boolean[] | null; by: number | null; ink: number; /** 2 : tout près, 1 : proche, 0 : loin. */ draught: number | null; arrow: Cote | null })[]; agents: Agent[] };
const step = (s: { side: number }, c: number, d: number): number => { const x = c % s.side, y = Math.floor(c / s.side); return d === 0 ? (y > 0 ? c - s.side : -1) : d === 1 ? (x < s.side - 1 ? c + 1 : -1) : d === 2 ? (y < s.side - 1 ? c + s.side : -1) : x > 0 ? c - 1 : -1; };
type Maze = { side: number; cells: { ways: boolean[] }[] };
const around = (s: Maze, c: number) => [0, 1, 2, 3].filter((d) => s.cells[c]!.ways[d]).map((d) => step(s, c, d));
/** Distances réelles depuis une case, par les couloirs. */
function flood(s: Maze, from: number): number[] { const d = s.cells.map(() => -1); d[from] = 0; for (let e = [from]; e.length; ) { const n: number[] = []; for (const c of e) for (const x of around(s, c)) if (d[x] === -1) { d[x] = d[c]! + 1; n.push(x); } e = n; } return d; }
const inkNeed = (s: CarteState) => Math.max(1, r2((s.crew - 1) / 3.5));
const drawn = (s: CarteState, c: number) => s.cells[c]!.by !== null;
const edge = (s: CarteState) => [...new Set(s.cells.flatMap((_, c) => (drawn(s, c) ? around(s, c).filter((x) => !drawn(s, x)) : [])))].sort((a, b) => a - b);
const quiet = (s: CarteState) => s.cells.flatMap((x, c) => (x.by !== null && x.arrow === null && x.ways.filter(Boolean).length > 1 ? [c] : []));
const draught = (s: CarteState, c: number) => { const d = Math.abs((c % s.side) - (s.exit % s.side)) + Math.abs(Math.floor(c / s.side) - Math.floor(s.exit / s.side)); return d <= 1 ? 2 : d <= Math.ceil(s.side / 2) ? 1 : 0; };

export const carte: Engine<CarteState, CarteChoice, CarteView, R> = {
  rules: CarteRules, variants: ["caves", "brume"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), side = o.short ? o.rules.shortSide : o.rules.side, n = side * side, cells: Case[] = Array.from({ length: n }, () => ({ ways: [false, false, false, false], topic: 0, ink: 0, by: null, arrow: null })), g = { side, cells };
    const dig = (a: number, d: number) => { cells[a]!.ways[d] = true; cells[step(g, a, d)]!.ways[(d + 2) % 4] = true; }, start = r.int(0, side - 1) + side * (side - 1), seen = new Set([start]), stack = [start];
    while (stack.length) { const c = stack.at(-1)!, d = r.shuffle([0, 1, 2, 3]).find((k) => { const x = step(g, c, k); return x >= 0 && !seen.has(x); }); if (d === undefined) { stack.pop(); continue; } const x = step(g, c, d); seen.add(x); dig(c, d); stack.push(x); }
    for (let k = 0; k < o.rules.loops; k++) { const c = r.int(0, n - 1), d = r.int(0, 3); if (step(g, c, d) >= 0) dig(c, d); }
    // une sortie ni collée au départ, ni au bout du monde
    const far = flood(g, start), goal = side * 1.35, exit = cells.map((_, c) => c).filter((c) => c !== start && Math.abs(Math.floor(c / side) - (side - 1)) >= 2).sort((a, b) => Math.abs(far[a]! - goal) - Math.abs(far[b]! - goal))[r.int(0, 1)]!;
    const topics = drawTopics(o.topics, Math.min(8, n), r); cells.forEach((c) => { c.topic = r.int(0, topics.length - 1); }); cells[start]!.by = -1;
    const crew = effectif(o.seats);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: far[exit]! + Math.max(1, Math.round(o.rules.slack * Math.min(1.4, 2 / Math.max(1, crew)) + 0.8)), side, start, exit, cells, topics, crew, agents: agents(o.seats) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const k = verbe(raw, ["dessiner", "ecouter"]), c = asIndex(field(raw, k), s.cells.length);
    if (k === "ecouter") { if (!drawn(s, c)) throw new RuleError("case-blanche"); if (!quiet(s).includes(c)) throw new RuleError("deja-ecoute"); return { ecouter: c }; }
    if (drawn(s, c)) throw new RuleError("deja-trace"); if (!edge(s).includes(c)) throw new RuleError("trop-loin");
    return { dessiner: c };
  },
  demand: (s, _i, c) => { const at = "dessiner" in c ? c.dessiner : c.ecouter; return { topic: s.topics[s.cells[at]!.topic]!.id, difficulty: levelOf(s.base + ("ecouter" in c ? 1 : 0)) }; },
  bot(s, _i, r) {
    // il suit les flèches, puis le courant d'air, sans connaître la sortie
    const near = edge(s), via = (x: number) => around(s, x).filter((c) => drawn(s, c)), score = (x: number) => Math.max(...via(x).map((c) => { const cell = s.cells[c]!, d = [0, 1, 2, 3].find((k) => step(s, c, k) === x)!, air = s.variant === "brume" && cell.arrow === null ? 0.6 : draught(s, c); return cell.arrow === d ? 14 : cell.arrow !== null ? 0.05 : 1 + air * 2.5 + (Math.floor(x / s.side) < Math.floor(c / s.side) ? 0.6 : 0); }));
    const forks = quiet(s).filter((c) => around(s, c).filter((x) => !drawn(s, x)).length >= 2);
    if (forks.length && r.next() < 0.22) return { ecouter: r.pick(forks) };
    return near.length ? { dessiner: tire(near, score, r.next()) } : { ecouter: quiet(s)[0]! };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], back = flood(s, s.exit); let found = false;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue; const at = "dessiner" in c ? c.dessiner : c.ecouter, x = s.cells[at]!;
      if (!hit(m)) { ev.push(rate(m.seat, at)); continue; }
      a.right++;
      if ("ecouter" in c) { x.arrow = at === s.exit ? null : ([0, 1, 2, 3].find((d) => x.ways[d] && back[step(s, at, d)] === back[at]! - 1) as Cote); a.given += s.r.draw; ev.push({ k: "fleche", s: m.seat, t: at }); }
      else { x.ink = r2(x.ink + m.strength); a.given += s.r.draw; if (x.by === null && x.ink >= inkNeed(s) - 0.01) x.by = m.seat; ev.push({ k: "dessine", s: m.seat, t: at }); if (at === s.exit && x.by !== null) { found = true; a.given += s.r.found; } }
    }
    if (found) return { state: s, events: [...ev, { k: "issue", t: s.exit }], outcome: end(s, true) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, false) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return { round: s.round, rounds: s.rounds, side: s.side, start: s.start, exit: drawn(s, s.exit) ? s.exit : null, ink: inkNeed(s), edge: edge(s), quiet: quiet(s), agents: clone(s.agents), cells: s.cells.map((x, c) => ({ ...lieu(s.topics[x.topic]!), ways: x.by === null ? null : [...x.ways], by: x.by, ink: x.ink, draught: x.by === null || (s.variant === "brume" && x.arrow === null && c !== s.start) ? null : draught(s, c), arrow: x.arrow })) };
  },
};
function end(s: CarteState, won: boolean) {
  return bilan({ reason: won ? "issue-trouvee" : "bougie-eteinte", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.round <= s.rounds - 2) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.cells.some((x, c) => x.by !== null && draught(s, c) === 2) && s.agents[i]!.right > 0 });
}
