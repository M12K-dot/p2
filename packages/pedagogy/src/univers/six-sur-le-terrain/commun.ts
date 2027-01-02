/**
 * Ce que les quinze modes de Six sur le Terrain partagent, écrit une fois : le fil d'un échange, la tenue
 * d'un camp, la lecture d'un choix, la feuille de match. Chaque règle de jeu reste dans son fichier.
 *
 * Une seule loi partout : un point ne vient que d'une réussite. Une réponse ratée ne fait partir aucun
 * ballon, n'enlève rien à personne et ne coûte même pas sa propre mise.
 */
import type { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, field, hit, type Demand, type Engine, type Ev, type Move, type Outcome, type Setup, type Topic } from "../moteur";

export { z } from "zod";
/** Dans l'état de toute partie. `bien`, `faits` : questions réussies et tentées, par siège. `apport` : ce que chacun a fait gagner aux siens. */
export type Socle = { variant: string; base: Difficulty; round: number; rounds: number; equipe: number[]; eleves: boolean[]; bien: number[]; faits: number[]; apport: number[]; fini?: true };
/** Un choix fait à temps. `ok` : la réponse passe. `x` : sa force après indices. */
export type Coup<C> = { s: number; c: C; ok: boolean; x: number };
export type Camp = 0 | 1;
export type Score = [number, number];

type Def<S extends Socle, C, V, R> = {
  rules: z.ZodType<R>; variants: readonly string[]; seats: Engine["seats"]; teams?: 0 | 2; by?: number; shapes?: true; memoire?: true; enonces?: Engine<S, C, V, R>["enonces"]; room?: Engine["room"]; trophy?(s: S): string;
  /** Par défaut : son équipe s'il y en a deux, sinon toute la salle. */
  camp?: Engine<S, C, V, R>["camp"]; shares?: Engine<S, C, V, R>["shares"]; active?: Engine<S, C, V, R>["active"];
  setup(o: Setup<R>, r: Rng, socle: Omit<Socle, "rounds">): S;
  check(s: S, i: number, raw: unknown): C;
  demand(s: S, i: number, c: C): Demand | null;
  bot(s: S, i: number, r: Rng): C;
  /** Applique tous les gestes de l'échange en même temps. */
  joue(s: S, coups: Coup<C>[], r: Rng, ev: Ev[]): void;
  finie?(s: S): boolean;
  suite?(s: S, r: Rng, ev: Ev[]): void;
  bilan(s: S): Outcome;
  view(s: S, i: number | null): V;
};
export function jeu<S extends Socle, C, V, R>(d: Def<S, C, V, R>): Engine<S, C, V, R> {
  const camp = d.camp ?? ((s: S, i: number) => (d.teams ? s.equipe[i]! : 0));
  return {
    rules: d.rules, variants: d.variants, seats: d.seats, teams: d.teams ?? 0, camp, ...(d.by ? { by: d.by } : {}), ...(d.shapes ? { shapes: true as const } : {}), ...(d.memoire ? { memoire: true as const } : {}), ...(d.enonces ? { enonces: d.enonces } : {}), ...(d.room ? { room: d.room } : {}), ...(d.shares ? { shares: d.shares } : {}), ...(d.trophy ? { trophy: d.trophy } : {}),
    setup: (o) => d.setup(o, new Rng(o.seed), { variant: o.variant, base: o.difficulty, round: 1, equipe: o.seats.map((x) => x.team), eleves: o.seats.map((x) => !x.bot), bien: o.seats.map(() => 0), faits: o.seats.map(() => 0), apport: o.seats.map(() => 0) }),
    clock: (s) => ({ round: s.round, rounds: s.rounds }),
    active: d.active ?? (() => true), check: d.check, demand: d.demand, bot: d.bot,
    resolve(prev, moves, r) {
      const s = clone(prev), ev: Ev[] = [], coups: Coup<C>[] = [], pose = (m: Move<C>) => m.choice !== null && d.demand(prev, m.seat, m.choice) !== null;
      for (const m of moves) if (pose(m)) { s.faits[m.seat]!++; if (hit(m)) s.bien[m.seat]!++; }
      for (const m of meneur((i) => camp(prev, i), prev.eleves, moves, pose)) if (m.choice !== null) { const q = pose(m); coups.push({ s: m.seat, c: m.choice, ok: !q || hit(m), x: q ? m.strength : 1 }); }
      d.joue(s, coups, r, ev);
      if (s.round >= s.rounds || d.finie?.(s)) { s.fini = true; return { state: s, events: ev, outcome: d.bilan(s) }; }
      s.round++; d.suite?.(s, r, ev);
      return { state: s, events: ev, outcome: null };
    },
    view: d.view,
  };
}
/**
 * Un camp d'élève attend la bonne réponse d'un élève (`holdBack`). Un camp qui n'en compte aucun suit la même
 * loi : il attend celle de son capitaine, sa première place. Les deux côtés du filet jouent donc à égalité.
 */
function meneur<C>(camp: (i: number) => number | null, eleves: readonly boolean[], moves: readonly Move<C>[], pose: (m: Move<C>) => boolean): Move<C>[] {
  const capitaine = new Map<number, number>(), tenus = new Set<number>();
  eleves.forEach((_, i) => { const c = camp(i); if (c !== null && !capitaine.has(c)) capitaine.set(c, i); });
  eleves.forEach((e, i) => { const c = camp(i); if (e && c !== null) capitaine.delete(c); });
  for (const [c, i] of capitaine) { const m = moves.find((x) => x.seat === i); if (m && pose(m) && !hit(m)) tenus.add(c); }
  return moves.map((m) => { const c = camp(m.seat); return c !== null && tenus.has(c) && capitaine.get(c) !== m.seat && pose(m) ? { ...m, choice: null, score: 0, strength: 0 } : m; });
}

export type Sujet = { topic: string; subject: string };
/** Ce que l'écran a le droit de savoir d'un sujet. */
export const sujet = (t: Topic): Sujet => ({ topic: t.label, subject: t.subject });
export const entier = (raw: unknown, k: string, a: number, b: number): number => { const x = field(raw, k); if (typeof x !== "number" || !Number.isInteger(x) || x < a || x > b) throw new RuleError("invalide"); return x; };
export const vrai = (raw: unknown, k: string): boolean => field(raw, k) === true;
export const oui = (raw: unknown, k: string): boolean => { const x = field(raw, k); if (typeof x !== "boolean") throw new RuleError("invalide"); return x; };
export const parmi = <T extends string>(raw: unknown, k: string, list: readonly T[]): T => { const x = list.find((y) => y === field(raw, k)); if (!x) throw new RuleError("invalide"); return x; };
export const cran = (d: number, k = 0): Difficulty => clamp(d + k, 1, 3) as Difficulty;
export const suite = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Les sièges d'un camp, dans l'ordre ; le rang d'un siège parmi les siens. */
export const membres = (s: Pick<Socle, "equipe">, t: number) => s.equipe.flatMap((x, i) => (x === t ? [i] : []));
export const rangDans = (s: Pick<Socle, "equipe">, i: number) => membres(s, s.equipe[i]!).indexOf(i);
export const siens = (s: Pick<Socle, "equipe">, a: number, b: number) => s.equipe[a] === s.equipe[b];
/** Le vis-à-vis d'un siège, de l'autre côté du filet. */
export const face = (s: Pick<Socle, "equipe">, i: number): number | null => { const l = membres(s, 1 - s.equipe[i]!); return l.length ? l[rangDans(s, i) % l.length]! : null; };
/** La part que chacun apporte aux siens : un point, réduit par les indices demandés. */
export const part = (n: number, c: { x: number }) => Math.max(1, Math.round(n * 10 * c.x));
const moyenne = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
/** La justesse d'un camp : bonnes réponses par échange, celles de ses élèves s'il en compte, sinon celles de tous. Se taire et rater y pèsent pareil. */
export function justesse(s: Socle, l: readonly number[]): number { const e = l.filter((i) => s.eleves[i]), q = (i: number) => s.bien[i]! / s.round; return moyenne((e.length ? e : l).map(q)); }

type Etoiles = 0 | 1 | 2 | 3;
/** Gagner donne une étoile, sept réponses justes sur dix une deuxième, l'exploit du mode la troisième. Perdre en ayant répondu juste huit fois sur dix en garde une. */
const etoiles = (s: Socle, i: number, won: boolean, exploit: boolean): Etoiles => { const q = s.faits[i] ? s.bien[i]! / s.faits[i]! : 0; return (won ? 1 + Number(q >= 0.7) + Number(exploit) : q >= 0.8 ? 1 : 0) as Etoiles; };
/** Classe des camps (une équipe, une paire, un trio), puis chacun dans l'ordre de son apport. `scores` : par camp, critères du plus important au moins important. */
export function bilanCamps(s: Socle, o: { reason: string; camps: readonly (readonly number[])[]; scores: readonly (readonly number[])[]; /** Ce camp, à ce rang, a-t-il gagné ? */ won(rang: number, k: number): boolean; exploit?(i: number): boolean }): Outcome {
  const mieux = (a: readonly number[], b: readonly number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! > b[i]!; return false; }, rang = o.scores.map((x) => 1 + o.scores.filter((y) => mieux(y, x)).length);
  const results = s.equipe.map((_, seat) => {
    const k = Math.max(0, o.camps.findIndex((l) => l.includes(seat))), won = s.bien[seat]! > 0 && o.won(rang[k]!, k), dedans = 1 + o.camps[k]!.filter((j) => s.apport[j]! > s.apport[seat]!).length, devant = o.camps.flatMap((l, j) => (rang[j]! < rang[k]! ? l : [])).length;
    return { seat, won, rank: devant + dedans, score: Math.max(0, Math.round(s.apport[seat]!)), stars: etoiles(s, seat, won, o.exploit?.(seat) ?? (!!s.faits[seat] && s.bien[seat]! / s.faits[seat]! >= 0.9)) };
  });
  return { won: results.some((x) => x.won), reason: o.reason, results };
}
/** Deux équipes, un score. À égalité, le camp qui a répondu le plus juste ; encore à égalité, match nul. */
export function bilanMatch(s: Socle, score: Score, o: { reason: string; exploit?(i: number): boolean }): Outcome {
  const camps = [membres(s, 0), membres(s, 1)], j = camps.map((l) => justesse(s, l)) as Score, nul = score[0] === score[1] && j[0] === j[1];
  return bilanCamps(s, { reason: nul ? "match-nul" : score[0] === score[1] ? "au-plus-juste" : o.reason, camps, scores: [[score[0], j[0]], [score[1], j[1]]], won: (r) => !nul && r === 1, exploit: o.exploit });
}
/** Toute la salle ensemble : on gagne ou on perd tous. */
export function bilanSalle(s: Socle, won: boolean, o: { reason: string; exploit?(i: number): boolean }): Outcome { return bilanCamps(s, { reason: o.reason, camps: [s.equipe.map((_, i) => i)], scores: [[0]], won: () => won, exploit: o.exploit }); }
/** `n` sujets différents autant que possible, pour que deux cases voisines ne posent pas la même chose. */
export { drawTopics as tire } from "../moteur";
