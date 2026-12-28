/**
 * L'Évasion ultime (événement de saison, coopératif). Quatre bâtiments, puis la grande grille.
 *
 * Le groupe se partage entre des bâtiments qui ont chacun leur caractère : au manoir, deux
 * bonnes réponses ensemble valent plus ; dans la serre, les plantes repoussent si personne ne
 * s'en occupe ; à l'observatoire, les questions sont plus simples et le terminer montre la
 * route du phare ; au clocher, elles sont dures et rapportent plus. Le phare balaie un bâtiment
 * par manche : le travail y vaut moitié. Chaque semaine de la saison change une règle et la
 * grille finale, et laisse un sceau différent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, flag, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const UltimeRules = z.object({
  rounds: z.int().min(5).max(20).default(13), shortRounds: z.int().min(4).max(14).default(8), /** Travail par étage, pour quatre. */ floor: z.number().min(0.5).max(6).default(1.7), floors: z.int().min(1).max(4).default(3), shortFloors: z.int().min(1).max(4).default(2), gate: z.number().min(0.5).max(12).default(4), beam: z.number().min(0).max(1).default(0.5), regrow: z.number().min(0).max(2).default(0.4),
});
type R = z.infer<typeof UltimeRules>;
/** manoir, serre, observatoire, clocher. */
export const BATIMENTS = 4;
/** La saison dure quatre semaines ; chacune a sa règle. */
export const SEMAINES = ["brume", "gel", "fete", "orage"] as const;
type Building = { topic: Topic; done: number };
export type UltimeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; week: number; list: number[]; buildings: Building[]; need: number; beam: number[]; next: number[]; gate: { topic: Topic; done: number } | null; gateTopic: Topic; seed: number; crew: number; agents: (Agent & { places: number[] })[]; won: boolean };
export type UltimeChoice = { batiment: number } | { grille: true };
export type UltimeView = { round: number; rounds: number; week: number; floors: number; need: number; gain: number; regrow: number; buildings: (Lieu & { kind: number; done: number; lit: boolean; next: boolean | null; full: boolean })[]; gate: (Lieu & { done: number; need: number }) | null; storm: boolean; agents: { given: number }[] };
const gain = (s: UltimeState) => r2(4 / Math.max(1.5, s.crew)), full = (s: UltimeState, i: number) => s.buildings[i]!.done >= s.need - 0.01, storm = (s: UltimeState) => s.week === 3 && s.round % 3 === 0;
/** Le phare passe d'un bâtiment à l'autre ; dans la brume, il en prend deux. */
const beamAt = (s: Pick<UltimeState, "seed" | "week" | "buildings">, round: number) => new Rng(s.seed + round * 6007).shuffle(s.buildings.map((_, i) => i)).slice(0, s.week === 0 ? 2 : 1);

export const ultime: Engine<UltimeState, UltimeChoice, UltimeView, R> = {
  rules: UltimeRules, variants: ["domaine", "trois-ailes"], seats: { min: 1, max: 40, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.variant === "trois-ailes" || o.short ? 3 : 4, list = r.shuffle([0, 1, 2, 3]).slice(0, n).sort(), topics = drawTopics(o.topics, n + 1, r), week = ((o.week % 4) + 4) % 4, seed = r.int(1, 1e6), buildings = list.map((_, i) => ({ topic: topics[i]!, done: 0 }));
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds - (n === 3 ? 2 : 0), week, list, buildings, need: r2((o.short ? o.rules.shortFloors : o.rules.floors) * o.rules.floor), beam: beamAt({ seed, week, buildings }, 1), next: beamAt({ seed, week, buildings }, 2), gate: null, gateTopic: topics[n]!, seed, crew: effectif(o.seats), won: false, agents: agents(o.seats).map((a) => ({ ...a, places: [] })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (flag(raw, "grille")) { if (!s.gate) throw new RuleError("grille-fermee"); return { grille: true }; }
    if (s.gate) throw new RuleError("batiment-fini"); const batiment = asIndex(field(raw, "batiment"), s.buildings.length); if (full(s, batiment)) throw new RuleError("batiment-fini");
    return { batiment };
  },
  demand(s, _i, c) { if ("grille" in c) return { topic: s.week === 2 ? null : s.gateTopic.id, difficulty: levelOf(s.base + 1) }; const k = s.list[c.batiment]!; return { topic: s.buildings[c.batiment]!.topic.id, difficulty: levelOf(s.base + (k === 2 ? -1 : k === 3 ? 1 : 0)) }; },
  bot(s, _i, r) {
    if (s.gate) return { grille: true }; const open = s.buildings.map((_, i) => i).filter((i) => !full(s, i));
    return { batiment: tire(open, (i) => (s.need - s.buildings[i]!.done + 0.4) * (s.beam.includes(i) && open.length > 1 ? 0.25 : 1), r.next()) };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], g = gain(s) * (storm(prev) ? 1.5 : 1), hands = s.buildings.map(() => 0);
    for (const m of moves) if (m.choice && "batiment" in m.choice && hit(m)) hands[m.choice.batiment]!++;
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "batiment" in c ? c.batiment : BATIMENTS)); continue; }
      a.right++;
      if ("grille" in c) { s.gate!.done = r2(s.gate!.done + g * m.strength); a.given += 7; ev.push({ k: "pousse", s: m.seat }); continue; }
      const i = c.batiment, k = s.list[i]!, b = s.buildings[i]!, lit = prev.beam.includes(i);
      b.done = r2(Math.min(s.need, b.done + g * m.strength * (k === 0 && hands[i]! >= 2 ? 1.35 : k === 2 ? 0.85 : k === 3 ? 1.4 : 1) * (lit ? s.r.beam : 1))); a.given += lit ? 4 : 6; if (!a.places.includes(i)) a.places.push(i); ev.push({ k: "force", s: m.seat, t: i, n: lit ? 0 : 1 });
    }
    const regrow = s.week === 1 ? 0 : s.r.regrow;
    s.buildings.forEach((b, i) => { if (s.list[i] === 1 && !hands[i] && b.done > 0 && !full(prev, i) && regrow) { const was = b.done; b.done = Math.max(0, r2(b.done - regrow)); if (b.done < was) ev.push({ k: "repousse", t: i }); } if (!full(prev, i) && full(s, i)) ev.push({ k: "ouvert", t: i }); });
    if (s.gate && s.gate.done >= gateNeed(s) - 0.01) { s.won = true; return { state: s, events: [...ev, { k: "grande-grille" }], outcome: end(s, true) }; }
    if (!s.gate && s.buildings.every((_, i) => full(s, i))) { s.gate = { topic: s.gateTopic, done: 0 }; ev.push({ k: "grille-parait" }); }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, false) };
    s.round++; s.beam = beamAt(s, s.round); s.next = beamAt(s, s.round + 1); if (!s.gate) ev.push({ k: "phare", t: s.beam[0]!, ...(s.beam[1] === undefined ? {} : { n: s.beam[1] }) });
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    const sees = s.list.some((k, i) => k === 2 && full(s, i));
    return {
      round: s.round, rounds: s.rounds, week: s.week, floors: Math.round(s.need / s.r.floor), need: s.need, gain: gain(s), regrow: s.week === 1 ? 0 : s.r.regrow, storm: storm(s), agents: s.agents.map((a) => ({ given: a.given })), gate: s.gate && { ...lieu(s.gateTopic), done: s.gate.done, need: gateNeed(s) },
      buildings: s.buildings.map((b, i) => ({ ...lieu(b.topic), kind: s.list[i]!, done: b.done, lit: s.beam.includes(i), next: sees ? s.next.includes(i) : null, full: full(s, i) })),
    };
  },
  trophy: (s) => `saison-${s.week}`,
};
const gateNeed = (s: UltimeState) => r2(s.r.gate * (s.week === 1 ? 1.2 : 1));
function end(s: UltimeState, won: boolean) {
  return bilan({ reason: won ? "domaine-quitte" : "phare-vainqueur", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.round <= s.rounds - 2) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.gate !== null && s.agents[i]!.right > 0 });
}
