/**
 * Ce que les quinze modes des Cent Cartes partagent, écrit une fois : le fil d'une manche, les comptes
 * de justesse, les défis tout faits et le bilan. Chaque règle de jeu reste dans son fichier.
 *
 * La règle du raté tient en deux endroits. `joue` ne reçoit que des coups dont la réponse est connue, et
 * n'accorde rien quand `ok` est faux. Aucun mode n'enlève jamais un point, une carte ou une perle à cause
 * d'une erreur : ni à qui s'est trompé, ni aux autres.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { arenaSeed } from "../../tournament";
import { RuleError, clamp, clone, field, hit, ranked, type Demand, type Engine, type Ev, type Outcome, type Setup } from "../moteur";
import { taille, type Defi } from "./defis";
import { clePose, tire, type Besoin, type Paquet, type Pose, type Ref } from "./paquet";

export type Socle = {
  graine: number; variant: string; base: Difficulty; round: number; rounds: number; calme: boolean; paquet: Paquet; /** Lectures déjà posées. */ deja: string[];
  /** Défis réussis et tentés, par siège. */ bien: number[]; faits: number[]; bots: boolean[]; skill: number[];
  /** Posé à la dernière manche : la vue peut alors tout montrer. */ fini?: true;
};
/** Un coup joué. `ok` : la réponse passe. `x` : 1, ou un demi après avoir revu les cartes. `ms` : temps de réponse. */
export type Coup<C> = { s: number; c: C; ok: boolean; x: number; ms: number; justes: boolean[]; defi: Defi | null };
type Base = Omit<Socle, "rounds">;
type Def<S extends Socle, C, V, R> = {
  rules: z.ZodType<R>; variants: readonly string[]; seats: Engine["seats"]; teams?: 0 | 2; room?: Engine["room"];
  cartes(o: { rules: R; short: boolean; seats: number }): Besoin;
  /** Par défaut, chacun joue pour lui seul (ou pour son équipe s'il y en a). */
  camp?: Engine<S, C, V, R>["camp"]; shares?: Engine<S, C, V, R>["shares"]; active?: Engine<S, C, V, R>["active"];
  setup(o: Setup<R>, r: Rng, b: Base): S;
  check(s: S, i: number, raw: unknown): C;
  /** Le défi d'un choix, toujours le même pour un même état. */
  defi(s: S, i: number, c: C): Defi | null;
  /** Un choix plus osé : les guerriers y réussissent un peu moins. */
  dur?(c: C): number;
  bot(s: S, i: number, r: Rng): C;
  joue(s: S, coups: Coup<C>[], r: Rng, ev: Ev[]): void;
  finie?(s: S): boolean;
  suite?(s: S, r: Rng, ev: Ev[]): void;
  bilan(s: S): Outcome;
  view(s: S, i: number | null): V;
};
/** Le temps d'un guerrier : plus il est fort, plus il est vif. */
export const tempsGuerrier = (skill: number, k: number, r: Rng) => Math.round(4200 + 1700 * k + 7000 * r.next() + (1 - skill) * 6000);

export function jeu<S extends Socle, C, V, R>(d: Def<S, C, V, R>): Engine<S, C, V, R> {
  const demand = (s: S, i: number, c: C): Demand | null => { const x = d.defi(s, i, c); return x && { topic: null, difficulty: cran(s.base, d.dur?.(c) ?? 0), defi: x }; };
  return {
    rules: d.rules, variants: d.variants, seats: d.seats, teams: d.teams ?? 0, cartes: d.cartes, ...(d.room ? { room: d.room } : {}), ...(d.camp ? { camp: d.camp } : d.teams ? {} : { camp: () => null }), ...(d.shares ? { shares: d.shares } : {}),
    setup: (o) => {
      if (!o.paquet || o.paquet.feuilles.reduce((n, f) => n + f.paires.length, 0) < 8) throw new RuleError("sans-sujet");
      return d.setup(o, new Rng(o.seed), { graine: o.seed, variant: o.variant, base: o.difficulty, round: 1, calme: o.calme ?? false, paquet: o.paquet, deja: [], bien: o.seats.map(() => 0), faits: o.seats.map(() => 0), bots: o.seats.map((x) => x.bot), skill: o.seats.map((x) => x.skill) });
    },
    clock: (s) => ({ round: s.round, rounds: s.rounds }),
    active: d.active ?? (() => true), check: d.check, demand, bot: d.bot,
    resolve(prev, moves, r) {
      const s = clone(prev), ev: Ev[] = [], coups: Coup<C>[] = [], lues = new Set(s.deja);
      for (const m of moves) if (m.choice !== null) {
        const defi = d.defi(prev, m.seat, m.choice), ok = !defi || hit(m), n = defi ? taille(defi) : 0;
        if (defi) { s.faits[m.seat]!++; if (ok) s.bien[m.seat]!++; for (const l of defi.lectures) if (l.lu) lues.add(clePose(l)); }
        // un guerrier n'a pas touché de cartes : on lui en compte autant que sa réussite
        const k = Math.round(m.score * n), justes = m.justes ?? Array.from({ length: n }, (_, i) => i < k);
        coups.push({ s: m.seat, c: m.choice, ok, x: m.strength < m.score - 1e-9 ? 0.5 : 1, ms: m.ms ?? tempsGuerrier(s.skill[m.seat] ?? 0.6, Math.max(1, n), r), justes: ok ? justes : justes.map(() => false), defi });
        if (defi && !ok) ev.push({ k: "rate", s: m.seat });
      }
      s.deja = [...lues];
      d.joue(s, coups, r, ev);
      if (s.round >= s.rounds || d.finie?.(s)) { s.fini = true; return { state: s, events: ev, outcome: d.bilan(s) }; }
      s.round++; d.suite?.(s, r, ev);
      return { state: s, events: ev, outcome: null };
    },
    view: d.view,
  };
}

// ───────── réglages ─────────
export const reg = (a: number, b: number, def: number) => z.number().int().min(a).max(b).default(def);
export const manches = (long: number, court: number) => ({ rounds: reg(2, 20, long), shortRounds: reg(2, 20, court) });
export const entier = (raw: unknown, k: string, a: number, b: number): number => { const x = field(raw, k); if (typeof x !== "number" || !Number.isInteger(x) || x < a || x > b) throw new RuleError("invalide"); return x; };
export const oui = (raw: unknown, k: string): boolean => { const x = field(raw, k); if (typeof x !== "boolean") throw new RuleError("invalide"); return x; };
export const cran = (d: Difficulty, k: number): Difficulty => clamp(d + k, 1, 3) as Difficulty;
export const rang = (n: number) => Array.from({ length: n }, (_, i) => i);
export const moitie = (n: number) => Math.max(1, Math.floor(n / 2));
/** Des points, divisés par deux si l'élève a revu les cartes. Une réussite rapporte toujours quelque chose. */
export const paie = (n: number, c: { x: number }) => Math.max(1, Math.round(n * c.x));
export const justesDe = (c: { justes: boolean[] }) => c.justes.filter(Boolean).length;
/** Le hasard d'une manche, pour une clé : tous ceux qui la demandent ont le même défi. */
export const hasard = (s: Socle, ...cle: (string | number)[]) => new Rng(arenaSeed(s.graine, "defi", s.round, ...cle));
/** Temps de regard : plus il y a de cartes, plus il dure ; deux fois plus en mode posé. */
export const regarde = (s: Socle, sec: number) => Math.round(sec * 1000 * (s.calme ? 2 : 1));

// ───────── défis ─────────
export const refDe = (s: Socle, f: number): Ref => s.paquet.refs[s.paquet.feuilles[f]!.src]!;
export const sujetDe = (s: Socle, f: number): string => refDe(s, f).subject;
export const ligne = (x: { lu: string; carte: string }) => `${x.lu} → ${x.carte}`;
export const retenir = (s: Socle, f: number) => s.paquet.feuilles[f]!.retenir;
export const piocher = (s: Socle, r: Rng, n: number, k: number, o: Parameters<typeof tire>[4] = {}) => tire(s.paquet, r, n, k, { deja: new Set(s.deja), ...o });
/** Des cartes posées, des lectures, une carte à toucher pour chacune. `lus` : combien des premières poses sont lues. */
export function defiToucher(s: Socle, r: Rng, poses: readonly Pose[], lus: number, o: Partial<Defi> & { melange?: boolean } = {}): Defi {
  const { melange = true, ...reste } = o, k = Math.min(lus, poses.length), cibles = poses.slice(0, k), table = melange ? r.shuffle(poses) : [...poses];
  return { forme: "toucher", ref: refDe(s, cibles[0]!.f), n: k, ask: null, regard: null, table: table.map((x) => x.carte), lectures: cibles.map((x) => ({ lu: x.lu, ctx: x.ctx })), attendu: cibles.map((x) => table.indexOf(x)), correction: cibles.map(ligne), retenir: retenir(s, cibles[0]!.f), ...reste };
}

// ───────── bilan ─────────
/**
 * Gagner donne une étoile, réussir sept défis sur dix en donne une deuxième, l'exploit propre au mode la
 * troisième. Qui ne gagne pas en ayant réussi huit défis sur dix garde une étoile.
 */
export function bilan(s: Socle, o: { reason: string; scores: readonly number[]; rangs?: readonly number[]; won?: (i: number) => boolean; exploit?: (i: number) => boolean }): Outcome {
  const scores = o.scores.map((x) => Math.max(0, Math.round(x))), ranks = o.rangs ?? ranked(o.scores), top = moitie(scores.length), won = o.won ?? ((i: number) => ranks[i]! <= top);
  const results = scores.map((score, seat) => {
    const w = s.bien[seat]! > 0 && won(seat), part = s.faits[seat]! ? s.bien[seat]! / s.faits[seat]! : 0;
    return { seat, won: w, rank: ranks[seat]!, score, stars: (w ? 1 + Number(part >= 0.7) + Number(o.exploit?.(seat) ?? part >= 0.9) : part >= 0.8 ? 1 : 0) as 0 | 1 | 2 | 3 };
  });
  return { won: results.some((x) => x.won), reason: o.reason, results };
}
export { z };
