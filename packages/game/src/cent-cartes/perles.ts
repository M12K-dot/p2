/**
 * Le perlage : tout l'univers est fait de perles rondes posées sur une trame, comme les étoffes perlées des
 * Grassfields. Une image est une grille de lettres, chaque lettre une couleur de perle. Rien n'est téléchargé.
 */
export const P = { kaolin: "#f7f0e1", ivoire: "#fffaf0", cobalt: "#1746d1", nuit: "#0c2780", corail: "#e23b2e", brique: "#9c1f1a", jaune: "#ffc22e", ocre: "#c77f0c", turquoise: "#16b3b0", lagon: "#07706e", noir: "#1c1420", gris: "#8b8178", sable: "#dccfb4" } as const;
/** Une lettre par couleur. `.` : rien. */
export const FIL: Readonly<Record<string, string>> = { b: P.cobalt, n: P.nuit, r: P.corail, d: P.brique, j: P.jaune, o: P.ocre, t: P.turquoise, l: P.lagon, w: P.ivoire, k: P.noir, g: P.gris, s: P.sable, "1": "#5b2c1a", "2": "#86482a", "3": "#b57446", "4": "#dca277", "5": "#3f1c10", "6": "#6a3219", "7": "#915530", "8": "#bd8156" };
export type Dessin = { s: string; w: number; h: number };
const f1 = (n: number) => String(Math.round(n * 10) / 10);
const f2 = (n: number) => String(Math.round(n * 100) / 100);

/**
 * Des perles posées, en mailles de côté `c`. Une suite de perles voisines est un seul trait, pointillé de bouts
 * ronds : une étoffe entière ne pèse que quelques kilo-octets. Une ombre dessous, un reflet dessus, communs à toutes.
 */
export function rang(l: readonly { x: number; y: number; c: string }[], c: number, dx = 0, dy = 0): string {
  const suites = (q: readonly { x: number; y: number }[]) => { const t = [...q].sort((a, b) => a.y - b.y || a.x - b.x); let d = ""; for (let i = 0; i < t.length;) { let j = i; while (j + 1 < t.length && t[j + 1]!.y === t[i]!.y && Math.abs(t[j + 1]!.x - t[j]!.x - 1) < 1e-6) j++; d += `M${f2(t[i]!.x + 0.5)} ${f2(t[i]!.y + 0.5)}h${j > i ? `${j - i}.01` : ".01"}`; i = j + 1; } return d; };
  const par = new Map<string, { x: number; y: number }[]>(); for (const q of l) { const k = par.get(q.c); if (k) k.push(q); else par.set(q.c, [q]); } const tout = suites(l);
  return `<g transform="translate(${f1(dx)} ${f1(dy)}) scale(${f2(c)})" fill="none" stroke-linecap="round" stroke-dasharray=".001 .999" stroke-width=".94"><path d="${tout}" transform="translate(.07 .1)" stroke="${P.noir}" opacity=".3"/>${[...par].map(([k, q]) => `<path d="${suites(q)}" stroke="${k}"/>`).join("")}${c >= 3 ? `<path d="${tout}" transform="translate(-.14 -.16)" stroke="#fff" stroke-width=".26" opacity=".55"/>` : ""}</g>`;
}
export const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}">${body}</svg>`;
export const dims = (s: string) => { const m = /width="([\d.]+)" height="([\d.]+)"/.exec(s)!; return { w: Number(m[1]), h: Number(m[2]) }; };
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const coeur = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
/** Pose un dessin dans un autre. */
export const pose = (s: string, x: number, y: number, w: number) => { const d = dims(s), k = w / d.w; return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(k * 1000) / 1000})">${coeur(s)}</g>`; };
export const hex = (c: string) => Number.parseInt(c.slice(1), 16);

/** Une grille de perles, qu'on remplit par formes ou par lignes de lettres. */
export class Grille {
  private m: string[][];
  constructor(readonly w: number, readonly h: number, fond = ".") { this.m = Array.from({ length: h }, () => Array.from({ length: w }, () => fond)); }
  px(x: number, y: number, c: string) { if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.m[y]) this.m[y]![x] = c; return this; }
  lu(x: number, y: number) { return this.m[y]?.[x] ?? "."; }
  bloc(x: number, y: number, w: number, h: number, c: string) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  cadre(x: number, y: number, w: number, h: number, c: string) { for (let i = 0; i < w; i++) this.px(x + i, y, c).px(x + i, y + h - 1, c); for (let j = 0; j < h; j++) this.px(x, y + j, c).px(x + w - 1, y + j, c); return this; }
  disque(cx: number, cy: number, r: number, c: string) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.4) this.px(x, y, c); return this; }
  losange(cx: number, cy: number, r: number, c: string) { for (let y = -r; y <= r; y++) for (let x = -(r - Math.abs(y)); x <= r - Math.abs(y); x++) this.px(cx + x, cy + y, c); return this; }
  trait(x0: number, y0: number, x1: number, y1: number, c: string) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c); return this; }
  /** Des lignes de lettres ; un espace ou un point ne pose rien. */
  motif(x: number, y: number, l: readonly string[], noms: Readonly<Record<string, string>> = {}) { l.forEach((s, j) => [...s].forEach((c, i) => { if (c !== "." && c !== " ") this.px(x + i, y + j, noms[c] ?? c); })); return this; }
  colle(g: Grille, x: number, y: number) { for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const c = g.lu(i, j); if (c !== ".") this.px(x + i, y + j, c); } return this; }
  miroir() { this.m = this.m.map((l) => [...l].reverse()); return this; }
  perles() { const l: { x: number; y: number; c: string }[] = []; this.m.forEach((s, y) => s.forEach((c, x) => { if (c !== ".") l.push({ x, y, c: FIL[c] ?? c }); })); return l; }
  svg(c = 6) { return svg(this.w * c, this.h * c, rang(this.perles(), c)); }
  corps(c: number, x = 0, y = 0) { return rang(this.perles(), c, x, y); }
}

// ───────── lettres de perles ─────────
const A57: Record<string, string> = {
  A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110", C: "01111100001000010000100001000001111", D: "11110100011000110001100011000111110", E: "11111100001000011110100001000011111", F: "11111100001000011110100001000010000",
  G: "01111100001000010011100011000101111", H: "10001100011000111111100011000110001", I: "111010010010010010111", J: "00111000100001000010000101001001100", K: "10001100101010011000101001001010001", L: "10000100001000010000100001000011111",
  M: "10001110111010110101100011000110001", N: "10001110011010110011100011000110001", O: "01110100011000110001100011000101110", P: "11110100011000111110100001000010000", Q: "01110100011000110001101011001001101", R: "11110100011000111110101001001010001",
  S: "01111100001000001110000010000111110", T: "11111001000010000100001000010000100", U: "10001100011000110001100011000101110", V: "10001100011000110001100010101000100", W: "10001100011000110101101011101110001", X: "10001100010101000100010101000110001", Y: "10001100010101000100001000010000100", Z: "11111000010001000100010001000011111",
  "0": "01110100011001110101110011000101110", "1": "010110010010010010111", "2": "01110100010000100110010001000011111", "3": "11110000010000101110000010000111110", "4": "00010001100101010010111110001000010", "5": "11111100001111000001000011000101110", "6": "01110100001000011110100011000101110", "7": "11111000010001000100010000100001000", "8": "01110100011000101110100011000101110", "9": "01110100011000101111000010000101110",
  "'": "10100100000000", "’": "10100100000000", "!": "1111101", "-": "000000000111000000000", "+": "00000001000010011111001000010000000", ":": "0010100", "?": "01110100010000100110001000000000100", ".": "0000001", "×": "00000100010101000100010101000100000",
};
const larg = (b: string) => b.length / 7;
const ACCENT: Record<string, string[]> = { "\u0300": ["01000", "00100"], "\u0301": ["00010", "00100"], "\u0302": ["00100", "01010"], "\u0308": ["00000", "01010"] };
/** Un mot en capitales perlées, sur sept rangs, plus deux pour les accents. Une couleur par lettre si `c` en donne plusieurs. */
export function motPerle(t: string, c: string | readonly string[] = "b"): Grille {
  const l = [...t.toUpperCase().normalize("NFC")].map((x) => { const d = x.normalize("NFD"); return { b: A57[d[0]!] ?? A57[x] ?? null, a: ACCENT[d[1] ?? ""], ced: d[1] === "\u0327" }; }), w = l.reduce((n, x) => n + (x.b ? larg(x.b) + 1 : 3), -1), g = new Grille(Math.max(1, w), 10); let x = 0;
  l.forEach((q, k) => { if (!q.b) { x += 3; return; } const n = larg(q.b), k2 = typeof c === "string" ? c : c[k % c.length]!; [...q.b].forEach((v, i) => { if (v === "1") g.px(x + (i % n), 2 + Math.floor(i / n), k2); }); q.a?.forEach((s, j) => [...s].forEach((v, i) => { if (v === "1") g.px(x + i - (n === 3 ? 1 : 0), j, k2); })); if (q.ced) g.px(x + 2, 9, k2); x += n + 1; });
  return g;
}

// ───────── bandes, tapis, cartes ─────────
/** Motifs de bande : une maille qui se répète. Six rangs de haut. */
export const BANDES = {
  chevron: ["r....r", "jr..rj", "bjrrjb", "bbjjbb", "bbbbbb", "wbwbwb"], losange: ["tttjttt", "ttjrjtt", "tjrwrjt", "ttjrjtt", "tttjttt", "kwkwkwk"], dent: ["jjjjjj", "bjjjjb", "bbjjbb", "rbbbbr", "rrbbrr", "wwwwww"],
  grenouille: ["bbwbbwbb", "bwwwwwwb", "bbwjjwbb", "bwwwwwwb", "bwbwwbwb", "jjjjjjjj"], damier: ["rrkkrr", "rrkkrr", "kkjjkk", "kkjjkk", "rrkkrr", "rrkkrr"], serpent: ["tttttttt", "jjttttjj", "ttjttjtt", "ttjttjtt", "tttjjttt", "llllllll"], grille: ["wbbbbw", "bwbbwb", "bbwwbb", "bbwwbb", "bwbbwb", "wbbbbw"],
  araignee: ["krkkkkrk", "kkrwwrkk", "krwjjwrk", "krwjjwrk", "kkrwwrkk", "krkkkkrk"], cloche: ["oojjjoo", "ojjjjjo", "ojrrrjo", "ojjjjjo", "jjjjjjj", "bbbkbbb"], pas: ["bbbbbj", "bbbbjj", "bbbjjr", "bbjjrr", "bjjrrr", "jjrrrr"],
} as const satisfies Record<string, readonly string[]>;
export type Bande = keyof typeof BANDES;
export function bande(nom: Bande, W: number, c: number, o: { envers?: boolean } = {}): string {
  const m = BANDES[nom], n = Math.ceil(W / c), w = m[0]!.length, g = new Grille(n, 6), dx = Math.floor(((n % w) - w) / 2); for (let y = 0; y < 6; y++) for (let x = 0; x < n; x++) g.px(x, o.envers ? 5 - y : y, m[y]![(((x - dx) % w) + w) % w]!); return `<rect width="${f1(W)}" height="${6 * c}" fill="${P.noir}"/>${g.corps(c, (W - n * c) / 2)}`;
}
/** Un tapis de kaolin entre deux bandes perlées : là où les cartes se posent, le fond reste uni. */
export function tapis(W: number, H: number, haut: Bande, bas: Bande, o: { c?: number; sol?: string; seme?: string } = {}): string {
  const c = o.c ?? 5, sol = o.sol ?? P.kaolin, r: { x: number; y: number; c: string }[] = [];
  if (o.seme) for (let y = 0; y * 46 < H; y++) for (let x = 0; x * 46 < W + 46; x++) r.push({ x: (x * 46 + (y % 2) * 23) / 3, y: (y * 46 + 20) / 3, c: o.seme });
  return svg(W, H, `<rect width="${W}" height="${H}" fill="${sol}"/>${r.length ? `<g opacity=".28">${rang(r, 3)}</g>` : ""}${bande(haut, W, c)}<g transform="translate(0 ${H - 6 * c})">${bande(bas, W, c, { envers: true })}</g>`);
}

export type EtatCarte = "libre" | "prise" | "juste" | "faux" | "eteinte" | "mienne";
const BORD: Record<EtatCarte, readonly [string, string, string]> = { libre: ["b", "w", P.ivoire], prise: ["j", "r", "#fff3cf"], juste: ["t", "w", "#dcf7f3"], faux: ["r", "k", "#fde3de"], eteinte: ["s", "w", "#efe6d2"], mienne: ["r", "j", P.ivoire] };
/** Le tour d'une carte : une rangée de perles serrées, deux couleurs alternées, autour d'un papier uni. */
export function carteFace(W: number, H: number, etat: EtatCarte = "libre", o: { c?: number; a?: string } = {}): string {
  const c = o.c ?? 6, [a0, b, fond] = BORD[etat], a = o.a && etat === "libre" ? o.a : a0, nx = Math.max(4, Math.round(W / c)), ny = Math.max(4, Math.round(H / c)), px = W / nx, py = H / ny, l: { x: number; y: number; c: string }[] = [];
  const q = (i: number, x: number, y: number) => l.push({ x, y, c: FIL[i % 4 === 3 ? b : a]! }); let i = 0;
  for (let x = 0; x < nx; x++) q(i++, x, 0); for (let y = 1; y < ny; y++) q(i++, nx - 1, y); for (let x = nx - 2; x >= 0; x--) q(i++, x, ny - 1); for (let y = ny - 2; y > 0; y--) q(i++, 0, y);
  return svg(W + 3, H + 4, `<rect x="3" y="4" width="${f1(W)}" height="${f1(H)}" rx="${c}" fill="${P.noir}" opacity=".32"/><rect x="${f1(c * 0.4)}" y="${f1(c * 0.4)}" width="${f1(W - c * 0.8)}" height="${f1(H - c * 0.8)}" rx="2" fill="${fond}"/><g transform="scale(${f2(px / c)} ${f2(py / c)})">${rang(l, c)}</g>`);
}
export const DOS = ["losange", "grille", "araignee"] as const;
/** Le dos d'une carte : un champ de perles bleu nuit, et un motif au centre. */
export function carteDos(W: number, H: number, n = 0, o: { c?: number; etat?: "libre" | "prise" | "juste" | "faux" | "eteinte" } = {}): string {
  const c = o.c ?? Math.max(4, Math.min(8, Math.min(W, H) / 9)), nx = Math.max(5, Math.round(W / c)), ny = Math.max(5, Math.round(H / c)), px = W / nx, py = H / ny, e = o.etat ?? "libre", [fond, vif, point] = ([["b", "j", "w"], ["r", "w", "j"], ["l", "j", "w"]] as const)[n % 3]!, bord = { libre: "w", prise: "j", juste: "t", faux: "k", eteinte: "s" }[e], l: { x: number; y: number; c: string }[] = [], mx = (nx - 1) / 2, my = (ny - 1) / 2;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const d = Math.abs(x - mx) + Math.abs(y - my), k = Math.round(d) % 5, b = x === 0 || y === 0 || x === nx - 1 || y === ny - 1; l.push({ x, y, c: FIL[b ? bord : e === "eteinte" ? "g" : k === 0 ? vif : k === 2 && n % 3 === 1 ? point : d < 1.2 ? point : fond]! }); }
  return svg(W + 3, H + 4, `<rect x="3" y="4" width="${f1(W)}" height="${f1(H)}" rx="${c}" fill="${P.noir}" opacity=".32"/><rect width="${f1(W)}" height="${f1(H)}" rx="${c / 2}" fill="${P.noir}"/><g transform="scale(${f2(px / c)} ${f2(py / c)})">${rang(l, c)}</g>`);
}
