/** Ce que les quinze modes du Royaume partagent : l'horloge, le compte des réussites, et la règle du raté. */
import type { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, field, hit, ranked, type Demand, type Engine, type Ev, type Fact, type Outcome, type Setup, type Topic } from "../moteur";

/** `ia` : part de réponses justes d'un guerrier. `bien` : questions réussies. `tours` : questions que chacun pouvait jouer. */
export type Base = { variant: string; base: Difficulty; round: number; rounds: number; ia: number[]; bien: number[]; tours: number[]; over: boolean; /** Dans un jeu à deux équipes, les camps sans élève : leurs places, meneur d'abord. */ sans: number[][] };
/** Un choix qui porte ses fruits : sans question, ou dont la question est réussie. `net` : réussi sans indice. */
export type Coup<C> = { seat: number; c: C; force: number; net: boolean };

type Def<S extends Base, C, V, R> = {
  rules: z.ZodType<R>; variants: readonly string[]; seats: Engine["seats"]; teams?: 0 | 2;
  /** null : chacun joue pour lui seul (le cas courant ici). Absent : l'équipe, ou toute la table. */
  camp?: "table" | ((s: S, i: number) => number | null);
  facts?: Engine<S, C, V, R>["facts"]; shares?: Engine<S, C, V, R>["shares"];
  setup(o: Setup<R>, r: Rng, b: Omit<Base, "rounds">): S;
  active?(s: S, i: number): boolean;
  check(s: S, i: number, raw: unknown): C;
  demand(s: S, i: number, c: C): Demand | null;
  bot(s: S, i: number, r: Rng): C;
  /** Cette manche pose-t-elle des questions ? */
  quiz?(s: S): boolean;
  /** Applique les coups réussis, et eux seuls. Rend le bilan à la dernière manche, ou quand la partie est jouée. */
  play(s: S, coups: Coup<C>[], r: Rng, ev: Ev[], last: boolean): Outcome | null;
  view(s: S, i: number | null): V;
};
/**
 * Fabrique un moteur. Une réponse ratée n'arrive jamais jusqu'à `play` : elle laisse la partie comme une
 * absence de réponse, et le journal dit seulement qui a raté (`rate`).
 */
export function mode<S extends Base, C, V, R>(d: Def<S, C, V, R>): Engine<S, C, V, R> {
  const active = d.active ?? (() => true), camp = d.camp ?? (() => null);
  return {
    rules: d.rules, variants: d.variants, seats: d.seats, teams: d.teams ?? 0, ...(d.facts ? { facts: d.facts } : {}), ...(d.shares ? { shares: d.shares } : {}), ...(camp === "table" ? {} : { camp }),
    setup(o) {
      if (!o.seats.length) throw new RuleError("invalide");
      const zero = () => o.seats.map(() => 0);
      return d.setup(o, new Rng(o.seed), { variant: o.variant, base: o.difficulty, round: 1, ia: o.seats.map((x) => x.skill), bien: zero(), tours: zero(), over: false, sans: d.teams === 2 && camp === "table" ? [0, 1].map((t) => o.seats.flatMap((x, i) => (x.team === t ? [i] : []))).filter((g) => g.length > 0 && g.every((i) => o.seats[i]!.bot)) : [] });
    },
    clock: (s) => ({ round: Math.min(s.round, s.rounds), rounds: s.rounds }),
    active, check: d.check, demand: d.demand, bot: d.bot, view: d.view,
    resolve(prev, moves, r) {
      const s = clone(prev), ev: Ev[] = [], coups: Coup<C>[] = [];
      if (d.quiz?.(prev) ?? true) s.tours.forEach((_, i) => { if (active(prev, i)) s.tours[i]!++; });
      for (const m of moves) {
        if (m.choice === null) continue;
        const asked = d.demand(prev, m.seat, m.choice) !== null;
        if (asked && !hit(m)) { ev.push({ k: "rate", s: m.seat }); continue; }
        if (asked) s.bien[m.seat]!++;
        coups.push({ seat: m.seat, c: m.choice, force: m.strength, net: !asked || m.strength >= m.score });
      }
      // un camp sans élève suit la même règle que l'autre : si son meneur rate, il attend
      const attend = new Set(prev.sans.filter((g) => moves.some((m) => m.seat === g[0] && m.choice !== null && d.demand(prev, m.seat, m.choice) !== null && !hit(m))).flat());
      if (attend.size) for (let i = coups.length; i--; ) if (attend.has(coups[i]!.seat) && d.demand(prev, coups[i]!.seat, coups[i]!.c) !== null) coups.splice(i, 1);
      const outcome = d.play(s, coups, r, ev, prev.round >= prev.rounds);
      if (outcome) s.over = true; else s.round++;
      return { state: s, events: ev, outcome };
    },
  };
}

export type Sujet = { topic: string; subject: string };
export const sujet = (t: Topic): Sujet => ({ topic: t.label, subject: t.subject });
/** Le sujet d'une affirmation, parmi ceux de la partie : son chapitre, sinon sa matière. */
export const sujetDe = (f: Pick<Fact, "subject" | "topic">, topics: readonly Topic[]): string | null => (topics.find((t) => t.subject === f.subject && t.label === f.topic) ?? topics.find((t) => t.subject === f.subject))?.id ?? null;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const nombre = (raw: unknown, k: string, min: number, max: number): number => {
  const x = field(raw, k);
  if (typeof x !== "number" || !Number.isInteger(x) || x < min || x > max) throw new RuleError("invalide");
  return x;
};
export const oui = (raw: unknown, k: string): boolean => { const x = field(raw, k); if (typeof x !== "boolean") throw new RuleError("invalide"); return x; };
export const parmi = <T>(raw: unknown, k: string, list: readonly T[]): T => { const x = field(raw, k) as T; if (!list.includes(x)) throw new RuleError("invalide"); return x; };
export const facile = (xs: number, r: Rng) => r.next() < xs;

/** Étoiles : une pour la victoire, puis pour la part de questions réussies. Le hasard n'en donne aucune. */
export function bilan(s: Base, o: { reason: string; scores: readonly number[]; won: (i: number) => boolean; rangs?: readonly number[] }): Outcome {
  const scores = o.scores.map((x) => Math.max(0, Math.round(x))), rangs = o.rangs ?? ranked(scores);
  const results = scores.map((score, seat) => { const won = o.won(seat), part = s.bien[seat]! / Math.max(1, s.tours[seat]!); return { seat, won, rank: rangs[seat]!, score, stars: (won ? 1 + Number(part >= 0.55) + Number(part >= 0.8) : 0) as 0 | 1 | 2 | 3 }; });
  return { won: results.some((x) => x.won), reason: o.reason, results };
}
/** Le premier tiers de la table gagne, arrondi au-dessus : une place à trois, deux à quatre. Il faut avoir marqué. */
export const tiers = (scores: readonly number[]) => { const rangs = ranked(scores), n = Math.ceil(scores.length / 3); return (i: number) => scores[i]! > 0 && rangs[i]! <= n; };
/** Le premier rang gagne, s'il a marqué. */
export const premier = (scores: readonly number[]) => { const top = Math.max(...scores); return (i: number) => scores[i]! > 0 && scores[i] === top; };

/** Tables de deux : le k-ième d'un côté contre le k-ième de l'autre. `null` : personne en face. */
export function tables(seats: readonly { team: number }[]): [number, number | null][] {
  const side = (t: number) => seats.flatMap((x, i) => (x.team === t ? [i] : [])), a = side(0), b = side(1), [big, small] = a.length >= b.length ? [a, b] : [b, a];
  return big.map((x, k) => (small[k] === undefined ? [x, null] : a.length >= b.length ? [x, small[k]!] : [small[k]!, x]));
}
export { z } from "zod";
