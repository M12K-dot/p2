/**
 * La Révolution scientifique (construction, chacun son savoir). Choisir une branche de l'arbre des découvertes.
 *
 * Trois branches de quatre découvertes, chacune ouverte par la précédente. Les machines accélèrent
 * les recherches, le vivant donne plus de valeur à chaque découverte, les signes
 * rapprochent ce que les autres ont déjà trouvé. Le premier à trouver a son nom dans l'arbre ;
 * dès lors le savoir circule et la découverte demande moins de travail à tous. Trois
 * découvertes dans deux branches ouvrent la grande synthèse, au sommet.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, flag, place, r2, type Place } from "./commun";

export const RevolutionRules = z.object({
  rounds: z.int().min(6).max(18).default(12), shortRounds: z.int().min(5).max(12).default(8),
  effort: z.number().min(0.4).max(2.5).default(1), speed: z.number().min(0).max(1).default(0.2), bloom: z.int().min(0).max(5).default(1), spread: z.number().min(0).max(2).default(0.7), first: z.int().min(0).max(15).default(3), synthesis: z.int().min(5).max(60).default(20), teach: z.int().min(0).max(10).default(2),
});
type R = z.infer<typeof RevolutionRules>;
export const BRANCHES = ["machines", "vivant", "signes"] as const;
/** Travail et valeur de chaque étage. */
const NEED = [1, 1.6, 2.4, 3.2] as const, WORTH = [3, 5, 8, 12] as const, TOP = 12;
type Mind = { known: boolean[]; done: number[]; points: number; right: number };
export type RevolutionState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; first: (number | null)[]; minds: Mind[] };
export type RevolutionChoice = { vers: number } | { enseigner: true };
export type RevolutionView = {
  round: number; rounds: number; /** Douze découvertes par branche puis par étage, et la synthèse au bout. `topic` vide : encore voilé. */ nodes: (Place & { need: number; worth: number; first: number | null })[];
  mine: { known: boolean[]; done: number[]; open: number[]; speed: number; spread: number } | null; minds: { count: number[]; synthesis: boolean; points: number }[];
};
const branch = (m: Mind, b: number) => [0, 1, 2, 3].filter((t) => m.known[b * 4 + t]).length;
const open = (m: Mind): number[] => [...[0, 1, 2].flatMap((b) => { const t = branch(m, b); return t < 4 ? [b * 4 + t] : []; }), ...(!m.known[TOP] && [0, 1, 2].filter((b) => branch(m, b) >= 3).length >= 2 ? [TOP] : [])];
const need = (s: RevolutionState, m: Mind | null, i: number) => { const base = (i === TOP ? 4 : NEED[i % 4]!) * s.r.effort; return r2(Math.max(0.6 * s.r.effort, base - (s.first[i] === null || (m && m.known[i]) ? 0 : s.r.spread * (1 + (m ? branch(m, 2) * 0.35 : 0))))); };
const worth = (s: RevolutionState, m: Mind | null, i: number) => (i === TOP ? s.r.synthesis : WORTH[i % 4]!) + (m ? branch(m, 1) * s.r.bloom : 0);

export const revolution: Engine<RevolutionState, RevolutionChoice, RevolutionView, R> = {
  rules: RevolutionRules, variants: ["classique", "arbre-voile"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) { const r = new Rng(o.seed); return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, 13, r), first: Array.from({ length: 13 }, () => null), minds: o.seats.map(() => ({ known: Array.from({ length: 13 }, () => false), done: Array.from({ length: 13 }, () => 0), points: 0, right: 0 })) }; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.minds[i]!.known.includes(false),
  check(s, i, raw) {
    if (flag(raw, "enseigner")) { if (!s.minds[i]!.known.some(Boolean)) throw new RuleError("rien-a-enseigner"); return { enseigner: true }; }
    const vers = asIndex(field(raw, "vers"), 13); if (!open(s.minds[i]!).includes(vers)) throw new RuleError("branche-fermee");
    return { vers };
  },
  demand: (s, _i, c) => ("enseigner" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.topics[c.vers]!.id, difficulty: levelOf(s.base + (c.vers === TOP || c.vers % 4 === 3 ? 1 : 0)) }),
  bot(s, i, r) {
    const m = s.minds[i]!, list = open(m); if (list.includes(TOP)) return { vers: TOP };
    if (m.known.some(Boolean) && r.next() < 0.08) return { enseigner: true };
    // un guerrier finit d'abord ce qu'il a commencé, puis suit sa branche préférée
    const w = list.map((x) => 0.4 + m.done[x]! * 2 + (Math.floor(x / 4) === (i + s.first.length) % 3 ? 1.2 : 0) + (s.first[x] === null ? 0 : 0.5)); let x = r.next() * sum(w);
    for (let k = 0; k < list.length; k++) if ((x -= w[k]!) < 0) return { vers: list[k]! };
    return { vers: list[0]! };
  },
  /** Chacun joue pour soi : les autres n'attendent pas ta réponse. */
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], found = new Map<number, number[]>();
    for (const m of moves) {
      const c = m.choice, a = s.minds[m.seat]!; if (!c) continue; const ok = hit(m); if (ok) a.right++;
      if ("enseigner" in c) { if (ok) { a.points += s.r.teach; ev.push({ k: "enseigne", s: m.seat }); } else ev.push({ k: "enseigne-rate", s: m.seat }); continue; }
      if (!ok) { ev.push({ k: "impasse", s: m.seat, t: c.vers }); continue; }
      const push = m.strength * (1 + s.r.speed * branch(prev.minds[m.seat]!, 0)), value = worth(s, prev.minds[m.seat]!, c.vers);
      a.done[c.vers] = r2(a.done[c.vers]! + push);
      if (a.done[c.vers]! >= need(prev, prev.minds[m.seat]!, c.vers) - 0.01) { a.known[c.vers] = true; a.points += value; found.set(c.vers, [...(found.get(c.vers) ?? []), m.seat]); ev.push({ k: "decouvre", s: m.seat, t: c.vers, n: value }); }
      else ev.push({ k: "avance", s: m.seat, t: c.vers });
    }
    // une leçon donnée : tous ceux qui cherchent avancent un peu là où ils cherchaient
    const lessons = moves.filter((m) => m.choice && "enseigner" in m.choice && hit(m)).length;
    if (lessons) for (const m of moves) if (m.choice && "vers" in m.choice && hit(m)) { const a = s.minds[m.seat]!; if (!a.known[m.choice.vers]) a.done[m.choice.vers] = r2(a.done[m.choice.vers]! + Math.min(0.5, 0.25 * lessons)); }
    // trouvé la même manche par plusieurs : la découverte porte le nom de celui qui a le moins de points
    for (const [i, who] of found) if (s.first[i] === null) { const f = [...who].sort((a, b) => s.minds[a]!.points - s.minds[b]!.points || a - b)[0]!; s.first[i] = f; s.minds[f]!.points += s.r.first; ev.push({ k: "premier", s: f, t: i, n: s.r.first }); }
    if (s.round >= s.rounds || s.minds.every((m) => !m.known.includes(false))) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const m = seat === null ? null : s.minds[seat]!, seen = (i: number) => s.variant !== "arbre-voile" || s.first[i] !== null || !m || m.known[i] || open(m).includes(i);
    return {
      round: s.round, rounds: s.rounds, nodes: s.topics.map((t, i) => ({ ...(seen(i) ? place(t) : { topic: "", subject: "" }), need: need(s, m, i), worth: worth(s, m, i), first: s.first[i]! })),
      mine: m && { known: [...m.known], done: [...m.done], open: open(m), speed: branch(m, 0), spread: branch(m, 2) }, minds: s.minds.map((x) => ({ count: [0, 1, 2].map((b) => branch(x, b)), synthesis: x.known[TOP]!, points: x.points })),
    };
  },
};
function end(s: RevolutionState) {
  const pts = s.minds.map((m) => m.points), best = Math.max(...pts), got = s.minds.some((m) => m.known[TOP]);
  return bilan({ reason: best === 0 ? "arbre-nu" : got ? "synthese" : "arbre-grandi", scores: pts, won: (i) => best > 0 && pts[i] === best, more: (i) => Number(s.minds[i]!.known[TOP]) + Number(s.first.filter((x) => x === i).length >= 3), close: (i) => pts[i]! >= best * 0.75 && pts[i]! > 0 });
}
