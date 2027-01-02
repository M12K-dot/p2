/**
 * Les Missions collectives (ensemble). Un convoi doit arriver au phare avant la nuit. À chaque étape, trois
 * tâches de matières différentes, et toutes doivent être finies pour repartir. On ne peut pas faire deux fois
 * de suite la même tâche : il faut se relayer. Quand trois tâches avancent dans la même manche, le convoi prend de l'élan.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { carnet, cent, charge, eleves, finCommune, mains, mieux, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const MissionsRules = z.object({
  rounds: z.int().min(5).max(16).default(9), shortRounds: z.int().min(4).max(10).default(6), legs: z.int().min(2).max(7).default(4), shortLegs: z.int().min(1).max(5).default(3), need: z.number().min(0.1).max(1.5).default(0.36), alone: z.number().min(0.3).max(1).default(0.85), surge: z.number().min(0).max(2).default(0.3),
});
type R = z.infer<typeof MissionsRules>;
export const TACHES = 9;
export type Tache = { genre: number; sujet: number; besoin: number; fait: number };
export type MissionsState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; etape: number; etapes: number; taches: Tache[]; dernier: (number | null)[]; aide: boolean[]; sujets: Topic[] };
export type MissionsChoice = { t: number };
export type MissionsView = { round: number; rounds: number; sujets: Sujet[]; etape: number; etapes: number; taches: Tache[]; /** La tâche que chacun vient de faire. */ dernier: (number | null)[]; open: number[]; mine: number | null };
function poser(s: MissionsState, r: Rng) { const g = r.shuffle(Array.from({ length: TACHES }, (_, i) => i)); s.taches = [0, 1, 2].map((k) => ({ genre: g[k]!, sujet: (s.etape * 3 + k) % s.sujets.length, besoin: charge(s.mains, s.r.need * (s.variant === "tempete" && k === s.etape % 3 ? 1.3 : 1), 0.5), fait: 0 })); s.dernier = s.dernier.map(() => null); }
const reste = (s: MissionsState) => s.taches.flatMap((t, k) => (t.fait < t.besoin ? [k] : [])), libres = (s: MissionsState, i: number) => { const a = reste(s), b = a.filter((k) => k !== s.dernier[i]); return b.length ? b : a; };
export const missions: Engine<MissionsState, MissionsChoice, MissionsView, R> = {
  rules: MissionsRules, variants: ["convoi", "tempete"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) { const r = new Rng(o.seed), s: MissionsState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, mains: mains(o) * (eleves(o) < 2 ? o.rules.alone : 1), c: carnet(o.seats.length), etape: 0, etapes: o.short ? o.rules.shortLegs : o.rules.legs, taches: [], dernier: o.seats.map(() => null), aide: o.seats.map(() => false), sujets: drawTopics(o.topics, 15, r) }; poser(s, r); return s; },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, i, raw) { const t = nombre(raw, "t", 3); if (!reste(s).includes(t)) throw new RuleError("tache-finie"); if (!libres(s, i).includes(t)) throw new RuleError("au-suivant"); return { t }; },
  demand: (s, _i, c) => ({ topic: s.sujets[s.taches[c.t]!.sujet]!.id, difficulty: s.base }),
  bot(s, i, r) { return { t: mieux(libres(s, i), (k) => (s.taches[k]!.besoin - s.taches[k]!.fait) / s.mains + r.next() * 0.5, r) }; },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = []; noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m)), on = new Set(ok.map((m) => m.choice!.t)), surge = on.size >= 3 ? s.r.surge * s.mains * s.r.need : 0;
    for (const m of ok) { s.dernier[m.seat] = m.choice!.t; s.aide[m.seat] = true; ev.push({ k: "tache", s: m.seat, t: m.choice!.t }); }
    const ajout = s.taches.map((t, k) => t.fait + sum(ok.filter((m) => m.choice!.t === k).map(val)) + (on.has(k) ? surge : 0));
    s.taches.forEach((t, k) => { const was = t.fait >= t.besoin; t.fait = cent(Math.min(t.besoin, ajout[k]!)); if (!was && t.fait >= t.besoin) ev.push({ k: "tache-finie", t: k }); });
    // ce qui dépasse d'une tâche finie sert à celle qui en manque le plus
    let trop = cent(sum(s.taches.map((t, k) => Math.max(0, (ajout[k] ?? 0) - t.besoin)))); for (const k of reste(s).sort((a, b) => s.taches[a]!.fait / s.taches[a]!.besoin - s.taches[b]!.fait / s.taches[b]!.besoin)) { if (trop <= 0) break; const t = s.taches[k]!, n = Math.min(trop, t.besoin - t.fait); t.fait = cent(t.fait + n); trop = cent(trop - n); if (t.fait >= t.besoin) ev.push({ k: "tache-finie", t: k }); }
    if (surge) ev.push({ k: "elan" });
    if (!reste(s).length) { s.etape++; ev.push({ k: "etape", n: s.etape }); if (s.etape >= s.etapes) return { state: s, events: ev, outcome: finCommune(s.c, true, "convoi-arrive", () => s.round < s.rounds || s.aide.every(Boolean)) }; poser(s, r); }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "nuit-tombee", () => false) };
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, sujets: sujets(s.taches.map((t) => s.sujets[t.sujet]!)), etape: s.etape, etapes: s.etapes, taches: s.taches.map((t) => ({ ...t })), dernier: [...s.dernier], open: seat === null ? [] : libres(s, seat), mine: seat }),
};
export const apportMissions = (s: MissionsState, i: number): Apport[] => [{ k: "mission", i: 0, n: s.c.justes[i]! }];
