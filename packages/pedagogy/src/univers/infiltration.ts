/**
 * Infiltration (exploration, seul ou à quatre). Entrer dans l'annexe la nuit, prendre le dossier,
 * ressortir.
 *
 * Le plan est tiré au sort. On avance d'une salle par bonne réponse ; une erreur fait du bruit et
 * monte l'alerte. Les gardiens font leur ronde à découvert : leur prochain pas est toujours
 * montré. Finir dans leur salle, ou dans celle qu'ils éclairent, coûte cher. Se cacher fait
 * redescendre l'alerte, un leurre immobilise un gardien. À plusieurs, l'alerte est commune.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "./moteur";

export const InfiltrationRules = z.object({
  alert: z.int().min(3).max(12).default(6), /** Marge d'alerte en plus par équipier. */ alertPerAgent: z.int().min(0).max(8).default(4), decoys: z.int().min(0).max(5).default(2), seen: z.int().min(1).max(4).default(2),
  /** Tours avant le jour, en plus du chemin le plus court. */
  slack: z.int().min(4).max(30).default(12), clue: z.int().default(10), safe: z.int().default(5), exit: z.int().default(50),
});
type R = z.infer<typeof InfiltrationRules>;
export const SIZES = { rdc: { w: 4, h: 3, guards: 1, clues: 2 }, etage: { w: 5, h: 4, guards: 2, clues: 3 }, toit: { w: 6, h: 5, guards: 3, clues: 4 } } as const;
type Size = keyof typeof SIZES;
export type Door = { a: number; b: number; locked: boolean };
type Guard = { path: number[]; i: number; /** Tours d'immobilité. */ out: number };
type Agent = { at: number; hidden: boolean; right: number; moves: number; points: number; gone: boolean };
export type InfiltrationState = {
  r: R; base: Difficulty; size: Size; w: number; h: number; round: number; rounds: number; doors: Door[]; topics: Topic[]; topicOf: number[]; start: number; file: number; carrier: number | null; clues: { at: number; by: number | null }[];
  guards: Guard[]; alert: number; alertMax: number; decoys: number; agents: Agent[]; visited: number[];
};
export type InfiltrationChoice = { to: number } | { hide: true } | { decoy: number };
export type InfiltrationView = {
  round: number; rounds: number; w: number; h: number; doors: Door[]; rooms: { topic: string; subject: string }[]; start: number; file: number | null; carrier: number | null; clues: { at: number; by: number | null }[];
  guards: { at: number; next: number; out: number }[]; alert: number; alertMax: number; decoys: number; visited: number[]; at: number | null; exits: number[];
  agents: { at: number; hidden: boolean; gone: boolean; points: number }[];
};
const near = (s: Pick<InfiltrationState, "doors">, a: number) => s.doors.flatMap((d) => (d.a === a ? [d.b] : d.b === a ? [d.a] : [])).sort((x, y) => x - y);
const doorOf = (s: Pick<InfiltrationState, "doors">, a: number, b: number) => s.doors.find((d) => (d.a === a && d.b === b) || (d.a === b && d.b === a));
export function route(s: Pick<InfiltrationState, "doors">, a: number, b: number): number[] {
  const from = new Map<number, number>([[a, -1]]), q = [a];
  for (const x of q) { if (x === b) break; for (const y of near(s, x)) if (!from.has(y)) { from.set(y, x); q.push(y); } }
  const out: number[] = []; for (let x = b; x !== a && x !== undefined; x = from.get(x)!) out.unshift(x);
  return out;
}
const at = (g: Guard) => g.path[g.i]!, ahead = (g: Guard) => (g.out > 0 ? at(g) : g.path[(g.i + 1) % g.path.length]!);

/** Un plan toujours traversable : un arbre couvrant, puis des portes en plus, dont certaines fermées à clé. */
function plan(size: Size, n: number, r: Rng) {
  const { w, h, guards, clues } = SIZES[size], cells = w * h, doors: Door[] = [], seen = new Set([0]), stack = [0];
  const sides = (c: number) => [c % w > 0 ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w].filter((x) => x >= 0 && x < cells);
  while (stack.length) { const c = stack.at(-1)!, next = r.shuffle(sides(c)).find((x) => !seen.has(x)); if (next === undefined) { stack.pop(); continue; } seen.add(next); doors.push({ a: c, b: next, locked: false }); stack.push(next); }
  const more = r.shuffle(Array.from({ length: cells }, (_, c) => sides(c).filter((x) => x > c).map((x) => [c, x] as const)).flat().filter(([a, b]) => !doorOf({ doors }, a, b)));
  for (const [a, b] of more.slice(0, Math.ceil(cells / 3))) doors.push({ a, b, locked: r.next() < 0.6 });
  const g = { doors }, start = (h - 1) * w + r.int(0, w - 1), far = Array.from({ length: cells }, (_, c) => c).sort((x, y) => route(g, start, y).length - route(g, start, x).length), file = far[r.int(0, 1)]!;
  const free = r.shuffle(Array.from({ length: cells }, (_, c) => c).filter((c) => c !== start && c !== file));
  // une ronde : aller et retour sur un chemin qui ne passe jamais par l'entrée
  const rounds: Guard[] = [];
  for (const from of free) {
    if (rounds.length >= guards) break;
    const goal = free.find((x) => { const p = route(g, from, x); return p.length >= 2 && p.length <= 4 && !p.includes(start); });
    if (goal === undefined || rounds.some((x) => x.path.includes(from))) continue;
    const go = [from, ...route(g, from, goal)];
    rounds.push({ path: [...go, ...go.slice(1, -1).reverse()], i: r.int(0, go.length - 1), out: 0 });
  }
  return { w, h, doors, start, file, guards: rounds, clues: free.slice(0, clues).map((c) => ({ at: c, by: null as number | null })), shortest: 2 * route(g, start, file).length, n };
}

export const infiltration: Engine<InfiltrationState, InfiltrationChoice, InfiltrationView, R> = {
  rules: InfiltrationRules, variants: ["rdc", "etage", "toit"], seats: { min: 1, max: 4, fill: 1 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), size = (o.variant in SIZES ? o.variant : "rdc") as Size, p = plan(size, o.seats.length, r), cells = p.w * p.h, topics = drawTopics(o.topics, Math.min(6, cells), r);
    return {
      r: o.rules, base: o.difficulty, size, w: p.w, h: p.h, round: 1, rounds: p.shortest + (o.short ? Math.ceil(o.rules.slack * 0.6) : o.rules.slack), doors: p.doors, topics, topicOf: Array.from({ length: cells }, () => r.int(0, topics.length - 1)),
      start: p.start, file: p.file, carrier: null, clues: p.clues, guards: p.guards, alert: 0, alertMax: o.rules.alert + o.rules.alertPerAgent * (o.seats.length - 1) + (size === "toit" ? 2 : size === "etage" ? 1 : 0), decoys: o.rules.decoys, visited: [p.start], agents: o.seats.map(() => ({ at: p.start, hidden: false, right: 0, moves: 0, points: 0, gone: false })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.agents[i]!.gone,
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (field(raw, "hide") === true) { if (s.alert === 0 && !s.guards.some((g) => ahead(g) === a.at || at(g) === a.at)) throw new RuleError("rien-a-fuir"); return { hide: true }; }
    if (field(raw, "decoy") !== undefined) { if (s.decoys <= 0) throw new RuleError("plus-de-leurre"); return { decoy: asIndex(field(raw, "decoy"), s.guards.length) }; }
    const to = asIndex(field(raw, "to"), s.w * s.h);
    if (!near(s, a.at).includes(to)) throw new RuleError("trop-loin");
    return { to };
  },
  demand(s, i, c) {
    if ("hide" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    if ("decoy" in c) return { topic: null, difficulty: s.base };
    return { topic: s.topics[s.topicOf[c.to]!]!.id, difficulty: levelOf(s.base + (doorOf(s, s.agents[i]!.at, c.to)!.locked ? 1 : 0)) };
  },
  bot(s, i, r) {
    const a = s.agents[i]!, hot = new Set(s.guards.flatMap((g) => [ahead(g)])), goal = s.carrier === i ? s.start : s.carrier === null ? s.file : s.clues.find((c) => c.by === null)?.at ?? s.start;
    const next = route(s, a.at, goal)[0];
    if ((next === undefined || hot.has(next)) && s.decoys > 0 && s.guards.length && r.next() < 0.4) return { decoy: Math.max(0, s.guards.findIndex((g) => ahead(g) === next)) };
    if (next === undefined || hot.has(next)) { const safe = near(s, a.at).filter((x) => !hot.has(x)); return hot.has(a.at) && safe.length ? { to: r.pick(safe) } : s.alert > 0 || hot.has(a.at) ? { hide: true } : { to: safe[0] ?? near(s, a.at)[0]! }; }
    return { to: next };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    const raise = (n: number) => { s.alert = clamp(s.alert + n, 0, s.alertMax); };
    s.agents.forEach((a) => { a.hidden = false; });
    // les leurres partent avant les pas des gardiens
    for (const m of moves) if (m.choice && "decoy" in m.choice) {
      if (hit(m) && s.decoys > 0) { s.decoys--; const g = s.guards[m.choice.decoy]!; g.out = 3; ev.push({ k: "leurre", s: m.seat, t: at(g) }); }
      else { raise(1); ev.push({ k: "bruit", s: m.seat, t: s.agents[m.seat]!.at }); }
    }
    for (const m of moves) {
      const a = s.agents[m.seat]!, c = m.choice;
      if (!c || "decoy" in c) { if (c && hit(m)) a.right++; continue; }
      if ("hide" in c) { if (hit(m)) { a.right++; a.hidden = true; raise(-1); ev.push({ k: "cache", s: m.seat }); } else ev.push({ k: "cache-rate", s: m.seat }); continue; }
      if (!hit(m)) { raise(1); ev.push({ k: "bruit", s: m.seat, t: a.at }); continue; }
      const d = doorOf(s, a.at, c.to)!;
      if (d.locked) { d.locked = false; ev.push({ k: "crochete", s: m.seat, t: c.to }); }
      a.at = c.to; a.right++; a.moves++; if (!s.visited.includes(a.at)) s.visited.push(a.at);
      ev.push({ k: "avance", s: m.seat, t: a.at });
      const clue = s.clues.find((x) => x.at === a.at && x.by === null); if (clue) { clue.by = m.seat; a.points += s.r.clue; ev.push({ k: "indice", s: m.seat, t: a.at }); }
      if (a.at === s.file && s.carrier === null) { s.carrier = m.seat; ev.push({ k: "dossier", s: m.seat, t: a.at }); }
    }
    const won = s.carrier !== null && s.agents[s.carrier]!.at === s.start;
    if (!won) {
      for (const g of s.guards) { if (g.out > 0) g.out--; else g.i = (g.i + 1) % g.path.length; }
      s.agents.forEach((a, i) => { if (a.hidden || a.at === s.start) return; const g = s.guards.findIndex((x) => x.out === 0 && at(x) === a.at); if (g >= 0) { raise(s.r.seen); ev.push({ k: "repere", s: i, t: a.at }); } });
    }
    if (s.alert > prev.alert) ev.push({ k: "alerte", n: s.alert });
    const lost = s.alert >= s.alertMax, late = s.round >= s.rounds;
    if (won || lost || late) return { state: s, events: [...ev, { k: won ? "sorti" : lost ? "lumieres" : "aube" }], outcome: end(s, won, lost) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    return {
      round: s.round, rounds: s.rounds, w: s.w, h: s.h, doors: s.doors.map((d) => ({ ...d })), rooms: s.topicOf.map((k) => ({ topic: s.topics[k]!.label, subject: s.topics[k]!.subject })), start: s.start, file: s.carrier === null ? s.file : null, carrier: s.carrier,
      clues: s.clues.map((c) => ({ ...c })), guards: s.guards.map((g) => ({ at: at(g), next: ahead(g), out: g.out })), alert: s.alert, alertMax: s.alertMax, decoys: s.decoys, visited: [...s.visited], at: me?.at ?? null, exits: me && !me.gone ? near(s, me.at) : [],
      agents: s.agents.map((a) => ({ at: a.at, hidden: a.hidden, gone: a.gone, points: a.points })),
    };
  },
};

function end(s: InfiltrationState, won: boolean, lost: boolean): Outcome {
  const all = s.clues.every((c) => c.by !== null), quiet = s.alert <= Math.floor(s.alertMax / 3), team = won ? s.r.exit + Math.round((s.r.alert * (s.alertMax - s.alert)) / s.alertMax) * s.r.safe : 0;
  const pts = s.agents.map((a) => a.points + team + a.right);
  return { won, reason: won ? "dossier-sorti" : lost ? "lumieres" : "aube", results: s.agents.map((_, i) => ({ seat: i, won, rank: 1, score: pts[i]!, stars: (won ? 1 + Number(quiet) + Number(all) : 0) as 0 | 1 | 2 | 3 })) };
}
