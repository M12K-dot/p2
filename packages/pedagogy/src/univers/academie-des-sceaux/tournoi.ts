/**
 * Tournoi des Écoles (ligue, deux camps). D'abord des épreuves de groupe, puis des duels.
 *
 * Une épreuve de groupe compte à sa façon : la masse additionne, la chaîne ne retient que la plus
 * longue suite de réussites, la justesse compte double ce qui est réussi sans indice. On y donne de l'élan (question
 * dure, deux points) ou de l'appui (question facile, un point). L'école qui l'emporte donne un cœur
 * de plus à ses champions. En duel, les deux posent leur sceau en même temps ; un sceau posé à la
 * manche d'avant est encore chaud, et l'autre le sait. Les tailles d'école ne comptent pas.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { N, TRIALS, beats, stars, type Trial } from "./souffle";

export const TournoiRules = z.object({
  trials: z.int().min(1).max(5).default(3), shortTrials: z.int().min(1).max(3).default(2), duels: z.int().min(2).max(8).default(5), shortDuels: z.int().min(2).max(5).default(3),
  hearts: z.int().min(3).max(12).default(6), bonus: z.int().min(0).max(4).default(1), /** Poids d'une école faite seulement de guerriers : en face, l'élève attend sa propre réussite pour que les siens agissent. */ arena: z.number().min(0.3).max(1.2).default(0.68), /** Épreuve de justesse : ce que vaut une réussite sans indice. */ clean: z.number().min(1).max(4).default(2),
});
type R = z.infer<typeof TournoiRules>;
type Duel = { a: number; b: number; ha: number; hb: number; /** Sceaux posés à la dernière manche. */ sa: number | null; sb: number | null };
export type TournoiState = { r: R; variant: string; base: Difficulty; round: number; trials: { kind: Trial; topic: Topic; won: number | null; marks: [number, number] | null }[]; duelRounds: number; seals: Topic[]; duels: Duel[]; heat: (number | null)[]; team: number[]; weight: [number, number]; laurels: [number, number]; points: number[]; right: number[] };
export type TournoiChoice = { act: "elan" | "appui" } | { seal: number };
export type TournoiView = {
  round: number; rounds: number; phase: "groupe" | "duel"; trials: { kind: Trial; topic: string; subject: string; won: number | null; marks: [number, number] | null }[]; now: number; seals: { topic: string; subject: string }[];
  duels: Duel[]; hearts: number; /** Sceau encore chaud de chaque champion. */ heat: (number | null)[]; mine: number | null; laurels: [number, number]; duelsWon: [number, number]; points: number[];
};
const phase = (s: TournoiState) => (s.round <= s.trials.length ? "groupe" : "duel");
const lead = (d: Duel): 0 | 1 | null => (d.ha === d.hb ? null : d.ha > d.hb ? 0 : 1);
const duelsWon = (s: TournoiState): [number, number] => [s.duels.filter((d) => lead(d) === 0).length, s.duels.filter((d) => lead(d) === 1).length];

export const tournoi: Engine<TournoiState, TournoiChoice, TournoiView, R> = {
  rules: TournoiRules, variants: ["classique", "duels"], seats: { min: 1, max: 80, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), count = o.variant === "duels" ? 1 : o.short ? o.rules.shortTrials : o.rules.trials, kinds = r.shuffle(TRIALS), topics = drawTopics(o.topics, count, r), team = o.seats.map((x) => x.team);
    const sides = [0, 1].map((t) => r.shuffle(team.flatMap((x, i) => (x === t ? [i] : [])))) as [number[], number[]], weight = sides.map((l) => (l.length && l.every((i) => o.seats[i]!.bot) && o.seats.some((x) => !x.bot) ? o.rules.arena : 1)) as [number, number], vie = (t: 0 | 1) => Math.max(1, Math.round(o.rules.hearts * weight[t])), many = Math.max(sides[0].length, sides[1].length), ok = sides[0].length && sides[1].length;
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, trials: topics.map((topic, i) => ({ kind: kinds[i % kinds.length]!, topic, won: null, marks: null })), duelRounds: (o.short ? o.rules.shortDuels : o.rules.duels) + (o.variant === "duels" ? 1 : 0), seals: drawTopics(o.topics, N, r),
      // le camp le moins nombreux tient plusieurs duels à la fois : personne ne regarde sans jouer
      duels: ok ? Array.from({ length: many }, (_, i) => ({ a: sides[0][i % sides[0].length]!, b: sides[1][i % sides[1].length]!, ha: vie(0), hb: vie(1), sa: null, sb: null })) : [],
      heat: o.seats.map(() => null), team, weight, laurels: [0, 0], points: o.seats.map(() => 0), right: o.seats.map(() => 0),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.trials.length + s.duelRounds }),
  active: () => true,
  check(s, i, raw) {
    if (phase(s) === "groupe") { const act = field(raw, "act"); if (act !== "elan" && act !== "appui") throw new RuleError("invalide"); return { act }; }
    const seal = asIndex(field(raw, "seal"), N);
    if (s.heat[i] === seal) throw new RuleError("sceau-chaud");
    return { seal };
  },
  demand: (s, _i, c) => ("act" in c ? { topic: s.trials[s.round - 1]!.topic.id, difficulty: levelOf(s.base + (c.act === "elan" ? 1 : -1)) } : { topic: s.seals[c.seal]!.id, difficulty: s.base }),
  bot(s, i, r) {
    if (phase(s) === "groupe") return { act: r.next() < (s.trials[s.round - 1]!.kind === "masse" ? 0.6 : 0.35) ? "elan" : "appui" };
    const d = s.duels.find((x) => x.a === i || x.b === i), foe = d ? (d.a === i ? d.b : d.a) : i, free = [0, 1, 2, 3, 4].filter((x) => x !== s.heat[i]);
    // vise ce que l'autre peut encore poser
    const good = free.filter((x) => s.heat[foe] !== (x + 1) % N);
    return { seal: r.pick(good.length && r.next() < 0.7 ? good : free) };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], rounds = s.trials.length + s.duelRounds;
    if (phase(s) === "groupe") {
      const t = s.trials[s.round - 1]!;
      const marks = [0, 1].map((side) => {
        const seats = s.team.flatMap((x, i) => (x === side ? [i] : [])), ms = seats.map((i) => moves.find((m) => m.seat === i)), worth = (m: (typeof ms)[number]) => (m?.choice && "act" in m.choice && hit(m) ? (m.choice.act === "elan" ? 2 : 1) * m.strength : 0);
        let total = sum(ms.map(worth));
        if (t.kind === "chaine") { let run = 0; total = 0; for (const m of ms) { const w = worth(m); run = w ? run + w : 0; total = Math.max(total, run); } }
        if (t.kind === "justesse") total = sum(ms.map((m) => worth(m) * (m && m.score >= 1 && m.strength >= m.score ? s.r.clean : 1)));
        return Math.round((total / Math.max(1, seats.length)) * s.weight[side]! * 100) / 10;
      }) as [number, number];
      for (const m of moves) if (m.choice && "act" in m.choice) { if (hit(m)) { s.right[m.seat]!++; s.points[m.seat]! += Math.round(6 * m.strength * (m.choice.act === "elan" ? 2 : 1)); } ev.push({ k: hit(m) ? m.choice.act : "faux-pas", s: m.seat, t: s.team[m.seat]! }); }
      t.marks = marks;
      const gap = marks[0] - marks[1];
      if (Math.abs(gap) < 1e-9) ev.push({ k: "epreuve-nulle", x: t.kind });
      else { const w = gap > 0 ? 0 : 1; t.won = w; s.laurels[w]++; for (const d of s.duels) if (w === 0) d.ha += s.r.bonus; else d.hb += s.r.bonus; ev.push({ k: "epreuve", t: w, x: t.kind, n: marks[w] }); }
      s.round++;
      if (s.round > s.trials.length) ev.push({ k: "duels" });
      return { state: s, events: ev, outcome: null };
    }
    const by = new Map(moves.map((m) => [m.seat, m])), posed = (i: number) => { const m = by.get(i); return m?.choice && "seal" in m.choice ? { seal: m.choice.seal, ok: hit(m), strength: m.strength } : null; };
    for (const m of moves) if (m.choice && "seal" in m.choice) { if (hit(m)) s.right[m.seat]!++; else ev.push({ k: "faux-pas", s: m.seat, t: s.team[m.seat]! }); }
    for (const d of s.duels) {
      const a = posed(d.a), b = posed(d.b); d.sa = a?.seal ?? null; d.sb = b?.seal ?? null;
      // un sceau raté ne protège pas : l'autre frappe comme en terrain libre
      const blow = (x: typeof a, y: typeof a) => (!x?.ok ? 0 : Math.max(1, Math.round((y?.ok ? (beats(x.seal, y.seal) ? 3 : beats(y.seal, x.seal) ? 1 : 2) : 2) * x.strength)));
      const da = blow(a, b), db = blow(b, a);
      d.hb = Math.max(0, d.hb - da); d.ha = Math.max(0, d.ha - db); s.points[d.a]! += 5 * da; s.points[d.b]! += 5 * db;
      if (da) ev.push({ k: da === 3 ? "touche-forte" : "touche", s: d.a, o: d.b, n: da, t: a!.seal }); if (db) ev.push({ k: db === 3 ? "touche-forte" : "touche", s: d.b, o: d.a, n: db, t: b!.seal });
      if (!da && !db) ev.push({ k: "duel-vide", s: d.a, o: d.b });
    }
    s.heat = s.heat.map((_, i) => posed(i)?.seal ?? null);
    const over = s.round >= rounds || !s.duels.length || s.duels.every((d) => d.ha === 0 || d.hb === 0);
    if (!over) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    const k = seat === null ? -1 : s.duels.findIndex((d) => d.a === seat || d.b === seat);
    return { round: s.round, rounds: s.trials.length + s.duelRounds, phase: phase(s), trials: s.trials.map((t) => ({ kind: t.kind, topic: t.topic.label, subject: t.topic.subject, won: t.won, marks: t.marks })), now: Math.min(s.round, s.trials.length) - 1, seals: s.seals.map((t) => ({ topic: t.label, subject: t.subject })), duels: clone(s.duels), hearts: s.r.hearts + s.r.bonus * s.trials.length, heat: [...s.heat], mine: k < 0 ? null : k, laurels: [...s.laurels], duelsWon: duelsWon(s), points: [...s.points] };
  },
};

function end(s: TournoiState): Outcome {
  const [a, b] = duelsWon(s), hearts = [sum(s.duels.map((d) => d.ha)), sum(s.duels.map((d) => d.hb))] as const, by = (x: number, y: number) => (Math.abs(x - y) < 1e-9 ? null : x > y ? 0 : 1);
  // les duels pèsent autant que toutes les épreuves réunies, plus une
  const part = (x: number) => (x / Math.max(1, s.duels.length)) * (s.trials.length + 1), team = by(s.laurels[0] + part(a), s.laurels[1] + part(b)) ?? by(hearts[0], hearts[1]) ?? by(s.laurels[0], s.laurels[1]);
  const ranks = ranked(s.points), all = s.trials.length + s.duelRounds, some = s.points.some((p) => p > 0);
  return { won: team !== null && some, reason: team === null || !some ? "egalite" : "coupe", results: s.points.map((p, i) => { const won = some && team !== null && s.team[i] === team, k = s.duels.find((d) => d.a === i || d.b === i), mine = k ? lead(k) === s.team[i] : false; return { seat: i, won, rank: ranks[i]!, score: p, stars: team === null || !some ? (p > 0 ? 1 : 0) : won ? stars(clamp(1 + Number(mine) + Number(s.right[i]! >= all * 0.7), 1, 3)) : 0 }; }) };
}
