/** Les images fixes de l'univers : façade, fiches, histoire, clôture. Les mêmes perles que les scènes, dessinées par le code. */
import { portrait, silhouette, tala, type Look, type Mine } from "./gens";
import { couronne, embleme, lanterne, tambour } from "./objets";
import { Grille, P, bande, carteDos, carteFace, coeur, dims, motPerle, pose, rang, svg, type Bande } from "./perles";

const TENUES: Record<string, readonly [champ: string, haut: Bande, bas: Bande]> = {
  "la-carte-manquante": [P.cobalt, "chevron", "chevron"], "la-memoire-eclair": [P.corail, "dent", "dent"], "le-signal": [P.lagon, "serpent", "serpent"], "le-duel-de-reflexes": [P.noir, "araignee", "araignee"], "le-jeu-de-correspondance": [P.turquoise, "losange", "losange"],
  "la-carte-interdite": [P.noir, "damier", "damier"], "la-serie-incomplete": [P.nuit, "pas", "pas"], "le-memo-collectif": [P.cobalt, "grenouille", "grenouille"], "la-reconnaissance-sonore": [P.lagon, "serpent", "chevron"], "le-classement-eclair": [P.corail, "pas", "dent"],
  "la-bataille-des-cartes": [P.noir, "damier", "chevron"], "la-carte-surprise": [P.brique, "araignee", "losange"], "le-tournoi-de-memoire": [P.nuit, "cloche", "cloche"], "le-champion-contre-tous": [P.cobalt, "losange", "damier"], "le-grand-karuta": [P.noir, "grille", "grille"],
};
const tenue = (m: string) => TENUES[m] ?? TENUES["le-grand-karuta"]!;
const gens = (l: Look, x: number, y: number, c: number, mine: Mine = "calme") => silhouette(l, mine).corps(c, x, y);
/** Des cartes en éventail, tenues par le bas. */
const eventail = (n: number, x: number, y: number, w: number, r = 11) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i - (n - 1) / 2) * r} ${x} ${y + w * 1.6})">${pose(carteDos(60, 84, i % 3, { c: 6 }), x - w / 2, y, w)}</g>`).join("");
const semis = (W: number, H: number, c: string, pas = 40) => `<g opacity=".35">${rang(Array.from({ length: Math.ceil(H / pas) * Math.ceil(W / pas) }, (_, i) => { const k = Math.ceil(W / pas), y = Math.floor(i / k); return { x: ((i % k) * pas + (y % 2) * (pas / 2)) / 4, y: (y * pas + 12) / 4, c }; }), 4)}</g>`;

/** La tuile d'un mode, dans la salle : son emblème sur un champ de perles, tenu par deux bandes. */
export function tuile(mode: string): string { const [f, h] = tenue(mode); return svg(240, 200, `<rect width="240" height="200" fill="${f}"/>${semis(240, 200, f === P.noir || f === P.nuit ? P.cobalt : P.ivoire, 30)}${pose(embleme(mode).svg(6), 48, 30, 144)}<g transform="translate(0 176)">${bande(h, 240, 4)}</g>`); }
export const emblemeCartes = (mode: string) => { const [f] = tenue(mode); return svg(112, 112, `<rect width="112" height="112" rx="8" fill="${f}"/>${embleme(mode).corps(6, 8, 8)}`); };
/** Le médaillon gagné : l'emblème dans un cercle de perles d'or. */
export const medaillon = (mode: string) => { const [f] = tenue(mode), n = 34; return svg(160, 160, `<circle cx="80" cy="80" r="76" fill="${P.noir}"/><circle cx="80" cy="80" r="66" fill="${f}"/>${rang(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { x: (80 + Math.cos(a) * 70) / 12 - 0.5, y: (80 + Math.sin(a) * 70) / 12 - 0.5, c: i % 4 ? P.jaune : P.corail }; }), 12)}${embleme(mode).corps(5.4, 37, 37)}`); };

/** Le bandeau d'une fiche et d'une salle d'attente. */
export function banniere(mode: string, l: Look): string {
  const [f, h, b] = tenue(mode), W = 960, H = 400; return svg(W, H, `<rect width="${W}" height="${H}" fill="${P.kaolin}"/><rect x="290" y="48" width="380" height="304" fill="${f}"/>${semis(380, 304, f === P.noir || f === P.nuit ? P.cobalt : P.ivoire, 34).replace("<g ", '<g transform="translate(290 48)" ')}${rang(Array.from({ length: 38 }, (_, i) => [{ x: 28.5 + i, y: 4.3, c: i % 4 ? P.jaune : P.corail }, { x: 28.5 + i, y: 34.7, c: i % 4 ? P.jaune : P.corail }]).flat(), 10)}${embleme(mode).corps(16, 352, 74)}
    ${eventail(3, 70, 96, 66)}${eventail(3, 890, 96, 66)}${gens(l, 118, 182, 11.5, "rire")}${tala("lit").corps(9, 712, 178)}${bande(h, W, 8)}<g transform="translate(0 ${H - 48})">${bande(b, W, 8, { envers: true })}</g>`);
}

/** La façade : la Case aux Perles, Tala devant sa natte, et les joueurs qui entrent. */
export function affiche(l: Look, autres: readonly Look[], nom: string): string {
  const W = 1200, H = 560, mots = nom.split(" "), g = mots.map((m, i) => motPerle(m, i % 2 ? "r" : ["b", "b", "t", "b"])), haut = 92, larg = g.map((x) => (x.w * haut) / x.h), lignes = mots.length > 2 ? [[0, 1], [2, 3]].map((q) => q.filter((i) => i < mots.length)) : [mots.map((_, i) => i)]; let t = "";
  lignes.forEach((q, j) => { const w = q.reduce((n, i) => n + larg[i]!, 0) + (q.length - 1) * 34; let x = W / 2 - w / 2; for (const i of q) { t += pose(g[i]!.svg(6), x, 84 + j * (haut + 14), larg[i]!); x += larg[i]! + 34; } });
  const toit = new Grille(48, 9); for (let y = 0; y < 9; y++) for (let x = 8 - y; x < 40 + y; x++) toit.px(x, y, (x + y * 2) % 5 === 0 ? "j" : y === 8 ? "r" : "o");
  const tous = [autres[0], autres[1], autres[2], autres[3]].filter((x) => !!x), nattes = Array.from({ length: 9 }, (_, i) => pose(i % 4 === 1 ? carteFace(70, 50, "juste") : carteDos(70, 50, i % 3, { c: 5 }), 300 + i * 68, 458 + (i % 2) * 8, 62)).join("");
  return svg(W, H, `<rect width="${W}" height="${H}" fill="${P.kaolin}"/>${semis(W, H, P.cobalt, 60)}${t}<g transform="translate(360 300)">${toit.corps(10)}</g><rect x="420" y="390" width="360" height="56" fill="${P.noir}"/>${rang(Array.from({ length: 36 }, (_, i) => ({ x: 42 + i, y: 39 + (i % 2), c: [P.corail, P.jaune, P.cobalt][i % 3]! })), 10)}
    ${nattes}${tala("lit").corps(9, 92, 96)}${pose(lanterne(true).svg(6), 1020, 90, 84)}${tous.map((x, i) => gens(x, [64, 204, 856, 996][i]!, i % 2 ? 318 : 330, 10, i % 2 ? "rire" : "calme")).join("")}${gens(l, 523, 286, 11, "rire")}${bande("chevron", W, 9)}<g transform="translate(0 ${H - 54})">${bande("chevron", W, 9, { envers: true })}</g>`);
}

/** L'histoire de la première visite, en quatre tableaux. */
export function histoire(i: number, l: Look, autres: readonly Look[]): string {
  const W = 960, H = 480, cadre = (f: string, a: Bande, b: Bande, x: string) => svg(W, H, `<rect width="${W}" height="${H}" fill="${f}"/>${x}${bande(a, W, 8)}<g transform="translate(0 ${H - 48})">${bande(b, W, 8, { envers: true })}</g>`);
  if (i === 0) return cadre(P.nuit, "losange", "losange", `${semis(W, H, P.cobalt, 34)}${Array.from({ length: 20 }, (_, k) => pose(carteDos(56, 76, k % 3, { c: 5.5 }), 90 + (k % 10) * 80, 120 + Math.floor(k / 10) * 210 + (k % 2) * 14, 56)).join("")}${tala("calme").corps(13, 363, 124)}`);
  if (i === 1) return cadre(P.corail, "araignee", "araignee", `${Array.from({ length: 12 }, (_, k) => `<g transform="rotate(${(k * 37) % 50 - 25} ${120 + k * 66} ${120 + ((k * 83) % 220)})">${pose(k % 3 ? carteFace(64, 86, k % 2 ? "libre" : "mienne") : carteDos(64, 86, 1, { c: 6 }), 90 + k * 66, 90 + ((k * 83) % 220), 62)}</g>`).join("")}${tala("vole").corps(13, 370, 110)}`);
  if (i === 2) return cadre(P.kaolin, "pas", "pas", `${semis(W, H, P.turquoise, 46)}${[...autres.slice(0, 2), l, ...autres.slice(2, 4)].map((x, k) => gens(x, 60 + k * 176, k === 2 ? 130 : 190, k === 2 ? 15 : 11.5, k % 2 ? "calme" : "rire")).join("")}${Array.from({ length: 11 }, (_, k) => pose(carteFace(70, 46, k % 3 === 1 ? "juste" : "libre"), 70 + k * 76, 372, 66)).join("")}`);
  return cadre(P.noir, "cloche", "cloche", `${semis(W, H, P.jaune, 48)}${pose(tambour().svg(6), 130, 200, 190)}${gens(l, 375, 130, 15, "rire")}${pose(couronne().svg(6), 384, 78, 190)}${pose(lanterne(true).svg(6), 680, 150, 150)}`);
}

/** La clôture : le joueur, son médaillon ou sa natte à moitié rangée. */
export function cloture(l: Look, gagne: boolean, mode: string): string {
  const W = 1100, H = 440, [f, h, b] = tenue(mode); const perles = Array.from({ length: 90 }, (_, i) => ({ x: ((i * 137) % 1100) / 11, y: 5 + ((i * 89) % 330) / 11, c: [P.corail, P.jaune, P.turquoise, P.ivoire][i % 4]! }));
  return svg(W, H, `<rect width="${W}" height="${H}" fill="${gagne ? (f === P.kaolin ? P.cobalt : f) : P.sable}"/>${gagne ? rang(perles, 11) : semis(W, H, P.gris, 50)}${gagne ? eventail(5, 210, 130, 96, 13) + pose(medaillon(mode), 762, 108, 216) : Array.from({ length: 8 }, (_, i) => pose(i % 3 ? carteDos(70, 50, i % 3, { c: 5 }) : carteFace(70, 50, "libre"), 90 + i * 120, 320 + (i % 2) * 16, 76)).join("") + tala("calme").corps(9, 760, 130)}${gens(l, 432, gagne ? 104 : 120, 17, gagne ? "rire" : "calme")}${gagne ? pose(couronne().svg(6), 470, 64, 160) : ""}${bande(h, W, 8)}<g transform="translate(0 ${H - 48})">${bande(b, W, 8, { envers: true })}</g>`);
}
export { portrait, dims, coeur };
