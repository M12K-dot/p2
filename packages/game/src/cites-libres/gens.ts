import type { Look } from "@p2/pedagogy/client";
import { METIER } from "./icones";
import { C, alea, droite, feuille, mix, r3, signe, teinte } from "./iso";

/** Les habitants : des figures pliées comme du papier, une moitié au soleil, l'autre à l'ombre. Grille de 60 × 84, les pieds en bas. */
const PEAU = ["#f4c9a0", "#d99a68", "#a9683f", "#6f4330"], CHEVEUX = ["#2c2233", "#5a3626", "#a8552c", "#d9a441", "#7a7f99", "#8a3f6b"], HABIT = ["#c9586b", "#3f8f8a", "#d98a3a", "#5a63a8", "#7c9a4e"];
const ombre = (c: string) => droite(c), clair = (c: string) => mix(c, "#fff0cf", 0.14), P = (d: string, c: string, x = "") => `<path d="${d}" fill="${c}"${x}/>`;
/** Coiffes : la moitié claire, puis la moitié sombre. */
const COUPE: [string, string][] = [
  ["M30 8L14 16 13 27 20 21 30 22z", "M30 8L46 16 47 27 40 21 30 22z"],
  ["M30 6L13 14 11 42 18 40 18 23 30 20z", "M30 6L47 14 49 42 42 40 42 23 30 20z"],
  ["M30 2L22 9 13 13 9 20 15 21 11 28 18 24 30 20z", "M30 2L38 9 47 13 51 20 45 21 49 28 42 24 30 20z"],
  ["M30 9L15 16 14 24 30 19z", "M30 9L45 16 46 24 30 19z"],
  ["M30 7C18 4 7 12 9 26l5 8 4-11 12-3z", "M30 7c12-3 23 5 21 19l-5 8-4-11-12-3z"],
  ["M30 8L14 15 13 25 24 18 30 20zM17 12L8 6 5 15 12 20z", "M30 8L46 15 47 25 38 20 30 20zM43 12l9-6 3 9-7 5z"],
  ["M30 8L14 15 12 30 17 27 20 20 30 23z", "M30 8L46 15 48 50 42 56 41 22 30 23z"],
  ["M30 9L16 15 15 22 30 18zM24 2h12l-2 9h-8z", "M30 9L44 15 45 22 30 18zM30 2h6l-2 9h-4z"],
];
const visage = (o: Look): string => {
  const p = PEAU[o.skin % 4]!, h = CHEVEUX[o.hairColor % 6]!, [a, b] = COUPE[o.hair % 8]!, e = C.nuit, y = 31;
  const yeux = [`<ellipse cx="24" cy="${y}" rx="2" ry="2.800" fill="${e}"/><ellipse cx="37" cy="${y}" rx="2" ry="2.800" fill="${e}"/>`, P(`M21 ${y}l6-1v3h-5zM34 ${y - 1}l6 1-1 2h-5z`, e), `<path d="M21 ${y + 1}q3-4 6 0M34 ${y + 1}q3-4 6 0" fill="none" stroke="${e}" stroke-width="1.800" stroke-linecap="round"/>`, `<circle cx="24" cy="${y}" r="3" fill="${C.creme}"/><circle cx="37" cy="${y}" r="3" fill="${C.creme}"/><circle cx="24.600" cy="${y}" r="1.700" fill="${e}"/><circle cx="37.600" cy="${y}" r="1.700" fill="${e}"/>`][o.eyes % 4]!;
  const signeVisage = ["", P("M19 28h9v7h-9zM33 28h9v7h-9zM28 30h5v1.500h-5z", C.ombre, ' opacity=".8"') + P("M20.500 29.500h6v4h-6zM34.500 29.500h6v4h-6z", "#cfe6ee"), P("M14 33l6-1 1 4-6 1zM40 32l6 1-1 4-6-1z", C.corail, ' opacity=".55"'), P("M13 24l34-3v4l-34 3z", C.corail), P("M14 36l2 6 2-6zM42 36l2 6 2-6z", C.or)][o.mark % 5]!;
  return P("M30 12L15 18V35L22 42 30 45z", clair(p)) + P("M30 12L45 18V35L38 42 30 45z", ombre(p), ' opacity=".999"') + P("M30 12L45 18V35L38 42 30 45z", p, ' opacity=".45"') + yeux + P("M30 33l-2 4h3z", ombre(p), ' opacity=".6"') + `<path d="M26 40q4 2.400 8-.2" fill="none" stroke="${C.ombre}" stroke-width="1.500" stroke-linecap="round"/>` + signeVisage + P(a, clair(h)) + P(b, ombre(h));
};
/** Le manteau : sa couleur, et l'écharpe à la couleur de la guilde. */
const corps = (o: Look, camp?: number): string => {
  const c = HABIT[o.outfit % 5]!, t = camp === undefined ? C.or : teinte(camp); return P("M30 42L18 46 11 76 30 80z", clair(c)) + P("M30 42L42 46 49 76 30 80z", ombre(c)) + P("M22 78v5h-5v-6zM33 79v4h5v-5z", C.nuit) + P("M18 45l12 5 12-5 1 6-13 5-13-5z", t) + P("M30 50l12-5 1 6-13 5z", ombre(t)) + P("M33 54l7-2 1 13-4 2-4-2z", ombre(t));
};
/** Chaque métier a sa coiffe et son outil : on le reconnaît sans lire. */
const COIFFE = [
  (c: string) => P("M30 5L12 14 12 19 30 15z", clair(c)) + P("M30 5L48 14 48 19 30 15z", ombre(c)),
  (c: string) => P("M30 3L17 13 8 19 30 17z", clair(c)) + P("M30 3L43 13 52 19 30 17z", ombre(c)) + P("M40 10l9-9-3 12z", C.corail),
  (c: string) => P("M30 6L11 16 12 40 18 38 18 21 30 18z", clair(c)) + P("M30 6L49 16 48 40 42 38 42 21 30 18z", ombre(c)),
  (c: string) => P("M30 0L8 11 30 19z", clair(c)) + P("M30 0L52 11 30 19z", ombre(c)) + P("M48 12h2v12h-2z", C.or),
  (c: string) => P("M30 9L14 15 13 22 30 18zM10 20l20-4v4l-20 4z", clair(c)) + P("M30 9L46 15 47 22 30 18zM50 20l-20-4v4l20 4z", ombre(c)),
  (c: string) => P("M30 4L14 13 13 30 19 30 19 20 30 18z", clair(c)) + P("M30 4L46 13 47 30 41 30 41 20 30 18z", ombre(c)) + P("M29 0h3v9h-3z", C.corail),
];
const TENUE = ["#c98a3c", "#4f9a6a", "#c06a86", "#5868b0", "#3f8fa6", "#7a6f8f"];
/** Un habitant debout. `camp` : couleur de sa guilde ; `metier` : sa coiffe et son outil. */
export function habitant(o: Look, k: { camp?: number; metier?: number | null; haut?: number } = {}): string {
  const m = k.metier ?? null, H = k.haut ?? 84, c = m === null ? null : TENUE[m]!; return feuille((60 * H) / 84, H, `<g transform="scale(${r3(H / 84)})"><ellipse cx="32" cy="81" rx="20" ry="3" fill="${C.nuit}" opacity=".25"/>${corps(o, k.camp)}${visage(o)}${m === null ? "" : COIFFE[m]!(c!) + `<g transform="translate(40 48)"><circle cx="9" cy="11" r="11" fill="${C.creme}"/>${signe(METIER[m]!, 2, 4, 14, c!)}</g>`}</g>`);
}
/** Un visage inventé, toujours le même pour un rang donné : voyageurs, figures, délégués. */
export const inconnu = (n: number): Look => ({ hair: Math.floor(alea(n * 3 + 1) * 8), hairColor: Math.floor(alea(n * 5 + 2) * 6), skin: Math.floor(alea(n * 7 + 3) * 4), eyes: Math.floor(alea(n * 11 + 4) * 4), mark: Math.floor(alea(n * 13 + 5) * 5), outfit: Math.floor(alea(n * 17 + 6) * 5) }) as Look;
/** Les six figures de la cité : des personnages du jeu, choisis pour rester distincts. Une coiffe haute, un grand col, l'emblème de leur domaine. */
export function figure(n: number, haut: number): string {
  const t = ["#d2743a", "#4a6fb5", "#c99a2e", "#b6508a", "#4f9a62", "#6a58a6"][n % 6]!, l = { ...inconnu(n * 7 + 40), hair: [1, 3, 4, 6, 2, 7][n % 6]!, hairColor: [4, 0, 2, 5, 1, 3][n % 6]!, skin: [2, 0, 3, 1, 2, 3][n % 6]!, mark: [0, 1, 4, 0, 2, 3][n % 6]! } as Look;
  return feuille((60 * haut) / 84, haut, `<g transform="scale(${r3(haut / 84)})"><ellipse cx="32" cy="81" rx="21" ry="3" fill="${C.nuit}" opacity=".25"/>${P("M30 40L12 44 4 78 30 82z", clair(t))}${P("M30 40L48 44 56 78 30 82z", ombre(t))}${P("M30 46l-5 5 2 29 3 2z", C.or)}${P("M30 46l5 5-2 29-3 2z", ombre(C.or))}${P("M12 40l10-2 8 10-9 4z", C.creme)}${P("M48 40l-10-2-8 10 9 4z", mix(C.creme, C.lilas, 0.5))}${visage(l)}</g>`);
}
