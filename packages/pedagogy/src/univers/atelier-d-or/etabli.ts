/** L'établi : ce que les quinze modes de l'Atelier partagent. Nombres et textes de cours seulement ; les phrases et les dessins sont dans l'interface. */
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, ranked, type Outcome, type Setup } from "../moteur";
import type { Fait, Stock } from "./matiere";

/** Une affirmation posée sur une pièce. `w` : -1, elle est juste ; sinon, la fausse réponse montrée. */
export type Piece = { f: number; w: number };
/** Ce que l'élève lit. Rien n'y dit si c'est juste. */
export type Carte = { ask: string; left: string; right: string; subject: string; notion: string };
export type Main = { bot: boolean; skill: number };
export type Etoiles = 0 | 1 | 2 | 3;

export const stockDe = (o: Pick<Setup<unknown>, "stock">): Stock => { if (!o.stock?.notions.length) throw new RuleError("sans-matiere"); return o.stock; };
export const mains = (o: Pick<Setup<unknown>, "seats">): Main[] => o.seats.map(({ bot, skill }) => ({ bot, skill }));
export const juste = (p: Piece) => p.w < 0;
export const carte = (s: Stock, p: Piece): Carte => { const f = s.faits[p.f]!, n = s.notions[f.n]!; return { ask: f.ask, left: f.left, right: p.w < 0 ? f.right : f.wrong[p.w]!, subject: n.subject, notion: n.label }; };
/** Numéros des faits d'une notion. */
export const faitsNotion = (s: Stock, n: number) => s.faits.flatMap((f, i) => (f.n === n ? [i] : []));
/** Une pièce juste ou fêlée à partir d'un fait. */
export const piece = (s: Stock, f: number, ok: boolean, r: Rng): Piece => ({ f, w: ok ? -1 : r.int(0, s.faits[f]!.wrong.length - 1) });
/** Réponses d'un fait, mélangées ; `good` : place de la bonne. */
export function options(f: Fait, r: Rng, max = 4): { opts: string[]; good: number } { const opts = r.shuffle([f.right, ...f.wrong.slice(0, max - 1)]); return { opts, good: opts.indexOf(f.right) }; }

/** Un guerrier lit-il bien une pièce ? D'autant mieux qu'il est fort. */
export const lit = (m: Main, r: Rng) => r.next() < clamp(0.42 + 0.5 * m.skill, 0, 0.97);
/** La bonne place s'il lit bien, une autre sinon. */
export const vise = (good: number, n: number, m: Main, r: Rng): number => (lit(m, r) || n < 2 ? good : (good + r.int(1, n - 1)) % n);

/** Chacun pour soi : la moitié haute gagne, à condition d'avoir des points. */
export function podium(points: readonly number[], reason: string, none: string, stars: (i: number, rank: number) => number): Outcome {
  const ranks = ranked(points), cut = Math.max(1, Math.floor(points.length / 2)), won = points.map((p, i) => p > 0 && ranks[i]! <= cut);
  return { won: won.some(Boolean), reason: won.some(Boolean) ? reason : none, results: points.map((score, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score, stars: (won[i] ? clamp(stars(i, ranks[i]!), 1, 3) : 0) as Etoiles })) };
}
/** Un seuil à passer : tout le monde peut gagner. */
export function seuil(points: readonly number[], won: readonly boolean[], reason: string, none: string, stars: (i: number) => number): Outcome {
  const ranks = ranked(points);
  return { won: won.some(Boolean), reason: won.some(Boolean) ? reason : none, results: points.map((score, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score, stars: (won[i] ? clamp(stars(i), 1, 3) : 0) as Etoiles })) };
}
/** Tout l'atelier gagne ou perd ensemble. */
export function ensemble(points: readonly number[], won: boolean, reason: string, none: string, stars: number): Outcome { return { ...seuil(points, points.map(() => won), reason, none, () => stars), won }; }
/** Guerriers et élèves d'une même équipe : un guerrier, qui attend l'élève, compte pour une demi-main. */
export const bras = (m: readonly Main[]) => { const b = m.filter((x) => x.bot).length; return b === m.length ? b : m.length - b * 0.5; };
/** Deux à deux, sans jamais retomber sur le même avant d'avoir vu tout le monde. Un siège seul reste hors duel. */
export function paires(n: number, tour: number): [number, number][] {
  const m = n + (n % 2), ring = Array.from({ length: m - 1 }, (_, i) => i + 1), k = tour % Math.max(1, m - 1), turn = [0, ...ring.slice(k), ...ring.slice(0, k)], out: [number, number][] = [];
  for (let i = 0; i < m / 2; i++) { const a = turn[i]!, b = turn[m - 1 - i]!; if (a < n && b < n) out.push(a < b ? [a, b] : [b, a]); }
  return out;
}
export const dur = (d: number): Difficulty => (d <= 1 ? 1 : d >= 3 ? 3 : 2);
