/**
 * La Course aux preuves (enquête, exploration). Deux agences, une ville, et des preuves partout.
 *
 * À chaque manche on MARCHE vers un lieu voisin, ou on reste, et on fouille : une bonne réponse
 * rapporte une preuve à l'agence. On peut aussi poser des SCELLÉS : à la manche suivante, l'autre
 * agence ne peut rien prendre ici. Cinq sortes de preuves ; une série complète vaut une prime.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { PROOFS, ROADS, SPOTS, leads, relaxed } from "./affaire";

export const CourseRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(12).default(7), proof: z.int().min(1).max(10).default(2), set: z.int().min(0).max(30).default(6), seals: z.int().min(0).max(5).default(2), fresh: z.int().min(0).max(6).default(2),
});
type R = z.infer<typeof CourseRules>;
export type CourseState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; stock: number[][]; at: number[]; team: number[]; held: [number[], number[]]; seals: number[]; shut: { spot: number; team: number }[]; points: number[]; right: number[]; bots: boolean[]; over: boolean };
export type CourseChoice = { go: number } | { seal: true };
export type CourseView = {
  round: number; rounds: number; mine: 0 | 1 | null; dark: boolean; at: number | null; exits: number[]; seals: number;
  spots: { /** Preuves visibles ; null : trop sombre pour le dire. */ stock: number[] | null; topic: string; subject: string; shut: number | null }[]; agents: { at: number; points: number }[]; sides: { held: number[]; score: number }[];
};
export const near = (at: number): number[] => ROADS.flatMap(([a, b]) => (a === at ? [b] : b === at ? [a] : [])).sort((a, b) => a - b);
const scoreOf = (r: R, held: readonly number[]) => sum(held) * r.proof + Math.min(...held) * r.set;
const shutTo = (s: CourseState, spot: number, team: number) => s.shut.some((x) => x.spot === spot && x.team !== team);

export const course: Engine<CourseState, CourseChoice, CourseView, R> = {
  rules: CourseRules, variants: ["classique", "nuit"], seats: { min: 2, max: 24, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, start = r.shuffle(SPOTS.map((_, i) => i)), stock = SPOTS.map(() => [] as number[]);
    for (let k = 0; k < Math.max(12, n * 2); k++) { const free = stock.map((x, i) => ({ i, n: x.length })).sort((a, b) => a.n - b.n); stock[r.pick(free.filter((x) => x.n === free[0]!.n)).i]!.push(k % PROOFS); }
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, SPOTS.length, r), stock, at: o.seats.map((_, i) => start[i % start.length]!), team: o.seats.map((x) => x.team), held: [Array(PROOFS).fill(0) as number[], Array(PROOFS).fill(0) as number[]], seals: o.seats.map(() => o.rules.seals), shut: [], points: o.seats.map(() => 0), right: o.seats.map(() => 0), bots: o.seats.map((x) => x.bot), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (field(raw, "seal") === true) { if (s.seals[i]! <= 0) throw new RuleError("sans-scelles"); return { seal: true }; }
    const go = asIndex(field(raw, "go"), SPOTS.length);
    if (go !== s.at[i] && !near(s.at[i]!).includes(go)) throw new RuleError("trop-loin");
    return { go };
  },
  demand: (s, i, c) => ("go" in c ? { topic: s.topics[c.go]!.id, difficulty: s.base } : { topic: s.topics[s.at[i]!]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.at[i]!, t = s.team[i]!, held = s.held[t as 0 | 1], worth = (k: number) => (shutTo(s, k, t) ? 0 : Math.max(0, ...s.stock[k]!.map((x) => 2 - Math.min(1.6, held[x]! * 0.5))) + s.stock[k]!.length * 0.3 - s.at.filter((a, j) => j !== i && a === k).length * 0.35);
    if (s.seals[i]! > 0 && s.stock[me]!.length >= 2 && r.next() < 0.18) return { seal: true };
    const ways = [me, ...near(me)].map((k) => ({ k, v: worth(k) + 0.35 * Math.max(...near(k).map(worth)) + r.next() * (relaxed(s.bots, s.team, i) ? 7 : 0.5) })).sort((a, b) => b.v - a.v);
    return { go: ways[0]!.k };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], took = new Set<number>(); s.shut = [];
    // une réponse ratée ne fait rien partir : on ne bouge pas, on ne fouille pas
    for (const m of moves) if (m.choice && "go" in m.choice && hit(m)) { if (s.at[m.seat] !== m.choice.go) ev.push({ k: "marche", s: m.seat, t: m.choice.go }); s.at[m.seat] = m.choice.go; }
    // au même endroit, la réponse la plus nette fouille d'abord ; à égalité, le hasard
    for (const m of r.shuffle(moves).sort((a, b) => b.strength - a.strength)) {
      const c = m.choice, t = s.team[m.seat]! as 0 | 1, spot = s.at[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push("seal" in c ? { k: "scelles-rates", s: m.seat, to: [m.seat] } : { k: "fouille-vaine", s: m.seat, t: spot }); continue; }
      s.right[m.seat]!++;
      if ("seal" in c) { s.seals[m.seat]!--; if (!s.shut.some((x) => x.spot === spot && x.team === t)) s.shut.push({ spot, team: t }); ev.push({ k: "scelles", s: m.seat, t: spot }); continue; }
      if (shutTo(prev, spot, t)) { ev.push({ k: "sous-scelles", s: m.seat, t: spot, to: [m.seat] }); continue; }
      if (!s.stock[spot]!.length) { ev.push({ k: "deja-vide", s: m.seat, t: spot }); if (prev.stock[spot]!.length) took.add(m.seat); continue; }
      // on prend d'abord ce qui manque à l'agence ; un élève accompagné de guerriers ramasse jusqu'à deux preuves
      const held = s.held[t], crew = s.team.flatMap((x, k) => (x === t ? [k] : []));
      for (let k = leads(s.bots, crew, m.seat) ? 2 : 1; k > 0 && s.stock[spot]!.length; k--) {
        const best = [...s.stock[spot]!.keys()].sort((a, b) => held[s.stock[spot]![a]!]! - held[s.stock[spot]![b]!]!)[0]!, kind = s.stock[spot]!.splice(best, 1)[0]!, sets = Math.min(...held);
        held[kind]!++; s.points[m.seat]! += s.r.proof; ev.push({ k: "preuve", s: m.seat, t: spot, n: kind });
        if (Math.min(...held) > sets) { s.points[m.seat]! += s.r.set; ev.push({ k: "serie", s: m.seat, t }); }
      }
    }
    if (s.round >= s.rounds) { s.over = true; return { state: s, events: ev, outcome: end(s) }; }
    // de nouvelles preuves apparaissent là où il n'y en a plus
    for (let k = 0; k < Math.round((s.r.fresh * s.team.length) / 6 + 0.49); k++) { const bare = s.stock.map((x, i) => ({ i, n: x.length })).filter((x) => x.n < 3 && !s.at.includes(x.i)); if (!bare.length) break; const low = Math.min(...bare.map((x) => x.n)), to = r.pick(bare.filter((x) => x.n === low)).i; s.stock[to]!.push(r.int(0, PROOFS - 1)); if (s.variant !== "nuit") ev.push({ k: "nouvelle-preuve", t: to }); }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  view(s, seat) {
    const t = seat === null ? null : (s.team[seat]! as 0 | 1), dark = s.variant === "nuit", crew = s.at.filter((_, i) => s.team[i] === t), lit = (k: number) => !dark || s.over || crew.some((a) => a === k || near(a).includes(k));
    return {
      round: s.round, rounds: s.rounds, mine: t, dark, at: seat === null ? null : s.at[seat]!, exits: seat === null ? [] : near(s.at[seat]!), seals: seat === null ? 0 : s.seals[seat]!, spots: SPOTS.map((_, k) => ({ stock: lit(k) ? [...s.stock[k]!] : null, topic: s.topics[k]!.label, subject: s.topics[k]!.subject, shut: s.shut.find((x) => x.spot === k)?.team ?? null })),
      agents: s.at.map((at, i) => ({ at, points: s.points[i]! })), sides: s.held.map((h) => ({ held: [...h], score: scoreOf(s.r, h) })),
    };
  },
};
function end(s: CourseState): Outcome {
  const [a, b] = s.held.map((h) => scoreOf(s.r, h)) as [number, number], kinds = (t: 0 | 1) => s.held[t].filter(Boolean).length, lead = a - b || kinds(0) - kinds(1), win = lead === 0 ? null : lead > 0 ? 0 : 1, ranks = ranked(s.points);
  return { won: win !== null, reason: win === null ? "egalite" : `course-${win}`, results: s.points.map((p, i) => { const won = s.team[i] === win, rate = s.right[i]! / s.round; return { seat: i, won, rank: ranks[i]!, score: p, stars: (won ? clamp(1 + Number(rate >= 0.6) + Number(rate >= 0.85), 1, 3) : win === null ? 1 : 0) as 0 | 1 | 2 | 3 }; }) };
}
