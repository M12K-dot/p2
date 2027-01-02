/**
 * Le Gouvernement (ensemble). Un mandat commence par une élection, sans question : trois figures de la
 * cité, chacune portée vers un domaine. Puis on vote les lois. Une bonne réponse rend le bulletin
 * valable. Trois lois au plus restent en vigueur, et la plus ancienne cède la place. Les besoins de la
 * cité sont annoncés à l'avance. À la fin, les quatre jauges doivent tenir.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { carnet, eleves, finCommune, mieux, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const GouvernementRules = z.object({
  terms: z.int().min(2).max(5).default(3), shortTerms: z.int().min(1).max(3).default(2), votes: z.int().min(2).max(4).default(3),
  start: z.int().min(2).max(8).default(5), floor: z.int().min(1).max(6).default(3), want: z.int().min(1).max(5).default(3), slots: z.int().min(2).max(4).default(3), lead: z.int().min(0).max(3).default(1), alone: z.int().min(0).max(4).default(2),
});
type R = z.infer<typeof GouvernementRules>;
/** Effet de chaque loi à chaque séance : vivres, savoir, trésor, entente. */
export const LOIS: readonly (readonly [number, number, number, number])[] = [[2, 0, -1, 0], [0, 2, -1, 0], [0, 0, 2, -1], [-1, 0, 0, 2], [1, 0, 0, 1], [0, 1, 0, 1], [2, 0, 1, -1], [0, 1, 2, -1], [1, 1, -1, 0], [0, -1, 1, 1], [2, -1, 0, 0], [0, 2, 0, -1]];
export const FIGURES = 6, JAUGES = 4, MAX = 10;
export type GouvernementState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; c: Carnet; jauges: number[]; lois: number[]; chef: number | null; candidats: number[]; projets: number[]; paquet: number[]; /** Par manche : la jauge que la vie de la cité entame. */ besoins: { j: number; n: number }[][]; sujets: Topic[]; votees: number };
export type GouvernementChoice = { figure: number } | { loi: number };
export type GouvernementView = { round: number; rounds: number; floor: number; lead: number; slots: number; sujets: Sujet[]; jauges: number[]; lois: number[]; chef: number | null; candidats: number[]; projets: number[]; /** Besoins de cette manche et de la suivante. */ besoins: { j: number; n: number }[][]; mine: number | null };
const cycle = (r: R) => r.votes + 1, election = (s: GouvernementState) => (s.round - 1) % cycle(s.r) === 0;
/** Le domaine que porte une figure. */
export const domaine = (f: number) => f % JAUGES;
function tirer(s: GouvernementState, r: Rng) {
  if (election(s)) { s.candidats = r.shuffle(Array.from({ length: FIGURES }, (_, i) => i).filter((f) => f !== s.chef)).slice(0, 3); s.projets = []; return; }
  s.candidats = []; s.projets = []; while (s.projets.length < 3) { if (!s.paquet.length) s.paquet = r.shuffle(LOIS.map((_, i) => i)); const l = s.paquet.pop()!; if (!s.lois.includes(l) && !s.projets.includes(l)) s.projets.push(l); }
}
export const gouvernement: Engine<GouvernementState, GouvernementChoice, GouvernementView, R> = {
  rules: GouvernementRules, variants: ["paisible", "secousses"], seats: { min: 1, max: 40, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = (o.short ? o.rules.shortTerms : o.rules.terms) * cycle(o.rules), hard = o.variant === "secousses"; let last = -1;
    // chaque jauge revient à tour de rôle, et jamais deux fois de suite
    let sac: number[] = []; const need = (n: number) => { if (!sac.length) sac = r.shuffle([0, 1, 2, 3]); let k = sac.findIndex((x) => x !== last); if (k < 0) k = 0; last = sac.splice(k, 1)[0]!; return { j: last, n }; };
    const besoins = Array.from({ length: rounds }, (_, i) => (i % cycle(o.rules) === 0 ? [] : hard && i % 3 === 2 ? [need(o.rules.want), need(o.rules.want - 1)] : [need(o.rules.want)]));
    const s: GouvernementState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, c: carnet(o.seats.length), jauges: [0, 1, 2, 3].map(() => o.rules.start + (eleves(o) < 2 ? o.rules.alone : 0)), lois: [], chef: null, candidats: [], projets: [], paquet: r.shuffle(LOIS.map((_, i) => i)), besoins, sujets: drawTopics(o.topics, 11, r), votees: 0 };
    tirer(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, _i, raw) { if (election(s)) { const figure = nombre(raw, "figure", FIGURES); if (!s.candidats.includes(figure)) throw new RuleError("invalide"); return { figure }; } const loi = nombre(raw, "loi", LOIS.length); if (!s.projets.includes(loi)) throw new RuleError("invalide"); return { loi }; },
  demand: (s, _i, c) => ("loi" in c ? { topic: s.sujets[(s.projets.indexOf(c.loi) + s.round * 3) % s.sujets.length]!.id, difficulty: s.base } : null),
  bot(s, _i, r) {
    const soon = [...(s.besoins[s.round - 1] ?? []), ...(s.besoins[s.round] ?? [])], low = s.jauges.map((x, j) => x - sum(soon.filter((b) => b.j === j).map((b) => b.n)) + sum(s.lois.map((l) => LOIS[l]![j]!)) * 2), worth = (e: readonly number[]) => sum(e.map((n, j) => n * (low[j]! < 3 ? 3 : low[j]! < 6 ? 1.2 : 0.3)));
    return election(s) ? { figure: mieux(s.candidats, (f) => 9 - low[domaine(f)]! + r.next() * 3, r) } : { loi: mieux(s.projets, (l) => worth(LOIS[l]!) + r.next() * 2, r) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    if (election(s)) { s.chef = mieux(s.candidats, (f) => moves.filter((m) => m.choice && "figure" in m.choice && m.choice.figure === f).length, r); ev.push({ k: "elue", n: s.chef }); s.round++; tirer(s, r); return { state: s, events: ev, outcome: null }; }
    noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m));
    for (const m of ok) ev.push({ k: "bulletin", s: m.seat, n: (m.choice as { loi: number }).loi });
    if (ok.length) {
      const l = mieux(s.projets, (p) => sum(ok.filter((m) => (m.choice as { loi: number }).loi === p).map(val)), r); s.lois.push(l); s.votees++; ev.push({ k: "loi", n: l });
      if (s.lois.length > s.r.slots) ev.push({ k: "loi-sortie", n: s.lois.shift()! });
      // le conseil a siégé : les lois en vigueur et la figure élue font leur effet
      [0, 1, 2, 3].forEach((j) => { const n = sum(s.lois.map((x) => LOIS[x]![j]!)) + (s.chef !== null && domaine(s.chef) === j ? s.r.lead : 0); if (n) { s.jauges[j] = clamp(s.jauges[j]! + n, 0, MAX); ev.push({ k: n > 0 ? "jauge-monte" : "jauge-baisse", t: j, n: Math.abs(n) }); } });
    } else ev.push({ k: "pas-siege" });
    for (const b of s.besoins[s.round - 1]!) { s.jauges[b.j] = clamp(s.jauges[b.j]! - b.n, 0, MAX); ev.push({ k: "besoin", t: b.j, n: b.n }); }
    if (s.round >= s.rounds) { const won = s.jauges.every((x) => x >= s.r.floor); return { state: s, events: ev, outcome: finCommune(s.c, won, won ? "cite-debout" : "cite-manque", () => s.jauges.every((x) => x >= s.r.floor + 2)) }; }
    s.round++; tirer(s, r); return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, floor: s.r.floor, lead: s.r.lead, slots: s.r.slots, sujets: sujets(s.projets.map((_, k) => s.sujets[(k + s.round * 3) % s.sujets.length]!)), jauges: [...s.jauges], lois: [...s.lois], chef: s.chef, candidats: [...s.candidats], projets: [...s.projets], besoins: s.besoins.slice(s.round - 1, s.round + 1), mine: seat }),
};
export const apportGouvernement = (s: GouvernementState, i: number): Apport[] => [{ k: "entente", i: 0, n: s.c.justes[i]! }];
