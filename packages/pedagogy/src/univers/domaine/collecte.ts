/**
 * La Collecte d'informations (observation, chacun pour soi). Voir sans être vu.
 *
 * Douze fenêtres, trois sortes d'informations : un plan, un horaire, une clé. De LOIN, on note
 * peu et on attire peu l'attention ; de PRÈS, on note le double et on se fait remarquer. À
 * chaque manche, deux colonnes ont des rideaux qui bougent : derrière l'une d'elles, quelqu'un
 * regarde vraiment. Trop d'attention, et les notes qu'on a sur soi sont confisquées. On les met
 * donc à l'ABRI, à temps : un plan, un horaire et une clé rangés ensemble valent plus.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, flag, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const CollecteRules = z.object({
  rounds: z.int().min(5).max(14).default(10), shortRounds: z.int().min(4).max(10).default(7), attention: z.int().min(3).max(10).default(6),
  goal: z.int().min(3).max(80).default(9), shortGoal: z.int().min(2).max(60).default(6), trio: z.int().min(0).max(15).default(5), far: z.int().min(0).max(3).default(1), close: z.int().min(1).max(5).default(2), watcher: z.int().min(0).max(6).default(2), calm: z.int().min(1).max(6).default(3),
});
type R = z.infer<typeof CollecteRules>;
export const COLONNES = 4, ETAGES = 3;
type Spy = Agent & { notes: number[]; attention: number; points: number; caught: number };
export type CollecteState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; windows: { topic: Topic; kind: number; worth: number }[]; doubt: [number, number]; watcher: number; agents: Spy[] };
export type CollecteChoice = { fenetre: number; pres: boolean } | { abri: true } | { fondre: true };
export type CollecteView = {
  round: number; rounds: number; goal: number; attentionMax: number; far: number; close: number; watch: number; calm: number; trio: number; windows: (Lieu & { kind: number; worth: number })[];
  /** Colonnes dont les rideaux bougent : une seule cache un regard. */ doubt: number[]; mine: { notes: number[]; attention: number; points: number; caught: number } | null; agents: { points: number; attention: number; carried: number }[];
};
const goal = (s: { r: R; rounds: number }) => (s.rounds <= s.r.shortRounds && s.r.shortRounds < s.r.rounds ? s.r.shortGoal : s.r.goal);
const curtains = (r: Rng): { doubt: [number, number]; watcher: number } => { const [a, b] = r.shuffle([0, 1, 2, 3]) as [number, number]; return { doubt: [Math.min(a, b), Math.max(a, b)], watcher: r.next() < 0.5 ? a : b }; };
/** Ce que vaut un paquet rangé : les notes, plus un bonus par trio complet. */
export const valeur = (notes: readonly number[], trio: number) => sum(notes) + trio * Math.min(...notes.map((n) => Math.min(3, Math.floor(n))));

export const collecte: Engine<CollecteState, CollecteChoice, CollecteView, R> = {
  rules: CollecteRules, variants: ["soir", "bal"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), kinds = r.shuffle([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, windows: drawTopics(o.topics, COLONNES * ETAGES, r).map((topic, i) => ({ topic, kind: kinds[i]!, worth: 1 + (ETAGES - 1 - Math.floor(i / COLONNES) > 0 && r.next() < 0.55 ? 1 : 0) })), ...curtains(r), agents: agents(o.seats).map((a) => ({ ...a, notes: [0, 0, 0], attention: 0, points: 0, caught: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  camp: () => null,
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (flag(raw, "abri")) { if (sum(a.notes) <= 0) throw new RuleError("rien-a-ranger"); return { abri: true }; }
    if (flag(raw, "fondre")) { if (a.attention <= 0) throw new RuleError("rien-a-fuir"); return { fondre: true }; }
    return { fenetre: asIndex(field(raw, "fenetre"), s.windows.length), pres: field(raw, "pres") === true };
  },
  demand(s, _i, c) { return "fenetre" in c ? { topic: s.windows[c.fenetre]!.topic.id, difficulty: levelOf(s.base + (c.pres ? 1 : 0)) } : { topic: null, difficulty: levelOf(s.base - 1) }; },
  bot(s, i, r) {
    const a = s.agents[i]!, last = s.round >= s.rounds, carried = sum(a.notes), room = s.r.attention - a.attention;
    if (carried > 0 && (last || (room <= s.r.close + 1 && r.next() < 0.75) || carried >= 8)) return { abri: true };
    if (a.attention > 0 && room <= s.r.far + 1) return { fondre: true };
    const low = Math.min(...a.notes), at = tire(s.windows.map((_, k) => k), (k) => { const w = s.windows[k]!; return (w.worth + (a.notes[w.kind] === low ? 2 : 0)) * (s.doubt.includes(k % COLONNES) ? 0.25 : 1); }, r.next()), risky = s.doubt.includes(at % COLONNES);
    return { fenetre: at, pres: room > s.r.close + (risky ? s.r.watcher : 0) && r.next() < 0.6 };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], read = new Map<number, number>();
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "fenetre" in c ? c.fenetre : undefined)); continue; }
      a.right++; a.given++;
      if ("abri" in c) { const n = valeur(a.notes, s.r.trio); a.points = r2(a.points + n); a.notes = [0, 0, 0]; a.attention = Math.max(0, a.attention - 1); ev.push({ k: "abri", s: m.seat, n }); }
      else if ("fondre" in c) { a.attention = Math.max(0, a.attention - s.r.calm); ev.push({ k: "fondre", s: m.seat }); }
      else {
        const w = s.windows[c.fenetre]!, seen = s.watcher === c.fenetre % COLONNES, n = r2(w.worth * (c.pres ? 2 : 1) * m.strength);
        a.notes[w.kind] = r2(a.notes[w.kind]! + n); a.attention += (c.pres ? s.r.close : s.r.far) + (seen ? s.r.watcher : 0); read.set(c.fenetre, (read.get(c.fenetre) ?? 0) + 1);
        ev.push({ k: "note", s: m.seat, t: c.fenetre, n, x: c.pres ? "pres" : "loin" }); if (seen) ev.push({ k: "regard", s: m.seat, t: c.fenetre });
        if (a.attention >= s.r.attention) { ev.push({ k: "confisque", s: m.seat, n: sum(a.notes) }); a.notes = [0, 0, 0]; a.attention = 2; a.caught++; }
      }
    }
    ev.push({ k: "rideau", t: s.watcher });
    // une fenêtre bien lue change d'occupant : elle repart sur autre chose
    for (const [k] of read) { const w = s.windows[k]!; w.kind = (w.kind + 1 + r.int(0, 1)) % 3; w.worth = s.variant === "bal" ? r.int(1, 3) : r.int(1, 2); }
    if (s.round >= s.rounds) {
      // ce qui n'est pas rangé à la fin compte pour moitié
      s.agents.forEach((a, i) => { const n = r2(sum(a.notes) / 2); if (n > 0) { a.points = r2(a.points + n); ev.push({ k: "fond-de-poche", s: i, n }); } });
      const g = goal(s), pts = s.agents.map((a) => a.points), ranks = ranked(pts);
      return { state: s, events: ev, outcome: bilan({ reason: "carnets", scores: pts, won: (i) => pts[i]! >= g, more: (i) => Number(ranks[i] === 1) + Number(s.agents[i]!.caught === 0), close: (i) => pts[i]! >= g * 0.7 }) };
    }
    s.round++; Object.assign(s, curtains(r));
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const a = seat === null ? null : s.agents[seat]!;
    return {
      round: s.round, rounds: s.rounds, goal: goal(s), attentionMax: s.r.attention, far: s.r.far, close: s.r.close, watch: s.r.watcher, calm: s.r.calm, trio: s.r.trio, windows: s.windows.map((w) => ({ ...lieu(w.topic), kind: w.kind, worth: w.worth })), doubt: [...s.doubt],
      mine: a && { notes: [...a.notes], attention: a.attention, points: a.points, caught: a.caught }, agents: s.agents.map((x) => ({ points: x.points, attention: x.attention, carried: sum(x.notes) })),
    };
  },
};
