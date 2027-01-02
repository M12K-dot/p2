import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, field, hit, ranked, sum, type Ev, type Move, type Outcome, type Setup, type Topic } from "../moteur";

/**
 * Ce que les quinze modes des Cités Libres partagent : les enseignes des guildes, le regard sur le
 * monde qui dure, la part de travail de chacun et les deux façons de finir une partie.
 */

/** Le signe d'une guilde, composé de morceaux fournis par le jeu : aucun texte libre. `nom` : deux rangs dans les listes de noms. */
export type Enseigne = { nom: [number, number]; forme: number; motif: number; teinte: number };
export const NOMS = { a: 20, b: 20 } as const, FORMES = 5, MOTIFS = 12, TEINTES = 6, SPECS = 5, CITES = 6, METIERS = 6;
/** Les quatre biens de l'archipel : bois, pierre, grain, étoffe. */
export const BIENS = 4;
/** Ce que le serveur lit du monde avant la partie. Sans lui, la partie se joue dans un monde tout neuf. */
export type Regard = {
  cites: { ens: Enseigne; spec: number }[];
  /** Pour chaque siège : sa cité et son métier ; null, il n'a pas encore de guilde, ou c'est un guerrier. */
  sieges: ({ cite: number; metier: number } | null)[];
  /** À qui est chacune des vingt-quatre îles ; -1 : libre. */
  iles: number[]; saison: number;
};
export type Depart<R> = Setup<R> & { monde?: Regard };
/** Ce qu'une partie laisse au monde, pour un siège. `i` : l'île, la cité, le bien ou le bâtiment visé. */
export type Apport = { k: "renfort" | "influence" | "confiance" | "entente" | "biens" | "effort" | "mission" | "chantier" | "argument" | "tresor" | "harpon" | "metier" | "reserve" | "signature" | "trace"; i: number; n: number };

export const enseigneAu = (r: Rng, c: number): Enseigne => ({ nom: [r.int(0, NOMS.a - 1), r.int(0, NOMS.b - 1)], forme: r.int(0, FORMES - 1), motif: r.int(0, MOTIFS - 1), teinte: c % TEINTES });
/** Un monde tout neuf, pour une partie jouée sans monde. */
export function regard(o: Depart<unknown>): Regard {
  if (o.monde) return o.monde; const r = new Rng(o.seed ^ 0x51ee), noms = r.shuffle(Array.from({ length: NOMS.a }, (_, i) => i)), m = r.shuffle(Array.from({ length: MOTIFS }, (_, i) => i));
  return { cites: Array.from({ length: CITES }, (_, c) => ({ ens: { ...enseigneAu(r, c), nom: [noms[c]!, r.int(0, NOMS.b - 1)], motif: m[c]! }, spec: c % SPECS })), sieges: o.seats.map(() => null), iles: Array.from({ length: 24 }, () => -1), saison: o.week % 4 };
}

/** Un guerrier pèse moins qu'un élève dans ce qu'il reste à faire : il n'aide que derrière une réussite. */
const POIDS = 0.6;
/** La force de travail d'une tablée, en élèves. */
export const mains = (o: Depart<unknown>) => sum(o.seats.map((x) => (x.bot ? POIDS : 1)));
/** Une charge de travail : tant de bonnes réponses par élève, arrondies au dixième. */
export const charge = (x: number, par: number, least = 1) => Math.max(least, Math.round(x * par * 10) / 10);
/** Les vrais élèves de la tablée. */
export const eleves = (o: Depart<unknown>) => o.seats.filter((x) => !x.bot).length;
export const val = (m: Move<unknown>) => (hit(m) ? Math.round(m.strength * 100) / 100 : 0);
export const cent = (x: number) => Math.round(x * 100) / 100;
export const dur = (d: number, plus = 0): Difficulty => clamp(d + plus, 1, 3) as Difficulty;
export type Sujet = { subject: string; topic: string };
export const sujets = (ts: readonly Topic[]): Sujet[] => ts.map((t) => ({ subject: t.subject, topic: t.label }));
export const nombre = (raw: unknown, k: string, n: number, code = "invalide"): number => { const x = field(raw, k); if (typeof x !== "number" || !Number.isInteger(x) || x < 0 || x >= n) throw new RuleError(code); return x; };
export const mot = <T extends string>(raw: unknown, k: string, of: readonly T[]): T => { const x = field(raw, k); if (typeof x !== "string" || !of.includes(x as T)) throw new RuleError("invalide"); return x as T; };
/** Le plus haut, au hasard parmi les ex aequo. */
export function mieux<T>(xs: readonly T[], f: (x: T) => number, r: Rng): T { const v = xs.map(f), top = Math.max(...v); return r.pick(xs.filter((_, i) => v[i]! >= top - 1e-9)); }

/** Ce que chaque siège a fait, commun à tous les modes. */
export type Carnet = { points: number[]; justes: number[]; joues: number[] };
export const carnet = (n: number): Carnet => ({ points: Array.from({ length: n }, () => 0), justes: Array.from({ length: n }, () => 0), joues: Array.from({ length: n }, () => 0) });
/** Note la manche de chacun, et raconte les ratés. À appeler une fois, avant le reste. */
export function noter<C>(c: Carnet, moves: readonly Move<C>[], asked: (m: Move<C>) => boolean, ev: Ev[], pts = 10) {
  for (const m of moves) if (m.choice !== null && asked(m)) { c.joues[m.seat]!++; if (hit(m)) { c.justes[m.seat]!++; c.points[m.seat]! += Math.round(pts * m.strength); } else ev.push({ k: "rate", s: m.seat }); }
}
const etoiles = (c: Carnet, i: number, plus: boolean) => clamp(1 + Number(c.joues[i]! > 0 && c.justes[i]! >= c.joues[i]! * 0.7) + Number(plus), 1, 3) as 1 | 2 | 3;
/** La fin d'une partie où tout le monde gagne ou perd ensemble. `brio` : ce qui vaut l'étoile de plus. */
export function finCommune(c: Carnet, won: boolean, reason: string, brio: (i: number) => boolean): Outcome {
  const ranks = ranked(c.points); return { won, reason, results: c.points.map((p, seat) => ({ seat, won, rank: ranks[seat]!, score: p, stars: won ? etoiles(c, seat, brio(seat)) : 0 })) };
}
/** La fin d'une partie en camps, ou chacun pour soi : les `gagnants` premiers camps, s'ils ont marqué. */
export function finRang(c: Carnet, scores: readonly number[], camp: (i: number) => number, gagnants: number, reason: string, vide = "personne"): Outcome {
  const r = ranked(scores), ok = (k: number) => scores[k]! > 0 && r[k]! <= gagnants;
  const results = c.points.map((_, seat) => { const k = camp(seat), won = ok(k); return { seat, won, rank: r[k]!, score: Math.round(scores[k]!), stars: (won ? etoiles(c, seat, r[k] === 1) : 0) as 0 | 1 | 2 | 3 }; });
  const won = results.some((x) => x.won); return { won, reason: won ? reason : vide, results };
}
/** Répartit les sièges en `n` camps, chacun une cité : ceux d'une même guilde ensemble, puis on équilibre. */
export function camps(o: Depart<unknown>, n: number, r: Rng): { cite: number[]; camp: number[] } {
  const g = regard(o), size = Array.from({ length: n }, () => 0), cite: number[] = [], camp = o.seats.map(() => -1), cap = Math.ceil(o.seats.length / n);
  const put = (i: number, k: number) => { camp[i] = k; size[k]!++; };
  o.seats.forEach((_, i) => { const c = g.sieges[i]?.cite; if (c === undefined) return; let k = cite.indexOf(c); if (k < 0 && cite.length < n) k = cite.push(c) - 1; if (k >= 0 && size[k]! < cap) put(i, k); });
  for (const c of r.shuffle(Array.from({ length: CITES }, (_, i) => i))) if (cite.length < n && !cite.includes(c)) cite.push(c);
  // un élève sans place prend le camp le moins fourni en élèves, puis les guerriers comblent
  o.seats.forEach((_, i) => { if (camp[i] === -1) put(i, size.indexOf(Math.min(...size))); });
  return { cite, camp };
}
/** La force d'un camp ne dépend pas de son nombre : on ramène à trois joueurs. */
export const parTete = (camp: readonly number[], k: number, norme = 1) => norme / Math.max(1, camp.filter((x) => x === k).length);
