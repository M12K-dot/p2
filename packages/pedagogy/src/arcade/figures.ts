/**
 * Figures jointes à un énoncé, en données : le moteur décrit, l'interface
 * dessine en SVG. Aucune image à télécharger, et un texte de remplacement
 * (`alt`) pour les lecteurs d'écran.
 */
export type Curve = { /** Coefficients c0 + c1·x + c2·x² + … */ poly: number[]; label?: string };
export type Figure = { alt: string } & (
  | { kind: "plot"; xmin: number; xmax: number; ymin: number; ymax: number; curves: Curve[]; points?: { x: number; y: number; label?: string }[] }
  | { kind: "right-triangle"; /** Longueurs réelles, pour les proportions. */ base: number; height: number; labels: { base?: string; height?: string; hyp?: string; angle?: string } }
  | { kind: "thales"; labels: { am: string; ab: string; an: string; ac: string; mn?: string; bc?: string }; ratio: number }
  | { kind: "triangle"; angles: [number, number, number]; labels: [string, string, string] }
  | { kind: "circle-angle"; center: number; labels: { center: string; inscribed: string } }
  | { kind: "rect"; w: number; h: number; labels: { w: string; h: string } }
  | { kind: "box"; labels: { l: string; w: string; h: string } }
  | { kind: "bars"; labels: string[]; values: number[]; ymax: number; step: number }
  | { kind: "parts"; total: number; shaded: number }
  | { kind: "unit-circle"; /** Angle en degrés du point marqué. */ deg: number }
  | { kind: "tree"; first: [string, string]; p: [string, string]; second: [string, string]; q: [string, string, string, string] }
  | { kind: "venn"; names: [string, string]; onlyA: string; both: string; onlyB: string; outside: string }
  | { kind: "table"; head: string[]; rows: string[][] }
);
/** Une manche à plusieurs réponses se joue en reliant des cartes, en triant dans des paniers, ou en retournant des cartes mémo. */
/** `copy` : les propositions sont les lignes d'une copie d'élève, dans l'ordre ; on touche la première qui est fausse. */
export type Layout = "pairs" | "sort" | "memory" | "copy";
