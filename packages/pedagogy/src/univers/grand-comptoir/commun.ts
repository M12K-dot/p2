/**
 * Ce que les quinze modes du Grand Comptoir partagent, écrit une fois : le fil d'une manche, les
 * comptes de justesse, la lecture d'un choix et le bilan. Chaque règle de jeu reste dans son fichier.
 *
 * Les jetons ne vivent que le temps d'une partie. Rien ne les achète, rien ne les convertit, rien
 * ne les garde. Aucun tirage ne décide d'un gain : une réponse, un calcul ou un choix, toujours.
 */
import type { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, field, hit, ranked, type Demand, type Engine, type Ev, type Outcome, type Setup, type Topic } from "../moteur";

/** Dans l'état de toute partie. `bien`, `faits` : questions réussies et tentées, par siège. */
export type Socle = { variant: string; base: Difficulty; round: number; rounds: number; bien: number[]; faits: number[]; /** Posé à la dernière manche : la vue peut alors tout montrer. */ fini?: true };
/** Un choix fait à temps. `ok` : la réponse passe. `x` : sa force après indices, de 0,6 à 1. */
export type Coup<C> = { s: number; c: C; ok: boolean; x: number };

type Def<S extends Socle, C, V, R> = {
  rules: z.ZodType<R>; variants: readonly string[]; seats: Engine["seats"];
  /** Par défaut, chacun joue pour lui seul. */
  camp?: Engine<S, C, V, R>["camp"]; shares?: Engine<S, C, V, R>["shares"]; active?: Engine<S, C, V, R>["active"];
  setup(o: Setup<R>, r: Rng, socle: Omit<Socle, "rounds">): S;
  check(s: S, i: number, raw: unknown): C;
  demand(s: S, i: number, c: C): Demand | null;
  bot(s: S, i: number, r: Rng): C;
  /** Applique tous les choix de la manche en même temps. */
  joue(s: S, coups: Coup<C>[], r: Rng, ev: Ev[]): void;
  /** La partie s'arrête-t-elle avant la dernière manche ? */
  finie?(s: S): boolean;
  /** Prépare la manche suivante. */
  suite?(s: S, r: Rng, ev: Ev[]): void;
  bilan(s: S): Outcome;
  view(s: S, i: number | null): V;
};
export function jeu<S extends Socle, C, V, R>(d: Def<S, C, V, R>): Engine<S, C, V, R> {
  return {
    rules: d.rules, variants: d.variants, seats: d.seats, teams: 0, camp: d.camp ?? (() => null), ...(d.shares ? { shares: d.shares } : {}),
    setup: (o) => d.setup(o, new Rng(o.seed), { variant: o.variant, base: o.difficulty, round: 1, bien: o.seats.map(() => 0), faits: o.seats.map(() => 0) }),
    clock: (s) => ({ round: s.round, rounds: s.rounds }),
    active: d.active ?? (() => true), check: d.check, demand: d.demand, bot: d.bot,
    resolve(prev, moves, r) {
      const s = clone(prev), ev: Ev[] = [], coups: Coup<C>[] = [];
      for (const m of moves) if (m.choice !== null) {
        const asked = d.demand(prev, m.seat, m.choice) !== null, ok = !asked || hit(m);
        if (asked) { s.faits[m.seat]!++; if (ok) s.bien[m.seat]!++; }
        coups.push({ s: m.seat, c: m.choice, ok, x: asked ? m.strength : 1 });
      }
      d.joue(s, coups, r, ev);
      if (s.round >= s.rounds || d.finie?.(s)) { s.fini = true; return { state: s, events: ev, outcome: d.bilan(s) }; }
      s.round++; d.suite?.(s, r, ev);
      return { state: s, events: ev, outcome: null };
    },
    view: d.view,
  };
}

export type Sujet = { topic: string; subject: string };
/** Ce que l'écran a le droit de savoir d'un sujet. */
export const sujet = (t: Topic): Sujet => ({ topic: t.label, subject: t.subject });
export const entier = (raw: unknown, k: string, a: number, b: number): number => { const x = field(raw, k); if (typeof x !== "number" || !Number.isInteger(x) || x < a || x > b) throw new RuleError("invalide"); return x; };
export const oui = (raw: unknown, k: string): boolean => { const x = field(raw, k); if (typeof x !== "boolean") throw new RuleError("invalide"); return x; };
export const parmi = <T extends string>(raw: unknown, k: string, list: readonly T[]): T => { const x = list.find((y) => y === field(raw, k)); if (!x) throw new RuleError("invalide"); return x; };
export const cran = (d: Difficulty, k: number): Difficulty => clamp(d + k, 1, 3) as Difficulty;
export const rang = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Un gain, réduit par les indices demandés. */
export const paie = (n: number, c: { x: number }) => Math.max(1, Math.round(n * c.x));
/** Combien de places gagnent quand chacun joue pour soi : la première moitié de la table. */
export const moitie = (n: number) => Math.max(1, Math.floor(n / 2));

/**
 * Le bilan. Gagner donne une étoile, répondre juste sept fois sur dix en donne une deuxième, l'exploit
 * propre au mode la troisième. Qui perd en ayant répondu juste huit fois sur dix garde une étoile.
 */
export function bilan(s: Socle, o: { reason: string; scores: readonly number[]; won?: (i: number) => boolean; exploit?: (i: number) => boolean }): Outcome {
  const scores = o.scores.map((x) => Math.max(0, Math.round(x))), ranks = ranked(o.scores), top = moitie(scores.length), won = o.won ?? ((i: number) => ranks[i]! <= top);
  const results = scores.map((score, seat) => {
    const w = s.bien[seat]! > 0 && won(seat), part = s.faits[seat]! ? s.bien[seat]! / s.faits[seat]! : 0;
    return { seat, won: w, rank: ranks[seat]!, score, stars: (w ? 1 + Number(part >= 0.7) + Number(o.exploit?.(seat) ?? part >= 0.9) : part >= 0.8 ? 1 : 0) as 0 | 1 | 2 | 3 };
  });
  return { won: results.some((x) => x.won), reason: o.reason, results };
}
export { z } from "zod";
