/**
 * Le Plan d'évasion (préparation, coopératif). On prépare le trajet, puis on le joue sans le changer.
 *
 * Le jardin descend en terrasses jusqu'à la grille. Chaque terrasse a trois passages ; les
 * réverbères en éclairent un ou deux. Pendant les manches de plan, on OBSERVE une terrasse pour
 * savoir ce qui est éclairé, ou on TRACE le passage à prendre : tracé à l'encre, il ne change
 * plus. Puis l'équipe part. Deux terrasses par manche, on ne peut plus que COUVRIR ses
 * camarades : une terrasse bien couverte se traverse même en pleine lumière. Une terrasse sans
 * tracé se franchit au jugé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, lieu, rate, r2, tire, verbe, type Agent, type Lieu } from "./commun";

export const PlanRules = z.object({
  zones: z.int().min(4).max(8).default(8), shortZones: z.int().min(3).max(8).default(5), prep: z.int().min(2).max(8).default(5), shortPrep: z.int().min(2).max(6).default(3),
  /** Fois où l'équipe peut être vue sans être raccompagnée. */ seen: z.int().min(0).max(4).default(1),
  /** Bonnes réponses par travail, pour un effectif de quatre. */ work: z.number().min(0.2).max(3).default(0.9), cover: z.number().min(0.2).max(4).default(1.1),
});
type R = z.infer<typeof PlanRules>;
export const PASSAGES = 3;
type Zone = { topic: Topic; lit: boolean[]; known: boolean[]; scout: number; votes: number[]; path: number | null; cover: number; /** Passage pris, et si l'équipe a été vue. */ done: { by: number; lit: boolean; seen: boolean; guess: boolean } | null };
export type PlanState = { r: R; variant: string; base: Difficulty; round: number; prep: number; rounds: number; zones: Zone[]; spotted: number; crew: number; agents: Agent[] };
export type PlanChoice = { observer: number } | { tracer: number; par: number } | { couvrir: number };
export type PlanView = {
  round: number; rounds: number; prep: number; marche: boolean; spotted: number; seen: number; next: number[]; work: number; coverNeed: number;
  zones: (Lieu & { lit: (boolean | null)[]; scout: number; votes: number[]; path: number | null; cover: number; done: Zone["done"] })[]; agents: Agent[];
};
const need = (s: PlanState) => Math.max(1, r2((s.r.work * s.crew) / 4)), needCover = (s: PlanState) => Math.max(1, r2((s.r.cover * s.crew) / 4));
const walking = (s: PlanState) => s.round > s.prep;
/** Les deux terrasses que l'équipe franchit à cette manche. */
const ahead = (s: PlanState) => (walking(s) ? [0, 1].map((k) => (s.round - s.prep - 1) * 2 + k).filter((i) => i < s.zones.length) : []);

export const plan: Engine<PlanState, PlanChoice, PlanView, R> = {
  rules: PlanRules, variants: ["clair", "brume"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortZones : o.rules.zones, prep = o.short ? o.rules.shortPrep : o.rules.prep, two = new Set(r.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, Math.ceil(n / 2)));
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, prep, rounds: prep + Math.ceil(n / 2), spotted: 0, crew: effectif(o.seats), agents: agents(o.seats),
      zones: drawTopics(o.topics, n, r).map((topic, i) => { const on = r.shuffle([0, 1, 2]).slice(0, two.has(i) ? 2 : 1); return { topic, lit: [0, 1, 2].map((p) => on.includes(p)), known: [false, false, false], scout: 0, votes: [0, 0, 0], path: null, cover: 0, done: null }; }),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const k = verbe(raw, ["observer", "tracer", "couvrir"]), at = asIndex(field(raw, k), s.zones.length), zone = s.zones[at]!;
    if (walking(s) !== (k === "couvrir")) throw new RuleError(walking(s) ? "plan-ferme" : "pas-encore-parti");
    if (k === "couvrir") { if (!ahead(s).includes(at)) throw new RuleError("trop-loin"); return { couvrir: at }; }
    if (k === "observer") { if (zone.known.every(Boolean)) throw new RuleError("deja-vu"); return { observer: at }; }
    if (zone.path !== null) throw new RuleError("deja-trace");
    return { tracer: at, par: asIndex(field(raw, "par"), PASSAGES) };
  },
  demand(s, _i, c) { const at = Object.values(c)[0] as number; return { topic: s.zones[at]!.topic.id, difficulty: levelOf(s.base + ("observer" in c ? 0 : "couvrir" in c ? 1 : 0)) }; },
  bot(s, _i, r) {
    const next = ahead(s);
    if (next.length) return { couvrir: tire(next, (i) => { const x = s.zones[i]!; return x.cover >= needCover(s) ? 0.05 : x.path !== null && x.known[x.path] && !x.lit[x.path] ? 0.05 : 1; }, r.next()) };
    // sûr d'abord : tracer un passage connu et sombre, sinon regarder
    const all = s.zones.map((_, i) => i), sure = all.filter((i) => s.zones[i]!.path === null && [0, 1, 2].some((p) => s.zones[i]!.known[p] && !s.zones[i]!.lit[p]));
    const dark = all.filter((i) => s.zones[i]!.path === null && !s.zones[i]!.known.every(Boolean));
    if (sure.length && (r.next() < 0.75 || !dark.length)) { const i = r.pick(sure), z1 = s.zones[i]!, best = [0, 1, 2].filter((p) => z1.known[p] && !z1.lit[p]); return { tracer: i, par: [...best].sort((a, b) => z1.votes[b]! - z1.votes[a]!)[0]! }; }
    if (dark.length) return { observer: tire(dark, (i) => 1 + s.zones[i]!.scout * 2, r.next()) };
    const open = all.filter((i) => s.zones[i]!.path === null); if (open.length) return { tracer: r.pick(open), par: r.int(0, 2) };
    const veiled = all.filter((i) => !s.zones[i]!.known.every(Boolean)); return { observer: r.pick(veiled) };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], team = ahead(prev);
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const at = Object.values(c)[0] as number, x = s.zones[at]!, a = s.agents[m.seat]!;
      if (!hit(m)) { ev.push(rate(m.seat, at)); continue; }
      a.right++;
      if ("observer" in c) { x.scout = r2(x.scout + m.strength); a.given += 5; ev.push({ k: "observe", s: m.seat, t: at }); }
      else if ("tracer" in c) { x.votes[c.par] = r2(x.votes[c.par]! + m.strength); a.given += 5; ev.push({ k: "trace", s: m.seat, t: at, n: c.par }); }
      else { x.cover = r2(x.cover + m.strength); a.given += 6; ev.push({ k: "couvre", s: m.seat, t: at }); }
    }
    if (!team.length) s.zones.forEach((x, t) => {
      // dans la brume, un regard ne montre qu'un passage à la fois
      while (x.scout >= need(s) - 0.01 && !x.known.every(Boolean)) {
        x.scout = Math.max(0, r2(x.scout - need(s)));
        if (s.variant === "brume") { const p = r.pick([0, 1, 2].filter((k) => !x.known[k])); x.known[p] = true; ev.push({ k: "decouvre", t, n: p }); } else { x.known = [true, true, true]; ev.push({ k: "decouvre", t }); }
      }
      if (x.path === null) { const top = Math.max(...x.votes); if (top >= need(s) - 0.01) { x.path = x.votes.indexOf(top); ev.push({ k: "encre", t, n: x.path }); } }
    });
    for (const t of team) {
      const x = s.zones[t]!, by = x.path ?? r.int(0, PASSAGES - 1), lit = x.lit[by]!, saved = lit && x.cover >= needCover(s) - 0.01, seen = lit && !saved;
      x.done = { by, lit, seen, guess: x.path === null }; x.known = [true, true, true];
      if (seen) s.spotted++; ev.push({ k: seen ? "vu" : saved ? "ombre" : "passe", t, n: by });
      if (s.spotted > s.r.seen) return { state: s, events: ev, outcome: end(s, false) };
    }
    if (s.round >= s.rounds) return { state: s, events: [...ev, { k: "grille" }], outcome: end(s, true) };
    // plus rien à préparer : on part tout de suite
    if (!team.length && s.round < s.prep && s.zones.every((x) => x.path !== null && x.known.every(Boolean))) { s.rounds -= s.prep - s.round; s.prep = s.round; }
    s.round++; if (s.round === s.prep + 1) ev.push({ k: "depart" });
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return {
      round: s.round, rounds: s.rounds, prep: s.prep, marche: walking(s), spotted: s.spotted, seen: s.r.seen, next: ahead(s), work: need(s), coverNeed: needCover(s), agents: clone(s.agents),
      zones: s.zones.map((x) => ({ ...lieu(x.topic), lit: x.lit.map((l, p) => (x.known[p] ? l : null)), scout: x.scout, votes: [...x.votes], path: x.path, cover: x.cover, done: x.done && { ...x.done } })),
    };
  },
};
function end(s: PlanState, won: boolean) {
  return bilan({ reason: won ? "grille-franchie" : "raccompagnes", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.spotted === 0) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.zones.filter((x) => x.done).length >= s.zones.length * 0.7 && s.agents[i]!.right > 0 });
}
