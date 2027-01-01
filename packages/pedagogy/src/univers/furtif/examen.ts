/**
 * Examen Impossible (combat, coopératif). Un sujet écrit pour que personne n'y arrive seul.
 *
 * La feuille a plus de parties que d'agents, chacune dans une matière, chacune de quatre cases.
 * On choisit sa partie. Qui réussit deux fois de suite dans la même partie s'y connaît : il remplit
 * deux cases à la fois. Deux agents sur la même partie n'avancent pas plus vite, mais le second
 * relit : une partie relue vaut plus. On peut souffler à un autre : sa réussite suivante compte
 * double. À la cloche, la copie est notée sur vingt, et une partie blanche élimine.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { done as doneOf, starsOf } from "./equipe";

export const ExamenRules = z.object({
  rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(3).max(8).default(6), cells: z.int().min(2).max(6).default(4),
  /** Parties en plus du nombre d'agents. */ extra: z.int().min(0).max(4).default(2), pass: z.int().min(8).max(18).default(12),
  cell: z.int().default(8), reread: z.int().default(8), whisper: z.int().default(5),
});
type R = z.infer<typeof ExamenRules>;
type Part = { topic: Topic; cells: number; read: boolean; by: number[] };
type Agent = { points: number; /** Partie de sa dernière réussite. */ knows: number | null; boost: boolean };
export type ExamenState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; /** Cases par partie : davantage dans une grande équipe, qui a déjà le plus de parties possible. */ cells: number; parts: Part[]; agents: Agent[]; swap: number };
export type ExamenChoice = { part: number } | { help: number };
export type ExamenView = {
  round: number; rounds: number; cells: number; pass: number; note: number; blank: number; /** Manche après laquelle le sujet change ; 0 : jamais. */ swap: number;
  parts: { topic: string; subject: string; cells: number; read: boolean; by: number[]; full: boolean }[]; agents: { points: number; knows: number | null; boost: boolean }[];
};
const MAX_PARTS = 8;
/** Seize points pour les cases, quatre pour la relecture. */
export const noteOf = (parts: readonly { cells: number; read: boolean }[], cells: number) => Math.round((16 * sum(parts.map((p) => p.cells))) / (parts.length * cells) + (4 * parts.filter((p) => p.read).length) / parts.length);
const open = (s: ExamenState, k: number) => s.parts[k]!.cells < s.cells || !s.parts[k]!.read;

export const examen: Engine<ExamenState, ExamenChoice, ExamenView, R> = {
  rules: ExamenRules, variants: ["sujet", "surprise"], seats: { min: 1, max: 12, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, rounds = o.short ? o.rules.shortRounds : o.rules.rounds, k = Math.max(3, Math.min(MAX_PARTS, n + o.rules.extra - (o.short ? 1 : 0)));
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, cells: o.rules.cells + Math.max(0, Math.ceil((n + o.rules.extra - MAX_PARTS) / 2)), parts: drawTopics(o.topics, k, r).map((topic) => ({ topic, cells: 0, read: false, by: [] })), agents: o.seats.map(() => ({ points: 0, knows: null, boost: false })), swap: o.variant === "surprise" ? Math.floor(rounds / 2) : 0 };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (field(raw, "help") !== undefined) { const help = asIndex(field(raw, "help"), s.agents.length); if (help === i) throw new RuleError("soi-meme"); if (s.agents[help]!.boost) throw new RuleError("deja-souffle"); return { help }; }
    const part = asIndex(field(raw, "part"), s.parts.length);
    if (!open(s, part)) throw new RuleError("partie-finie");
    return { part };
  },
  demand: (s, _i, c) => ("help" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.parts[c.part]!.topic.id, difficulty: levelOf(s.base + (s.parts[c.part]!.cells >= s.cells - 1 ? 1 : 0)) }),
  bot(s, i, r) {
    const n = s.agents.length, a = s.agents[i]!, todo = s.parts.map((_, k) => k).filter((k) => open(s, k)), raw = todo.filter((k) => s.parts[k]!.cells < s.cells);
    if (a.knows !== null && raw.includes(a.knows)) return { part: a.knows };
    if (raw.length) { const busy = new Set(s.agents.flatMap((x, j) => (j !== i && x.knows !== null ? [x.knows] : []))), free = raw.filter((k) => !busy.has(k)), list = (free.length ? free : raw).sort((x, y) => s.parts[x]!.cells - s.parts[y]!.cells); return { part: list[i % Math.min(list.length, 3)]! }; }
    if (todo.length) return { part: r.pick(todo) };
    return { help: (i + 1) % n };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], done = doneOf(moves);
    for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat });
    const had = s.agents.map((a) => a.boost);
    for (const m of done) if ("help" in m.choice) { s.agents[m.choice.help]!.boost = true; s.agents[m.seat]!.points += s.r.whisper; ev.push({ k: "souffle", s: m.seat, o: m.choice.help }); }
    s.parts.forEach((p, k) => {
      // le premier est celui qui connaît le mieux la partie ; les autres relisent
      const rank = (m: { seat: number; strength: number }) => (s.agents[m.seat]!.knows === k ? 2 : 0) + (had[m.seat] ? 1 : 0) + m.strength, here = done.filter((m) => "part" in m.choice && m.choice.part === k).sort((a, b) => rank(b) - rank(a) || a.seat - b.seat);
      here.forEach((m, j) => {
        const a = s.agents[m.seat]!, sure = a.knows === k; const twice = had[m.seat]!;
        if (twice) a.boost = false;
        if (!p.by.includes(m.seat)) p.by.push(m.seat);
        if (j === 0 && p.cells < s.cells) { const n = Math.min(s.cells - p.cells, (sure ? 2 : 1) * (twice ? 2 : 1)); p.cells += n; a.points += n * s.r.cell; ev.push({ k: "cases", s: m.seat, t: k, n }); if (p.cells === s.cells) ev.push({ k: "partie", t: k }); }
        else if (!p.read) { p.read = true; a.points += s.r.reread; ev.push({ k: "relit", s: m.seat, t: k }); }
        else { a.points += 2; ev.push({ k: "relit", s: m.seat, t: k }); }
        a.knows = k;
      });
    });
    const all = s.parts.every((p) => p.cells === s.cells && p.read);
    if (all || s.round >= s.rounds) return { state: s, events: [...ev, { k: "cloche", n: noteOf(s.parts, s.cells) }], outcome: end(s) };
    if (s.swap === s.round) {
      // variante « surprise » : deux parties pas finies échangent leur matière, et personne ne s'y connaît plus
      const pool = r.shuffle(s.parts.map((_, k) => k).filter((k) => s.parts[k]!.cells < s.cells)).slice(0, 2);
      if (pool.length === 2) { const [a, b] = pool as [number, number], t = s.parts[a]!.topic; s.parts[a]!.topic = s.parts[b]!.topic; s.parts[b]!.topic = t; for (const x of s.agents) if (x.knows === a || x.knows === b) x.knows = null; ev.push({ k: "change", t: a, n: b }); }
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({
    round: s.round, rounds: s.rounds, cells: s.cells, pass: s.r.pass, note: noteOf(s.parts, s.cells), blank: s.parts.filter((p) => !p.cells).length, swap: s.swap,
    parts: s.parts.map((p, k) => ({ topic: p.topic.label, subject: p.topic.subject, cells: p.cells, read: p.read, by: [...p.by], full: !open(s, k) })), agents: s.agents.map((a) => ({ ...a })),
  }),
};
function end(s: ExamenState): Outcome {
  const note = noteOf(s.parts, s.cells), blank = s.parts.some((p) => !p.cells), won = note >= s.r.pass && !blank, ranks = ranked(s.agents.map((a) => a.points)), mean = sum(s.agents.map((a) => a.points)) / s.agents.length;
  return { won, reason: won ? "examen-reussi" : blank ? "examen-blanc" : "examen-rate", results: s.agents.map((a, i) => ({ seat: i, won, rank: ranks[i]!, score: a.points, stars: starsOf(won, note >= 16, a.points >= mean * 0.9) })) };
}
