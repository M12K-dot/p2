/**
 * Le Sauvetage (aller et retour, coopératif). Tout le monde est dehors, sauf quelques retardataires.
 *
 * Trois couloirs, de plus en plus longs ; au bout de chacun, un camarade attend. On ENTRE, on
 * AVANCE jusqu'à lui, puis on le RAMÈNE case par case : à deux, il va deux fois plus vite.
 * Chaque couloir a sa grille, qui tombe à une heure connue ; du hall, on peut la TENIR une
 * manche de plus. Faire l'aller ne suffit pas, il faut garder de quoi revenir.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, effectif, flag, lieu, rate, r2, tire, type Agent, type Lieu } from "./commun";

export const SauvetageRules = z.object({
  depth: z.int().min(1).max(5).default(3), shortDepth: z.int().min(1).max(4).default(2), /** Manches par case, pour l'aller et le retour du couloir le plus long. */ pace: z.number().min(0.8).max(4).default(1.68), gap: z.int().min(0).max(4).default(1), back: z.number().min(0.3).max(1).default(1), saved: z.int().default(12),
});
type R = z.infer<typeof SauvetageRules>;
type Couloir = { topic: Topic; depth: number; /** Place du camarade : 0, c'est le hall. */ mate: number; load: number; left: number; hold: number };
type Runner = Agent & { hall: boolean; lane: number; at: number };
export type SauvetageState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; lanes: Couloir[]; crew: number; agents: Runner[] };
export type SauvetageChoice = { entrer: number } | { avancer: true } | { ramener: true } | { revenir: true } | { tenir: number };
export type SauvetageView = { round: number; rounds: number; need: number; saved: number; carry: number; holdNeed: number; lanes: (Lieu & { depth: number; mate: number; left: number; hold: number; load: number })[]; agents: { hall: boolean; lane: number; at: number; given: number }[]; can: { entrer: number[]; tenir: number[]; avancer: boolean; ramener: boolean; revenir: boolean } };
const carry = (s: SauvetageState) => Math.max(1, r2((s.crew - 1.5) / 3)), holdNeed = (s: SauvetageState) => Math.max(1, r2(s.crew / 4));
const saved = (s: SauvetageState) => s.lanes.filter((l) => l.mate === 0).length, need = (s: SauvetageState) => Math.max(1, Math.ceil(s.lanes.length * s.r.back - 0.001));
const open = (l: Couloir) => l.left > 0 && l.mate > 0;
function can(s: SauvetageState, i: number): SauvetageView["can"] {
  const a = s.agents[i]!, l = s.lanes[a.lane]!, all = s.lanes.map((_, k) => k);
  if (a.hall) return { entrer: all.filter((k) => open(s.lanes[k]!)), tenir: all.filter((k) => open(s.lanes[k]!)), avancer: false, ramener: false, revenir: false };
  const with1 = l.mate === a.at && l.left > 0;
  return { entrer: [], tenir: [], avancer: a.at < l.mate, ramener: with1, revenir: !with1 };
}

export const sauvetage: Engine<SauvetageState, SauvetageChoice, SauvetageView, R> = {
  rules: SauvetageRules, variants: ["couloirs", "obscurite"], seats: { min: 1, max: 30, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), max = o.short ? o.rules.shortDepth : o.rules.depth, topics = drawTopics(o.topics, 3, r), depths = o.short ? [1, max - 1 || 1, max] : [Math.max(1, max - 2), Math.max(1, max - 1), max], solo = o.seats.filter((x) => !x.bot).length === 1 ? 1 : 0;
    const lanes = topics.map((topic, i): Couloir => { const depth = depths[i]!; return { topic, depth, mate: depth, load: 0, hold: 0, left: Math.max(2, Math.round(2 * max * o.rules.pace) + solo - (2 - i) * o.rules.gap) }; });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: Math.max(...lanes.map((l) => l.left)) + 1, lanes, crew: effectif(o.seats), agents: agents(o.seats).map((a) => ({ ...a, hall: true, lane: 0, at: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const k = can(s, i);
    for (const v of ["avancer", "ramener", "revenir"] as const) if (flag(raw, v)) { if (!k[v]) throw new RuleError(v === "ramener" ? "personne-a-ramener" : "hors-de-portee"); return { [v]: true } as SauvetageChoice; }
    const v = field(raw, "entrer") !== undefined ? "entrer" : "tenir", at = asIndex(field(raw, v), s.lanes.length);
    if (!s.agents[i]!.hall) throw new RuleError("pas-dans-le-hall"); if (!k[v].includes(at)) throw new RuleError(s.lanes[at]!.mate === 0 ? "deja-sauve" : "porte-tombee");
    return { [v]: at } as SauvetageChoice;
  },
  demand: (s, i, c) => ({ topic: s.lanes["entrer" in c ? c.entrer : "tenir" in c ? c.tenir : s.agents[i]!.lane]!.topic.id, difficulty: levelOf(s.base + ("revenir" in c ? -1 : "ramener" in c && s.variant === "obscurite" ? 1 : 0)) }),
  bot(s, i, r) {
    const a = s.agents[i]!, k = can(s, i); if (k.ramener) return { ramener: true }; if (k.avancer) return { avancer: true }; if (k.revenir) return { revenir: true };
    const inside = (l: number) => s.agents.filter((x) => !x.hall && x.lane === l).length, tight = k.tenir.filter((l) => s.lanes[l]!.left <= 2 && inside(l) > 0);
    if (tight.length && r.next() < 0.8) return { tenir: r.pick(tight) };
    if (!k.entrer.length) return { tenir: k.tenir[0] ?? 0 };
    return { entrer: tire(k.entrer, (l) => (s.lanes[l]!.mate * 2 <= s.lanes[l]!.left + 2 ? 1 : 0.15) * (1 + s.lanes[l]!.mate) / (1 + 2.2 * (inside(l) / carry(s))), r.next()) };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], load = s.lanes.map(() => 0), who: number[][] = s.lanes.map(() => []);
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "entrer" in c ? c.entrer : "tenir" in c ? c.tenir : a.lane)); continue; }
      a.right++;
      if ("entrer" in c) { a.hall = false; a.lane = c.entrer; a.at = 1; a.given += 4; ev.push({ k: "entre", s: m.seat, t: c.entrer }); if (s.lanes[c.entrer]!.mate === 1) ev.push({ k: "rejoint", s: m.seat, t: c.entrer }); }
      else if ("tenir" in c) { const l = s.lanes[c.tenir]!; l.hold = r2(l.hold + m.strength); a.given += 4; ev.push({ k: "tient", s: m.seat, t: c.tenir }); }
      else if ("avancer" in c) { a.at++; a.given += 4; ev.push({ k: "avance", s: m.seat, t: a.lane }); if (a.at === s.lanes[a.lane]!.mate) ev.push({ k: "rejoint", s: m.seat, t: a.lane }); }
      else if ("revenir" in c) { a.at--; if (a.at <= 0) { a.at = 0; a.hall = true; } a.given += 1; ev.push({ k: "revient", s: m.seat, t: a.lane }); }
      else { load[a.lane] = r2(load[a.lane]! + m.strength); who[a.lane]!.push(m.seat); a.given += 6; ev.push({ k: "porte", s: m.seat, t: a.lane }); }
    }
    s.lanes.forEach((l, t) => {
      if (l.mate > 0 && who[t]!.length) {
        l.load = r2(l.load + load[t]!); const go = Math.min(2, Math.floor((l.load + 0.01) / carry(s)), l.mate);
        if (go > 0) {
          l.load = 0; const from = l.mate; l.mate -= go; s.agents.forEach((a) => { if (!a.hall && a.lane === t && a.at === from && who[t]!.length) { a.at = l.mate; if (a.at <= 0) { a.at = 0; a.hall = true; } } }); ev.push({ k: "ramene", t, n: go });
          if (l.mate === 0) { for (const i of who[t]!) s.agents[i]!.given += s.r.saved; ev.push({ k: "sauve", t }); s.agents.forEach((a) => { if (!a.hall && a.lane === t) { a.hall = true; a.at = 0; } }); }
        }
      }
      if (!open(l)) return;
      if (l.hold >= holdNeed(s) - 0.01) { l.hold = r2(l.hold - holdNeed(s)); ev.push({ k: "grille-tenue", t }); } else l.left--;
      if (l.left <= 0) { ev.push({ k: "grille-tombe", t }); s.agents.forEach((a) => { if (!a.hall && a.lane === t) { a.hall = true; a.at = 0; } }); }
    });
    const ok = saved(s) >= need(s), hope = saved(s) + s.lanes.filter(open).length >= need(s);
    if (s.lanes.every((l) => !open(l)) || !hope || s.round >= s.rounds + 6) return { state: s, events: ev, outcome: end(s, ok) };
    s.round++; s.rounds = Math.max(s.rounds, s.round);
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    return { round: s.round, rounds: s.rounds, need: need(s), saved: saved(s), carry: carry(s), holdNeed: holdNeed(s), lanes: s.lanes.map((l) => ({ ...lieu(l.topic), depth: l.depth, mate: l.mate, left: l.left, hold: l.hold, load: l.load })), agents: s.agents.map((a) => ({ hall: a.hall, lane: a.lane, at: a.at, given: a.given })), can: seat === null ? { entrer: [], tenir: [], avancer: false, ramener: false, revenir: false } : can(s, seat) };
  },
};
function end(s: SauvetageState, won: boolean) {
  return bilan({ reason: won ? "tous-revenus" : "grille-close", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.round <= s.rounds - 3) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => saved(s) >= need(s) - 1 && s.agents[i]!.right > 0 });
}
