/**
 * Les Vingt Fragments (exploration, coopératif). Une cloche brisée en vingt fragments, quatre dans
 * chacun des cinq sanctuaires. Au bout, le Sonneur, un fléau qui porte ce qu'il en reste.
 *
 * Chaque fragment trouvé renforce vos coups, mais fait aussi sonner la cloche : le Sonneur grandit avec
 * votre collection. Un sanctuaire complet donne un don. On décide ensemble quand le défier : trop tôt on
 * manque de force, trop tard il en a trop. Et il assourdit toujours le dernier sanctuaire utilisé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { N, SEALS } from "./noms";
import { together } from "./souffle";

export const FragmentsRules = z.object({
  rounds: z.int().min(8).max(22).default(15), shortRounds: z.int().min(6).max(14).default(10), /** Réussites pour un fragment, par joueur. */ need: z.number().min(0.05).max(1).default(0.3), power: z.int().min(2).max(20).default(5), /** Force en plus par fragment du sanctuaire frappé. */ each: z.number().min(0.1).max(1.5).default(0.5),
  /** Vie du Sonneur, par joueur, puis par fragment trouvé. */ life: z.number().min(5).max(80).default(24), shortLife: z.number().min(5).max(60).default(16), grow: z.number().min(0).max(8).default(2.2), circle: z.number().min(1).max(10).default(3.5), assault: z.number().min(0.1).max(2).default(0.5), swell: z.number().min(0).max(0.3).default(0.05), /** Manches gardées pour le combat s'il s'éveille seul. */ late: z.int().min(3).max(8).default(5), gain: z.int().min(1).max(20).default(6),
});
type R = z.infer<typeof FragmentsRules>;
export type FragmentsState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; short: boolean; topics: Topic[]; frags: number[]; phase: "quete" | "combat"; hp: number; max: number; dull: number | null; circle: number; circleMax: number; agents: { points: number; right: number; found: number }[] };
export type FragmentsChoice = { act: "chercher"; at: number } | { act: "defier" } | { act: "frapper"; at: number };
export type FragmentsView = { round: number; rounds: number; phase: "quete" | "combat"; seals: { topic: string; subject: string; frags: number; force: number }[]; total: number; hp: number; max: number; /** Ce que serait sa vie si on le défiait maintenant. */ foreseen: number; dull: number | null; circle: number; circleMax: number; need: number; ready: number; wakes: number; agents: { points: number }[] };
const total = (s: FragmentsState) => sum(s.frags), full = (s: FragmentsState, k: number) => s.frags[k]! >= 4;
const need = (s: FragmentsState) => Math.max(1, Math.floor(s.agents.length * s.r.need)), ready = (s: FragmentsState) => Math.max(1, Math.ceil(s.agents.length / 2));
const wakes = (s: FragmentsState) => s.rounds - (s.variant === "veille" ? s.r.late + 2 : s.r.late);
const lifeNow = (s: FragmentsState) => Math.round(s.agents.length * (1 + 0.5 * Math.max(0, 1 - 3 / s.agents.length)) * ((s.short ? s.r.shortLife : s.r.life) + s.r.grow * total(s)));
/** Braise complète : les coups portent plus. */
const forceOf = (s: FragmentsState, k: number) => Math.round(s.r.power * (1 + s.r.each * s.frags[k]!) * (full(s, 1) ? 1.2 : 1) * 10) / 10;

export const fragments: Engine<FragmentsState, FragmentsChoice, FragmentsView, R> = {
  rules: FragmentsRules, variants: ["quete", "veille"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) { const r = new Rng(o.seed), circle = Math.round(2 + o.seats.length * o.rules.circle); return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, short: o.short, topics: drawTopics(o.topics, N, r), frags: SEALS.map(() => 0), phase: "quete", hp: 0, max: 0, dull: null, circle, circleMax: circle, agents: o.seats.map(() => ({ points: 0, right: 0, found: 0 })) }; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const act = field(raw, "act"); if (act === "defier") { if (s.phase !== "quete") throw new RuleError("deja-eveille"); if (!total(s)) throw new RuleError("aucun-fragment"); return { act }; }
    const at = asIndex(field(raw, "at"), N); if (act === "chercher") { if (s.phase !== "quete") throw new RuleError("deja-eveille"); if (full(s, at)) throw new RuleError("sanctuaire-complet"); return { act, at }; }
    if (act === "frapper") { if (s.phase !== "combat") throw new RuleError("il-dort"); if (s.dull === at) throw new RuleError("assourdi"); return { act, at }; } throw new RuleError("invalide");
  },
  // le souffle complet rend les questions du combat plus faciles
  demand: (s, _i, c) => (c.act === "defier" ? { topic: null, difficulty: s.base } : { topic: s.topics[c.at]!.id, difficulty: c.act === "frapper" && full(s, 4) ? levelOf(s.base - 1) : s.base }),
  bot(s, i, r) {
    if (s.phase === "combat") { const l = SEALS.map((_, k) => k).filter((k) => k !== s.dull).sort((a, b) => s.frags[b]! - s.frags[a]!); return { act: "frapper", at: l[0]! }; }
    const open = SEALS.map((_, k) => k).filter((k) => !full(s, k)), sets = SEALS.filter((_, k) => full(s, k)).length; if (!open.length || (sets >= 2 && r.next() < 0.8)) return { act: "defier" };
    // on complète avant de s'éparpiller
    const best = [...open].sort((a, b) => s.frags[b]! - s.frags[a]! || a - b); return { act: "chercher", at: best[r.next() < 0.7 ? 0 : Math.min(best.length - 1, 1 + (i % 2))]! };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], n = s.agents.length, by = new Map<number, number[]>(); let call = 0;
    for (const m of moves) {
      const c = m.choice; if (!c) continue; const a = s.agents[m.seat]!; if (!hit(m)) { ev.push({ k: "rate", s: m.seat }); continue; } a.right++;
      if (c.act === "defier") { call++; a.points += 3; ev.push({ k: "appelle", s: m.seat }); continue; }
      by.set(c.at, [...(by.get(c.at) ?? []), m.seat]); if (c.act === "chercher") { a.points += Math.round(s.r.gain * m.strength); ev.push({ k: "cherche", s: m.seat, t: c.at }); continue; }
      const d = Math.max(1, Math.round(forceOf(prev, c.at) * m.strength)); s.hp = Math.max(0, s.hp - d); a.points += d; ev.push({ k: "frappe", s: m.seat, t: c.at, n: d });
    }
    let won = false;
    if (prev.phase === "quete") {
      for (const [at, l] of by) { const g = clamp(Math.floor(l.length / need(s)), 0, 4 - s.frags[at]!); if (!g) { ev.push({ k: "tinte", t: at }); continue; } s.frags[at]! += g; for (const i of l) { s.agents[i]!.found++; s.agents[i]!.points += 2; } ev.push({ k: "fragment", t: at, n: g }); if (full(s, at)) { ev.push({ k: "complet", t: at }); if (at === 0 || at === 3) { s.circleMax += Math.ceil(n / 2); s.circle = s.circleMax; } } }
      if (call >= ready(s) || s.round >= wakes(s) || total(s) === 20) { s.phase = "combat"; s.max = s.hp = lifeNow(s); ev.push({ k: call >= ready(s) ? "defi" : "eveil", n: total(s) }); }
    } else {
      won = s.hp === 0; if (won) ev.push({ k: "sonneur-tombe" });
      else {
        // la racine complète le retient ; il assourdit le sanctuaire qui l'a le plus touché
        const d = Math.max(1, Math.round(n * s.r.assault * (1 + s.r.swell * total(s)) * (full(s, 2) ? 0.6 : 1))); s.circle = Math.max(0, s.circle - d); ev.push({ k: "glas", n: d });
        const top = [...by].sort((a, b) => b[1].length - a[1].length)[0]; s.dull = top ? top[0] : null; if (top) ev.push({ k: "assourdit", t: top[0] });
      }
    }
    const lost = !won && s.circle === 0, last = s.round >= s.rounds;
    if (won || lost || last) { if (!won) ev.push({ k: lost ? "cercle-rompu" : "aube" }); return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), won, won ? "cloche-refondue" : lost ? "cercle-rompu" : "aube", (i) => Number(s.circle >= s.circleMax / 2) + Number(SEALS.filter((_, k) => full(s, k)).length >= 2 && s.agents[i]!.found > 0)) }; }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({ round: s.round, rounds: s.rounds, phase: s.phase, seals: s.topics.map((t, k) => ({ topic: t.label, subject: t.subject, frags: s.frags[k]!, force: forceOf(s, k) })), total: total(s), hp: s.hp, max: s.max, foreseen: lifeNow(s), dull: s.dull, circle: s.circle, circleMax: s.circleMax, need: need(s), ready: ready(s), wakes: Math.max(0, wakes(s) - s.round + 1), agents: s.agents.map((a) => ({ points: a.points })) }),
};
