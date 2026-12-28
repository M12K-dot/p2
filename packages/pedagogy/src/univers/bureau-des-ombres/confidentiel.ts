/**
 * Les Informations confidentielles (enquête, tous ensemble). Personne n'a le dossier entier.
 *
 * Quatre questions : qui, où, quand, quoi. Pour chacune, des fiches disent ce qui est FAUX, et ces
 * fiches sont réparties entre les détectives. On DÉCLASSE ses fiches d'une question pour que tout le
 * monde les lise, ou on DEMANDE à quelqu'un tout ce qu'il sait sur une question : lui répond à vous seul. À la
 * fin, chacun écrit sa solution. L'équipe réussit si plus de la moitié a tout trouvé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { ROSTER, helpers } from "./affaire";

/** Réponses possibles par question ; une seule est vraie. */
const SIZE = 5;
export const ConfidentielRules = z.object({
  rounds: z.int().min(3).max(12).default(7), shortRounds: z.int().min(2).max(8).default(5),
  share: z.int().min(0).max(20).default(4), tip: z.int().min(0).max(20).default(3), part: z.int().min(0).max(40).default(8), solved: z.int().min(0).max(100).default(20),
});
type R = z.infer<typeof ConfidentielRules>;
/** `v` : place dans la liste de la question `d`. La fiche dit que ce n'est PAS cette réponse. */
export type Sheet = { d: number; v: number };
type Held = Sheet & { shared: boolean };
type Known = Sheet & { from: number };
export type ConfidentielState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; options: number[][]; truth: number[]; topics: Topic[]; hands: Held[][]; known: Known[][]; points: number[]; said: (number[] | null)[]; over: boolean };
export type ConfidentielChoice = { share: number } | { ask: number; d: number } | { solve: number[] };
export type ConfidentielView = {
  round: number; rounds: number; phase: "enquete" | "solution"; walls: boolean; /** Par question : les numéros des réponses possibles. */ options: number[][]; pistes: { topic: string; subject: string }[];
  mine: Held[]; /** Ce que les autres m'ont appris, et qui. */ known: Known[]; agents: { sheets: number; sealed: number; points: number; right: boolean | null }[]; said: number[] | null; truth: number[] | null;
};
const eq = (a: Sheet, b: Sheet) => a.d === b.d && a.v === b.v;
/** Ce que ce siège sait faux : ses fiches, et celles qu'il a lues. */
const facts = (s: ConfidentielState, i: number): Sheet[] => [...s.hands[i]!, ...s.known[i]!];
const open = (s: ConfidentielState, i: number, d: number) => Array.from({ length: SIZE }, (_, v) => v).filter((v) => !facts(s, i).some((f) => f.d === d && f.v === v));
const solving = (s: ConfidentielState) => s.round > s.rounds;
/** Qui lit une fiche déclassée : tout le monde, ou les deux voisins quand les bureaux sont cloisonnés. */
const readers = (s: ConfidentielState, i: number) => { const n = s.hands.length; return s.hands.map((_, k) => k).filter((k) => k !== i && (s.variant !== "cloisons" || k === (i + 1) % n || k === (i + n - 1) % n)); };

export const confidentiel: Engine<ConfidentielState, ConfidentielChoice, ConfidentielView, R> = {
  rules: ConfidentielRules, variants: ["classique", "cloisons"], seats: { min: 2, max: 12, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, dims = o.short ? 3 : 4, pick = (k: number) => r.shuffle(Array.from({ length: k }, (_, i) => i)).slice(0, SIZE).sort((a, b) => a - b);
    const options = [pick(ROSTER), pick(6), pick(6), pick(6)].slice(0, dims), truth = options.map(() => r.int(0, SIZE - 1)), all = r.shuffle(options.flatMap((_, d) => Array.from({ length: SIZE }, (_, v) => ({ d, v })).filter((f) => f.v !== truth[d])));
    // au moins trois fiches chacun : dans une grande équipe, une même fiche existe en deux exemplaires
    const want = Math.max(all.length, n * 3), hands: Held[][] = o.seats.map(() => []);
    for (let k = 0; k < want; k++) { const f = all[k % all.length]!, to = hands.map((h, i) => ({ i, n: h.length, has: h.some((x) => eq(x, f)) })).filter((x) => !x.has).sort((a, b) => a.n - b.n || (a.i + k) % n - (b.i + k) % n)[0]; if (to) hands[to.i]!.push({ ...f, shared: false }); }
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, // les guerriers attendent les élèves : moins il y a d'élèves, plus on laisse de manches
      rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) + Math.round(helpers(o.seats.map((x) => x.bot)) * (o.variant === "cloisons" ? 5 : 3)), options, truth, topics: drawTopics(o.topics, dims, r), hands: hands.map((h) => h.sort((a, b) => a.d - b.d || a.v - b.v)), known: o.seats.map(() => []), points: o.seats.map(() => 0), said: o.seats.map(() => null), over: false };
  },
  clock: (s) => ({ round: Math.min(s.round, s.rounds + 1), rounds: s.rounds + 1 }),
  active: () => true,
  check(s, i, raw) {
    if (solving(s)) { const x = field(raw, "solve"); if (!Array.isArray(x)) throw new RuleError("invalide"); return { solve: s.truth.map((_, d) => asIndex(x[d], SIZE)) }; }
    if (field(raw, "ask") !== undefined) { const ask = asIndex(field(raw, "ask"), s.hands.length); if (ask === i) throw new RuleError("soi-meme"); return { ask, d: asIndex(field(raw, "d"), s.truth.length) }; }
    const share = asIndex(field(raw, "share"), s.truth.length);
    if (!(s.variant === "cloisons" ? facts(s, i) : s.hands[i]!.filter((f) => !f.shared)).some((f) => f.d === share)) throw new RuleError("deja-declassee");
    return { share };
  },
  demand: (s, i, c) => ("solve" in c ? null : { topic: s.topics["ask" in c ? c.d : c.share]!.id, difficulty: "ask" in c ? levelOf(s.base + 1) : s.base }),
  bot(s, i, r) {
    if (solving(s)) return { solve: s.truth.map((_, d) => r.pick(open(s, i, d))) };
    const left = s.hands[i]!.map((f, k) => ({ f, k })).filter((x) => !x.f.shared && !s.hands.some((h, j) => j !== i && h.some((g) => g.shared && eq(g, x.f)))), dark = s.truth.map((_, d) => d).filter((d) => open(s, i, d).length > 1);
    // on partage d'abord ; vers la fin, on va chercher ce qui manque chez qui en sait le plus
    if (left.length && (!dark.length || r.next() < (s.variant !== "cloisons" ? 0.85 : s.round * 2 <= s.rounds ? 0.8 : 0.4))) return { share: r.pick(left).f.d };
    if (s.variant === "cloisons" && r.next() < 0.5) { const mine = [...new Set(facts(s, i).map((f) => f.d))].sort((a, b) => open(s, i, a).length - open(s, i, b).length); return { share: r.next() < 0.6 ? mine[0]! : r.pick(mine) }; }
    const d = dark.length ? r.pick(dark) : r.int(0, s.truth.length - 1), mates = r.shuffle(s.hands.map((_, k) => k).filter((k) => k !== i));
    return { ask: r.next() < 0.6 ? mates.sort((a, b) => s.known[b]!.length - s.known[a]!.length)[0]! : mates[0]!, d };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (solving(s)) {
      for (const m of moves) if (m.choice && "solve" in m.choice) { s.said[m.seat] = m.choice.solve; s.points[m.seat]! += m.choice.solve.filter((v, d) => v === s.truth[d]).length * s.r.part; }
      const good = s.said.map((x) => !!x && x.every((v, d) => v === s.truth[d])), win = good.filter(Boolean).length * 2 > good.length;
      if (win) for (const [i, g] of good.entries()) s.points[i]! += g ? s.r.solved : 0;
      s.over = true; ev.push({ k: "solutions", n: good.filter(Boolean).length, t: good.length });
      return { state: s, events: ev, outcome: end(s, good, win) };
    }
    const teach = (to: number, f: Sheet, from: number) => { if (facts(s, to).some((x) => eq(x, f))) return false; s.known[to]!.push({ d: f.d, v: f.v, from }); return true; };
    for (const m of moves) {
      const c = m.choice; if (!c || "solve" in c) continue;
      if (!hit(m)) { ev.push({ k: "share" in c ? "cachet" : "sans-reponse", s: m.seat, ...("ask" in c ? { o: c.ask } : {}), to: [m.seat] }); continue; }
      if ("share" in c) {
        const to = readers(s, m.seat); let news = 0;
        for (const x of s.hands[m.seat]!) if (x.d === c.share) x.shared = true;
        // bureaux cloisonnés : on passe aussi à ses voisins ce qu'on a appris, sinon rien ne ferait le tour
        for (const f of s.variant === "cloisons" ? facts(prev, m.seat).filter((x) => x.d === c.share) : prev.hands[m.seat]!.filter((x) => x.d === c.share && !x.shared)) { news += to.filter((k) => teach(k, f, m.seat)).length; ev.push({ k: "declasse", s: m.seat, t: f.d, n: f.v, ...(to.length < s.hands.length - 1 ? { to: [m.seat, ...to] } : {}) }); }
        s.points[m.seat]! += news ? s.r.share : 0; continue;
      }
      // il dit ce qu'il savait en arrivant : ses fiches, et ce qu'on lui a appris
      const news = facts(prev, c.ask).filter((x) => x.d === c.d && !facts(s, m.seat).some((k) => eq(k, x)));
      if (!news.length) { ev.push({ k: "rien-de-plus", s: m.seat, o: c.ask, t: c.d, to: [m.seat] }); continue; }
      s.points[m.seat]! += s.r.tip; for (const f of news) if (teach(m.seat, f, c.ask)) ev.push({ k: "confidence", s: m.seat, o: c.ask, t: f.d, n: f.v, to: [m.seat] });
    }
    if (++s.round > s.rounds) ev.push({ k: "heure-solution" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    return {
      round: Math.min(s.round, s.rounds + 1), rounds: s.rounds + 1, phase: solving(s) ? "solution" : "enquete", walls: s.variant === "cloisons", options: clone(s.options), pistes: s.topics.map((t) => ({ topic: t.label, subject: t.subject })),
      mine: seat === null ? [] : clone(s.hands[seat]!), known: seat === null ? [] : clone(s.known[seat]!), agents: s.hands.map((h, i) => ({ sheets: h.length, sealed: h.filter((f) => !f.shared).length, points: s.points[i]!, right: s.over ? !!s.said[i]?.every((v, d) => v === s.truth[d]) : null })), said: seat === null ? null : clone(s.said[seat]!), truth: s.over ? [...s.truth] : null,
    };
  },
};
function end(s: ConfidentielState, good: boolean[], win: boolean): Outcome {
  const ranks = ranked(s.points), all = good.every(Boolean);
  return { won: win, reason: win ? "dossier-recompose" : "dossier-eparpille", results: good.map((g, i) => ({ seat: i, won: win, rank: ranks[i]!, score: s.points[i]!, stars: (win ? 1 + Number(g) + Number(g && all) : 0) as 0 | 1 | 2 | 3 })) };
}
