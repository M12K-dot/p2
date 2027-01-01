/**
 * Le Compte à rebours (course, coopératif). Le Domaine ferme ses portes l'une après l'autre.
 *
 * Une enfilade de portes, chacune avec les manches qu'il lui reste. On AVANCE d'une salle, on
 * CALE une porte pour lui rendre du temps, ou on TIRE un camarade resté derrière. Une porte
 * tombée se relève à plusieurs. Il faut que presque tout le monde soit dehors au dernier coup.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, flag, lieu, rate, r2, type Agent, type Lieu } from "./commun";

export const ReboursRules = z.object({
  doors: z.int().min(3).max(7).default(5), shortDoors: z.int().min(2).max(6).default(4),
  /** Manches avant la chute de la première porte, puis écart entre deux portes. */ first: z.int().min(2).max(8).default(5), gap: z.number().min(0.5).max(3).default(1.5),
  wedge: z.number().min(0.5).max(4).default(2), lift: z.number().min(0.5).max(4).default(1.4), out: z.number().min(0.3).max(1).default(0.7),
});
type R = z.infer<typeof ReboursRules>;
type Runner = Agent & { at: number; pulled: number };
type Door = { topic: Topic; /** Manches avant la chute ; 0 : tombée. */ left: number; wedge: number; lift: number };
export type ReboursState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; doors: Door[]; crew: number; agents: Runner[] };
export type ReboursChoice = { avancer: true } | { caler: number } | { tirer: number } | { relever: number };
export type ReboursView = { round: number; rounds: number; need: number; out: number; doors: (Lieu & { left: number; wedge: number; lift: number })[]; agents: { at: number; given: number }[]; /** Ceux que ce siège peut tirer. */ behind: number[]; unit: number; liftNeed: number };
const needOut = (s: ReboursState) => Math.max(1, Math.ceil(s.agents.length * s.r.out - 0.001)), D = (s: ReboursState) => s.doors.length;
/** Ce que donne une bonne réponse sur une porte, quel que soit l'effectif. */
const unit = (s: ReboursState) => r2((s.r.wedge * 4) / Math.max(2, s.crew)), liftNeed = (s: ReboursState) => Math.max(1, r2((s.r.lift * s.crew) / 4));

export const rebours: Engine<ReboursState, ReboursChoice, ReboursView, R> = {
  rules: ReboursRules, variants: ["portes", "tempete"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortDoors : o.rules.doors, crew = effectif(o.seats), solo = o.seats.filter((x) => !x.bot).length === 1 ? 1 : 0;
    const doors = drawTopics(o.topics, n, r).map((topic, k) => ({ topic, left: Math.round(o.rules.first + solo + k * o.rules.gap), wedge: 0, lift: 0 }));
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: doors[n - 1]!.left + 1, doors, crew, agents: agents(o.seats).map((a) => ({ ...a, at: 0, pulled: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.agents[i]!.at <= D(s),
  check(s, i, raw) {
    const a = s.agents[i]!, me = a.at, free = me >= D(s);
    if (flag(raw, "avancer")) { if (free) throw new RuleError("sorti-du-domaine"); if (s.doors[me]!.left <= 0) throw new RuleError("porte-tombee"); return { avancer: true }; }
    if (field(raw, "caler") !== undefined) { const k = asIndex(field(raw, "caler"), D(s)); if (s.doors[k]!.left <= 0) throw new RuleError("porte-tombee"); return { caler: k }; }
    if (field(raw, "relever") !== undefined) { const k = asIndex(field(raw, "relever"), D(s)); if (s.doors[k]!.left > 0) throw new RuleError("porte-ouverte"); return { relever: k }; }
    const j = asIndex(field(raw, "tirer"), s.agents.length), b = s.agents[j]!;
    if (j === i) throw new RuleError("soi-meme"); if (b.at > me || b.at >= D(s) || me - b.at > 1) throw new RuleError("hors-de-portee"); if (s.doors[b.at]!.left <= 0) throw new RuleError("porte-tombee");
    return { tirer: j };
  },
  demand(s, i, c) { const k = "caler" in c ? c.caler : "relever" in c ? c.relever : "tirer" in c ? s.agents[c.tirer]!.at : s.agents[i]!.at; return { topic: s.doors[Math.min(k, D(s) - 1)]!.topic.id, difficulty: levelOf(s.base + ("tirer" in c ? 1 : 0)) }; },
  bot(s, i, r) {
    const me = s.agents[i]!, late = s.agents.map((a, j) => ({ a, j })).filter(({ a, j }) => j !== i && a.at < D(s) && me.at - a.at >= 0 && me.at - a.at <= 1 && s.doors[a.at]!.left > 0);
    const people = (k: number) => s.agents.filter((a) => a.at <= k && a.at < D(s)).length, soon = s.doors.map((d, k) => k).filter((k) => s.doors[k]!.left > 0 && s.doors[k]!.left <= 2 && people(k) > 0);
    if (me.at >= D(s)) { if (late.length) return { tirer: late.sort((x, y) => x.a.at - y.a.at)[0]!.j }; const k = soon[0] ?? s.doors.findIndex((d) => d.left > 0); return k >= 0 ? { caler: k } : { relever: 0 }; }
    if (s.doors[me.at]!.left <= 0) return { relever: me.at };
    if (soon.length && r.next() < 0.3) return { caler: soon[0]! };
    if (late.length && me.at > 0 && r.next() < 0.18) return { tirer: r.pick(late).j };
    return { avancer: true };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      const at = "caler" in c ? c.caler : "relever" in c ? c.relever : "tirer" in c ? prev.agents[c.tirer]!.at : prev.agents[m.seat]!.at;
      if (!hit(m)) { ev.push(rate(m.seat, at)); continue; }
      a.right++;
      if ("avancer" in c) { a.at++; a.given += 5; ev.push({ k: a.at >= D(s) ? "dehors" : "avance", s: m.seat, t: a.at }); }
      else if ("caler" in c) { s.doors[c.caler]!.wedge = r2(s.doors[c.caler]!.wedge + unit(s) * m.strength); a.given += 5; ev.push({ k: "cale", s: m.seat, t: c.caler }); }
      else if ("relever" in c) { s.doors[c.relever]!.lift = r2(s.doors[c.relever]!.lift + m.strength); a.given += 5; ev.push({ k: "releve", s: m.seat, t: c.relever }); }
      else { a.given += 7; s.agents[c.tirer]!.pulled++; ev.push({ k: "tire", s: m.seat, o: c.tirer, t: at }); }
    }
    s.agents.forEach((a, i) => { if (a.pulled) { a.pulled = 0; if (a.at < D(s)) { a.at++; if (a.at >= D(s)) ev.push({ k: "dehors", o: i }); } } });
    s.doors.forEach((d, t) => {
      if (d.left <= 0) { if (d.lift >= liftNeed(s) - 0.01) { d.lift = 0; d.left = 2; ev.push({ k: "relevee", t }); } return; }
      // une porte calée ne descend pas : la cale s'use à sa place
      const held = d.wedge >= 1; if (held) d.wedge = r2(d.wedge - 1); else d.left--;
      if (d.left <= 0) { d.wedge = 0; ev.push({ k: "tombe", t }); } else if (held) ev.push({ k: "tient", t });
    });
    // la tempête pousse une porte de plus, au hasard, une manche sur trois ; l'écran l'annonce
    if (s.variant === "tempete" && s.round % 3 === 0) { const open = s.doors.map((_, k) => k).filter((k) => s.doors[k]!.left > 1); if (open.length) { const k = r.pick(open); s.doors[k]!.left--; ev.push({ k: "bourrasque", t: k }); } }
    const out = s.agents.filter((a) => a.at >= D(s)).length, all = out === s.agents.length;
    if (all || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, out) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    return { round: s.round, rounds: s.rounds, need: needOut(s), out: s.agents.filter((a) => a.at >= D(s)).length, unit: unit(s), liftNeed: liftNeed(s), doors: s.doors.map((d) => ({ ...lieu(d.topic), left: d.left, wedge: d.wedge, lift: d.lift })), agents: s.agents.map((a) => ({ at: a.at, given: a.given })), behind: me ? s.agents.flatMap((a, j) => (j !== seat && a.at < D(s) && me.at - a.at >= 0 && me.at - a.at <= 1 && s.doors[a.at]!.left > 0 ? [j] : [])) : [] };
  },
};
function end(s: ReboursState, out: number) {
  const won = out >= needOut(s);
  return bilan({ reason: won ? "tous-dehors" : "portes-closes", scores: s.agents.map((a) => a.given + (a.at >= D(s) ? 10 : 0)), won: () => won, more: (i) => Number(out === s.agents.length) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => (out >= needOut(s) - 1 || s.agents[i]!.at >= D(s)) && s.agents[i]!.right > 0 });
}
