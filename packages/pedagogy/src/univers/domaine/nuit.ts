/**
 * La Nuit de l'évasion (mission complète, coopératif). Tous les rôles, une seule nuit.
 *
 * Quatre lieux à passer : le dortoir, la cour, la serre, le mur. Chacun demande trois travaux, et
 * chaque travail a son RÔLE : éclaireur, serrurier, guetteur, porteur. Dans son rôle, on compte
 * double. Une lampe surveille un travail par manche, à la vue de tous : on peut le faire quand
 * même, mais l'alerte monte. Une fois par nuit, chacun peut jouer son TALENT.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, flag, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const NuitRules = z.object({
  rounds: z.int().min(5).max(20).default(14), shortRounds: z.int().min(4).max(14).default(7), places: z.int().min(2).max(4).default(4), shortPlaces: z.int().min(1).max(4).default(2),
  /** Travail demandé par tâche, pour quatre. */ job: z.number().min(0.5).max(8).default(2), role: z.number().min(1).max(4).default(2), alert: z.int().min(2).max(12).default(6), watched: z.number().min(0).max(4).default(0.8),
});
type R = z.infer<typeof NuitRules>;
export const ROLES = 4;
/** Les rôles des trois travaux de chaque lieu. */
export const TRAVAUX: readonly (readonly number[])[] = [[1, 0, 2], [2, 0, 3], [3, 1, 0], [1, 3, 2]];
type Job = { role: number; topic: Topic; need: number; done: number };
type Member = Agent & { role: number; talent: boolean };
export type NuitState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; at: number; places: Job[][]; order: number[]; watch: number; /** Lampes des manches suivantes, connues grâce à l'éclaireur. */ ahead: number; seed: number; alert: number; blind: number; crew: number; agents: Member[] };
export type NuitChoice = { tache: number } | { talent: true };
export type NuitView = { round: number; rounds: number; place: number; at: number; order: number[]; jobs: (Lieu & { role: number; need: number; done: number })[]; watch: number | null; next: (number | null)[]; alert: number; alertMax: number; blind: number; gain: number; bonus: number; mine: { role: number; talent: boolean } | null; agents: { role: number; talent: boolean; given: number }[] };
const gain = (s: NuitState) => r2(4 / Math.max(1.5, s.crew)), lamp = (s: { seed: number }, round: number) => new Rng(s.seed + round * 7919).int(0, 2);

/** Par nuit noire, la lampe ne se voit qu'une manche sur deux, sauf talent de l'éclaireur. */
const hidden = (s: NuitState) => s.variant === "nuit-noire" && s.ahead === 0 && s.round % 2 === 0;

export const nuit: Engine<NuitState, NuitChoice, NuitView, R> = {
  rules: NuitRules, variants: ["pleine-lune", "nuit-noire"], seats: { min: 2, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortPlaces : o.rules.places, order = (n === 4 ? [0, 1, 2, 3] : [...r.shuffle([0, 1, 2]).slice(0, n - 1).sort(), 3]), topics = drawTopics(o.topics, n * 3, r), roles = r.shuffle([0, 1, 2, 3]), seed = r.int(1, 1e6);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, at: 0, order, places: order.map((p, k) => TRAVAUX[p]!.map((role, j) => ({ role, topic: topics[k * 3 + j]!, need: o.rules.job, done: 0 }))),
      watch: lamp({ seed }, 1), ahead: 0, seed, alert: 0, blind: 0, crew: effectif(o.seats, 0.34), agents: agents(o.seats).map((a, i) => ({ ...a, role: roles[i % ROLES]!, talent: true })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (flag(raw, "talent")) { if (!s.agents[i]!.talent) throw new RuleError("talent-joue"); return { talent: true }; }
    const tache = asIndex(field(raw, "tache"), 3), j = s.places[s.at]![tache]!; if (j.done >= j.need - 0.01) throw new RuleError("travail-fini");
    return { tache };
  },
  demand(s, i, c) { const jobs = s.places[s.at]!, j = "tache" in c ? jobs[c.tache]! : jobs[s.agents[i]!.role % 3]!; return { topic: j.topic.id, difficulty: levelOf(s.base + ("talent" in c ? 1 : 0)) }; },
  bot(s, i, r) {
    const a = s.agents[i]!, open = s.places[s.at]!.map((j, k) => ({ j, k })).filter(({ j }) => j.done < j.need - 0.01), watched = s.blind > 0 || hidden(s) ? -1 : s.watch;
    if (a.talent && (a.role === 2 ? s.alert >= s.r.alert - 2 : r.next() < 0.16)) return { talent: true };
    return { tache: tire(open, ({ j, k }) => (j.role === a.role ? 3 : 1) * (k === watched && open.length > 1 ? 0.12 : 1) * (j.need - j.done + 0.3), r.next()).k };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], jobs = s.places[s.at]!, g = gain(s), eye = prev.blind > 0 ? -1 : prev.watch; let seen = 0;
    if (s.blind > 0) s.blind--; if (s.ahead > 0) s.ahead--;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "tache" in c ? c.tache : a.role % 3)); continue; }
      a.right++;
      if ("tache" in c) { const j = jobs[c.tache]!, own = j.role === a.role; j.done = r2(j.done + g * m.strength * (own ? s.r.role : 1)); a.given += own ? 7 : 4; if (c.tache === eye) seen = r2(seen + g * s.r.watched * 0.75); ev.push({ k: own ? "metier" : "travail", s: m.seat, t: c.tache }); continue; }
      a.talent = false; a.given += 8; ev.push({ k: "talent", s: m.seat, t: a.role });
      // l'éclaireur montre les lampes à venir, le serrurier finit presque un travail, le guetteur calme l'alerte, le porteur gagne une manche
      if (a.role === 0) { s.blind = Math.max(s.blind, 1); s.ahead = 3; }
      else if (a.role === 1) { const j = [...jobs].sort((x, y) => y.need - y.done - (x.need - x.done))[0]!; j.done = r2(Math.min(j.need, j.done + 2.4 * g)); }
      else if (a.role === 2) s.alert = Math.max(0, r2(s.alert - 2.2 * g));
      else if (s.rounds < (s.places.length > 2 ? s.r.rounds : s.r.shortRounds) + 2) s.rounds++;
    }
    if (seen > 0) { s.alert = r2(s.alert + seen); ev.push({ k: "alerte", t: eye, n: seen }); }
    for (const j of jobs) j.done = Math.min(j.done, j.need);
    if (s.alert >= s.r.alert - 0.01) return { state: s, events: [...ev, { k: "lumieres" }], outcome: end(s, false, true) };
    if (jobs.every((j) => j.done >= j.need - 0.01)) { ev.push({ k: "lieu-passe", t: s.order[s.at]! }); if (s.at === s.places.length - 1) return { state: s, events: ev, outcome: end(s, true, false) }; s.at++; }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, false, false) };
    s.round++; s.watch = lamp(s, s.round);
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const a = seat === null ? null : s.agents[seat]!;
    return {
      round: s.round, rounds: s.rounds, place: s.order[s.at]!, at: s.at, order: [...s.order], jobs: s.places[s.at]!.map((j) => ({ ...lieu(j.topic), role: j.role, need: j.need, done: j.done })), alert: s.alert, alertMax: s.r.alert, blind: s.blind, gain: gain(s), bonus: s.r.role,
      // -1 : quelqu'un surveille, on ne sait pas quoi
      watch: s.blind > 0 ? null : hidden(s) ? -1 : s.watch, next: [1, 2].map((k) => (s.ahead >= k ? lamp(s, s.round + k) : null)), mine: a && { role: a.role, talent: a.talent }, agents: s.agents.map((x) => ({ role: x.role, talent: x.talent, given: x.given })),
    };
  },
};
function end(s: NuitState, won: boolean, loud: boolean) {
  return bilan({ reason: won ? "nuit-gagnee" : loud ? "lumieres-allumees" : "soleil-leve", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.alert <= s.r.alert * 0.4) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.at >= s.places.length - 1 && s.agents[i]!.right > 0 });
}
