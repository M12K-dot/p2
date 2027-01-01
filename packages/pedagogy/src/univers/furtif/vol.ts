/**
 * Vol des Notes (économie, chacun pour soi). Des casiers, des notes dedans, et des mains agiles.
 *
 * Chaque agent garde des notes, chacune dans une matière, chacune avec sa valeur. Pour en prendre
 * une, on répond à sa question : réussir l'emporte, rater ne coûte rien. On peut aussi cadenasser
 * une des siennes en secret pour deux manches, ou en écrire une nouvelle. Deux garde-fous : on ne
 * vole pas deux fois de suite la même personne, et on ne vole jamais le casier le plus pauvre.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { starsOf } from "./equipe";

export const VolRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(10).default(6), notes: z.int().min(2).max(5).default(3), lock: z.int().min(1).max(4).default(2), slots: z.int().min(4).max(9).default(6),
  /** Valeur d'une note facile, moyenne, difficile. */ low: z.int().default(5), mid: z.int().default(10), high: z.int().default(20), fresh: z.int().default(8), guard: z.int().default(2),
});
type R = z.infer<typeof VolRules>;
type Note = { id: number; topic: number; value: number; tier: 0 | 1 | 2; /** Dernière manche où le cadenas tient. */ until: number };
type Agent = { notes: Note[]; robbed: number | null; right: number; thefts: number };
export type VolState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; next: number; agents: Agent[]; offset: number };
export type VolChoice = { from: number; note: number } | { lock: number } | { write: number };
export type CasiersView = {
  round: number; rounds: number; slots: number;
  /** Casiers à portée cette manche : dans une grande classe, le rang tourne. */ rivals: number[]; poorest: number[]; topics: { topic: string; subject: string }[];
  agents: { total: number | null; thefts: number; notes: { id: number; topic: number; value: number | null; tier: number; /** Visible seulement de son propriétaire. */ locked: boolean }[] }[];
  last: number | null;
};
const REACH = 8;
const wealth = (a: Agent) => sum(a.notes.map((n) => n.value));
/** Les plus pauvres, intouchables ; personne si tout le monde est à égalité. */
const poorest = (s: VolState): number[] => { const w = s.agents.map(wealth), low = Math.min(...w); return low === Math.max(...w) ? [] : w.flatMap((x, i) => (x === low ? [i] : [])); };
/** Les casiers à portée : tous, ou huit voisins qui changent à chaque manche. */
function reach(s: VolState, i: number): number[] {
  const n = s.agents.length; if (n - 1 <= REACH) return s.agents.map((_, k) => k).filter((k) => k !== i);
  return Array.from({ length: REACH }, (_, k) => (i + 1 + ((s.offset + (s.round - 1) * REACH + k) % (n - 1))) % n).sort((a, b) => a - b);
}
const may = (s: VolState, i: number, from: number) => from !== i && reach(s, i).includes(from) && s.agents[i]!.robbed !== from && !poorest(s).includes(from) && s.agents[from]!.notes.length > 0;

export const vol: Engine<VolState, VolChoice, CasiersView, R> = {
  rules: VolRules, variants: ["casiers", "carnets"], seats: { min: 3, max: 30, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), topics = drawTopics(o.topics, 6, r), val = [o.rules.low, o.rules.mid, o.rules.high]; let next = 1;
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics, offset: r.int(0, 20),
      // tout le monde part avec la même fortune : une note de chaque valeur, puis des moyennes
      agents: o.seats.map(() => { const from = r.shuffle(topics.map((_, k) => k)); return { notes: Array.from({ length: o.rules.notes }, (_, k) => { const tier = ([0, 1, 2, 1, 1] as const)[k]!; return { id: next++, topic: from[k % from.length]!, value: val[tier]!, tier, until: 0 }; }), robbed: null, right: 0, thefts: 0 }; }), next,
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  camp: () => null,
  check(s, i, raw) {
    const me = s.agents[i]!;
    if (field(raw, "lock") !== undefined) { const lock = field(raw, "lock"), n = me.notes.find((x) => x.id === lock); if (!n) throw new RuleError("invalide"); if (n.until >= s.round) throw new RuleError("deja-cadenas"); return { lock: n.id }; }
    if (field(raw, "write") !== undefined) { const write = asIndex(field(raw, "write"), s.topics.length); if (me.notes.length >= s.r.slots) throw new RuleError("casier-plein"); return { write }; }
    const from = asIndex(field(raw, "from"), s.agents.length), n = s.agents[from]!.notes.find((x) => x.id === field(raw, "note"));
    if (from === i) throw new RuleError("soi-meme"); if (me.robbed === from) throw new RuleError("deja-vole"); if (poorest(s).includes(from)) throw new RuleError("plus-pauvre"); if (!reach(s, i).includes(from)) throw new RuleError("trop-loin"); if (!n) throw new RuleError("invalide");
    return { from, note: n.id };
  },
  demand(s, i, c) {
    if ("lock" in c) return { topic: s.topics[s.agents[i]!.notes.find((n) => n.id === c.lock)!.topic]!.id, difficulty: levelOf(s.base - 1) };
    if ("write" in c) return { topic: s.topics[c.write]!.id, difficulty: s.base };
    const n = s.agents[c.from]!.notes.find((x) => x.id === c.note)!;
    return { topic: s.topics[n.topic]!.id, difficulty: levelOf(s.base + n.tier - 1) };
  },
  bot(s, i, r) {
    const me = s.agents[i]!, prey = reach(s, i).filter((k) => may(s, i, k)).flatMap((k) => s.agents[k]!.notes.map((n) => ({ from: k, note: n.id, value: n.value }))).sort((a, b) => b.value - a.value), best = [...me.notes].filter((n) => n.until < s.round).sort((a, b) => b.value - a.value)[0], x = r.next();
    if (best && best.value >= s.r.high && x < 0.3) return { lock: best.id };
    if (me.notes.length < s.r.slots && (x > 0.85 || !prey.length)) return { write: r.int(0, s.topics.length - 1) };
    const p = prey.length ? r.pick(prey.slice(0, Math.max(3, Math.ceil(prey.length / 3)))) : null;
    return p ? { from: p.from, note: p.note } : { lock: best?.id ?? me.notes[0]!.id };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], good = moves.filter((m) => m.choice && hit(m));
    for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat });
    for (const a of s.agents) a.robbed = null;
    // les cadenas se ferment avant les vols ; personne d'autre ne les voit
    for (const m of good) if ("lock" in m.choice!) { const id = m.choice.lock, a = s.agents[m.seat]!, n = a.notes.find((x) => x.id === id)!; a.right++; n.until = s.round + s.r.lock - 1; ev.push({ k: "cadenas", s: m.seat, to: [m.seat] }); }
    const taken = new Map<number, typeof good>();
    for (const m of good) if ("from" in m.choice!) { s.agents[m.seat]!.right++; s.agents[m.seat]!.robbed = m.choice.from; taken.set(m.choice.note, [...(taken.get(m.choice.note) ?? []), m]); }
    const worth0 = prev.agents.map(wealth);
    for (const [id, list] of taken) {
      const from = (list[0]!.choice as { from: number }).from, a = s.agents[from]!, k = a.notes.findIndex((n) => n.id === id), n = a.notes[k]!;
      if (n.until >= s.round) { for (const m of list) ev.push({ k: "bloque", s: m.seat, o: from }); continue; }
      // plusieurs mains sur la même note : la meilleure réponse, puis le moins riche, puis le sort
      const top = Math.max(...list.map((m) => m.strength)), heads = list.filter((m) => m.strength === top), low = Math.min(...heads.map((m) => worth0[m.seat]!)), who = r.pick(heads.filter((m) => worth0[m.seat]! === low)), to = s.agents[who.seat]!;
      a.notes.splice(k, 1); n.until = 0; to.thefts++;
      // un casier plein laisse tomber sa plus petite note
      if (to.notes.length >= s.r.slots) { const least = to.notes.reduce((p, q) => (q.value < p.value ? q : p)); if (least.value < n.value) { to.notes = to.notes.filter((x) => x !== least); to.notes.push(n); } } else to.notes.push(n);
      ev.push({ k: "vole", s: who.seat, o: from, t: n.topic, n: n.value });
      for (const m of list) if (m !== who) ev.push({ k: "trop-tard", s: m.seat, o: from });
    }
    for (const m of good) if ("write" in m.choice!) { const a = s.agents[m.seat]!; a.right++; if (a.notes.length < s.r.slots) { a.notes.push({ id: s.next++, topic: m.choice.write, value: s.r.fresh, tier: 1, until: 0 }); ev.push({ k: "ecrit", s: m.seat, t: m.choice.write, n: s.r.fresh }); } }
    if (s.round >= s.rounds) return { state: s, events: [...ev, { k: "sonnerie" }], outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const dark = s.variant === "carnets" && s.round < s.rounds;
    return {
      round: s.round, rounds: s.rounds, slots: s.r.slots, rivals: seat === null ? s.agents.map((_, i) => i) : reach(s, seat), poorest: poorest(s), topics: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), last: seat === null ? null : s.agents[seat]!.robbed,
      agents: s.agents.map((a, i) => ({ total: dark && i !== seat ? null : wealth(a), thefts: a.thefts, notes: a.notes.map((n) => ({ id: n.id, topic: n.topic, tier: dark && i !== seat ? 1 : n.tier, value: dark && i !== seat ? null : n.value, locked: i === seat && n.until >= s.round })) })),
    };
  },
};
function end(s: VolState): Outcome {
  const w = s.agents.map(wealth), top = Math.max(...w), start = s.r.low + s.r.mid + s.r.high + s.r.mid * Math.max(0, s.r.notes - 3);
  return { won: true, reason: "casiers-ouverts", results: s.agents.map((a, i) => { const won = w[i] === top && a.right > 0; return { seat: i, won, rank: 1 + w.filter((x) => x > w[i]!).length, score: w[i]!, stars: won ? starsOf(true, w[i]! >= start * 1.5, a.right >= s.rounds * 0.7) : a.right > 0 && w[i]! > start ? 1 : 0 }; }) };
}
