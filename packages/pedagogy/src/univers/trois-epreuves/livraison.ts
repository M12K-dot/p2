/**
 * Mission de Livraison (exploration). Une jarre de porcelaine à porter de l'autre côté du val,
 * à trois, et chaque erreur la fêle.
 *
 * À chaque manche, chacun prend un rôle : porter (la jarre avance), ouvrir la voie (une fêlure
 * évitée, et un pas de plus), caler (question facile : une fêlure réparée, un tampon pour la
 * suite). Sans porteur, rien ne bouge. À plusieurs porteurs, on va plus vite et l'on risque
 * plus. Le terrain est annoncé : un pont de lianes pardonne moins qu'un sentier.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, rangs, releve } from "./trio";

export const LivraisonRules = z.object({ steps: z.int().min(5).max(16).default(11), shortSteps: z.int().min(4).max(12).default(8), path: z.int().min(2).max(60).default(22), slope: z.int().min(2).max(60).default(32), ford: z.int().min(2).max(70).default(42), bridge: z.int().min(2).max(80).default(55), mend: z.int().min(0).max(30).default(5), slack: z.int().min(0).max(10).default(1) });
type R = z.infer<typeof LivraisonRules>;
export const TERRAINS = ["sentier", "pente", "gue", "pont"] as const;
export type Terrain = (typeof TERRAINS)[number];
export const ROLES = ["porter", "ouvrir", "caler"] as const;
export type RolePorteur = (typeof ROLES)[number];
type Equipe = { at: number; state: number; pads: number; arrived: number | null; broken: boolean };
export type LivraisonState = { r: R; base: Difficulty; variant: string; round: number; rounds: number; steps: number; way: { land: Terrain; topic: number }[]; topics: Topic[]; teams: Equipe[]; agents: { right: number; carried: number }[] };
export type LivraisonChoice = { role: RolePorteur };
export type LivraisonView = { round: number; rounds: number; steps: number; mine: number | null; way: { land: Terrain; topic: string; subject: string; risk: number }[]; teams: { at: number; state: number; pads: number; arrived: boolean; broken: boolean }[]; agents: { right: number }[] };
const risk = (s: Pick<LivraisonState, "r" | "variant">, l: Terrain) => Math.round({ sentier: s.r.path, pente: s.r.slope, gue: s.r.ford, pont: s.r.bridge }[l] * (s.variant === "verre" ? 1.5 : 1));

export const livraison: Engine<LivraisonState, LivraisonChoice, LivraisonView, R> = {
  rules: LivraisonRules, variants: ["porcelaine", "verre"], seats: { min: 1, max: 30, fill: 3 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), steps = o.short ? o.rules.shortSteps : o.rules.steps, topics = drawTopics(o.topics, 6, r), way = Array.from({ length: steps }, (_, i) => ({ land: (i === 0 ? "sentier" : r.pick(["sentier", "sentier", "pente", "pente", "gue", "pont"] as const)) as Terrain, topic: r.int(0, topics.length - 1) }));
    return { r: o.rules, base: o.difficulty, variant: o.variant, round: 1, rounds: Math.ceil(steps * (o.seats.length === 1 ? 1.7 : 0.75)) + o.rules.slack, steps, way, topics, teams: Array.from({ length: equipes(o.seats.length) }, () => ({ at: 0, state: 100, pads: 0, arrived: null, broken: false })), agents: o.seats.map(() => ({ right: 0, carried: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => { const t = s.teams[equipe(i)]!; return t.arrived === null && !t.broken; },
  check(_s, _i, raw) { const role = ROLES.find((x) => x === field(raw, "role")); if (!role) throw new RuleError("invalide"); return { role }; },
  demand(s, i, c) {
    if (c.role === "caler") return { topic: null, difficulty: levelOf(s.base - 1) };
    const w = s.way[Math.min(s.steps - 1, s.teams[equipe(i)]!.at + (c.role === "ouvrir" ? 1 : 0))]!;
    return { topic: s.topics[w.topic]!.id, difficulty: levelOf(s.base + (c.role === "porter" && w.land === "pont" ? 1 : 0)) };
  },
  bot(s, i, r) {
    const t = s.teams[equipe(i)]!, me = (i + s.round) % 3, alone = membres(s.agents.length, equipe(i)).length === 1;
    if (alone) return { role: t.state < 45 && r.next() < 0.5 ? "caler" : "porter" };
    return { role: me === 0 ? "porter" : me === 1 ? "ouvrir" : t.state < 70 || t.pads === 0 ? (r.next() < 0.6 ? "caler" : "porter") : "porter" };
  },
  shares: memeEquipe,
  resolve(prev, moves) {
    const s = clone(prev), { joue, ev } = releve(moves, equipe, (k) => membres(s.agents.length, k));
    for (const m of joue) if (m.choice && hit(m)) s.agents[m.seat]!.right++;
    s.teams.forEach((t, k) => {
      if (t.arrived !== null || t.broken) return;
      const here = joue.filter((m) => equipe(m.seat) === k && m.choice), of = (x: RolePorteur, ok: boolean) => here.filter((m) => m.choice!.role === x && hit(m) === ok), up = of("porter", true), slip = of("porter", false), open = of("ouvrir", true), lost = of("ouvrir", false), mend = of("caler", true), harm = risk(s, s.way[Math.min(s.steps - 1, t.at)]!.land);
      for (const m of open) ev.push({ k: "ouvre", s: m.seat, t: k });
      let shield = open.length;
      for (const m of slip) { if (shield > 0) { shield--; ev.push({ k: "sauve", s: m.seat, t: k }); } else if (t.pads > 0) { t.pads--; ev.push({ k: "tampon", s: m.seat, t: k }); } else { t.state = Math.max(0, t.state - harm); ev.push({ k: "fele", s: m.seat, t: k, n: harm }); } }
      for (const m of lost) { const n = Math.round(harm / 3); t.state = Math.max(0, t.state - n); ev.push({ k: "heurte", s: m.seat, t: k, n }); }
      if (t.state <= 0) { t.broken = true; ev.push({ k: "brisee", t: k }); return; }
      for (const m of mend) { t.state = Math.min(100, t.state + s.r.mend); t.pads = Math.min(2, t.pads + 1); ev.push({ k: "cale", s: m.seat, t: k, n: s.r.mend }); }
      if (up.length) { const go = up.length >= 2 || open.length ? 2 : 1; t.at = Math.min(s.steps, t.at + go); for (const m of up) { s.agents[m.seat]!.carried += go; ev.push({ k: "porte", s: m.seat, t: k }); } ev.push({ k: "avance", s: up[0]!.seat, t: k, n: go }); } else ev.push({ k: "arret", t: k });
      if (t.at >= s.steps) { t.arrived = s.round; ev.push({ k: "livre", t: k, n: t.state }); }
    });
    const over = s.teams.every((t) => t.arrived !== null || t.broken);
    if (!over && s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    if (!over) ev.push({ k: "soir" });
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    return { round: s.round, rounds: s.rounds, steps: s.steps, mine: seat === null ? null : equipe(seat), way: s.way.map((w) => ({ land: w.land, topic: s.topics[w.topic]!.label, subject: s.topics[w.topic]!.subject, risk: risk(s, w.land) })), teams: s.teams.map((t) => ({ at: t.at, state: t.state, pads: t.pads, arrived: t.arrived !== null, broken: t.broken })), agents: s.agents.map((a) => ({ right: a.right })) };
  },
};

function end(s: LivraisonState): Outcome {
  const val = s.teams.map((t) => (t.arrived !== null ? 200 + t.state - t.arrived : t.at)), rank = rangs(val), won = s.teams.some((t) => t.arrived !== null);
  return { won, reason: won ? "jarre-livree" : s.teams.every((t) => t.broken) ? "jarre-brisee" : "soir-tombe", results: s.agents.map((a, i) => { const t = s.teams[equipe(i)]!, ok = t.arrived !== null && a.right > 0; return { seat: i, won: ok, rank: rank[equipe(i)]!, score: (t.arrived !== null ? 20 + Math.round(t.state / 2) : t.at * 2) + a.right * 3, stars: etoiles(ok, t.state >= 60, t.state >= 85) }; }) };
}
