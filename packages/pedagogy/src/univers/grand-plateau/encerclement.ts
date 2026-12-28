/**
 * L'Encerclement. Deux camps ; un groupe entouré de tous côtés est pris.
 *
 * Chaque groupe respire par les cases libres qui le touchent. Quand il n'en a plus, ses pierres
 * quittent le plateau et comptent comme prisonnières. Les pierres de la manche se posent
 * ensemble : on retire d'abord les groupes étouffés de l'adversaire, puis les siens s'ils
 * étouffent encore. La partie s'ouvre sur une mêlée déjà engagée. « Rochers » : des blocs que
 * rien ne traverse bouchent déjà des issues.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, type Engine, type Ev } from "../moteur";
import { arbitre, ask, bilan, caseOf, choisir, coeur, cote, credite, flou, libres, memeCouleur, meneurs, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, ROCHER, carre, groupes, voisines, type Groupe } from "./plan";

export const EncerclementRules = z.object({ ...rounds(8, 6), /** Prisonnières qui arrêtent la partie, par joueur d'un camp. */ goal: z.int().min(2).max(20).default(5), /** Points par prisonnière. */ capture: z.int().min(1).max(10).default(3) });
type R = z.infer<typeof EncerclementRules>;
export type EncerclementState = Coeur & { r: R; taken: [number, number]; goal: number };
export type EncerclementChoice = { at: number };
export type EncerclementView = Base & { taken: number[]; goal: number; /** Groupes à un souffle d'être pris. */ alert: { own: number; cells: number[]; last: number }[] };

const stones = (own: readonly number[], c: number) => own.filter((o) => o === c).length;
const totals = (s: EncerclementState) => [0, 1].map((c) => stones(s.own, c) + s.r.capture * s.taken[c as 0 | 1]);
/** Retire les groupes étouffés : ceux d'en face d'abord, pour qui vient de poser ; les deux ensemble si tout se ferme en même temps. */
export function etouffe(s: Pick<Coeur, "carte" | "own">, fresh: ReadonlySet<number>): Groupe[] {
  const dead = groupes(s.carte, s.own).filter((g) => !g.libertes.length); if (!dead.length) return [];
  const old = dead.filter((g) => !g.cells.some((x) => fresh.has(x))), out = old.length ? old : dead;
  for (const g of out) for (const x of g.cells) s.own[x] = LIBRE;
  return old.length ? [...out, ...etouffe(s, new Set())] : out;
}
/** Ce que vaut une pierre en `at` pour la couleur `c` : prendre, sauver, serrer, sans s'étouffer. */
export function coup(s: Pick<Coeur, "carte" | "own">, at: number, c: number, gs: readonly Groupe[] = groupes(s.carte, s.own)): number {
  const near = voisines(s.carte)[at]!, air = near.filter((j) => s.own[j] === LIBRE).length; let v = 0.25 * air, breath = air;
  for (const g of gs) if (g.libertes.includes(at)) {
    if (g.own !== c) v += g.libertes.length === 1 ? 3 + 2 * g.cells.length : g.libertes.length === 2 ? 1.6 + 0.5 * g.cells.length : 0.7;
    else { breath += g.libertes.length - 1; v += g.libertes.length === 1 && air > 0 ? 2 + 1.4 * g.cells.length : 0.3; }
    if (g.own !== c && g.libertes.length === 1) breath += g.cells.length;
  }
  return breath <= 0 ? -5 : breath === 1 ? v - 1.6 : v;
}

export const encerclement: Engine<EncerclementState, EncerclementChoice, EncerclementView, R> = {
  rules: EncerclementRules, variants: ["classique", "rochers"], seats: { min: 1, max: 24, fill: 4 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, side = cote(o.seats.length * n * 0.65 + 8, 7, 13, 1.4), carte = carre(side), s: EncerclementState = { ...coeur(o, r, carte, o.seats.map((x) => x.team)), r: o.rules, taken: [0, 0], goal: Math.max(4, Math.round((o.rules.goal * o.seats.length) / 2)) };
    // une mêlée symétrique : ce que l'un a d'un côté, l'autre l'a en face
    const m = (side - 1) / 2, back = (i: number) => s.own.length - 1 - i, put = (x: number, y: number, c: number) => { const i = Math.round(m + y) * side + Math.round(m + x); if (s.own[i] === LIBRE && back(i) !== i && s.own[back(i)] === LIBRE) { s.own[i] = c; s.own[back(i)] = 1 - c; } };
    const flip = r.int(0, 1), knots = side >= 11 ? [[0, 0], [-3.4, 3], [-4, -3]] : side >= 9 ? [[0, 0], [-3, 2.6]] : [[0, 0]];
    for (const [a, b] of knots) for (const [x, y, c] of [[0, 1, 0], [1, 1, 1], [1, 2, 0], [2, 0, 1], [-1, 1, 1]] as const) put(a! + x, b! + y, flip ? 1 - c : c);
    if (s.variant === "rochers") for (let k = 0; k < Math.round(side / 2.4); k++) { const i = r.pick(libres(s.own)); if (back(i) !== i) { s.own[i] = ROCHER; s.own[back(i)] = ROCHER; } }
    etouffe(s, new Set());
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, shares: memeCouleur,
  check(s, _i, raw) { const at = caseOf(s, raw); refuse(s.own[at] === LIBRE, "case-prise"); return { at }; },
  demand: (s, i, c) => ask(s, c.at, groupes(s.carte, s.own).some((g) => g.own !== s.col[i] && g.libertes.length === 1 && g.libertes[0] === c.at) ? 1 : 0),
  bot(s, i, r) { const gs = groupes(s.carte, s.own); return { at: choisir(r, libres(s.own), (at) => coup(s, at, s.col[i]!, gs), flou(s, i, 4.2, 1.2)) }; },
  resolve(prev, all) {
    const s = clone(prev), ev: Ev[] = [], fresh = new Set<number>(); const moves = meneurs(s, all, ev); rates(s, moves, ev);
    const put = arbitre(s, moves.filter((m) => m.choice && hit(m)).map((m) => ({ seat: m.seat, at: m.choice!.at, strength: m.strength })), ev);
    for (const p of put) { s.own[p.at] = p.col; fresh.add(p.at); credite(s, p.seats, 10); for (const i of p.seats) ev.push({ k: "pose", s: i, t: p.at }); }
    const near = voisines(s.carte);
    for (const g of etouffe(s, fresh)) {
      const by = (1 - g.own) as 0 | 1, who = [...new Set(put.filter((p) => p.col === by && near[p.at]!.some((j) => g.cells.includes(j))).flatMap((p) => p.seats))];
      s.taken[by] += g.cells.length; credite(s, who, 10 * s.r.capture * g.cells.length);
      ev.push({ k: "capture", ...(who.length ? { s: who[0]! } : {}), o: by, n: g.cells.length, x: g.cells.join(",") });
    }
    const [a, b] = s.taken, done = s.round >= s.rounds || (a !== b && Math.max(a, b) >= s.goal); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: Math.max(a, b) >= s.goal ? "prisonnieres" : "encerclement", marge: 7 }) };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : libres(s.own), totals(s)), taken: [...s.taken], goal: s.goal, alert: groupes(s.carte, s.own).filter((g) => g.libertes.length === 1).map((g) => ({ own: g.own, cells: g.cells, last: g.libertes[0]! })) }),
};
