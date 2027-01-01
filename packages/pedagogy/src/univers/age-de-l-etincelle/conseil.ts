/**
 * Le Conseil scientifique (débat). Un projet n'est solide que si on l'a mis en doute.
 *
 * Première manche : chaque atelier compose son projet, un besoin et un moyen. Puis viennent les
 * débats : on argumente sur un des cinq piliers de son projet, on soulève un doute sur celui d'un
 * autre, ou l'on répond aux doutes. Un pilier en doute compte moitié ; un doute auquel on répond
 * juste rend le pilier plus fort qu'avant. À la fin, chacun vote, jamais pour soi, et le conseil
 * retient le projet le plus solide.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, place, r2, type Place } from "./commun";

export const ConseilRules = z.object({
  debates: z.int().min(4).max(14).default(9), shortDebates: z.int().min(3).max(9).default(6), pillar: z.number().min(2).max(10).default(5),
  argue: z.number().min(0.3).max(3).default(1.2), answered: z.number().min(0.3).max(4).default(1.8), critic: z.number().min(0).max(3).default(0.6), votes: z.number().min(0).max(20).default(6), bar: z.number().min(0).max(30).default(12), shortBar: z.number().min(0).max(30).default(8),
});
type R = z.infer<typeof ConseilRules>;
/** utile, faisable, sûr, juste, durable */
export const PILIERS = 5, BESOINS = 6, MOYENS = 6;
/** Ce qu'un besoin, puis un moyen, apportent d'emblée. */
const BY_NEED = [0, 3, 2, 0, 3, 1] as const, BY_WAY = [1, 4, 0, 4, 2, 1] as const;
type Project = { need: number; way: number; pillars: number[]; doubt: boolean[]; members: number[]; votes: number };
export type ConseilState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; projects: Project[]; of: number[]; agents: { given: number; right: number; critic: number }[] };
export type ConseilChoice = { besoin: number; moyen: number } | { argument: number } | { objection: number; pilier: number } | { repondre: number } | { vote: number };
export type ConseilView = {
  round: number; rounds: number; phase: "projet" | "debat" | "vote"; pillarMax: number; bar: number; pillars: Place[]; mine: number | null;
  projects: { need: number; way: number; pillars: number[]; doubt: boolean[]; members: number[]; votes: number; solid: number }[];
};
const phase = (s: ConseilState): ConseilView["phase"] => (s.round === 1 ? "projet" : s.round === s.rounds ? "vote" : "debat");
const solid = (s: ConseilState, p: Project) => { const v = p.pillars.map((x, i) => (p.doubt[i] ? x / 2 : x)); return r2(sum(v) + (s.variant === "jury-exigeant" ? Math.min(...v) * 3 : Math.min(...v))); };
const bar = (s: ConseilState) => (s.rounds - 2 <= s.r.shortDebates && s.r.shortDebates < s.r.debates ? s.r.shortBar : s.r.bar);
const final = (s: ConseilState, p: Project) => { const all = sum(s.projects.map((x) => x.votes)); return solid(s, p) + (all ? (s.r.votes * p.votes) / all : 0); };

export const conseil: Engine<ConseilState, ConseilChoice, ConseilView, R> = {
  rules: ConseilRules, variants: ["classique", "jury-exigeant"], seats: { min: 1, max: 40, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, k = Math.max(1, Math.min(6, n)), of = o.seats.map((_, i) => i % k);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: 2 + (o.short ? o.rules.shortDebates : o.rules.debates), topics: drawTopics(o.topics, PILIERS, r), of, projects: Array.from({ length: k }, (_, i) => ({ need: (i * 5 + r.int(0, 5)) % 6, way: r.int(0, 5), pillars: [0, 0, 0, 0, 0], doubt: [false, false, false, false, false], members: of.flatMap((x, m) => (x === i ? [m] : [])), votes: 0 })), agents: o.seats.map(() => ({ given: 0, right: 0, critic: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => phase(s) !== "vote" || s.projects.some((_, k) => k !== s.of[i]),
  check(s, i, raw) {
    const me = s.of[i]!, p = s.projects[me]!;
    if (phase(s) === "projet") return { besoin: asIndex(field(raw, "besoin"), BESOINS), moyen: asIndex(field(raw, "moyen"), MOYENS) };
    if (phase(s) === "vote") { const vote = asIndex(field(raw, "vote"), s.projects.length); if (vote === me) throw new RuleError("vote-pour-soi"); return { vote }; }
    if (field(raw, "argument") !== undefined) { const k = asIndex(field(raw, "argument"), PILIERS); if (p.doubt[k]) throw new RuleError("pilier-en-doute"); return { argument: k }; }
    if (field(raw, "repondre") !== undefined) { const k = asIndex(field(raw, "repondre"), PILIERS); if (!p.doubt[k]) throw new RuleError("aucun-doute"); return { repondre: k }; }
    const objection = asIndex(field(raw, "objection"), s.projects.length), pilier = asIndex(field(raw, "pilier"), PILIERS), q = s.projects[objection]!;
    if (objection === me || q.doubt[pilier] || q.pillars[pilier]! < 0.5) throw new RuleError("doute-impossible");
    return { objection, pilier };
  },
  demand(s, _i, c) {
    if ("besoin" in c || "vote" in c) return null;
    return "argument" in c ? { topic: s.topics[c.argument]!.id, difficulty: s.base } : "repondre" in c ? { topic: s.topics[c.repondre]!.id, difficulty: levelOf(s.base + 1) } : { topic: s.topics[c.pilier]!.id, difficulty: s.base };
  },
  bot(s, i, r) {
    const me = s.of[i]!, p = s.projects[me]!, others = s.projects.map((_, k) => k).filter((k) => k !== me);
    if (phase(s) === "projet") return { besoin: r.int(0, 5), moyen: r.int(0, 5) };
    if (phase(s) === "vote") return { vote: [...others].sort((a, b) => solid(s, s.projects[b]!) - solid(s, s.projects[a]!) + (r.next() - 0.5) * 2)[0]! };
    const doubts = [0, 1, 2, 3, 4].filter((k) => p.doubt[k]); if (doubts.length && r.next() < 0.75) return { repondre: r.pick(doubts) };
    const hits = others.flatMap((k) => [0, 1, 2, 3, 4].filter((x) => !s.projects[k]!.doubt[x] && s.projects[k]!.pillars[x]! >= 1.5).map((x) => ({ objection: k, pilier: x }))); if (hits.length && r.next() < 0.28) return r.pick(hits);
    const free = [0, 1, 2, 3, 4].filter((k) => !p.doubt[k] && p.pillars[k]! < s.r.pillar); if (!free.length) return doubts.length ? { repondre: doubts[0]! } : { argument: 0 };
    return { argument: r.next() < 0.6 ? [...free].sort((a, b) => p.pillars[a]! - p.pillars[b]!)[0]! : r.pick(free) };
  },
  /** On se met d'accord dans son atelier ; ce que préparent les autres ne se sait qu'après. */
  shares: (s, a, b) => s.of[a] === s.of[b],
  /** Ceux qui défendent le même projet. */
  camp: (s, i) => s.of[i]!,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], put = (p: Project, k: number, n: number) => { p.pillars[k] = Math.min(s.r.pillar, r2(p.pillars[k]! + n / p.members.length)); };
    if (phase(prev) === "projet") {
      s.projects.forEach((p, k) => {
        // l'idée la plus partagée de l'atelier ; à égalité, la première proposée
        const said = p.members.flatMap((m) => { const c = moves.find((x) => x.seat === m)?.choice; return c && "besoin" in c ? [c] : []; }), votes = (c: { besoin: number; moyen: number }) => said.filter((x) => x.besoin === c.besoin && x.moyen === c.moyen).length, best = [...said].sort((a, b) => votes(b) - votes(a))[0];
        if (best) { p.need = best.besoin; p.way = best.moyen; } p.pillars[BY_NEED[p.need]!]! += 1; p.pillars[BY_WAY[p.way]!]! += 1; ev.push({ k: "projet", o: k, t: p.need, n: p.way });
      });
    } else if (phase(prev) === "vote") { for (const m of moves) if (m.choice && "vote" in m.choice) { s.projects[m.choice.vote]!.votes++; ev.push({ k: "vote", s: m.seat, o: m.choice.vote }); } return { state: s, events: [...ev, { k: "retenu", o: winner(s) }], outcome: end(s) }; }
    else {
      for (const m of moves) {
        const c = m.choice, a = s.agents[m.seat]!, p = s.projects[s.of[m.seat]!]!; if (!c || "vote" in c || "besoin" in c || "objection" in c) continue; const ok = hit(m); if (ok) a.right++;
        if (!ok) ev.push({ k: "bafouille", s: m.seat });
        else if ("argument" in c) { put(p, c.argument, s.r.argue * m.strength); a.given += 3; ev.push({ k: "argument", s: m.seat, t: c.argument }); }
        else { if (p.doubt[c.repondre]) { p.doubt[c.repondre] = false; put(p, c.repondre, s.r.answered * m.strength * p.members.length); } a.given += 4; ev.push({ k: "reponse", s: m.seat, t: c.repondre }); }
      }
      // les doutes viennent après : un seul par projet et par manche, le plus partagé, sinon une grande classe noierait tout le monde
      const raised = new Map<number, Map<number, number[]>>();
      for (const m of moves) {
        const c = m.choice; if (!c || !("objection" in c)) continue; if (!hit(m)) { ev.push({ k: "doute-rate", s: m.seat }); continue; }
        const a = s.agents[m.seat]!, p = s.projects[s.of[m.seat]!]!, on = raised.get(c.objection) ?? new Map<number, number[]>(); a.right++; a.critic++; a.given += 3; on.set(c.pilier, [...(on.get(c.pilier) ?? []), m.seat]); raised.set(c.objection, on);
        // bien critiquer affine aussi son propre regard : le pilier le plus faible y gagne
        put(p, p.pillars.reduce((b, x, k) => (x < p.pillars[b]! ? k : b), 0), s.r.critic);
      }
      for (const [k, on] of raised) { const [pillar, who] = [...on].sort((x, y) => y[1].length - x[1].length || x[0] - y[0])[0]!; s.projects[k]!.doubt[pillar] = true; ev.push({ k: "doute", s: who[0]!, o: k, t: pillar }); }
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    return { round: s.round, rounds: s.rounds, phase: phase(s), pillarMax: s.r.pillar, bar: bar(s), pillars: s.topics.map(place), mine: seat === null ? null : s.of[seat]!, projects: s.projects.map((p) => ({ need: p.need, way: p.way, pillars: [...p.pillars], doubt: [...p.doubt], members: [...p.members], votes: p.votes, solid: solid(s, p) })) };
  },
};
const winner = (s: ConseilState) => s.projects.reduce((b, p, k) => (final(s, p) > final(s, s.projects[b]!) + 0.001 ? k : b), 0);
function end(s: ConseilState) {
  const best = winner(s), top = final(s, s.projects[best]!), good = solid(s, s.projects[best]!) >= bar(s);
  return bilan({ reason: good ? "projet-retenu" : "projets-fragiles", scores: s.agents.map((a, i) => a.given + final(s, s.projects[s.of[i]!]!) * 3), won: (i) => good && final(s, s.projects[s.of[i]!]!) >= top - 0.001, more: (i) => Number(s.agents[i]!.critic >= 1) + Number(s.agents[i]!.right >= (s.rounds - 2) * 0.7), close: (i) => s.agents[i]!.right > 0 && final(s, s.projects[s.of[i]!]!) >= top * 0.8 });
}
