/**
 * Les Saisons du monde (chacun son île). Quatre saisons passent, deux manches chacune, dans un ordre affiché.
 * Chaque saison double un travail et en ferme un autre. Semer puis récolter, voyager puis bâtir : il faut
 * préparer la saison d'après pendant celle-ci.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { carnet, finRang, mieux, nombre, noter, sujets, type Apport, type Carnet, type Sujet } from "./commun";

export const SaisonsRules = z.object({
  turns: z.int().min(1).max(4).default(2), shortTurns: z.int().min(1).max(3).default(1), years: z.int().min(1).max(3).default(1), shortYears: z.int().min(1).max(3).default(1), gain: z.int().min(1).max(5).default(2), reap: z.int().min(1).max(8).default(3), build: z.int().min(1).max(6).default(2), crop: z.int().min(1).max(8).default(2), wall: z.int().min(1).max(8).default(3), start: z.int().min(0).max(6).default(1),
});
type R = z.infer<typeof SaisonsRules>;
/** Les pluies, les vents, les braises, les brumes. */
export const SAISONS = 4;
/** Les quatre travaux : semer, récolter, voyager, bâtir. */
export const TRAVAUX = 4;
/** Par saison : le travail doublé et le travail fermé. */
export const CYCLE: readonly { double: number; ferme: number }[] = [{ double: 0, ferme: 3 }, { double: 2, ferme: 0 }, { double: 1, ferme: 2 }, { double: 3, ferme: 1 }];
export type SaisonsState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; turns: number; c: Carnet; ordre: number[]; pousses: number[]; materiaux: number[]; score: number[]; maisons: number[]; sujets: Topic[] };
export type SaisonsChoice = { t: number };
export type SaisonsView = { round: number; rounds: number; turns: number; gain: number; reap: number; build: number; crop: number; wall: number; sujets: Sujet[]; /** Saisons à venir, celle-ci d'abord ; -1 : pas encore connue. */ ordre: number[]; rang: number; saison: number; pousses: number[]; materiaux: number[]; maisons: number[]; scores: number[]; open: number[]; mine: number | null };
const rang = (s: SaisonsState) => Math.floor((s.round - 1) / s.turns), saison = (s: SaisonsState) => s.ordre[Math.min(rang(s), s.ordre.length - 1)]!;
/** Ce que rapporterait un travail maintenant. */
export function rendement(v: { gain: number; reap: number; build: number; crop: number; wall: number }, sais: number, t: number, pousses: number, materiaux: number): { n: number; points: number } {
  const k = CYCLE[sais]!.double === t ? 2 : 1; if (t === 0 || t === 2) return { n: v.gain * k, points: 0 }; const n = t === 1 ? Math.min(pousses, v.reap * k) : Math.min(materiaux, v.build * k); return { n, points: n * (t === 1 ? v.crop : v.wall) };
}
const libres = (s: SaisonsState, i: number) => [0, 1, 2, 3].filter((t) => t !== CYCLE[saison(s)]!.ferme && (t !== 1 || s.pousses[i]! > 0) && (t !== 3 || s.materiaux[i]! > 0));
const sujet = (s: SaisonsState, t: number) => s.sujets[(t + s.round * 3) % s.sujets.length]!;
export const saisons: Engine<SaisonsState, SaisonsChoice, SaisonsView, R> = {
  rules: SaisonsRules, variants: ["almanach", "capricieuses"], seats: { min: 1, max: 30, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), years = o.short ? o.rules.shortYears : o.rules.years, turns = o.short ? o.rules.shortTurns : o.rules.turns, n = Math.max(years * SAISONS, o.short ? 6 : 0), ordre: number[] = []; while (ordre.length < n) { const next = r.shuffle([0, 1, 2, 3]); if (next[0] === ordre.at(-1)) next.push(next.shift()!); ordre.push(...next); } ordre.length = n;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: n * turns, turns, c: carnet(o.seats.length), ordre, pousses: o.seats.map(() => o.rules.start), materiaux: o.seats.map(() => o.rules.start), score: o.seats.map(() => 0), maisons: o.seats.map(() => 0), sujets: drawTopics(o.topics, 11, r) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => null,
  check(s, i, raw) { const t = nombre(raw, "t", TRAVAUX); if (t === CYCLE[saison(s)]!.ferme) throw new RuleError("hors-saison"); if (!libres(s, i).includes(t)) throw new RuleError("rien-a-travailler"); return { t }; },
  demand: (s, _i, c) => ({ topic: sujet(s, c.t).id, difficulty: s.base }),
  bot(s, i, r) {
    const left = s.rounds - s.round, next = s.ordre[rang(s) + 1]; return { t: mieux(libres(s, i), (t) => { const g = rendement(s.r, saison(s), t, s.pousses[i]!, s.materiaux[i]!); return (t === 1 || t === 3 ? g.points : left > 0 ? g.n * (t === 0 ? s.r.crop : s.r.wall) * 0.72 * (next !== undefined && CYCLE[next]!.double === t + 1 ? 1.25 : 1) : 0) + r.next() * 2.5; }, r) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], now = saison(s); noter(s.c, moves, () => true, ev);
    for (const m of moves) if (m.choice && hit(m)) { const i = m.seat, t = m.choice.t, g = rendement(s.r, now, t, s.pousses[i]!, s.materiaux[i]!); if (t === 0) s.pousses[i]! += g.n; else if (t === 2) s.materiaux[i]! += g.n; else if (t === 1) { s.pousses[i]! -= g.n; s.score[i]! += g.points; } else { s.materiaux[i]! -= g.n; s.score[i]! += g.points; s.maisons[i]! += g.n; } ev.push({ k: ["seme", "recolte", "voyage", "batit"][t]!, s: i, n: t === 0 || t === 2 ? g.n : g.points, t }); }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finRang(s.c, s.score, (i) => i, Math.max(1, Math.floor(s.score.length / 2)), "belle-annee", "ile-en-friche") };
    s.round++; if (saison(s) !== now) ev.push({ k: "saison", n: saison(s) }); return { state: s, events: ev, outcome: null };
  },
  view(s, seat) { const k = rang(s); return { round: s.round, rounds: s.rounds, turns: s.turns, gain: s.r.gain, reap: s.r.reap, build: s.r.build, crop: s.r.crop, wall: s.r.wall, sujets: sujets([0, 1, 2, 3].map((t) => sujet(s, t))), ordre: s.ordre.map((x, i) => (s.variant === "capricieuses" && i > k + 1 ? -1 : x)), rang: k, saison: saison(s), pousses: [...s.pousses], materiaux: [...s.materiaux], maisons: [...s.maisons], scores: [...s.score], open: seat === null ? [] : libres(s, seat), mine: seat }; },
};
export const apportSaisons = (s: SaisonsState, i: number): Apport[] => (sum(s.score) ? [{ k: "reserve", i: 0, n: s.c.justes[i]! }] : []);
