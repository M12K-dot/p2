/**
 * Un défi : ce qu'un élève fait avec des cartes pendant une manche. Le moteur du mode le compose, le
 * serveur le garde avec ses réponses, et n'en montre que ce qu'il faut, quand il le faut (`montre`).
 * Toutes les réponses ont la même forme, une liste de nombres, et toutes se corrigent ici (`juge`).
 */
import type { Verdict } from "../../validate";
import type { Ref } from "./paquet";

/**
 * - `toucher` : pour chaque lecture, toucher sa carte (`libre` : dans n'importe quel ordre).
 * - `cueillir` : prendre `n` cartes en évitant les pièges.
 * - `relier` : donner à chaque carte sa tête.
 * - `ordre` : ranger toutes les cartes.
 * - `trous` : poser une carte dans chaque trou de la rangée.
 * - `signal` : pour chaque carte qui passe, toucher (1) ou laisser passer (0).
 */
export type Forme = "toucher" | "cueillir" | "relier" | "ordre" | "trous" | "signal";
/** `en` : cette lecture est en anglais, pour que la bonne voix la lise. */
export type Lecture = { lu: string; ctx: string | null; en?: true };
export type Defi = {
  forme: Forme; ref: Ref; n: number;
  /** La consigne, quand l'exercice d'origine en donne une. */ ask: string | null;
  /** Ce qu'on regarde d'abord, puis qui disparaît. */ regard: { cartes: string[]; ms: number } | null;
  /** Les cartes qu'on peut toucher ; `""` : face cachée. */ table: string[];
  /** Carte manquante : celles qui sont restées. */ reste?: string[];
  lectures: Lecture[];
  /** Série : la rangée ; null est un trou. */ rangee?: (string | null)[];
  attendu: number[];
  libre?: true; voix?: true; /** Signal : temps par carte, en millisecondes. */ pas?: number;
  /** Ce que la carte surprise a changé. */ effet?: string;
  /** « lecture → carte », pour la correction. */ correction: string[]; retenir: string[];
};
/** Ce que le navigateur reçoit. Pendant le regard : les cartes, sans la question. Ensuite : la question, sans elles. */
export type DefiView = { forme: Forme; n: number; effet?: string; revu: boolean } & (
  | { phase: "regard"; cartes: string[]; /** Temps qui reste, en millisecondes. */ ms: number }
  | { phase: "jeu"; ask: string | null; table: string[]; reste?: string[]; lectures: Lecture[]; rangee?: (string | null)[]; libre?: true; voix?: true; pas?: number; /** On peut revoir les cartes une fois. */ revoir: boolean }
);
/** Revoir les cartes : une fois, plus court, et les points de la manche comptent pour moitié. */
export const REVOIR = 0.7;
/** Marge laissée au réseau : on ne compte jamais ce temps contre l'élève. */
const ARRIVEE = 700;

/** Fin du regard en cours, en millisecondes d'horloge ; 0 quand il n'y a rien à regarder. */
export const finRegard = (d: Pick<Defi, "regard">, ouvert: number, revu: number | null): number => (!d.regard ? 0 : revu !== null ? revu + Math.round(d.regard.ms * REVOIR) + ARRIVEE : ouvert + d.regard.ms + ARRIVEE);
/** Le temps passé à répondre, sans celui du regard. */
export const tempsDe = (d: Pick<Defi, "regard">, ouvert: number, revu: number | null, fin: number): number => Math.max(0, fin - (d.regard ? finRegard(d, ouvert, revu) : ouvert));

export function montre(d: Defi, ouvert: number, revu: number | null, now: number): DefiView {
  const base = { forme: d.forme, n: d.n, revu: revu !== null, ...(d.effet ? { effet: d.effet } : {}) }, reste = finRegard(d, ouvert, revu) - now;
  if (d.regard && reste > 0) return { ...base, phase: "regard", cartes: d.regard.cartes, ms: reste };
  return { ...base, phase: "jeu", ask: d.ask, table: d.table, lectures: d.lectures, revoir: !!d.regard && revu === null, ...(d.reste ? { reste: d.reste } : {}), ...(d.rangee ? { rangee: d.rangee } : {}), ...(d.libre ? { libre: true } : {}), ...(d.voix ? { voix: true } : {}), ...(d.pas ? { pas: d.pas } : {}) };
}

/** Combien de nombres une réponse doit contenir. */
export const taille = (d: Pick<Defi, "forme" | "n" | "table" | "lectures" | "rangee">): number => (d.forme === "toucher" ? d.lectures.length : d.forme === "cueillir" ? d.n : d.forme === "trous" ? d.rangee!.filter((x) => x === null).length : d.table.length);

export type Juge = Verdict & { justes: boolean[] };
/** Corrige une réponse. `null` : elle est mal formée, et n'est pas comptée. */
export function juge(d: Defi, raw: unknown, en: boolean): Juge | null {
  const n = taille(d), m = d.forme === "relier" ? d.lectures.length : d.forme === "signal" ? 2 : d.table.length;
  if (!Array.isArray(raw) || raw.length !== n || !raw.every((x) => Number.isInteger(x) && x >= -1 && x < m)) return null;
  const v = raw as number[], unique = new Set(v.filter((x) => x >= 0)).size === v.filter((x) => x >= 0).length;
  if (!unique && d.forme !== "relier" && d.forme !== "signal") return null;
  const justes = d.forme === "cueillir" ? v.map((x) => x >= 0 && d.attendu[x] === 1) : d.libre ? v.map((x) => d.attendu.includes(x)) : v.map((x, i) => x === d.attendu[i]);
  const bien = justes.filter(Boolean).length, tout = bien === n;
  // un piège cueilli fait tomber toute la cueillette : elle ne rapporte rien, et ne coûte rien
  const score = d.forme === "cueillir" ? (tout ? 1 : 0) : bien / n, dit = (x: number | undefined) => (x === undefined || x < 0 ? "…" : d.forme === "signal" ? (x ? (en ? "touched" : "touchée") : en ? "left" : "laissée") : d.forme === "relier" ? d.lectures[x]!.lu : d.table[x] || (en ? `card ${x + 1}` : `carte ${x + 1}`));
  return { status: "graded", correct: tout, score, errorType: null, given: v.map(dit).join(" · "), expected: d.correction.join(" · "), feedback: tout ? (en ? "Every card is right." : "Toutes les cartes sont justes.") : en ? `${bien} right out of ${n}.` : `${bien} sur ${n} justes.`, method: d.retenir[0] ?? null, justes };
}
/** Une réponse parfaite : pour les essais seulement, sur le serveur. */
export const parfait = (d: Defi): number[] => (d.forme === "cueillir" ? d.attendu.flatMap((x, i) => (x ? [i] : [])).slice(0, d.n) : [...d.attendu]);
