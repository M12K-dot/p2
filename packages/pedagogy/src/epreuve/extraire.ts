/** Lecture des données d'un énoncé : expressions, fonctions, points, longueurs, nombres. */
import type { Loc } from "../arcade";
import type { Competence } from "./lexique";
import { type E, type P, lire, polynome, variables } from "./formel";
import { Q } from "../numbers";
import { canon, plat } from "./texte";

export type Corrige = {
  competence: Competence;
  reponse: string;
  /** Résolution rédigée, une étape par ligne. */
  etapes: string[];
  /** Vrai quand la question demande aussi autre chose (figure, justification…). */
  partiel?: boolean;
};
export type Sujet = {
  /** Question et énoncé, exposants et signes mis en forme simple. */
  q: string; e: string;
  /** Les mêmes sans accents ni majuscules. */
  pq: string; pe: string;
  l: Loc;
  matiere: "MATH" | "PHYSICS" | "CHEMISTRY" | "PCT";
  level: string;
  t: (fr: string, en: string) => string;
};
export type Solveur = (s: Sujet) => Corrige | null;

export function sujet(texte: string, enonce: string, l: Loc, matiere: Sujet["matiere"], level: string): Sujet {
  // « 340,000 » : en anglais, la virgule sépare les milliers.
  if (l === "en") [texte, enonce] = [texte, enonce].map((x) => x.replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?!\d|,\d)/g, (m) => m.replace(/,/g, ""))) as [string, string];
  // « (−17) + (+9) = » : signe plus d'un relatif, égal laissé en attente.
  [texte, enonce] = [texte, enonce].map((x) => x.replace(/\(\s*\+\s*(?=\d)/g, "(").replace(/=\s*(?:[….?_]*)\s*$/, "")) as [string, string];
  if (l === "en") texte = texte.replace(/\bH\.\s?C\.\s?F\.?/g, "HCF").replace(/\bL\.\s?C\.\s?M\.?/g, "LCM");
  return { q: canon(texte).replace(/\n/g, " ; "), e: canon(enonce), pq: plat(texte).replace(/\n/g, " ; "), pe: plat(enonce), l, matiere, level, t: (fr, en) => (l === "en" ? en : fr) };
}

const JETON = String.raw`(?:ln|log|exp|cos|sin|tan)(?![a-z])|\d+(?:[.,]\d+)?|√|π|e(?=\s*\^)|[+\-×·*÷:/^()\[\]|]|\s+`;
/** Plus longue expression lisible au début de `s`, avec ces variables. */
export function expressionEnTete(s: string, vars: string): { src: string; e: E } | null {
  const re = new RegExp(`^(?:${JETON}|[${vars || "~"}](?:_\\(?\\w\\)?)?(?![a-zA-ZÀ-ÿ']))+`);
  let m = re.exec(s)?.[0] ?? "";
  // On raccourcit jusqu'à une expression bien formée.
  for (let k = 0; k < 40 && m.trim(); k++) {
    m = m.replace(/[\s+\-×·*÷:/^([|]+$/, (x) => (/^\|$/.test(x.trim()) && (m.match(/\|/g)?.length ?? 0) % 2 === 0 ? x : ""));
    try { const e = lire(m); return { src: m.trim(), e }; } catch { /* on raccourcit encore */ }
    m = m.replace(/(?:\d+(?:[.,]\d+)?|\S)\s*$/, "");
  }
  return null;
}

export type Fonction1 = { nom: string; v: string; e: E; src: string };
/** f(x) = …, P(x) = … ; la dernière définition d'un nom l'emporte. */
export function fonctions(texte: string): Map<string, Fonction1> {
  const out = new Map<string, Fonction1>();
  for (const m of texte.matchAll(/(?<![A-Za-z'])([A-Za-z]|f_\d)\s*(?:\(\s*([a-z])\s*\)|:\s*([a-z])\s*(?:→|↦|-+>)\s*)\s*(=|→|↦)?\s*/g)) {
    const v = m[2] ?? m[3]!;
    if (m[2] && !m[4]) continue;
    const x = expressionEnTete(texte.slice(m.index + m[0].length), v);
    if (x && variables(x.e).size && !out.has(m[1]!)) out.set(m[1]!, { nom: m[1]!, v, e: x.e, src: x.src });
  }
  return out;
}
/** A = …, E = … : nombre ou expression en une variable. */
export function expressions(texte: string, vars = "xtyabn"): Map<string, { e: E; src: string }> {
  const out = new Map<string, { e: E; src: string }>();
  for (const m of texte.matchAll(/(?<![A-Za-zÀ-ÿ'_(])([A-Z])\s*(?:\(\s*[a-z]\s*\)\s*)?=\s*/g)) {
    const r = texte.slice(m.index + m[0].length), x = expressionEnTete(r, vars);
    // « AB = 6 cm » n'est pas une expression : on écarte ce qui est suivi d'une unité ou d'une lettre.
    if (x && x.src.length > 1 && !/^\s*(?:[a-zA-Z]{1,2}(?![a-zà-ÿ])|(?:mol|min|FCFA|francs?|litres?|heures?|jours?|ans)\b|[°%²])/.test(r.slice(x.src.length, x.src.length + 8)) && !out.has(m[1]!)) out.set(m[1]!, x);
  }
  return out;
}

/** Première équation ou inéquation du texte : « 5x − 7 = 2x + 8 ». */
export type Relation = { g: E; d: E; signe: "=" | "<" | ">" | "≤" | "≥"; src: string; v: string };
export function relations(texte: string, vars = "xtz"): Relation[] {
  const out: Relation[] = [];
  const re = /[=<>≤≥]/g;
  for (const m of texte.matchAll(re)) {
    const avant = texte.slice(0, m.index), apres = texte.slice(m.index + 1);
    const d = expressionEnTete(apres, vars);
    if (!d) continue;
    // À gauche on cherche le plus long suffixe lisible.
    const suf = new RegExp(`(?:${JETON}|(?<![a-zA-ZÀ-ÿ'])[${vars}](?![a-zA-ZÀ-ÿ'(])|(?<=\\d)[${vars}])+$`).exec(avant)?.[0] ?? "";
    let g: E | null = null, src = suf.trim();
    for (let k = 0; k < 12 && src && !g; k++) { try { g = lire(src); } catch { src = src.replace(/^\s*(?:\d+(?:[.,]\d+)?|\S)\s*/, ""); } }
    if (!g) continue;
    const v = [...new Set([...variables(g), ...variables(d.e)])];
    if (v.length !== 1) continue;
    out.push({ g, d: d.e, signe: m[0] as Relation["signe"], src: `${src} ${m[0]} ${d.src}`, v: v[0]! });
  }
  return out;
}

export type Pt = { nom: string; c: Q[] };
/** Points donnés par leurs coordonnées : A(−2 ; 1), B(2, 3). */
export function points(texte: string): Map<string, Q[]> {
  const out = new Map<string, Q[]>();
  const n = String.raw`\s*(-?\s*\d+(?:[.,]\d+)?(?:\s*/\s*\d+)?)\s*`;
  for (const m of texte.matchAll(new RegExp(String.raw`(?<![A-Za-z'])([A-Z])\s*\(${n}(?:;|,(?!\d)|\||,\s)${n}(?:[;,]${n})?\)`, "g"))) out.set(m[1]!, [m[2]!, m[3]!, ...(m[4] ? [m[4]] : [])].map(nb));
  return out;
}
export function nb(s: string): Q {
  const m = /^\+?(-?)\s*(\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?$/.exec(s.trim().replace(/(\d) (?=\d{3})/g, "$1"))!;
  const v = Q.fromDecimal(m[2]!).div(m[3] ? Q.of(Number(m[3])) : Q.ONE);
  return m[1] ? v.neg() : v;
}
/** Longueurs nommées : AB = 6 cm. */
export function longueurs(texte: string): Map<string, { v: Q; u: string }> {
  const out = new Map<string, { v: Q; u: string }>();
  for (const m of texte.matchAll(/(?<![A-Za-z])([A-Z])([A-Z])\s*=\s*(\d+(?:[.,]\d+)?)\s*(cm|mm|dm|km|m)?(?![a-zA-Z\d])/g)) {
    out.set([m[1]!, m[2]!].sort().join(""), { v: Q.fromDecimal(m[3]!), u: m[4] ?? "" });
  }
  return out;
}
export const cote = (a: string, b: string) => [a, b].sort().join("");

export function polyDe(e: E, v: string): P | null { try { return polynome(e, v); } catch { return null; } }
export const nettoie = (x: Corrige): Corrige => ({ ...x, etapes: x.etapes.filter(Boolean).map((s) => s.replace(/\s+/g, " ").trim()) });
/** Tous les nombres d'une ligne de tableau. */
export const lireNombres = (l: string): Q[] => (l.replace(/^[^:|]*[A-Za-zÀ-ÿ)][^:|]*[:|]/, "").match(/(?<![\w])-?\d+(?:[.,]\d+)?/g) ?? []).map(nb);
