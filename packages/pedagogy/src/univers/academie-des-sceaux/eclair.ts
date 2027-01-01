/**
 * Éclair Noir (combat, chacun pour soi). Trois réussites parfaites de suite chargent l'orage :
 * la frappe d'après vaut dix fois plus.
 *
 * Parfaite veut dire juste et sans indice. Une erreur interrompt la suite, mais ne décharge personne. Une charge se voit :
 * un rival peut tenter de la détourner. Celui qui est chargé choisit donc : lâcher tout de suite, ou
 * tenir une manche de plus, et ruiner la série de ceux qui comptaient le couper.
 */
import { z } from "zod";
import type { Difficulty } from "../../rng";
import { Rng } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { BLOWS, alone } from "./souffle";

export const EclairRules = z.object({ rounds: z.int().min(6).max(20).default(12), shortRounds: z.int().min(5).max(12).default(8), streak: z.int().min(2).max(6).default(3), times: z.int().min(5).max(20).default(10), cut: z.number().min(0.1).max(1).default(0.5), foiled: z.int().min(0).max(20).default(4) });
type R = z.infer<typeof EclairRules>;
type Agent = { points: number; streak: number; best: number; bolts: number };
export type EclairState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; agents: Agent[] };
export type EclairChoice = { act: "frapper"; force: 1 | 2 | 3 } | { act: "tenir" } | { act: "couper"; on: number };
export type EclairView = { round: number; rounds: number; need: number; times: number; blows: { topic: string; subject: string; force: number }[]; agents: { points: number; streak: number; charged: boolean; bolts: number }[] };
const charged = (s: EclairState, i: number) => s.agents[i]!.streak >= s.r.streak;

export const eclair: Engine<EclairState, EclairChoice, EclairView, R> = {
  rules: EclairRules, variants: ["orage", "tempete"], seats: { min: 2, max: 40, fill: 4 }, teams: 0,
  setup(o) { const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, topics: drawTopics(o.topics, rounds * 3, r), agents: o.seats.map(() => ({ points: 0, streak: 0, best: 0, bolts: 0 })) }; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  camp: () => null,
  active: () => true,
  check(s, i, raw) {
    const act = field(raw, "act");
    if (act === "frapper") { const force = field(raw, "force"); if (force !== 1 && force !== 2 && force !== 3) throw new RuleError("invalide"); return { act, force }; }
    if (act === "tenir") { if (!charged(s, i)) throw new RuleError("pas-de-charge"); return { act }; }
    if (act === "couper") { const on = asIndex(field(raw, "on"), s.agents.length); if (on === i) throw new RuleError("soi-meme"); if (!charged(s, on)) throw new RuleError("rien-a-couper"); return { act, on }; }
    throw new RuleError("invalide");
  },
  demand: (s, _i, c) => (c.act === "frapper" ? { topic: s.topics[(s.round - 1) * 3 + c.force - 1]!.id, difficulty: levelOf(c.force + (s.base - 1) * 0.5) } : { topic: null, difficulty: c.act === "tenir" ? levelOf(s.base - 1) : s.base }),
  bot(s, i, r) {
    const last = s.round >= s.rounds, on = s.agents.map((_, k) => k).filter((k) => k !== i && charged(s, k));
    if (charged(s, i)) return !last && r.next() < 0.3 ? { act: "tenir" } : { act: "frapper", force: r.next() < 0.5 ? 2 : r.next() < 0.5 ? 3 : 1 };
    if (on.length && r.next() < (s.agents[i]!.streak ? 0.18 : 0.45)) return { act: "couper", on: r.pick(on) };
    return { act: "frapper", force: s.agents[i]!.streak === s.r.streak - 1 ? 1 : r.next() < 0.45 ? 1 : r.next() < 0.7 ? 2 : 3 };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], cuts = new Map<number, number[]>();
    for (const m of moves) if (m.choice?.act === "couper" && hit(m)) cuts.set(m.choice.on, [...(cuts.get(m.choice.on) ?? []), m.seat]);
    const held = new Set(moves.flatMap((m) => (m.choice?.act === "tenir" && hit(m) ? [m.seat] : [])));
    for (const m of moves) {
      const c = m.choice; if (!c) continue;
      const a = s.agents[m.seat]!, ok = hit(m), clean = ok && m.strength >= m.score && m.score >= 1, was = charged(prev, m.seat);
      if (c.act === "couper") { if (!ok) { if (!was) a.streak = 0; ev.push({ k: "coupe-ratee", s: m.seat, o: c.on }); } else if (held.has(c.on)) { a.streak = 0; s.agents[c.on]!.points += s.r.foiled; ev.push({ k: "feinte", s: c.on, o: m.seat, n: s.r.foiled }); } else if (clean) a.streak = Math.min(s.r.streak, a.streak + 1); continue; }
      // une charge ne part pas sur une erreur : elle attend, et peut encore être coupée
      if (!ok) { ev.push({ k: was ? "charge-gardee" : a.streak ? "serie-rompue" : "rate", s: m.seat }); if (!was) a.streak = 0; continue; }
      if (c.act === "tenir") { ev.push({ k: "tient", s: m.seat }); continue; }
      const base = BLOWS[c.force - 1]!;
      if (!was) { const d = Math.max(1, Math.round(base * m.strength)); a.points += d; if (clean) a.streak++; else if (a.streak) a.streak = Math.max(0, a.streak - 1); a.best = Math.max(a.best, a.streak); ev.push({ k: "frappe", s: m.seat, n: d }); if (charged(s, m.seat)) ev.push({ k: "charge", s: m.seat }); continue; }
      const total = Math.round(base * s.r.times * m.strength), by = cuts.get(m.seat) ?? [], part = by.length ? Math.round(total * (s.variant === "tempete" ? 1 : s.r.cut)) : 0;
      a.points += total - part; a.bolts++; a.streak = s.variant === "tempete" ? 1 : 0; ev.push({ k: "eclair", s: m.seat, n: total });
      for (const x of by) { const d = Math.round(part / by.length); s.agents[x]!.points += d; ev.push({ k: "detourne", s: x, o: m.seat, n: d }); }
    }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: alone(s.agents.map((a) => a.points), "orage-passe", (i) => Number(s.agents[i]!.bolts > 0) + Number(s.agents[i]!.bolts > 1)) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({ round: s.round, rounds: s.rounds, need: s.r.streak, times: s.r.times, blows: BLOWS.map((force, k) => { const t = s.topics[(s.round - 1) * 3 + k]!; return { topic: t.label, subject: t.subject, force }; }), agents: s.agents.map((a, i) => ({ points: a.points, streak: a.streak, charged: charged(s, i), bolts: a.bolts })) }),
};
