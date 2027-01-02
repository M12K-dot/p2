/**
 * Le Défi du maître. Seul ou à plusieurs contre le vieux Socle, la tortue de grès.
 *
 * Le plateau est sa carapace. Il pose après vous, autant de pierres que vous êtes, et il prend les
 * groupes qu'il entoure, comme vous. Il s'adapte : son grade monte quand vous réussissez, baisse
 * quand vous peinez. Avant chaque manche il regarde deux écailles ; l'une est celle qu'il veut
 * vraiment. Sur la même écaille, une bonne réponse passe avant lui. « Patient » : son grade ne
 * descend pas, mais il montre son vrai coup.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clamp, clone, hit, ranked, sum, type Engine, type Ev } from "../moteur";
import { ask, caseOf, choisir, coeur, credite, flou, libres, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { coup, etouffe } from "./encerclement";
import { GRADES, LIBRE, centres, clairieres, groupes, voisines, type Carte } from "./plan";

export const MaitreRules = z.object({ ...rounds(10, 7), /** Grade de départ, plus la difficulté choisie. */ grade: z.int().min(1).max(7).default(2), /** Chance qu'il réussisse au premier grade, en pour cent. */ skill: z.int().min(10).max(80).default(38), /** Chance en plus par grade. */ step: z.int().min(0).max(12).default(6), /** Points par pierre prise. */ capture: z.int().min(0).max(5).default(2) });
type R = z.infer<typeof MaitreRules>;
export type MaitreState = Coeur & { r: R; grade: number; best: number; taken: [number, number]; /** Écaille voulue, et leurre. */ want: number; bluff: number };
export type MaitreChoice = { at: number };
export type MaitreView = Base & { grade: number; best: number; eyes: number[]; sure: boolean; taken: number[]; clear: number[] };

const totals = (s: MaitreState) => { const cl = clairieres(s.carte, s.own); return [0, 1].map((c) => s.own.filter((o) => o === c).length + cl.filter((x) => x === c).length + s.r.capture * s.taken[c as 0 | 1]); };
/** Plus son grade est haut, moins il hésite. */
const think = (s: MaitreState, r: Rng, not: readonly number[] = []) => { const gs = groupes(s.carte, s.own), list = libres(s.own).filter((x) => !not.includes(x)), xy = centres(s.carte); return list.length ? choisir(r, list, (at) => coup(s, at, 1, gs) + 0.5 / (1 + Math.hypot(xy[at]!.x, xy[at]!.y)), 7 - 0.6 * s.grade) : -1; };
function look(s: MaitreState, r: Rng) { s.want = think(s, r); s.bluff = think(s, r, [s.want]); }

export const maitre: Engine<MaitreState, MaitreChoice, MaitreView, R> = {
  rules: MaitreRules, variants: ["classique", "patient"], seats: { min: 1, max: 8, fill: 1 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, carte: Carte = { forme: "colline", w: n <= 2 ? 3 : n <= 5 ? 4 : 5, h: 0 }, base = coeur(o, r, carte, o.seats.map(() => 0)), g = clamp(o.rules.grade + o.difficulty - 1, 1, GRADES), s: MaitreState = { ...base, r: o.rules, grade: g, best: g, taken: [0, 0], want: -1, bluff: -1 };
    // deux pierres chacun, face à face, autour de l'écaille du milieu
    const m = (s.own.length - 1) / 2, near = voisines(carte)[m]!; [0, 5].forEach((k) => { s.own[near[k]!] = 0; }); [1, 4].forEach((k) => { s.own[near[k]!] = 1; });
    look(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, shares: () => true,
  check(s, _i, raw) { const at = caseOf(s, raw); refuse(s.own[at] === LIBRE, "case-prise"); return { at }; },
  demand: (s, _i, c) => ask(s, c.at, s.grade >= 7 ? 1 : 0),
  bot(s, i, r) { const gs = groupes(s.carte, s.own); return { at: choisir(r, libres(s.own), (at) => coup(s, at, 0, gs) + (at === s.want || at === s.bluff ? 0.7 : 0), flou(s, i, 4, 1.4)) }; },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = []; rates(s, moves, ev);
    const near = voisines(s.carte), good = moves.filter((m) => m.choice && hit(m)), put = new Map<number, number[]>();
    const take = (who: 0 | 1, fresh: Set<number>) => { for (const g of etouffe(s, fresh)) { const by = (1 - g.own) as 0 | 1, seats = by === 0 ? [...new Set([...put].filter(([x]) => near[x]!.some((j) => g.cells.includes(j))).flatMap(([, x]) => x))] : []; s.taken[by] += g.cells.length; if (seats.length) credite(s, seats, 10 * s.r.capture * g.cells.length); ev.push({ k: by === 0 ? "capture" : "maitre-capture", ...(seats.length ? { s: seats[0]! } : {}), o: by, n: g.cells.length, x: g.cells.join(",") }); } void who; };
    for (const m of good) put.set(m.choice!.at, [...(put.get(m.choice!.at) ?? []), m.seat]);
    for (const [at, seats] of put) { s.own[at] = 0; credite(s, seats, 10); for (const i of seats) ev.push({ k: "pose", s: i, t: at }); if (at === s.want) ev.push({ k: "devine", s: seats[0]!, t: at }); }
    take(0, new Set(put.keys()));
    // son tour : autant d'essais que de joueurs, réussis selon son grade
    const chance = clamp((s.r.skill + s.r.step * (s.grade - 1)) / 100, 0.05, 0.95);
    for (let k = 0; k < s.col.length; k++) {
      const at = k === 0 && s.own[s.want] === LIBRE ? s.want : think(s, r); if (at < 0) break;
      if (r.next() >= chance) { ev.push({ k: "maitre-hesite" }); continue; }
      s.own[at] = 1; ev.push({ k: "maitre-pose", t: at }); take(1, new Set([at]));
    }
    const mean = sum(moves.map((m) => (hit(m) && m.choice ? m.strength : 0))) / Math.max(1, moves.length), was = s.grade;
    if (mean >= 0.75) s.grade = Math.min(GRADES, s.grade + 1); else if (mean <= 0.25 && s.variant !== "patient") s.grade = Math.max(1, s.grade - 1);
    if (s.grade !== was) ev.push({ k: s.grade > was ? "grade-monte" : "grade-baisse", n: s.grade }); s.best = Math.max(s.best, s.grade);
    const done = s.round >= s.rounds || !s.own.includes(LIBRE); if (!done) { look(s, r); s.round++; return { state: s, events: ev, outcome: null }; }
    const [a, b] = totals(s) as [number, number], won = a > b, ranks = ranked(s.points);
    return { state: s, events: ev, outcome: { won, reason: won ? "maitre-salue" : a === b ? "maitre-egal" : "maitre-gagne", results: s.points.map((p, i) => ({ seat: i, won, rank: ranks[i]!, score: p, stars: (won ? clamp(1 + Number(a - b >= 4) + Number(s.best >= 5), 1, 3) : a === b ? 1 : 0) as 0 | 1 | 2 | 3 })) } };
  },
  view: (s, i) => { const sure = s.variant === "patient"; return { ...vue(s, i, i === null ? [] : libres(s.own), totals(s)), grade: s.grade, best: s.best, eyes: (sure ? [s.want] : [s.want, s.bluff].sort((a, b) => a - b)).filter((x) => x >= 0), sure, taken: [...s.taken], clear: clairieres(s.carte, s.own) }; },
};
