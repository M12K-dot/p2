/**
 * La Porte interdite (énigme, coopératif). Cinq serrures, une par matière, et elles se tiennent.
 *
 * Chaque serrure a quatre crans ; toutes doivent pointer vers le haut en même temps. Tourner une
 * serrure d'un cran en entraîne une autre, dans le même sens ou à l'envers : la porte montre
 * laquelle. À plusieurs sur la même serrure, on pousse plus fort, mais on ne tourne jamais de
 * plus d'un cran par manche.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, lieu, rate, r2, type Agent, type Lieu } from "./commun";

export const PorteRules = z.object({
  locks: z.int().min(3).max(5).default(5), shortLocks: z.int().min(3).max(5).default(4), /** Crans dérangés au départ. */ mess: z.int().min(2).max(10).default(7), shortMess: z.int().min(2).max(8).default(5),
  /** Manches en plus de ce que demande le désordre. */ slack: z.number().min(0).max(10).default(0.9), push: z.number().min(0.2).max(3).default(0.75),
});
type R = z.infer<typeof PorteRules>;
export const CRANS = 4;
type Lock = { topic: Topic; at: number; link: number; way: 1 | -1; push: number };
export type PorteState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; locks: Lock[]; crew: number; agents: Agent[] };
export type PorteChoice = { tourner: number; sens: 1 | -1 };
export type PorteView = { round: number; rounds: number; need: number; locks: (Lieu & { at: number; link: number; way: 1 | -1; push: number })[]; agents: Agent[] };
const mod = (x: number) => ((x % CRANS) + CRANS) % CRANS, need = (s: PorteState) => Math.max(1, r2((s.r.push * s.crew) / 4));
type Bond = Pick<Lock, "link" | "way">;
const turn = (at: number[], bonds: readonly Bond[], i: number, d: number) => { const out = [...at], b = bonds[i]!; out[i] = mod(out[i]! + d); if (b.link !== i) out[b.link] = mod(out[b.link]! + d * b.way); return out; };

/** Le plus court chemin vers la porte ouverte : toutes les positions, à rebours depuis la fin. */
const maps = new Map<string, Int8Array>();
function distances(bonds: readonly Bond[]): Int8Array {
  const key = bonds.map((b) => `${b.link}${b.way}`).join("/"), known = maps.get(key); if (known) return known;
  const n = bonds.length, d = new Int8Array(CRANS ** n).fill(-1), code = (at: number[]) => at.reduce((a, x) => a * CRANS + x, 0), start = bonds.map(() => 0); d[code(start)] = 0;
  for (let edge = [start]; edge.length; ) { const next: number[][] = []; for (const at of edge) for (let i = 0; i < n; i++) for (const w of [1, -1]) { const to = turn(at, bonds, i, w), c = code(to); if (d[c] === -1) { d[c] = d[code(at)]! + 1; next.push(to); } } edge = next; }
  if (maps.size > 400) maps.clear(); maps.set(key, d); return d;
}
const reste = (s: Pick<PorteState, "locks">, at = s.locks.map((l) => l.at)) => distances(s.locks)[at.reduce((a, x) => a * CRANS + x, 0)]!;
/** Les tours qu'il reste à faire : leur ordre ne compte pas. */
export function solution(s: Pick<PorteState, "locks">): PorteChoice[] {
  let at = s.locks.map((l) => l.at); const out: PorteChoice[] = [];
  for (let left = reste(s, at); left > 0; left--) search: for (let i = 0; i < at.length; i++) for (const sens of [1, -1] as const) { const to = turn(at, s.locks, i, sens); if (reste(s, to) === left - 1) { out.push({ tourner: i, sens }); at = to; break search; } }
  return out;
}

export const porte: Engine<PorteState, PorteChoice, PorteView, R> = {
  rules: PorteRules, variants: ["anneau", "etoile", "croisee"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortLocks : o.rules.locks, topics = drawTopics(o.topics, n, r), mess = o.short ? o.rules.shortMess : o.rules.mess;
    const bond = (i: number): number => (o.variant === "anneau" ? (i + 1) % n : o.variant === "etoile" ? (i ? 0 : r.int(1, n - 1)) : r.pick(Array.from({ length: n }, (_, k) => k).filter((k) => k !== i)));
    let locks: Lock[] = [], far = 0;
    // le plus grand désordre qui ne dépasse pas celui des règles
    for (let k = 0; k < 40 && far < mess; k++) {
      const draw: Lock[] = topics.map((topic, i) => ({ topic, at: 0, link: bond(i), way: r.next() < 0.5 ? 1 : -1, push: 0 })); let at = draw.map(() => 0);
      for (let j = 0; j < mess * 3; j++) at = turn(at, draw, r.int(0, n - 1), r.next() < 0.5 ? 1 : -1);
      draw.forEach((l, i) => { l.at = at[i]!; }); const d = reste({ locks: draw }); if (d > far && d <= mess) { locks = draw; far = d; }
    }
    const crew = effectif(o.seats), hands = Math.max(1, crew / Math.max(1, (o.rules.push * crew) / 4));
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: Math.max(3, Math.ceil(far / Math.min(2, hands * 0.6) + o.rules.slack)), locks, crew, agents: agents(o.seats) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) { const tourner = asIndex(field(raw, "tourner"), s.locks.length), sens = field(raw, "sens"); if (sens !== 1 && sens !== -1) throw new RuleError("invalide"); return { tourner, sens }; },
  demand: (s, _i, c) => ({ topic: s.locks[c.tourner]!.topic.id, difficulty: s.base }),
  bot(s, i, r) {
    // les tours utiles, sans doublon : chacun prend le sien
    const todo = solution(s), first = [...new Map(todo.map((c) => [`${c.tourner}${c.sens}`, c])).values()]; if (!first.length || r.next() < 0.04) return { tourner: r.int(0, s.locks.length - 1), sens: r.next() < 0.5 ? 1 : -1 };
    const many = need(s) > 1 ? Math.max(1, Math.min(first.length, Math.round(s.crew / need(s)))) : first.length;
    return { ...first[(i + s.round) % many]! };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], n = need(s), net = s.locks.map(() => 0), hands = s.locks.map(() => 0);
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, c.tourner)); continue; }
      a.right++; a.given += 5; net[c.tourner] = r2(net[c.tourner]! + c.sens * m.strength); hands[c.tourner]!++; ev.push({ k: "pousse", s: m.seat, t: c.tourner, n: c.sens });
    }
    const start = s.locks.map((l) => l.at); let at = start;
    s.locks.forEach((l, i) => {
      if (!hands[i]) return;
      if (net[i] === 0) { ev.push({ k: "coince", t: i }); return; }
      l.push = Math.sign(l.push) === -Math.sign(net[i]!) ? net[i]! : r2(l.push + net[i]!);
      if (Math.abs(l.push) >= n - 0.01) { const d = Math.sign(l.push); l.push = 0; at = turn(at, s.locks, i, d); ev.push({ k: "tourne", t: i, n: d }); if (l.link !== i) ev.push({ k: "entraine", t: l.link, n: d * l.way, o: i }); }
    });
    s.locks.forEach((l, i) => { l.at = at[i]!; });
    const open = at.every((x) => x === 0); if (open || s.round >= s.rounds) return { state: s, events: open ? [...ev, { k: "grande-ouverte" }] : ev, outcome: end(s, open) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({ round: s.round, rounds: s.rounds, need: need(s), locks: s.locks.map((l) => ({ ...lieu(l.topic), at: l.at, link: l.link, way: l.way, push: l.push })), agents: clone(s.agents) }),
};
function end(s: PorteState, won: boolean) {
  return bilan({ reason: won ? "porte-ouverte" : "porte-muette", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.round <= s.rounds - 2) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => reste(s) <= 1 && s.agents[i]!.right > 0 });
}
