/**
 * « En situation » : pour chaque notion, plusieurs scènes de la vraie vie. Une
 * scène a trois profondeurs. Niveau 1 : la relation s'applique telle quelle.
 * Niveau 2 : il manque une étape (conversion, donnée à chercher, deux calculs).
 * Niveau 3 : on remonte à l'envers, on compare ou on enchaîne plusieurs idées.
 * L'élève règle, trace, trie ou construit ; il ne coche jamais une case.
 */
import { type Body, type Ctx, type Difficulty, type Rng, type Two, body, gauge, lab, round, set0, tr } from "./kit";
import type { SKINS } from "../../labo";

export type Scene = (r: Rng, d: Difficulty, c: Ctx) => Body;
/** Notion (nom d'un jeu de gen-*.ts) → ses scènes. On ajoute à la fin d'une liste, on n'en change jamais l'ordre : le rang fait partie du nom. */
export type Scenes = Readonly<Record<string, readonly Scene[]>>;

type Skin = (typeof SKINS)[number];
export type Reglage = readonly [label: Two, unit: string, value: number, step: number, skin?: Skin, tol?: number];
/** Erreur fréquente : le nombre qu'elle donne, et pourquoi c'est faux. */
export type Pit = readonly [value: number, fr: string, en: string];
/** Un problème chiffré : on règle un appareil sur le résultat. La plage est choisie pour ne pas trahir la réponse. */
export const mes = (r: Rng, c: Ctx, statement: Two, question: Two, [label, unit, value, step, skin, tol]: Reglage, pit: readonly Pit[], solution: Two[], hints: Two[]): Body =>
  body(c, statement, question, gauge(set0(r, tr(c, label), unit, round(value, 9), step, { ...(skin ? { skin } : {}), ...(tol ? { tol } : {}), pit: pit.map(([v, fr, en]) => [round(v, 9), c.t(fr, en)] as const) })), solution, hints);
/** Deux appareils ou plus à régler dans la même scène. */
export const mesures = (r: Rng, c: Ctx, statement: Two, question: Two, all: readonly Reglage[], solution: Two[], hints: Two[]): Body =>
  body(c, statement, question, gauge(...all.map(([label, unit, value, step, skin, tol]) => set0(r, tr(c, label), unit, round(value, 9), step, { ...(skin ? { skin } : {}), ...(tol ? { tol } : {}) }))), solution, hints);

/** Un graphique à tracer point par point. `given` : points déjà placés (au moins un point reste à placer). Les ordonnées tombent sur les graduations. */
export function graphe(c: Ctx, o: { x: Two; y: Two; xs: readonly (number | string)[]; ys: readonly number[]; step: number; given: readonly boolean[]; top?: number; smooth?: boolean; tol?: number }): Pick<Body, "input" | "spec"> {
  const k = o.ys.map((y) => Math.round(y / o.step)), n = Math.min(60, Math.max(Math.round((o.top ?? 0) / o.step), Math.ceil((Math.max(...k) * 1.15) / 5) * 5, 5));
  if (!o.tol && o.ys.some((y, i) => Math.abs(y / o.step - k[i]!) > 1e-6)) throw new Error("ordonnée hors graduation");
  return lab({ type: "PLOT", xs: o.xs.map((x) => (typeof x === "number" ? c.t(String(x).replace(".", ","), String(x)) : x)), xTitle: tr(c, o.x), yTitle: tr(c, o.y), ymin: 0, step: o.step, n, expected: k, given: [...o.given], join: o.smooth ? "smooth" : "line", ...(o.tol ? { tol: o.tol } : {}) });
}
/** Des forces ou des vitesses à tracer sur un quadrillage ; (x, y) : origine en carreaux depuis le bas à gauche ; `fixed` : déjà tracée. */
export type Fleche = { label: Two; x: number; y: number; dx: number; dy: number; fixed?: boolean; dir?: boolean };
export const fleches = (c: Ctx, cols: number, rows: number, arrows: readonly Fleche[], scale: Two): Pick<Body, "input" | "spec"> =>
  lab({ type: "VECT", cols, rows, scale: tr(c, scale), arrows: arrows.map(({ label, dir, ...a }) => ({ ...a, label: tr(c, label), ...(a.fixed ? { tone: "ink" as const } : { tone: "clay" as const }), ...(dir ? { mode: "dir" as const } : {}) })) });
