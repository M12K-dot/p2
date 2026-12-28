/** Le moteur commun du lycée : ce que les quinze modes partagent, écrit une fois. */
import { type z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, field, hit, ranked, type Demand, type Engine, type Ev, type Fact, type Move, type Outcome, type Setup, type Topic } from "../moteur";
import { esprits, savoir, type Esprit } from "./adversaires";
import { force } from "./regles";

/** Ce que tout état de partie contient. `bien`, `faits` : épreuves réussies et tentées, par siège ; `eleves` : places d'élèves. */
export type Base = { base: Difficulty; variant: string; round: number; rounds: number; seed: number; ia: Esprit[]; bien: number[]; faits: number[]; eleves: boolean[] };
/** Ce qu'un adversaire a dans la tête quand il joue. `sait` : ce qu'il croit d'une affirmation, par sa clé. */
export type Tete = { me: number; esprit: Esprit; r: Rng; sait(key: string): boolean | null };

type Def<S extends Base, C, V, R> = {
  rules: z.ZodType<R>; variants: readonly string[]; seats: Engine["seats"]; teams?: 0 | 2; tunable?: readonly string[];
  facts?: Engine<S, C, V, R>["facts"];
  /** Le camp d'un siège, si ce n'est pas son équipe. Sans équipes, chacun joue pour lui : null. */
  camp?(s: S, i: number): number | null;
  /** Mode de camps : un camp sans élève suit sa première place, comme celui d'un élève suit l'élève. */
  meneur?: (s: S, i: number) => number | null;
  shares?: Engine<S, C, V, R>["shares"];
  setup(o: Setup<R>, r: Rng, base: Omit<Base, "rounds">): S;
  active?(s: S, i: number): boolean;
  check(s: S, i: number, raw: unknown): C;
  demand(s: S, i: number, c: C): Demand | null;
  /** Décide depuis la seule vue du siège. */
  cerveau(v: V, t: Tete): C;
  /** Vérité d'une affirmation, pour tirer ce qu'un adversaire en sait. */
  verite?(s: S, key: string): boolean;
  resolve(s: S, moves: Move<C>[], r: Rng, ev: Ev[]): Outcome | null;
  view(s: S, i: number | null): V;
};
export function mode<S extends Base, C, V, R extends { niveau: number }>(d: Def<S, C, V, R>): Engine<S, C, V, R> {
  const active = d.active ?? (() => true);
  return {
    rules: d.rules, variants: d.variants, seats: d.seats, teams: d.teams ?? 0, ...(d.tunable ? { tunable: d.tunable } : {}), ...(d.facts ? { facts: d.facts } : {}), ...(d.shares ? { shares: d.shares } : {}), ...(d.camp ? { camp: d.camp } : d.teams ? {} : { camp: () => null }),
    setup(o) {
      const r = new Rng(o.seed), n = o.seats.length, zero = () => o.seats.map(() => 0);
      if (!n) throw new RuleError("invalide");
      return d.setup(o, r, { base: o.difficulty, variant: o.variant, round: 1, seed: o.seed, ia: esprits(o, r, o.rules.niveau || o.difficulty), bien: zero(), faits: zero(), eleves: o.seats.map((x) => !x.bot) });
    },
    clock: (s) => ({ round: Math.min(s.round, s.rounds), rounds: s.rounds }),
    active, check: d.check, demand: d.demand,
    bot: (s, i, r) => d.cerveau(d.view(s, i), { me: i, esprit: s.ia[i]!, r, sait: (key) => (d.verite ? savoir(s.seed, i, key, d.verite(s, key), s.ia[i]!) : null) }),
    resolve(prev, played, r) {
      const s = clone(prev), ev: Ev[] = [];
      // une épreuve ratée n'a aucune force, quoi qu'il en reste de juste : rien ne part, rien n'est gagné
      const moves = played.map((m) => (m.choice !== null && !hit(m) && d.demand(prev, m.seat, m.choice) ? { ...m, strength: 0 } : m));
      for (const m of moves) if (m.choice !== null && d.demand(prev, m.seat, m.choice)) { s.faits[m.seat]!++; if (hit(m)) s.bien[m.seat]!++; }
      const outcome = d.resolve(s, d.meneur ? suivre(d.meneur, prev, moves, (m) => d.demand(prev, m.seat, m.choice!) !== null) : moves, r, ev);
      return { state: s, events: ev, outcome };
    },
    view: d.view,
  };
}

/** Sans élève dans un camp, son meneur fait foi : s'il rate, les siens retiennent leur coup. Les deux camps ont la même règle. */
function suivre<S extends Base, C>(camp: (s: S, i: number) => number | null, s: S, moves: Move<C>[], asked: (m: Move<C>) => boolean): Move<C>[] {
  const meneur = new Map<number, number>(), tenus = new Set<number>();
  s.eleves.forEach((_, i) => { const c = camp(s, i); if (c !== null && !meneur.has(c)) meneur.set(c, i); });
  s.eleves.forEach((e, i) => { const c = camp(s, i); if (e && c !== null) meneur.delete(c); });
  for (const [c, i] of meneur) { const m = moves.find((x) => x.seat === i); if (m && m.choice !== null && asked(m) && !hit(m)) tenus.add(c); }
  return moves.map((m) => { const c = camp(s, m.seat); return c !== null && tenus.has(c) && meneur.get(c) !== m.seat && m.choice !== null && asked(m) ? { ...m, choice: null, score: 0, strength: 0 } : m; });
}

export type Sujet = { topic: string; subject: string };
/** Ce que l'écran a le droit de savoir d'un sujet. */
export const sujet = (t: Topic): Sujet => ({ topic: t.label, subject: t.subject });
export const nombre = (raw: unknown, k: string, min: number, max: number): number => {
  const x = field(raw, k);
  if (typeof x !== "number" || !Number.isInteger(x) || x < min || x > max) throw new RuleError("invalide");
  return x;
};
export const oui = (raw: unknown, k: string): boolean => { const x = field(raw, k); if (typeof x !== "boolean") throw new RuleError("invalide"); return x; };
export const parmi = <T extends string>(raw: unknown, k: string, list: readonly T[]): T => { const x = list.find((y) => y === field(raw, k)); if (!x) throw new RuleError("invalide"); return x; };
export const liste = (raw: unknown, k: string, n: number, min: number, max: number): number[] => {
  const x = field(raw, k);
  if (!Array.isArray(x) || x.length !== n || x.some((v) => typeof v !== "number" || !Number.isInteger(v) || v < min || v > max)) throw new RuleError("invalide");
  return x as number[];
};
/** Un autre joueur que soi. */
export const autre = (raw: unknown, k: string, n: number, me: number): number => { const x = nombre(raw, k, 0, n - 1); if (x === me) throw new RuleError("soi-meme"); return x; };
export const plus = (d: Difficulty, k: number): Difficulty => clamp(d + k, 1, 3) as Difficulty;
export const moyenne = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
/** Le choix le plus fréquent ; à égalité, le premier dans l'ordre donné. */
export function majorite<T>(xs: readonly T[], ordre: readonly T[]): T { return [...ordre].sort((a, b) => xs.filter((x) => x === b).length - xs.filter((x) => x === a).length)[0]!; }
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Une affirmation posée sur la table : `dit` est ce qu'on lit, `vrai` reste au serveur. */
export type Affirmation = Sujet & { ask: string; left: string; dit: string; vrai: boolean };
export type Enonce = Omit<Affirmation, "vrai">;
export const enonce = ({ vrai: _vrai, ...x }: Affirmation): Enonce => x;
/** `n` affirmations, dont la part voulue de fausses. Une fausse prend une réponse ressemblante du même exercice. */
export function affirmations(facts: readonly Fact[] | undefined, n: number, r: Rng, faux: (i: number) => boolean): Affirmation[] {
  if (!facts || facts.length < n) throw new RuleError("sans-affirmation");
  return facts.slice(0, n).map((f, i) => { const lie = faux(i); return { topic: f.topic, subject: f.subject, ask: f.ask, left: f.left, dit: lie ? r.pick(f.wrong) : f.right, vrai: !lie }; });
}

/**
 * Le bilan. Gagner donne une étoile ; les deux autres se gagnent par la maîtrise des épreuves, jamais par
 * la chance : six épreuves réussies sur dix, puis huit sur dix en finissant premier.
 */
export function bilan(s: Base, o: { reason: string; scores: readonly number[]; won?: (seat: number) => boolean; ordre?: readonly number[] }): Outcome {
  const scores = o.scores.map((x) => Math.max(0, Math.round(x))), ranks = o.ordre ? [...o.ordre] : ranked(scores), won = o.won ?? ((i: number) => ranks[i] === 1 && scores[i]! > 0);
  const results = scores.map((score, seat) => {
    const w = won(seat), part = s.faits[seat]! ? s.bien[seat]! / s.faits[seat]! : 0;
    return { seat, won: w, rank: ranks[seat]!, score, stars: (w ? 1 + Number(part >= 0.6) + Number(part >= 0.8 && ranks[seat] === 1) : part >= 0.8 ? 1 : 0) as 0 | 1 | 2 | 3 };
  });
  return { won: results.some((x) => x.won), reason: o.reason, results };
}
/** Réglages présents dans tous les modes. `niveau` : force des adversaires, 0 pour suivre la difficulté de la partie. */
export { z } from "zod";
