import type { cartes } from "@p2/pedagogy/client";
import { tala } from "./gens";
import { Grille, type Dessin } from "./perles";

export type CarteMode = cartes.CarteMode;
export const lanterne = (on: boolean) => new Grille(9, 13).motif(0, 0, ["...kkk...", "....k....", "..kkkkk..", ".k#####k.", "k#######k", "k##www##k", "k#wwwww#k", "k##www##k", "k#######k", ".k#####k.", "..kkkkk..", "...kjk...", "....j...."], { "#": on ? "j" : "s", w: on ? "w" : "g", j: on ? "r" : "g" });
/** Un sablier, et ce qu'il lui reste de sable (de 0 à 1). */
export function sablier(part: number): Grille {
  const g = new Grille(11, 15).motif(0, 0, ["ooooooooooo", ".k.......k.", ".k.......k.", ".k.......k.", "..k.....k..", "...k...k...", "....k.k....", ".....k.....", "....k.k....", "...k...k...", "..k.....k..", ".k.......k.", ".k.......k.", ".k.......k.", "ooooooooooo"]), rang: [number, number, number][] = [[6, 5, 5], [5, 4, 6], [4, 3, 7], [3, 2, 8], [2, 2, 8], [1, 2, 8]], n = Math.round(Math.max(0, Math.min(1, part)) * 6);
  for (const [y, a, b] of rang.slice(0, n)) for (let x = a; x <= b; x++) g.px(x, y, "j"); for (const [y, a, b] of rang.map(([y, a, b]) => [14 - y, a, b] as const).reverse().slice(0, 6 - n)) for (let x = a; x <= b; x++) g.px(x, y, "j"); return g;
}
/** L'œil : plus il est grand ouvert, plus le regard dure. */
export const oeil = (n: 0 | 1 | 2) => new Grille(13, 9).motif(0, 0, ([["", "", "", "kk.........kk", ".kkkkkkkkkkk.", "..k.wkkkw.k..", "....k.k.k...."], ["", "", "...kkkkkkk...", ".kkwwbbbwwkk.", "kwwwbbkbbwwwk", ".kkwwbbbwwkk.", "...kkkkkkk..."], ["..k.k.k.k.k..", "...kkkkkkk...", ".kkwwbbbwwkk.", "kwwwbbbbbwwwk", "kwwbbkkkbbwwk", "kwwwbbkbbwwwk", ".kkwwbbbwwkk.", "...kkkkkkk..."]] as const)[n]);
export const tambour = () => new Grille(15, 14).motif(0, 0, ["..sssssssssss..", ".swwwwwwwwwwws.", "swwwwwwwwwwwwws", "rswwwwwwwwwwwsr", "rjsssssssssssjr", "rrjrrrjrrrjrrrr", ".rrjrjrjrjrjrr.", ".ororrrorrrorro", "..rrrjrrrjrrr..", "..rrjrjrjrjrr..", ".rrjrrrjrrrjrr.", ".rjrrrrrrrrrjr.", "..ddddddddddd..", "...ddddddddd..."], { o: "r" });
export const couronne = () => new Grille(13, 9).motif(0, 0, ["r.....t.....r", "j....jjj....j", "jj...jjj...jj", "jjj.jjjjj.jjj", "jjjjjjjjjjjjj", "jjrjjjtjjjrjj", "jjjjjjjjjjjjj", "ooooooooooooo", ".ooooooooooo."]);
export function bouclier(part: number): Grille { const g = new Grille(13, 15); ["kkkkkkkkkkkkk", "kbbbbbjbbbbbk", "kbbbbjjjbbbbk", "kbbbjjrjjbbbk", "kbbjjrrrjjbbk", "kbbbjjrjjbbbk", "kbbbbjjjbbbbk", "kbbbbbjbbbbbk", ".kbbbbbbbbbk.", ".kbwbwbwbwbk.", "..kbbbbbbbk..", "...kbbbbbk...", "....kbbbk....", ".....kbk.....", "......k......"].forEach((l, y) => [...l].forEach((c, x) => { if (c !== ".") g.px(x, y, c === "k" || 1 - y / 15 <= part ? c : "g"); })); return g; }
/** Un étendard : sa couleur, et ce qu'il en reste. */
export function etendard(c: "r" | "b", part: number): Grille { const g = new Grille(13, 20), h = Math.round(13 * Math.max(0, Math.min(1, part))), a = c === "r" ? "j" : "w"; g.bloc(1, 0, 1, 20, "o").px(1, 0, "j"); for (let y = 0; y < 13; y++) for (let x = 2; x < 13; x++) { if (y >= 11 && (x + y) % 3) continue; const m = Math.abs(x - 7) + Math.abs(y - 5); if (y < h) g.px(x, y + 1, m === 4 || m === 0 ? a : m === 2 ? "k" : c); else if (y === h || (x + y) % 5 === 0) g.px(x, y + 1, "s"); } return g; }
export const panier = (n: number) => { const g = new Grille(15, 12).motif(0, 3, ["ooooooooooooooo", "jojojojojojojoj", "ojojojojojojojo", ".jojojojojojoj.", ".ojojojojojojo.", "..ojojojojojo..", "..jojojojojoj..", "...ooooooooo..."]); for (let i = 0; i < n; i++) g.bloc(1 + i * 3 + (4 - n), 0, 3, 3, i % 2 ? "t" : "b").px(2 + i * 3 + (4 - n), 1, "w"); return g; };
export const serpent = () => new Grille(16, 9).motif(0, 0, ["..........ddd...", ".........drjrd..", ".........ddddddr", "..ddd....dd.....", ".djjjd..djd.....", "dd...dddjjd.....", "d.....jjdd......", "dd..............", ".ddd............"]);
export const gong = () => new Grille(13, 13).disque(6, 6, 6, "o").disque(6, 6, 4.6, "j").disque(6, 6, 2, "o").px(6, 6, "r");
export const nid = (n: number) => { const g = new Grille(17, 9).motif(0, 4, ["ososososososososo", "sosososososososos", ".sososososososos.", "..sosososososos..", "....sososososo..."]); for (let i = 0; i < n; i++) g.bloc(3 + i * 4, 1, 3, 4, "w").px(4 + i * 4, 2, "b"); return g; };
export const metier = () => { const g = new Grille(15, 15).cadre(0, 0, 15, 15, "o").cadre(1, 1, 13, 13, "k"); for (let x = 3; x < 12; x += 2) for (let y = 2; y < 13; y++) g.px(x, y, (["r", "j", "t", "b", "w"] as const)[((x - 3) / 2 + Math.floor(y / 3)) % 5]!); return g; };
const mini = (g: Grille, x: number, y: number, w: number, h: number, c: string, b = "w") => g.bloc(x, y, w, h, c).cadre(x, y, w, h, b);

/** L'emblème d'un mode, seize mailles sur seize : on le retrouve dans la salle, sur la fiche, et dans le coffret quand on l'a gagné. */
const EMBLEMES: Record<CarteMode, (g: Grille) => unknown> = {
  "la-carte-manquante": (g) => { for (const [x, y] of [[1, 1], [6, 1], [1, 9], [11, 9], [6, 9]] as const) mini(g, x, y, 4, 6, "b", "j"); for (let i = 0; i < 20; i += 2) { const p = i < 4 ? [11 + i, 1] : i < 9 ? [14, i - 3] : i < 13 ? [14 - (i - 9), 6] : [11, 6 - (i - 13)]; g.px(p[0]!, p[1]!, "r"); } g.px(12, 3, "r").px(13, 4, "r"); },
  "la-memoire-eclair": (g) => { mini(g, 1, 2, 6, 9, "b", "w"); mini(g, 9, 5, 6, 9, "w", "b"); g.motif(5, 1, ["....jj", "...jj.", "..jj..", ".jjjjj", "...jj.", "..jj..", ".jj...", "jj....", "j....."]); },
  "le-signal": (g) => { g.colle(lanterne(true), 3, 1); g.trait(0, 3, 1, 4, "r").trait(0, 8, 1, 8, "r").trait(14, 4, 15, 3, "r").trait(14, 8, 15, 8, "r").bloc(5, 14, 5, 1, "k"); },
  "le-duel-de-reflexes": (g) => { mini(g, 5, 4, 6, 8, "j", "r"); g.motif(0, 6, ["22..", "2222", "2222", "22.."]).motif(12, 6, ["..33", "3333", "3333", "..33"]).px(7, 1, "b").px(8, 1, "b").px(4, 2, "b").px(11, 2, "b").px(7, 14, "b").px(8, 14, "b"); },
  "le-jeu-de-correspondance": (g) => { mini(g, 0, 1, 5, 5, "t", "w"); mini(g, 0, 10, 5, 5, "r", "w"); mini(g, 11, 1, 5, 5, "r", "w"); mini(g, 11, 10, 5, 5, "t", "w"); g.trait(5, 3, 10, 12, "j").trait(5, 12, 10, 3, "b"); },
  "la-carte-interdite": (g) => { mini(g, 3, 1, 10, 14, "w", "r"); g.trait(5, 4, 10, 11, "r").trait(10, 4, 5, 11, "r").trait(5, 5, 9, 11, "d").px(7, 7, "k").px(8, 8, "k"); },
  "la-serie-incomplete": (g) => { [[0, "b"], [4, "t"], [12, "j"]].forEach(([x, c]) => mini(g, x as number, 5, 4, 6, c as string, "w")); for (let y = 5; y < 11; y += 2) g.px(8, y, "r").px(11, y, "r"); g.px(9, 4, "r").px(10, 11, "r"); mini(g, 8, 0, 4, 4, "r", "w"); g.bloc(0, 13, 16, 1, "k"); },
  "le-memo-collectif": (g) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = x - 7.5, b = y - 7.5, d = Math.hypot(a, b); if (d < 7.8) g.px(x, y, d > 6.8 ? "k" : d < 2 ? "w" : (["r", "j", "t", "b"] as const)[(a > 0 ? 1 : 0) + (b > 0 ? 2 : 0)]!); } },
  "la-reconnaissance-sonore": (g) => { g.colle(tambour(), 0, 2); g.px(1, 0, "b").px(14, 0, "b").px(7, 0, "b").px(4, 1, "t").px(11, 1, "t"); },
  "le-classement-eclair": (g) => { [["b", 1], ["t", 2], ["j", 3], ["r", 4]].forEach(([c, n], i) => { for (let k = 0; k < (n as number); k++) mini(g, i * 4, 12 - k * 4, 4, 4, c as string, "w"); }); },
  "la-bataille-des-cartes": (g) => { g.colle(new Grille(7, 15).bloc(0, 0, 1, 15, "o").bloc(1, 1, 6, 8, "r").losange(3, 4, 2, "j"), 0, 0).colle(new Grille(7, 15).bloc(6, 0, 1, 15, "o").bloc(0, 1, 6, 8, "b").losange(3, 4, 2, "w"), 9, 0).px(7, 12, "j").px(8, 12, "j").px(7, 11, "r").px(8, 11, "r"); },
  "la-carte-surprise": (g) => { mini(g, 2, 0, 12, 16, "b", "j"); g.motif(5, 3, [".www.", "w...w", "....w", "...w.", "..w..", "..w..", ".....", "..w.."], {}).px(4, 13, "r").px(11, 13, "r").px(11, 2, "r"); },
  "le-tournoi-de-memoire": (g) => { for (const [x, y, c] of [[6, 0, "j"], [3, 5, "t"], [9, 5, "t"], [0, 10, "b"], [6, 10, "b"], [12, 10, "b"]] as const) mini(g, x, y, 4, 5, c, "w"); },
  "le-champion-contre-tous": (g) => { g.colle(couronne(), 2, 1); for (let i = 0; i < 5; i++) g.disque(1.5 + i * 3.2, 13.5, 1, (["r", "t", "b", "t", "r"] as const)[i]!); },
  "le-grand-karuta": (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.bloc(x * 4, y * 4, 3, 3, (["w", "r", "b", "w", "j", "w", "w", "b", "r", "w", "j", "w", "w", "b", "w", "r"] as const)[y * 4 + x]!).px(x * 4 + 1, y * 4 + 1, "k"); },
};
export const embleme = (m: string): Grille => { const g = new Grille(16, 16); (EMBLEMES as Record<string, ((g: Grille) => unknown) | undefined>)[m]?.(g); return g; };
export const oiseau = (p: "calme" | "lit" | "vole", envers = false) => (envers ? tala(p).miroir() : tala(p));
export type { Dessin };
