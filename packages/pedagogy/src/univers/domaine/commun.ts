/** Ce que partagent les moteurs du Domaine : les lieux, l'effectif, le bilan. */
import type { Difficulty } from "../../rng";
import { RuleError, clamp, field, ranked, sum, type Ev, type Outcome, type SeatSetup, type Topic } from "../moteur";

export type Lieu = { topic: string; subject: string };
/** Ce que l'écran a le droit de savoir d'un sujet. */
export const lieu = (t: Topic): Lieu => ({ topic: t.label, subject: t.subject });
export const flag = (raw: unknown, k: string): boolean => field(raw, k) === true;
/** Le nom de l'action choisie, parmi celles que le mode connaît. */
export function verbe<K extends string>(raw: unknown, all: readonly K[]): K {
  const k = all.find((x) => field(raw, x) !== undefined);
  if (!k) throw new RuleError("invalide");
  return k;
}
/** Deux décimales : assez fin pour quarante élèves, et stable d'une machine à l'autre. */
export const r2 = (x: number): number => Math.round(x * 100) / 100;
/**
 * L'effectif qui compte pour partager l'effort. Un guerrier de l'arène attend qu'un élève
 * réussisse (`holdBack`) : il pèse donc moins qu'un élève, surtout quand on joue seul.
 */
export function effectif(seats: readonly SeatSetup[], seul = 0.42, mixte = 0.68): number {
  const people = seats.filter((s) => !s.bot).length, rest = seats.length - people;
  return people ? r2(people + rest * (people === 1 ? seul : mixte)) : seats.length;
}
export type Agent = { /** Ce que l'élève a apporté : son score. */ given: number; right: number };
export const agents = (seats: readonly unknown[]): Agent[] => seats.map(() => ({ given: 0, right: 0 }));
export type Base = { base: Difficulty; variant: string; round: number; rounds: number };
/** Une réponse ratée : un seul fait, le même dans les quinze modes, et rien d'autre ne bouge. */
export const rate = (seat: number, t?: number): Ev => ({ k: "rate", s: seat, ...(t === undefined ? {} : { t }) });
/** Un choix pondéré ; les poids nuls ne sortent jamais. */
export function tire<T>(xs: readonly T[], w: (x: T) => number, next: number): T {
  const ws = xs.map((x) => Math.max(0, w(x))), all = sum(ws);
  if (all <= 0) return xs[Math.min(xs.length - 1, Math.floor(next * xs.length))]!;
  let x = next * all;
  for (let i = 0; i < xs.length; i++) if ((x -= ws[i]!) < 0) return xs[i]!;
  return xs[xs.length - 1]!;
}

/**
 * Le bilan. Une victoire donne une étoile, plus ce que `more` ajoute ; une défaite en laisse une
 * quand le but était proche. Qui n'a rien réussi ne reçoit jamais plus que celle de la victoire.
 */
export function bilan(o: { reason: string; scores: readonly number[]; won: (seat: number) => boolean; more?: (seat: number) => number; close?: (seat: number) => boolean }): Outcome {
  const scores = o.scores.map((x) => Math.max(0, Math.round(x))), ranks = ranked(scores), wins = scores.map((_, i) => o.won(i));
  return { won: wins.some(Boolean), reason: o.reason, results: scores.map((score, seat) => ({ seat, won: wins[seat]!, rank: ranks[seat]!, score, stars: (wins[seat] ? clamp(1 + (score > 0 ? (o.more?.(seat) ?? 0) : 0), 1, 3) : o.close?.(seat) ? 1 : 0) as 0 | 1 | 2 | 3 })) };
}
