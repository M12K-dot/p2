/**
 * Élève Traître (rôles cachés). La classe construit un planeur pour quitter le toit. L'un des
 * agents travaille contre elle.
 *
 * À chaque manche on choisit un atelier, au vu de tous. Une bonne réponse pose une pièce ; le
 * traître, s'il réussit, peut en abîmer une. On apprend seulement combien de pièces ont été posées
 * et abîmées dans chaque atelier : c'est en croisant qui était où qu'on le trouve. Surveiller un
 * atelier montre, à soi seul, quelqu'un qui y a vraiment posé une pièce. Deux votes. Démasqué, le
 * traître rejoint la classe et peut se racheter ; à tort, la dispute coûte des pièces.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { done as doneOf, starsOf } from "./equipe";

export const TraitreRules = z.object({
  /** Manches de travail avant chaque vote. */ work: z.int().min(2).max(6).default(3), shortWork: z.int().min(1).max(4).default(2),
  /** Pièces à poser, par agent et par manche de travail. Plus haut : plus dur pour la classe. */ goal: z.number().min(0.2).max(0.9).default(0.44),
  /** Pièces abîmées par un sabotage. */ harm: z.int().min(1).max(4).default(2), quarrel: z.number().min(0).max(1).default(0.34),
  piece: z.int().default(8), sabotage: z.int().default(12), watch: z.int().default(5), vote: z.int().default(15), team: z.int().default(20),
});
type R = z.infer<typeof TraitreRules>;
export const SHOPS = ["ailes", "moteur", "gouvernail"] as const;
export type Shop = (typeof SHOPS)[number];
type Agent = { points: number; traitor: boolean; caught: boolean; cleared: boolean; right: number; /** Réussites depuis qu'il est démasqué. */ since: number };
type Page = { round: number; shops: { who: number[]; placed: number; broken: number }[] };
type Ballot = { round: number; on: (number | null)[] };
type Act = { round: number; seat: number; at: number };
export type TraitreState = { r: R; bot: boolean[]; variant: string; base: Difficulty; round: number; work: number; topics: Topic[]; need: number; placed: number[]; broken: number[]; agents: Agent[]; pages: Page[]; /** Les votes, assemblée par assemblée, et les sabotages réussis : le bilan s'en sert. */ ballots: Ballot[]; acts: Act[]; over: boolean };
export type TraitreChoice = { at: number; sab?: true } | { watch: number } | { vote: number } | { blank: true };
export type TraitreView = {
  round: number; rounds: number; vote: boolean; need: number; total: number; shops: { topic: string; subject: string; pieces: number }[];
  /** Son propre rôle ; celui des autres reste caché jusqu'à la fin. */ traitor: boolean | null; agents: { caught: boolean; cleared: boolean; traitor: boolean | null }[];
  /** Le carnet : qui était où, ce qui a été posé et abîmé. */ pages: Page[]; points: number | null; mates: number[];
  ballots: Ballot[]; /** Qui a saboté quoi : vide jusqu'à la fin. */ acts: Act[];
};
const last = (s: { work: number }) => 2 * (s.work + 1);
const voting = (s: { work: number; round: number }) => s.round % (s.work + 1) === 0;
const total = (s: TraitreState) => Math.max(0, sum(s.placed) - sum(s.broken));
const topicAt = (s: TraitreState, shop: number) => s.topics[(shop + 3 * (s.round > s.work + 1 ? 1 : 0)) % s.topics.length]!;
const free = (a: Agent) => a.traitor && !a.caught;

export const traitre: Engine<TraitreState, TraitreChoice, TraitreView, R> = {
  rules: TraitreRules, variants: ["solitaire", "duo"], seats: { min: 4, max: 12, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, work = o.short ? o.rules.shortWork : o.rules.work, spies = new Set(r.shuffle(o.seats.map((_, i) => i)).slice(0, o.variant === "duo" && n >= 6 ? 2 : 1));
    return {
      r: o.rules, bot: o.seats.map((x) => x.bot), variant: o.variant, base: o.difficulty, round: 1, work, topics: drawTopics(o.topics, 6, r), need: Math.max(3, Math.round((n - spies.size) * 2 * work * o.rules.goal)),
      placed: [0, 0, 0], broken: [0, 0, 0], agents: o.seats.map((_, i) => ({ points: 0, traitor: spies.has(i), caught: false, cleared: false, right: 0, since: 0 })), pages: [], ballots: [], acts: [], over: false,
    };
  },
  clock: (s) => ({ round: s.round, rounds: last(s) }),
  active: () => true,
  // seul un traître élève forme un camp à part : un guerrier traître attend avec les autres, sinon son absence de geste le trahirait
  camp: (s, i) => (free(s.agents[i]!) && !s.bot[i] ? 1 : 0),
  check(s, i, raw) {
    if (voting(s)) {
      if (field(raw, "blank") === true) return { blank: true };
      const vote = asIndex(field(raw, "vote"), s.agents.length);
      if (vote === i) throw new RuleError("soi-meme"); if (s.agents[vote]!.caught || s.agents[vote]!.cleared) throw new RuleError("deja-juge");
      return { vote };
    }
    if (field(raw, "watch") !== undefined) return { watch: asIndex(field(raw, "watch"), 3) };
    const at = asIndex(field(raw, "at"), 3);
    if (field(raw, "sab") === true) { if (!free(s.agents[i]!)) throw new RuleError("invalide"); return { at, sab: true }; }
    return { at };
  },
  demand: (s, _i, c) => ("vote" in c || "blank" in c ? null : "watch" in c ? { topic: topicAt(s, c.watch).id, difficulty: levelOf(s.base - 1) } : { topic: topicAt(s, c.at).id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.agents[i]!;
    if (voting(s)) {
      // plus un agent était là quand des pièces ont cassé, et moins il y avait de monde, plus il est suspect
      const doubt = s.agents.map((a, k) => (k === i || a.caught || a.cleared ? -1 : r.next() * 0.35 + sum(s.pages.flatMap((p) => p.shops.map((x) => (x.who.includes(k) ? (x.broken > 0 ? 1 / x.who.length : x.placed === x.who.length ? -0.35 : 0) : 0))))));
      if (free(me)) s.agents.forEach((a, k) => { if (a.traitor && k !== i) doubt[k] = -0.9; });
      const top = Math.max(...doubt); return top <= -0.5 ? { blank: true } : { vote: doubt.indexOf(top) };
    }
    const at = r.int(0, 2);
    if (free(me)) return r.next() < 0.6 ? { at, sab: true } : { at };
    return r.next() < 0.1 ? { watch: at } : { at };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    if (voting(s)) {
      const votes = moves.flatMap((m) => (m.choice && "vote" in m.choice ? [{ by: m.seat, on: m.choice.vote }] : [])), count = s.agents.map((_, i) => votes.filter((v) => v.on === i).length), top = Math.max(0, ...count), heads = count.flatMap((c, i) => (c === top ? [i] : []));
      s.ballots.push({ round: s.round, on: s.agents.map((_, i) => votes.find((v) => v.by === i)?.on ?? null) });
      votes.forEach((v) => ev.push({ k: "voix", s: v.by, o: v.on }));
      if (top >= 2 && heads.length === 1) {
        const who = heads[0]!, a = s.agents[who]!;
        if (a.traitor) { a.caught = true; for (const v of votes) if (v.on === who) s.agents[v.by]!.points += s.r.vote; s.broken = s.broken.map((b) => Math.max(0, b - Math.ceil(b / 2))); ev.push({ k: "demasque", s: who, n: top }); }
        else { a.cleared = true; const lost = Math.min(total(s), Math.round(s.agents.length * s.r.quarrel)); const k = s.placed.indexOf(Math.max(...s.placed)); s.broken[k]! += lost; ev.push({ k: "innocent", s: who, n: lost }); }
      } else ev.push({ k: "partage" });
    } else {
      const done = doneOf(moves), page: Page = { round: s.round, shops: SHOPS.map(() => ({ who: [], placed: 0, broken: 0 })) }, posed: number[][] = [[], [], []];
      // la présence est publique ; les ratés aussi, sans dire ce qu'on tentait
      for (const m of moves) if (m.choice && "at" in m.choice) page.shops[m.choice.at]!.who.push(m.seat);
      for (const m of moves) if (m.choice && "watch" in m.choice) page.shops[m.choice.watch]!.who.push(m.seat);
      for (const m of done) if ("at" in m.choice) { const { at, sab } = m.choice, a = s.agents[m.seat]!, x = page.shops[at]!; a.right++; if (a.caught) a.since++; if (sab) { s.acts.push({ round: s.round, seat: m.seat, at }); x.broken++; s.broken[at]! += s.r.harm; a.points += s.r.sabotage; ev.push({ k: "sabote", s: m.seat, t: at, to: [m.seat] }); } else { x.placed++; s.placed[at]!++; a.points += s.r.piece; posed[at]!.push(m.seat); } }
      s.broken = s.broken.map((b, k) => Math.min(b, s.placed[k]!));
      page.shops.forEach((x, t) => { x.who.sort((a, b) => a - b); if (x.who.length) ev.push({ k: "atelier", t, n: x.placed, o: x.broken }); });
      for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat, to: [m.seat] });
      for (const m of done) if ("watch" in m.choice) { const a = s.agents[m.seat]!, seen = posed[m.choice.watch]!; a.right++; if (a.caught) a.since++; a.points += s.r.watch; ev.push(seen.length ? { k: "vu-poser", s: m.seat, o: r.pick(seen), t: m.choice.watch, to: [m.seat] } : { k: "rien-vu", s: m.seat, t: m.choice.watch, to: [m.seat] }); }
      s.pages.push(page);
    }
    if (s.round >= last(s)) { s.over = true; const won = total(s) >= s.need; return { state: s, events: [...ev, { k: won ? "envol" : "cloue", n: total(s) }], outcome: end(s, won) }; }
    s.round++; if (voting(s)) ev.push({ k: "assemblee" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    return {
      round: s.round, rounds: last(s), vote: voting(s), need: s.need, total: total(s), shops: SHOPS.map((_, k) => { const t = topicAt(s, k); return { topic: t.label, subject: t.subject, pieces: Math.max(0, s.placed[k]! - s.broken[k]!) }; }),
      traitor: me ? me.traitor : null, agents: s.agents.map((a, i) => ({ caught: a.caught, cleared: a.cleared, traitor: s.over || a.caught || i === seat || (me?.traitor && a.traitor) ? a.traitor : null })),
      pages: s.pages.map((p) => ({ round: p.round, shops: p.shops.map((x) => ({ ...x, who: [...x.who] })) })), points: me ? me.points : null, mates: me?.traitor ? s.agents.flatMap((a, i) => (a.traitor && i !== seat ? [i] : [])) : [],
      ballots: s.ballots.map((b) => ({ round: b.round, on: [...b.on] })), acts: s.over ? s.acts.map((a) => ({ ...a })) : [],
    };
  },
};
function end(s: TraitreState, built: boolean): Outcome {
  const wins = s.agents.map((a) => (built ? !a.traitor || (a.caught && a.since > 0) : a.traitor && !a.caught && a.right > 0)), pts = s.agents.map((a, i) => a.points + (wins[i] ? s.r.team : 0)), ranks = ranked(pts), mean = sum(pts) / pts.length;
  // un traître démasqué gagne avec la classe s'il l'a vraiment aidée depuis, et sans le même éclat
  return { won: wins.some(Boolean), reason: built ? "planeur-envole" : "planeur-cloue", results: s.agents.map((a, i) => ({ seat: i, won: wins[i]!, rank: ranks[i]!, score: pts[i]!, stars: a.traitor && a.caught ? starsOf(wins[i]!) : starsOf(wins[i]!, a.right > 0 && pts[i]! >= mean * 0.9, a.right >= s.work * 1.4) })) };
}
