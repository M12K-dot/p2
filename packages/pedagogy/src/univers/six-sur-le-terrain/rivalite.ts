/**
 * Le Match de rivalité. Deux équipes qui se connaissent, et un carnet qui n'oublie rien.
 *
 * Trois manches : l'aller, le retour, la belle. Quatre jeux d'attaque, et le carnet compte combien de fois chaque
 * équipe a joué chacun, cette fois et la fois d'avant. Le jeu le plus joué est lu : il ne vaut plus qu'un point. Le
 * moins joué surprend : trois points. Les autres, deux. On choisit son jeu, on répond, et le carnet se remplit :
 * ce qui marchait finit par se voir. L'équipe battue la dernière fois ouvre la première manche avec deux points.
 */
import type { Passe, Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, part, suite, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";
import { JEUX } from "./listes";

const Rules = z.object({ coups: z.int().min(2).max(8).default(4), shortCoups: z.int().min(2).max(6).default(3), lu: z.int().min(0).max(3).default(1), normal: z.int().min(1).max(4).default(2), surprise: z.int().min(2).max(6).default(3), honneur: z.int().min(0).max(6).default(2) });
type R = z.infer<typeof Rules>;
type Histoire = { rencontres: number; gagnees: Score; derniere: number | null };
type S = Socle & { r: R; pool: Topic[]; jeux: Topic[]; carnet: [number[], number[]]; avant: [number[], number[]]; manche: number; coup: number; points: Score; manches: { score: Score; gagnant: number | null }[]; nom: [number, number]; histoire: Histoire; surprises: number[] };
export type RivaliteChoice = { jeu: number };
export type RivaliteView = { round: number; rounds: number; manche: number; coup: number; coups: number; points: Score; manches: { score: Score; gagnant: number | null }[]; jeux: Sujet[]; carnet: [number[], number[]]; vaut: [number[], number[]]; lecture: [(-1 | 0 | 1)[], (-1 | 0 | 1)[]]; /** Numéro du nom de chaque équipe dans la liste de l'interface. */ nom: [number, number]; histoire: Histoire; honneur: number };
export const NOMS_EQUIPES = 12;
/** -1 : lu ; 1 : surprise ; 0 : entre les deux. Un carnet plat ne lit rien. */
function lecture(l: readonly number[]): (-1 | 0 | 1)[] { const a = Math.max(...l), b = Math.min(...l); return l.map((n) => (a === b ? 0 : n === a ? -1 : n === b ? 1 : 0)); }
const vaut = (s: S, t: 0 | 1) => lecture(s.carnet[t]).map((k) => (k < 0 ? s.r.lu : k > 0 ? s.r.surprise : s.r.normal));
/** Ce qu'on retient d'un match passé : les jeux joués par chaque camp. Un état d'une autre forme ne dit rien. */
function souvenir(p: Passe | undefined): { carnet: [number[], number[]]; histoire: Histoire } {
  const vide = (): [number[], number[]] => [[0, 0, 0, 0], [0, 0, 0, 0]]; if (!p?.matchs.length) return { carnet: vide(), histoire: { rencontres: 0, gagnees: [0, 0], derniere: null } };
  const d = p.matchs[0]!, x = (d.etat as { carnet?: unknown; avant?: unknown } | null) ?? {}, lit = (v: unknown, t: number, k: number) => { const n = Array.isArray(v) && Array.isArray(v[t]) ? Number((v[t] as unknown[])[k]) : 0; return Number.isFinite(n) ? n : 0; };
  // seul le dernier match reste dans le carnet : ce qui avait été joué avant lui s'est effacé
  const carnet = ([0, 1] as const).map((t) => suite(4).map((k) => { const q = d.inverse ? 1 - t : t; return Math.max(0, Math.min(3, Math.round((lit(x.carnet, q, k) - lit(x.avant, q, k)) / 2))); })) as [number[], number[]], g = (t: number) => p.matchs.filter((m) => m.gagnant === t).length;
  return { carnet, histoire: { rencontres: p.matchs.length, gagnees: [g(0), g(1)], derniere: d.gagnant } };
}

/** Le nom d'un camp vient de ses élèves : il le garde d'un match à l'autre, de quelque côté qu'il joue. */
function noms([a, b]: readonly [number, number]): [number, number] { const x = Math.abs(a) % NOMS_EQUIPES, y = Math.abs(b) % NOMS_EQUIPES; if (x !== y) return [x, y]; return a <= b ? [x, (y + 1) % NOMS_EQUIPES] : [(x + 1) % NOMS_EQUIPES, y]; }

export const rivalite = jeu<S, RivaliteChoice, RivaliteView, R>({
  rules: Rules, variants: ["classique", "carnet-ferme"], seats: { min: 2, max: 24, fill: 6 }, teams: 2, memoire: true,
  setup(o, r, b) {
    const pool = tire(o.topics, Math.max(4, o.topics.length), r), coups = o.short ? o.rules.shortCoups : o.rules.coups, { carnet, histoire } = souvenir(o.passe), cle = o.passe?.cle ?? [o.seed, o.seed + 1 + (o.seed % (NOMS_EQUIPES - 1))] as Score, d = histoire.derniere;
    return { ...b, r: o.rules, rounds: 3 * coups, pool, jeux: pool.slice(0, 4), carnet, avant: [[...carnet[0]], [...carnet[1]]], manche: 1, coup: 1, points: [d === 1 ? o.rules.honneur : 0, d === 0 ? o.rules.honneur : 0], manches: [], nom: noms(cle), histoire, surprises: o.seats.map(() => 0) };
  },
  check: (_s, _i, raw) => ({ jeu: entier(raw, "jeu", 0, JEUX.length - 1) }),
  demand: (s, _i, c) => ({ topic: s.jeux[c.jeu]!.id, difficulty: cran(s.base) }),
  bot(s, i, r) { const v = vaut(s, s.equipe[i]! as 0 | 1), m = v.map((x) => x + r.next() * 2.2); return { jeu: m.indexOf(Math.max(...m)) }; },
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  joue(s, coups, _r, ev) {
    const prix = [vaut(s, 0), vaut(s, 1)], lus = [lecture(s.carnet[0]), lecture(s.carnet[1])];
    for (const c of coups) {
      if (!c.ok) { ev.push({ k: "rate", s: c.s }); continue; } const t = s.equipe[c.s]! as 0 | 1, k = c.c.jeu, n = prix[t]![k]!, q = lus[t]![k]!;
      s.points[t] += n; s.carnet[t][k]!++; s.apport[c.s]! += part(Math.max(1, n), c); if (q > 0) s.surprises[c.s]!++; ev.push({ k: q < 0 ? "lu" : q > 0 ? "surprise" : "touche", s: c.s, t: k, n });
    }
    if (s.coup < s.rounds / 3) return;
    const [a, b] = s.points, g = a === b ? null : a > b ? 0 : 1; s.manches.push({ score: [a, b], gagnant: g }); ev.push({ k: g === null ? "manche-nulle" : "manche", ...(g === null ? {} : { t: g }), n: s.manche });
  },
  finie: (s) => s.manches.length === 2 && s.coup >= s.rounds / 3 && s.manches[0]!.gagnant !== null && s.manches[0]!.gagnant === s.manches[1]!.gagnant,
  suite(s, r) { if (s.coup < s.rounds / 3) { s.coup++; return; } s.coup = 1; s.manche++; s.points = [0, 0]; s.jeux = tire(s.pool, 4, r); },
  bilan(s) { const g = (t: number) => s.manches.filter((m) => m.gagnant === t).length, p = (t: 0 | 1) => s.manches.reduce((n, m) => n + m.score[t], 0); return bilanMatch(s, [100 * g(0) + p(0), 100 * g(1) + p(1)], { reason: s.manches.length === 2 ? "deux-manches" : "la-belle", exploit: (i) => s.surprises[i]! >= 3 }); },
  view: (s) => { const cache = s.variant === "carnet-ferme" && !s.fini, c = (l: number[]) => (cache ? l.map(() => 0) : [...l]); return { round: s.round, rounds: s.rounds, manche: s.manche, coup: s.coup, coups: s.rounds / 3, points: [...s.points], manches: s.manches.map((m) => ({ score: [...m.score] as Score, gagnant: m.gagnant })), jeux: s.jeux.map(sujet), carnet: [c(s.carnet[0]), c(s.carnet[1])], vaut: cache ? [[0, 0, 0, 0], [0, 0, 0, 0]] : [vaut(s, 0), vaut(s, 1)], lecture: cache ? [[0, 0, 0, 0], [0, 0, 0, 0]] : [lecture(s.carnet[0]), lecture(s.carnet[1])], nom: [...s.nom], histoire: { ...s.histoire, gagnees: [...s.histoire.gagnees] }, honneur: s.r.honneur }; },
});
