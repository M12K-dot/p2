/**
 * La Conquête des territoires (camps). Seize îles de la carte commune. Chaque manche, on envoie une
 * expédition vers une île qu'on touche, avec plus ou moins d'élan : plus d'élan, question plus dure.
 * L'influence s'ajoute pendant deux manches, une semaine ; à la fin de la semaine, l'île revient au
 * camp qui y pèse le plus. La force d'un camp est une moyenne, jamais un nombre de joueurs.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { ilesDe, voisines } from "./carte";
import { camps, carnet, cent, dur, finRang, mieux, nombre, noter, parTete, regard, sujets, val, type Apport, type Carnet, type Enseigne, type Sujet } from "./commun";

export const ConqueteRules = z.object({
  weeks: z.int().min(3).max(8).default(5), shortWeeks: z.int().min(2).max(5).default(3), days: z.int().min(1).max(3).default(2),
  hold: z.number().min(0).max(3).default(0.9), free: z.number().min(0).max(2).default(0.4), rich: z.int().min(1).max(4).default(2), home: z.number().min(0).max(5).default(3),
});
type R = z.infer<typeof ConqueteRules>;
export type ConqueteState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; c: Carnet; cite: number[]; camp: number[]; ens: Enseigne[]; iles: number[]; valeur: number[]; a: number[]; poids: number[][]; sujets: Topic[] };
export type ConqueteChoice = { at: number; force: number };
export type ConqueteView = { round: number; rounds: number; days: number; jour: number; sujets: Sujet[]; iles: number[]; valeur: number[]; a: number[]; /** Influence de la semaine, par île et par camp ; celle des autres est cachée dans la brume. */ poids: number[][]; voile: boolean; ens: Enseigne[]; camp: number[]; scores: number[]; open: number[]; mine: number | null; hold: number };
const COINS = [0, 3, 12, 15], near = voisines(4, 4);
const atteint = (s: ConqueteState, k: number) => s.a.flatMap((o, i) => (o === k || near[i]!.some((j) => s.a[j] === k) ? [i] : []));
const score = (s: ConqueteState) => s.cite.map((_, k) => sum(s.a.map((o, i) => (o === k ? s.valeur[i]! : 0))));
const sujet = (s: ConqueteState, i: number) => s.sujets[(i + s.round - 1) % s.sujets.length]!;
export const conquete: Engine<ConqueteState, ConqueteChoice, ConqueteView, R> = {
  rules: ConqueteRules, variants: ["archipel", "brume"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o), { cite, camp } = camps(o, 4, r), iles = ilesDe(r.int(0, 2)), coins = r.shuffle(COINS);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: (o.short ? o.rules.shortWeeks : o.rules.weeks) * o.rules.days, c: carnet(o.seats.length), cite, camp, ens: cite.map((c) => g.cites[c]!.ens), iles, valeur: iles.map((_, i) => ([5, 6, 9, 10].includes(i) && r.next() < 0.7 ? o.rules.rich : 1)), a: iles.map((_, i) => coins.indexOf(i)), poids: iles.map(() => cite.map(() => 0)), sujets: drawTopics(o.topics, 17, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.camp[i]!, shares: (s, a, b) => s.camp[a] === s.camp[b],
  check(s, i, raw) { const at = nombre(raw, "at", 16), force = nombre(raw, "force", 4); if (!force) throw new RuleError("invalide"); if (!atteint(s, s.camp[i]!).includes(at)) throw new RuleError("ile-trop-loin"); return { at, force }; },
  demand: (s, _i, c) => ({ topic: sujet(s, c.at).id, difficulty: dur(s.base, c.force - 1) }),
  bot(s, i, r) {
    const k = s.camp[i]!, at = mieux(atteint(s, k), (x) => { const w = s.poids[x]!, top = Math.max(...w.map((v, j) => (j === k ? 0 : v))); return (s.a[x] === k ? (top > w[k]! && !COINS.includes(x) ? 1.2 : -1) : s.a[x]! >= 0 ? (COINS.includes(x) ? 0.1 : 0.9) : 1.3) * s.valeur[x]! + w[k]! * 0.5 + r.next(); }, r);
    return { at, force: r.int(1, 3) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = []; noter(s.c, moves, () => true, ev);
    for (const m of moves) if (m.choice && hit(m)) { const k = s.camp[m.seat]!; s.poids[m.choice.at]![k] = cent(s.poids[m.choice.at]![k]! + val(m) * m.choice.force * parTete(s.camp, k)); ev.push({ k: "expedition", s: m.seat, t: m.choice.at, n: m.choice.force, o: k }); }
    if (s.round % s.r.days === 0) {
      s.a = s.a.map((o, i) => {
        const w = s.poids[i]!.map((x, k) => x + (k === o ? s.r.hold + (COINS.includes(i) ? s.r.home : 0) : 0)), top = Math.max(...w), best = w.flatMap((x, k) => (x >= top - 1e-9 ? [k] : []));
        if (best.length > 1 || (o < 0 && top < s.r.free) || best[0] === o || !s.poids[i]![best[0]!]) return o;
        ev.push({ k: o < 0 ? "ile-prise" : "ile-basculee", t: i, o: best[0]!, n: s.valeur[i]! }); return best[0]!;
      });
      s.poids = s.poids.map((w) => w.map(() => 0)); ev.push({ k: "semaine", n: s.round / s.r.days });
    }
    if (s.round >= s.rounds) { for (const [i, k] of s.camp.entries()) s.c.points[i] = score(s)[k]!; const sc = score(s), base = Math.min(...sc); return { state: s, events: ev, outcome: finRang(s.c, sc.map((x, k) => (x > base || sc.every((y) => y === x) ? (s.camp.some((c, i) => c === k && s.c.justes[i]! > 0) ? x : 0) : 0)), (i) => s.camp[i]!, 2, "iles-tenues") }; }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const mine = seat === null ? null : s.camp[seat]!, veil = s.variant === "brume";
    return { round: s.round, rounds: s.rounds, days: s.r.days, jour: ((s.round - 1) % s.r.days) + 1, sujets: sujets(s.a.map((_, i) => sujet(s, i))), iles: [...s.iles], valeur: [...s.valeur], a: [...s.a], poids: s.poids.map((w) => w.map((x, k) => (veil && k !== mine ? 0 : x))), voile: veil, ens: s.ens, camp: [...s.camp], scores: score(s), open: mine === null ? [] : atteint(s, mine), mine, hold: s.r.hold };
  },
};
export const apportConquete = (s: ConqueteState, i: number): Apport[] => { const k = s.camp[i]!, at = s.a.flatMap((o, x) => (o === k && !COINS.includes(x) ? [x] : [])), n = s.c.justes[i]!; return at.length && n ? [{ k: "influence", i: s.iles[at[i % at.length]!]!, n }] : []; };
