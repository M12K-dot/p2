/**
 * Le contrat commun à tous les modes de jeu, dans tous les univers.
 *
 * Une partie avance par manches. À chaque manche, chaque joueur fait un CHOIX dans son
 * monde (viser, se cacher, avancer…), reçoit la question que ce choix exige, puis y répond.
 * Quand tout le monde a fini, `resolve` applique toutes les actions en même temps et raconte
 * ce qui s'est passé (`Ev`). Le moteur ne connaît ni la matière, ni la question, ni l'élève :
 * seulement des sièges, des sujets et une réussite de 0 à 1.
 *
 * Tout est pur et reproductible (même graine, mêmes coups → même partie), donc testable, et
 * tout s'exécute sur le serveur. `view` décide de ce qu'un siège a le droit de savoir.
 */
import type { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import type { Defi } from "./cent-cartes/defis";
import type { Besoin, Paquet } from "./cent-cartes/paquet";
import type { Besoin as Pieces, Fait, Stock } from "./atelier-d-or/matiere";

/** Façon de répondre qu'impose une situation de jeu. Chaque type d'exercice appartient à une seule. */
export const SHAPES = ["ranger", "ordonner", "regler", "calculer", "construire"] as const;
export type AnswerShape = (typeof SHAPES)[number];

/** Un sujet jouable : un chapitre, ou une matière entière quand plusieurs classes se rencontrent. */
export type Topic = { id: string; subject: string; label: string; shapes: AnswerShape[] };
export type SeatSetup = { bot: boolean; /** Part de bonnes réponses d'un guerrier de l'arène. */ skill: number; team: number };
export type Setup<R> = { seed: number; seats: SeatSetup[]; topics: Topic[]; rules: R; difficulty: Difficulty; variant: string; /** Partie courte. */ short: boolean; /** Semaine, pour ce qui change chaque semaine. */ week: number; /** Sujets que les élèves assis ont manqués récemment, pour les moteurs qui les demandent (`recall`). */ missed?: string[]; /** Affirmations scolaires, pour les modes qui en demandent (`facts`). */ facts?: Fact[]; /** Monde partagé tel qu'il est au départ ; null : encore vide ; absent : cette partie ne le touche pas. */ world?: unknown; /** Les cartes de la partie, pour les moteurs qui en demandent (`cartes`). */ paquet?: Paquet; /** Plus de temps pour regarder et pour toucher : la vitesse ne départage plus personne. */ calme?: boolean; /** Tempéraments d'adversaires que l'administration laisse jouer ; tous par défaut. */ temperaments?: readonly string[]; /** Énoncés à réponses proposées, pour les moteurs qui en demandent (`enonces`). */ enonces?: Enonce[]; /** Rencontres passées des deux mêmes camps, pour les moteurs qui s'en souviennent (`memoire`). */ passe?: Passe;
  /** L'Atelier d'Or : pièces à assembler, créations gardées des parties passées, saison en cours. */
  stock?: Stock; vitrine?: Fait[]; saison?: Saison };
/** Saison d'un mode : son numéro, sa semaine, les points de chaque siège avant cette partie, et qui tient le titre. */
export type Saison = { no: number; semaine: number; semaines: number; points: number[]; titre: number | null };
/**
 * Une affirmation tirée d'un exercice publié : « `left` va avec `right` ». `wrong` : ce avec quoi on pourrait
 * la confondre. `others` : d'autres `left` du même exercice, pour qui `right` est faux. Le moteur sait laquelle
 * est vraie ; il décide qui l'apprend.
 */
export type Fact = { subject: string; topic: string; ask: string; left: string; right: string; wrong: string[]; others?: string[] };
/** Un exercice publié réduit à son texte et à quatre réponses. `bon` ne quitte le serveur qu'une fois l'échange fini. */
export type Enonce = { topic: string; subject: string; texte: string; reponses: string[]; bon: number };
/** `cle` : un nombre par camp, toujours le même pour les mêmes élèves. `matchs` : du plus récent au plus ancien, `inverse` quand le camp 0 d'aujourd'hui y tenait le camp 1. */
export type Passe = { cle: [number, number]; matchs: { inverse: boolean; gagnant: number | null; etat: unknown }[] };

/** La question qu'un choix exige ; null : ce choix se joue sans question (vote, attente). */
export type Demand = { topic: string | null; shape?: AnswerShape; difficulty: Difficulty; /** Même clé, même question : une équipe répond ensemble. */ shared?: string; /** Au lieu de répondre, juger une copie déjà remplie : vrai si elle est juste, faux si une erreur s'y cache. */ copy?: boolean; /** Une clé : le même exercice toute la partie, et les mêmes nombres pour tous ceux qui la demandent à la même manche. */ same?: string; /** Un défi de cartes, tout prêt, à la place d'un exercice. Jamais envoyé tel quel au navigateur. */ defi?: Defi };
export type Move<C> = { seat: number; /** null : le joueur n'a rien choisi à temps. */ choice: C | null; /** Réussite brute, de 0 à 1. */ score: number; /** Réussite après indices. */ strength: number; /** Temps de réponse, en millisecondes ; absent pour un guerrier. */ ms?: number; /** Défi de cartes : ce qui est juste, carte par carte. */ justes?: boolean[] };
/** Un fait à raconter et à animer. `to` : seuls ces sièges l'apprennent. */
export type Ev = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string; to?: number[] };
export type SeatResult = { seat: number; won: boolean; rank: number; score: number; stars: 0 | 1 | 2 | 3 };
/** `won` : la partie est gagnée par quelqu'un ; faux quand c'est la défaite de tous. `reason` : clé de la phrase de fin. */
export type Outcome = { won: boolean; reason: string; results: SeatResult[] };

export interface Engine<S = unknown, C = unknown, V = unknown, R = unknown> {
  /** Réglages modifiables par l'administration, versionnés en base. */
  rules: z.ZodType<R>;
  variants: readonly string[];
  /** Joueurs acceptés, puis nombre de places que les guerriers de l'arène complètent. */
  seats: { min: number; max: number; fill: number };
  /** Équipes de cette taille, formées dans l'ordre des sièges : on complète jusqu'à un multiple. */
  by?: number;
  teams: 0 | 2;
  /** Le mode a besoin de savoir quelles façons de répondre chaque sujet permet. */
  shapes?: true;
  /** Le mode part des erreurs récentes des élèves (voir `Setup.missed`). */
  recall?: true;
  /** Le mode se joue avec un paquet de cartes tirées des leçons : ce qu'il lui en faut. */
  cartes?(o: { rules: R; short: boolean; seats: number }): Besoin;
  /** Combien d'énoncés à réponses proposées une partie emploie (voir `Setup.enonces`). */
  enonces?(o: { seats: number; short: boolean; rules: R }): number;
  /** Le mode se souvient des rencontres passées des deux mêmes camps (voir `Setup.passe`). */
  memoire?: true;
  /** Places voulues pour ce nombre d'élèves, quand « compléter jusqu'à `fill` » ne suffit pas (duels, tableaux, académies). */
  room?(people: number): number;
  setup(o: Setup<R>): S;
  /** Nombre d'affirmations scolaires dont une partie a besoin. */
  facts?(o: { seats: number; short: boolean; rules: R }): number;
  /** Réglages qu'un enseignant peut changer pour une partie, dans les bornes de `rules`. */
  tunable?: readonly string[];
  /** Vrai si la partie s'ouvre même quand le programme choisi n'a pas assez d'affirmations. */
  sansFaits?: boolean;
  /** Manche en cours (à partir de 1) et dernière manche. */
  clock(s: S): { round: number; rounds: number };
  /** Ce siège joue-t-il cette manche ? */
  active(s: S, seat: number): boolean;
  /** Vérifie et normalise un choix ; lève RuleError s'il est interdit. */
  check(s: S, seat: number, raw: unknown): C;
  demand(s: S, seat: number, c: C): Demand | null;
  bot(s: S, seat: number, r: Rng): C;
  resolve(s: S, moves: Move<C>[], r: Rng): { state: S; events: Ev[]; outcome: Outcome | null };
  /**
   * Le camp d'un siège : ceux qui avancent avec lui. Par défaut son équipe, ou tout le monde
   * quand il n'y en a pas. null : ce siège joue pour lui seul, à côté des autres. Voir `holdBack`.
   */
  camp?(s: S, seat: number): number | null;
  /** Vrai si `viewer` voit, avant la fin de la manche, ce que `seat` a choisi : c'est ce qui permet de se coordonner. */
  shares?(s: S, viewer: number, seat: number): boolean;
  /**
   * Un mode dont les parties d'un même niveau bâtissent un seul monde. `season` : le monde de cette semaine-là ;
   * `gift` : ce qu'une partie finie y laisse ; `add` : l'ajoute, sans dépendre de l'ordre des parties.
   */
  shared?: { season(week: number): number; gift(s: S): unknown; add(world: unknown, gift: unknown): unknown };
  /** Ce que voit ce siège ; null : un spectateur (enseignant). Jamais les secrets des autres. */
  view(s: S, seat: number | null): V;
  /** Pièces dont ce mode a besoin, tirées des exercices publiés avant le départ. */
  stock?(o: { seats: number; short: boolean; rules: R }): Pieces;
  /** Ce mode compte une saison : des points qui s'ajoutent, ou un titre qui passe de main en main. */
  saison?: "points" | "titre";
  /** Créations d'élèves que d'autres pourront rejouer, une fois la partie finie. */
  vitrine?(s: S): Fait[];
  /** Code d'un objet de collection de plus, gagné avec cette partie. Sans cette fonction : seulement celui du mode. */
  trophy?(s: S): string;
}

export class RuleError extends Error { constructor(public code: string) { super(code); } }

/** À partir de cette réussite, l'action passe. En dessous, elle rate. */
export const PASS = 0.6;
export const hit = (m: { score: number }) => m.score >= PASS;

/** `student` : la place d'un vrai élève. `real` : il joue lui-même cette manche, aucun guerrier ne le remplace. */
export type Who = { student: boolean; real: boolean; team: number };
/**
 * La règle de tous les univers : une réponse ratée ne fait rien avancer, pas même par les autres.
 *
 * Un guerrier de l'arène ne joue pour le camp d'un élève que si un vrai élève de ce camp a réussi
 * dans la manche. Sinon il retient son coup : son choix devient `null`, comme celui d'un joueur
 * qui n'a rien choisi. Un camp sans aucun élève joue normalement, un choix sans question aussi
 * (vote, attente). À appeler juste avant `resolve`, qui, lui, n'accorde rien à une réponse ratée.
 */
export function holdBack<S, C>(e: Pick<Engine<S, C>, "camp" | "demand">, s: S, moves: Move<C>[], who: readonly Who[]): { moves: Move<C>[]; events: Ev[] } {
  const camp = (i: number) => (e.camp ? e.camp(s, i) : who[i]!.team), asked = (m: Move<C>) => m.choice !== null && e.demand(s, m.seat, m.choice) !== null;
  const led = new Set(moves.filter((m) => who[m.seat]!.real && asked(m) && hit(m)).map((m) => camp(m.seat)));
  const still = new Set(who.flatMap((w, i) => { const c = camp(i); return w.student && c !== null && !led.has(c) ? [c] : []; })), held = new Set<number>();
  const out = moves.map((m) => { const c = camp(m.seat); if (who[m.seat]!.real || c === null || !still.has(c) || !asked(m)) return m; held.add(c); return { seat: m.seat, choice: null, score: 0, strength: 0 }; });
  return { moves: out, events: [...held].sort((a, b) => a - b).map((c) => ({ k: "retenue", to: who.flatMap((w, i) => (w.student && camp(i) === c ? [i] : [])) })) };
}

export const levelOf = (d: number): Difficulty => (d <= 1 ? 1 : d >= 3 ? 3 : 2);
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const clone = <T>(x: T): T => structuredClone(x);

export const asIndex = (raw: unknown, n: number): number => {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw >= n) throw new RuleError("invalide");
  return raw;
};
export const field = (raw: unknown, k: string): unknown => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[k] : undefined);

/** `n` sujets, en alternant les matières pour qu'aucune ne prenne toute la place. Répète si le programme en a moins. */
export function drawTopics(topics: readonly Topic[], n: number, r: Rng): Topic[] {
  if (!topics.length) throw new RuleError("sans-sujet");
  const by = new Map<string, Topic[]>();
  for (const t of r.shuffle(topics)) by.set(t.subject, [...(by.get(t.subject) ?? []), t]);
  const out: Topic[] = [], piles = r.shuffle([...by.values()]);
  for (let i = 0; out.length < n; i++) {
    const row = piles.map((p) => p[i % p.length]!).filter((t) => i === 0 || !out.includes(t) || out.length >= topics.length);
    for (const t of row) if (out.length < n) out.push(t);
    if (i > 200) break;
  }
  return out;
}

/** Classement par score : ex aequo au même rang. */
export function ranked(scores: readonly number[]): number[] {
  return scores.map((s) => 1 + scores.filter((x) => x > s).length);
}

/** Réussite tirée d'un guerrier de l'arène, avec quelques réponses à moitié justes. */
export function botScore(skill: number, difficulty: Difficulty, r: Rng): number {
  const p = clamp(skill - 0.05 * (difficulty - 1), 0.05, 0.97), x = r.next();
  return x < p ? 1 : x < p + (1 - p) * 0.25 ? 0.5 : 0;
}

/** Niveau des guerriers de l'arène : de moyen à très fort, au hasard. */
export function botSkill(r: Rng): number { return Math.round((0.45 + 0.47 * r.next() ** 1.25) * 1000) / 1000; }
