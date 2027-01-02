/**
 * Les Classes de personnages (ensemble). Première manche : chacun prend un métier, sans question. Puis la
 * troupe avance sur un sentier où trois obstacles attendent ; chacun demande des talents précis : force, vue,
 * soin, savoir. Une bonne réponse apporte les talents de son métier. Après deux réussites, le métier évolue, et l'on choisit sa branche.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, field, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { METIERS, carnet, cent, charge, eleves, finCommune, mains, mieux, nombre, noter, regard, sujets, val, type Apport, type Carnet, type Depart, type Sujet } from "./commun";

export const MetiersRules = z.object({
  rounds: z.int().min(6).max(16).default(9), shortRounds: z.int().min(4).max(10).default(6), steps: z.int().min(2).max(12).default(6), shortSteps: z.int().min(1).max(8).default(3), need: z.number().min(0.2).max(3).default(0.59), alone: z.number().min(0.3).max(1).default(0.72), grow: z.int().min(1).max(6).default(2), spare: z.number().min(0).max(1).default(0.4),
});
type R = z.infer<typeof MetiersRules>;
export const TALENTS = 4, OBSTACLES = 8;
/** Talents apportés par métier : au départ, puis dans ses deux branches. Force, vue, soin, savoir. */
export const ARBRE: readonly (readonly [readonly number[], readonly number[], readonly number[]])[] = [
  [[1, 0, 0, 0], [1.8, 0, 0, 0], [1, 0, 0, 1]], [[0, 1, 0, 0], [0, 1.8, 0, 0], [1, 1, 0, 0]], [[0, 0, 1, 0], [0, 0, 1.8, 0], [0, 0, 1, 1]],
  [[0, 0, 0, 1], [0, 0, 0, 1.8], [0, 1, 0, 1]], [[0, 0.6, 0.6, 0], [0, 1, 1, 0], [0, 0.6, 0.6, 0.8]], [[0.6, 0, 0.6, 0], [1, 0, 1, 0], [0.8, 0.6, 0.6, 0]],
];
export type Obstacle = { genre: number; besoin: number[]; fait: number[]; sujet: number };
export type MetiersState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; metier: (number | null)[]; conseil: number[]; branche: (number | null)[]; pas: number; but: number; obstacles: Obstacle[]; venus: number; sujets: Topic[] };
export type MetiersChoice = { metier: number } | { o: number; branche: number | null };
export type MetiersView = { round: number; rounds: number; grow: number; spare: number; sujets: Sujet[]; metier: (number | null)[]; conseil: number | null; branche: (number | null)[]; reussites: number[]; pas: number; but: number; obstacles: Obstacle[]; /** Vrai quand ce siège doit choisir sa branche. */ evolue: boolean; mine: number | null };
export const talents = (metier: number, branche: number | null): readonly number[] => ARBRE[metier]![branche === null ? 0 : branche + 1]!;
const pret = (s: MetiersState, i: number) => s.branche[i] === null && s.c.justes[i]! >= s.r.grow;
function venir(s: MetiersState, r: Rng) {
  while (s.obstacles.length < 3) { const two = r.shuffle([0, 1, 2, 3]), w = [0, 0, 0, 0], hard = 1 + 0.12 * (s.venus % 3), split = r.pick([0.5, 0.65]); w[two[0]!] = charge(s.mains, s.r.need * hard * split, 0.5); w[two[1]!] = charge(s.mains, s.r.need * hard * (1 - split), 0.5); if (s.variant === "brouillard" && s.venus % 2) { w[two[2]!] = 0.5; } s.obstacles.push({ genre: r.int(0, OBSTACLES - 1), besoin: w, fait: [0, 0, 0, 0], sujet: s.venus++ % s.sujets.length }); }
}
/** Ce qu'apporte une réussite à un obstacle : ses talents utiles, et un petit coup de main pour le reste. */
function apporter(o: Obstacle, t: readonly number[], v: number, spare: number): number[] {
  const lack = o.besoin.map((n, k) => Math.max(0, n - o.fait[k]!)), give = t.map((x, k) => Math.min(lack[k]!, x * v)), lost = sum(t.map((x, k) => x * v - give[k]!)) * spare; if (lost > 0) { const k = lack.map((n, j) => n - give[j]!).reduce((b, n, j, a) => (n > a[b]! ? j : b), 0); give[k] = Math.min(lack[k]!, give[k]! + lost); } return give;
}
export const metiers: Engine<MetiersState, MetiersChoice, MetiersView, R> = {
  rules: MetiersRules, variants: ["sentier", "brouillard"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o as Depart<unknown>), turn = r.shuffle([0, 1, 2, 3, 4, 5]);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, mains: mains(o) * (eleves(o) < 2 ? o.rules.alone : 1), c: carnet(o.seats.length), metier: o.seats.map(() => null), conseil: o.seats.map((_, i) => g.sieges[i]?.metier ?? turn[i % METIERS]!), branche: o.seats.map(() => null), pas: 0, but: o.short ? o.rules.shortSteps : o.rules.steps, obstacles: [], venus: 0, sujets: drawTopics(o.topics, 14, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, i, raw) { if (s.round === 1) return { metier: nombre(raw, "metier", METIERS) }; const o = nombre(raw, "o", s.obstacles.length); if (!pret(s, i)) return { o, branche: null }; if (field(raw, "branche") === undefined || field(raw, "branche") === null) throw new RuleError("choisis-ta-branche"); return { o, branche: nombre(raw, "branche", 2) }; },
  demand: (s, _i, c) => ("o" in c ? { topic: s.sujets[s.obstacles[c.o]!.sujet]!.id, difficulty: s.base } : null),
  bot(s, i, r) {
    if (s.round === 1) return { metier: s.conseil[i]! }; const b = pret(s, i) ? r.int(0, 1) : s.branche[i]!, t = talents(s.metier[i]!, b), o = mieux(s.obstacles.map((_, k) => k), (k) => { const q = s.obstacles[k]!, left = sum(q.besoin) - sum(q.fait); return sum(apporter(q, t, 1, s.r.spare)) * 2 + 1 / (left + 1) + r.next() * 0.3; }, r); return { o, branche: pret(s, i) ? b : null };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.round === 1) { for (const m of moves) { const c = m.choice && "metier" in m.choice ? m.choice.metier : s.conseil[m.seat]!; s.metier[m.seat] = c; if (m.choice) ev.push({ k: "metier", s: m.seat, n: c }); } s.metier = s.metier.map((x, i) => x ?? s.conseil[i]!); s.round++; venir(s, r); return { state: s, events: ev, outcome: null }; }
    for (const m of moves) if (m.choice && "o" in m.choice && m.choice.branche !== null && hit(m)) { s.branche[m.seat] = m.choice.branche; ev.push({ k: "evolue", s: m.seat, n: s.metier[m.seat]!, t: m.choice.branche }); }
    noter(s.c, moves, () => true, ev); const done = new Set<number>();
    for (const m of moves) if (m.choice && "o" in m.choice && hit(m)) { const o = s.obstacles[m.choice.o]!, g = apporter(o, talents(s.metier[m.seat]!, s.branche[m.seat]!), val(m), s.r.spare); o.fait = o.fait.map((x, k) => cent(x + g[k]!)); ev.push({ k: "talent", s: m.seat, t: m.choice.o, n: s.metier[m.seat]! }); }
    s.obstacles.forEach((o, k) => { if (o.besoin.every((n, j) => o.fait[j]! >= n - 0.01)) { done.add(k); s.pas++; ev.push({ k: "franchi", t: k, n: o.genre }); } });
    if (s.pas >= s.but) return { state: s, events: ev, outcome: finCommune(s.c, true, "sentier-ouvert", (i) => s.round < s.rounds || s.branche[i] !== null) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "sentier-ferme", () => false) };
    s.obstacles = s.obstacles.filter((_, k) => !done.has(k)); s.round++; venir(s, r); return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, grow: s.r.grow, spare: s.r.spare, sujets: sujets(s.obstacles.map((o) => s.sujets[o.sujet]!)), metier: [...s.metier], conseil: seat === null ? null : s.conseil[seat]!, branche: [...s.branche], reussites: [...s.c.justes], pas: s.pas, but: s.but, obstacles: s.obstacles.map((o) => ({ ...o, besoin: [...o.besoin], fait: [...o.fait] })), evolue: seat !== null && s.round > 1 && pret(s, seat), mine: seat }),
};
export const apportMetiers = (s: MetiersState, i: number): Apport[] => (s.metier[i] === null ? [] : [{ k: "metier", i: s.metier[i]!, n: s.c.justes[i]! }]);
