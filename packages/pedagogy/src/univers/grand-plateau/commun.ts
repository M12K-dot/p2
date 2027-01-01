/** Ce que partagent les quinze modes du Grand Plateau : couleurs, zones de matières, pierres posées ensemble, bilan. */
import { z } from "zod";
import type { Rng, Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, drawTopics, field, hit, levelOf, ranked, type Demand, type Ev, type Move, type Outcome, type Setup, type Topic } from "../moteur";
import { LIBRE, autour, centres, type Carte } from "./plan";

export const rounds = (long: number, short: number, max = 14) => ({ rounds: z.int().min(4).max(max).default(long), shortRounds: z.int().min(3).max(8).default(short) });
/** Quatre pierres : basalte, craie, latérite, malachite. Au-delà de quatre joueurs, on partage une couleur. */
export const COULEURS = 4;
export type Coeur = {
  variant: string; base: Difficulty; round: number; rounds: number; carte: Carte; own: number[];
  /** Matière de chaque case : un numéro de `topics`. */ zone: number[]; topics: Topic[];
  /** Couleur de chaque siège, et qui est un guerrier de l'arène : jamais envoyé au navigateur. */ col: number[]; bot: boolean[];
  /** Apport de chacun, et bonnes réponses. */ points: number[]; right: number[];
};
/** Places d'une partie chacun pour soi : quatre, ou autant de joueurs dans chaque couleur. */
export const parQuatre = (max: number) => (people: number) => Math.min(max, Math.max(4, Math.ceil(people / 4) * 4));
export const nCouleurs = (s: Pick<Coeur, "col">) => Math.max(...s.col) + 1;
/** Vrai si chacun a sa couleur : le score affiché est alors celui de la couleur. */
export const seuls = (s: Pick<Coeur, "col">) => s.col.length === nCouleurs(s);

/** Un plateau vide, ses matières et ses sièges. */
export function coeur(o: Setup<{ rounds: number; shortRounds: number }>, r: Rng, carte: Carte, col: number[], zones = 5): Coeur {
  const n = centres(carte).length, topics = drawTopics(o.topics, zones, r);
  return { variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, carte, own: Array.from({ length: n }, () => LIBRE), zone: terroirs(carte, zones, r), topics, col, bot: o.seats.map((x) => x.bot), points: o.seats.map(() => 0), right: o.seats.map(() => 0) };
}
/** Découpe le plateau en `n` terroirs d'un seul tenant, de tailles proches : une matière chacun. */
export function terroirs(c: Carte, n: number, r: Rng): number[] {
  const xy = centres(c), all = xy.map((_, i) => i), seeds: number[] = [r.pick(all)];
  const d = (a: number, b: number) => Math.hypot(xy[a]!.x - xy[b]!.x, xy[a]!.y - xy[b]!.y);
  while (seeds.length < Math.min(n, all.length)) seeds.push(all.reduce((best, i) => (Math.min(...seeds.map((s) => d(i, s))) > Math.min(...seeds.map((s) => d(best, s))) ? i : best), all[0]!));
  return all.map((i) => seeds.reduce((b, s, k) => (d(i, s) < d(i, seeds[b]!) - 1e-9 ? k : b), 0));
}
/** Côté d'un plateau carré : assez de cases pour toutes les pierres de la partie, jamais trop petites pour un doigt. */
export const cote = (stones: number, min = 7, max = 13, room = 1.55) => clamp(Math.ceil(Math.sqrt(stones * room)), min, max);
/** Cases libres, puis celles qui touchent (coins compris) une pierre de cette couleur ; toutes les libres si elle est enfermée. */
export const libres = (own: readonly number[]) => own.flatMap((o, i) => (o === LIBRE ? [i] : []));
export function abords(s: Pick<Coeur, "carte" | "own">, c: number): number[] {
  const a = autour(s.carte), out = libres(s.own).filter((i) => a[i]!.some((j) => s.own[j] === c));
  return out.length ? out : libres(s.own);
}
export const caseOf = (s: Pick<Coeur, "own">, raw: unknown, k = "at") => asIndex(field(raw, k), s.own.length);
export const refuse = (ok: boolean, code: string) => { if (!ok) throw new RuleError(code); };
export const ask = (s: Coeur, at: number, plus = 0): Demand => ({ topic: s.topics[s.zone[at]!]!.id, difficulty: levelOf(s.base + plus) });

/** Un guerrier joue moins finement qu'un élève attentif : il hésite davantage entre les bons coups. */
export function choisir<T>(r: Rng, list: readonly T[], worth: (x: T) => number, haze: number): T {
  let best = list[0] as T, top = -Infinity;
  for (const x of list) { const v = worth(x) + haze * r.next(); if (v > top) { top = v; best = x; } }
  return best;
}
export const flou = (s: Pick<Coeur, "bot">, seat: number, bot: number, pupil = 0.4) => (s.bot[seat] ? bot : pupil);

/** Les ratés d'abord : la scène les montre seuls. Compte aussi les bonnes réponses. */
export function rates(s: Coeur, moves: readonly Move<unknown>[], ev: Ev[]) {
  for (const m of moves) if (m.choice !== null) { if (hit(m)) s.right[m.seat]!++; else ev.push({ k: "rate", s: m.seat }); }
}
export type Pose = { seat: number; at: number; strength: number };
/**
 * Qui prend chaque case visée à la même manche. La réponse la plus sûre l'emporte ; à égalité entre
 * deux couleurs, la case reste libre. Deux joueurs d'une même couleur la prennent ensemble.
 */
export function arbitre(s: Coeur, poses: readonly Pose[], ev: Ev[]): { at: number; col: number; seats: number[] }[] {
  const by = new Map<number, Pose[]>(), out: { at: number; col: number; seats: number[] }[] = [];
  for (const p of poses) by.set(p.at, [...(by.get(p.at) ?? []), p]);
  for (const [at, ps] of [...by].sort((a, b) => a[0] - b[0])) {
    const top = Math.max(...ps.map((p) => p.strength)), first = ps.filter((p) => p.strength > top - 1e-9), cols = new Set(first.map((p) => s.col[p.seat]!));
    if (cols.size > 1) { ev.push({ k: "litige", t: at }); continue; }
    const col = [...cols][0]!; out.push({ at, col, seats: ps.filter((p) => s.col[p.seat] === col).map((p) => p.seat) });
    for (const p of ps) if (s.col[p.seat] !== col) ev.push({ k: "devance", s: p.seat, t: at });
  }
  return out;
}
/** Partage un gain entre ceux qui l'ont fait. */
export const credite = (s: Coeur, seats: readonly number[], n: number) => { for (const i of seats) s.points[i]! += Math.round(n / seats.length); };

/**
 * Un camp sans élève suit la même loi que celui d'un élève : si son meneur, la première place, rate,
 * les autres retiennent leur pierre. Sans cela, un élève seul porterait son camp face à un camp entier.
 */
export function meneurs<C>(s: Coeur, moves: Move<C>[], ev: Ev[]): Move<C>[] {
  const quiet = new Set<number>();
  for (let c = 0; c < nCouleurs(s); c++) { const all = s.col.flatMap((x, i) => (x === c ? [i] : [])); if (all.length < 2 || all.some((i) => !s.bot[i])) continue; const head = moves.find((m) => m.seat === all[0]); if (!head || head.choice === null || !hit(head)) { quiet.add(c); ev.push({ k: "meneur", o: c }); } }
  const first = new Set(s.col.map((c, i) => (s.col.indexOf(c) === i ? i : -1)));
  return quiet.size ? moves.map((m) => (quiet.has(s.col[m.seat]!) && !first.has(m.seat) ? { ...m, choice: null, score: 0, strength: 0 } : m)) : moves;
}
/** Bilan : la couleur en tête gagne, à égalité elles gagnent ensemble. `marge` : avance qui vaut une étoile de plus. */
export function bilan(s: Coeur, total: readonly number[], o: { reason: string; marge?: number; tie?: string }): Outcome {
  const top = Math.max(...total), firsts = total.filter((x) => x === top).length, others = total.filter((x) => x < top), lead = others.length ? top - Math.max(...others) : 0, alone = seuls(s), shown = s.points.map((p, i) => (alone ? total[s.col[i]!]! : p)), ranks = ranked(shown);
  const draw = firsts === total.length, reason = firsts > 1 ? o.tie ?? (draw ? "egalite" : "ex-aequo") : o.reason;
  return { won: !draw, reason, results: s.col.map((c, i) => { const won = !draw && total[c] === top; return { seat: i, won, rank: ranks[i]!, score: shown[i]!, stars: (won ? clamp(1 + Number(s.right[i]! >= s.round * 0.6) + Number(lead >= (o.marge ?? 4)), 1, 3) : draw ? 1 : 0) as 0 | 1 | 2 | 3 }; }) };
}
/** Bilan d'un mode où tous jouent ensemble. */
export function ensemble(s: Coeur, won: boolean, reason: string, plus: number): Outcome {
  const ranks = ranked(s.points);
  return { won, reason, results: s.points.map((p, i) => ({ seat: i, won, rank: ranks[i]!, score: p, stars: (won ? clamp(1 + plus, 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}

/** Ce que voit tout le monde, dans tous les modes. `mine` : ma couleur. `open` : les cases que je peux viser. */
export type Base = { round: number; rounds: number; carte: Carte; own: number[]; zone: number[]; topics: { topic: string; subject: string }[]; cols: number[]; mine: number | null; open: number[]; scores: number[]; points: number[] };
export const vue = (s: Coeur, seat: number | null, open: number[], scores: number[]): Base => ({
  round: s.round, rounds: s.rounds, carte: s.carte, own: [...s.own], zone: [...s.zone], topics: s.topics.map((t) => ({ topic: t.label, subject: t.subject })),
  cols: [...s.col], mine: seat === null ? null : s.col[seat]!, open, scores, points: [...s.points],
});
export const memeCouleur = (s: Coeur, a: number, b: number) => s.col[a] === s.col[b];
/** Coins de départ d'un carré, un par couleur, à une case du bord quand il y a la place. */
export function coins(c: Carte): [number, number, number, number] {
  const e = c.w >= 9 ? 1 : 0, at = (x: number, y: number) => y * c.w + x;
  return [at(e, c.h - 1 - e), at(c.w - 1 - e, e), at(e, e), at(c.w - 1 - e, c.h - 1 - e)];
}
