import { Grille, P, rang, svg } from "./perles";

/** Même structure que les combattants de l'arène : un élève garde son visage d'un univers à l'autre. */
export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
export type Mine = "calme" | "rire" | "peine";
const PEAU = [["1", "5"], ["2", "6"], ["3", "7"], ["4", "8"]] as const, CRIN = ["k", "r", "j", "t", "b", "w"] as const, HABIT = [["b", "j"], ["t", "r"], ["r", "w"], ["j", "b"], ["k", "t"]] as const;
const FACE = ["", "", "...ffffffff", "..ffffffffff", "..ffffffffff", "..ffffffffff", ".fffffffffffc", "..fffffffffc", "..fffffffffc", "...fffffffc", "....fffffc", ".....cccc", "..aavvvvvvaa", ".aaaavvvvaaaa", "aaavaavvaavaaa"];
const CHEVEUX: readonly (readonly string[])[] = [
  ["..h..hh..h..", "..hhhhhhhhhh", "..hhhhhhhhhh", "..hhhhhhhhhh", "..h........h"],
  ["....hhhhhh", "..hhhhhhhhhh", ".hhhhhhhhhhhh", ".hhhhhhhhhhhh", ".hh........hh", ".h..........h", ".h..........h", ".h..........h", ".h..........h", ".hh........hh", ".hh........hh", "..h........h"],
  ["..hhhhhhhhhh", ".hhhhhhhhhhhh", "hhhhhhhhhhhhhh", "hhhhhhhhhhhhhh", "hhh........hhh", "hh..........hh", ".h..........h"],
  [".....hhhh", "....hhhhhh", "...hhhhhhhh", "..hhhhhhhhhh", "..h........h"],
  ["...hhhhhhhh", "..hhhhhhhhhh", ".hhhhhhhhhhhh", ".hhhhhhhhhhhh", ".hhhhhhhhhhhh", ".h..........h", ".h..........h", ".h..........h", ".hh........hh"],
  ["...hhhhhhhh", "..hhhhhhhhhh", ".hhhhhhhhhhhh", ".hhh......hhh", ".h..........h", ".h..........h", "h............h", ".h..........h", "h............h", ".h..........h", "j............j"],
  ["", "", "...hhhhhhhh", "..hhhhhhhhhh"],
  ["....hhhhhhh", "..hhhhhhhhhh", ".hhhhhhhhhhhh", ".hhhhhhhhhhh", ".hhhhhhhh...", ".hhhhhh.....", "..hhhh......"],
];
const dessine = (l: Look, mine: Mine): Grille => {
  const [peau, creux] = PEAU[l.skin % 4]!, h = CRIN[l.hairColor % 6]!, [drap, vif] = HABIT[l.outfit % 5]!, g = new Grille(14, 15).motif(0, 0, FACE, { f: peau, c: creux, a: drap, v: vif }), noir = l.skin < 2 && h === "k" ? "n" : h;
  g.motif(0, 0, CHEVEUX[l.hair % 8]!, { h: noir });
  // les yeux : quatre regards
  const y = l.eyes % 4; for (const x of [4, 8]) { g.px(x, 6, y === 2 ? peau : "w").px(x + 1, 6, y === 2 ? "k" : "w"); if (y !== 2) g.px(x + (x === 4 ? 1 : 0), 6, y === 1 ? "t" : "k"); if (y === 0) g.px(x, 5, "k").px(x + 1, 5, "k"); if (y === 3) g.px(x, 7, "k"); }
  if (l.hair % 8 === 7) g.bloc(3, 5, 3, 2, noir);
  // la bouche, seule à changer pendant une partie
  if (mine === "rire") g.bloc(5, 9, 4, 1, "w").px(4, 8, "k").px(9, 8, "k"); else if (mine === "peine") g.bloc(6, 9, 2, 1, "k").px(5, 10, "k").px(8, 10, "k"); else g.bloc(5, 9, 4, 1, "k");
  const m = l.mark % 5; if (m === 1) g.px(3, 8, "r").px(10, 8, "r"); if (m === 2) g.px(5, 4, "j").px(7, 4, "j").px(9, 4, "j"); if (m === 3) g.cadre(3, 5, 4, 3, "j").cadre(7, 5, 4, 3, "j"); if (m === 4) { g.bloc(2, 3, 10, 1, "r"); g.px(4, 3, "j").px(7, 3, "j").px(10, 3, "j"); }
  return g;
};
const gardees = new Map<string, string>();
/** Un portrait de perles, sur une plaque de couleur : 18 mailles sur 18. */
export function portrait(l: Look, o: { mine?: Mine; bord?: string; fond?: string; eteint?: boolean } = {}): string {
  const bord = o.bord ?? "k", fond = o.fond ?? "w", cle = `${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}${o.mine ?? ""}${bord}${fond}${o.eteint ? 1 : 0}`, vu = gardees.get(cle); if (vu) return vu;
  const g = new Grille(18, 18, fond).colle(dessine(l, o.mine ?? "calme"), 2, 2).cadre(0, 0, 18, 18, bord).px(0, 0, ".").px(17, 0, ".").px(0, 17, ".").px(17, 17, ".");
  const s = svg(72, 72, `<rect x="2" y="2" width="68" height="68" rx="5" fill="${P.noir}"/>${rang(g.perles(), 4)}${o.eteint ? `<rect width="72" height="72" rx="6" fill="${P.kaolin}" opacity=".6"/>` : ""}`); if (gardees.size > 800) gardees.clear(); gardees.set(cle, s); return s;
}
/** Le même, sans plaque, pour les images de l'univers. */
export const silhouette = (l: Look, mine: Mine = "calme") => dessine(l, mine);

const TALA = ["......rrr.........", ".....rrrrr........", "....rrrrrrr.......", "....ttttttr.......", "...ttwwttt........", "jjjttwkwtt........", "jjjjtwwtttt.......", ".jj.ttttttttt.....", "....tttttttttt....", ".....tttbbbbbtt...", ".....ttbbbbbbbtt..", "......tbbrrbbbbttt", "......ttbbrrbbbttt", ".......ttbbbbtt.bb", "........ttttt...bb", ".........j.j.....b", ".........j.j......", "........jj.jj....."];
const LIT = ["......rrr.........", ".....rrrrr........", "....rrrrrrr.......", "....ttttttr.......", "jjjttwwttt........", "jjjttwkwtt........", "....twwtttt.......", "jjj.ttttttttt.....", "jj..tttttttttt....", ".....tttbbbbbtt...", ".....ttbbbbbbbtt..", "......tbbrrbbbbttt", "......ttbbrrbbbttt", ".......ttbbbbtt.bb", "........ttttt...bb", ".........j.j.....b", ".........j.j......", "........jj.jj....."];
const VOLE = ["..........bbb.....", ".........bbbbb....", "..rrr...bbrrbb....", ".rrrrr..brrrb.....", "rtttttr.brrb......", "twwtttttbbbttt....", "jtkwttttttttttt...", "jjwwttbbbbtttttbb.", ".j.tttbbbbbbttbbbb", "....ttttbbbtt..bb.", "......ttttt.......", "........j.j......."];
/** Tala, le touraco qui lit les cartes. */
export const tala = (pose_: "calme" | "lit" | "vole" = "calme") => new Grille(18, 18).motif(0, pose_ === "vole" ? 3 : 0, pose_ === "calme" ? TALA : pose_ === "lit" ? LIT : VOLE);
