import type { cartes } from "@p2/pedagogy/client";

/**
 * Ce qu'un toucher fait à une réponse en cours. La scène et la liste écrite à côté passent par ici : toucher
 * une carte du doigt ou son nom au clavier donne le même résultat. Rien n'est corrigé dans le navigateur.
 */
export type Jeu = Extract<cartes.DefiView, { phase: "jeu" }>;
export type Rep = { v: number[]; /** Relier : la carte qu'on tient, avant de toucher sa tête. */ tenu: number | null };
export const trousDe = (d: Jeu) => (d.rangee ?? []).flatMap((x, i) => (x === null ? [i] : []));
export const places = (d: Jeu): number => (d.forme === "toucher" ? d.lectures.length : d.forme === "cueillir" ? d.n : d.forme === "trous" ? trousDe(d).length : d.table.length);
export const neuve = (d: Jeu): Rep => ({ v: d.forme === "relier" || d.forme === "trous" ? Array.from({ length: places(d) }, () => -1) : [], tenu: null });

/** Toucher la carte `i`. Une carte déjà prise se repose. */
export function touche(d: Jeu, r: Rep, i: number): Rep {
  if (i < 0 || i >= d.table.length) return r;
  switch (d.forme) {
    case "relier": return r.tenu === i ? { ...r, tenu: null } : { ...r, tenu: i };
    case "trous": { const at = r.v.indexOf(i); if (at >= 0) return { ...r, v: r.v.map((x, k) => (k === at ? -1 : x)) }; const vide = r.v.indexOf(-1); return vide < 0 ? r : { ...r, v: r.v.map((x, k) => (k === vide ? i : x)) }; }
    case "signal": return r;
    default: { if (r.v.includes(i)) return { ...r, v: r.v.filter((x) => x !== i) }; return r.v.length >= places(d) ? (places(d) === 1 ? { ...r, v: [i] } : r) : { ...r, v: [...r.v, i] }; }
  }
}
/** Toucher une tête (relier) ou un trou de la rangée (trous). */
export function vise(d: Jeu, r: Rep, k: number): Rep {
  if (d.forme === "trous") return { ...r, v: r.v.map((x, j) => (j === k ? -1 : x)) };
  if (d.forme !== "relier" || r.tenu === null) return r;
  const v = r.v.map((x, j) => (j === r.tenu ? k : x)), libre = v.indexOf(-1); return { v, tenu: libre < 0 ? null : libre };
}
/** Signal : la carte du moment, touchée ou laissée. */
export const passe = (d: Jeu, r: Rep, oui: boolean): Rep => (d.forme === "signal" && r.v.length < d.table.length ? { ...r, v: [...r.v, oui ? 1 : 0] } : r);
export const complet = (d: Jeu, r: Rep): boolean => r.v.length === places(d) && !r.v.includes(-1);
/** Peut-on envoyer ? Une réponse à moitié faite compte pour ce qu'elle a de juste ; une cueillette se fait en entier. */
export const assez = (d: Jeu, r: Rep): boolean => (d.forme === "cueillir" || d.forme === "signal" ? complet(d, r) : r.v.some((x) => x >= 0));
export const envoi = (d: Jeu, r: Rep): number[] => Array.from({ length: places(d) }, (_, i) => r.v[i] ?? -1);
/** Le dernier toucher suffit : pas de bouton à chercher quand la vitesse compte. */
export const tireSeul = (d: Jeu, calme: boolean): boolean => d.forme === "signal" || (d.forme === "toucher" && !calme);
