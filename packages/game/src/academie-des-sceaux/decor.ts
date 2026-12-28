import { TEINTE as T, courbe, fill, fondu, hasard, lueur, nappe, pose, rond, svg, trait, type Pt } from "./trait";

/** Les lieux de l'Académie et de sa ville, dessinés à la taille exacte de l'écran. */
type Heure = "soir" | "nuit" | "aube" | "orage";
const CIEL: Record<Heure, readonly (readonly [number, string])[]> = {
  soir: [[0, T.nuit], [0.42, T.sarcelle], [0.78, "#5f9a86"], [1, T.aube]], nuit: [[0, T.abysse], [0.6, T.nuit], [1, "#1f5f5a"]],
  aube: [[0, "#2c7a72"], [0.5, "#a9c7a6"], [1, "#ffd9b0"]], orage: [[0, "#1a0a20"], [0.55, "#43204f"], [1, "#b0577c"]],
};
export function ciel(w: number, h: number, sol: number, heure: Heure = "soir", o: { lune?: number } = {}): string {
  const g = fondu(CIEL[heure]), x = w * (o.lune ?? 0.76), r = Math.min(w, h) * 0.13, c = heure === "orage" ? "#f2a0c0" : heure === "nuit" ? "#dff0e2" : "#ffe9cf", lune = fondu([[0, c], [1, c, 0]], { r: true, rr: 50 });
  return `<defs>${g.def}${lune.def}</defs><rect width="${w}" height="${Math.ceil(sol + 4)}" fill="${g.url}"/>` + fill(rond(x, sol * 0.34, r * 2.6), lune.url, 0.5) + fill(rond(x, sol * 0.34, r), c, 0.94) + trait(`M${-w * 0.02} ${sol * 0.3}C${w * 0.3} ${sol * 0.22} ${w * 0.5} ${sol * 0.36} ${w * 1.02} ${sol * 0.26}`, c, 1, 0.25);
}
/** Crête de collines : une courbe, avec sa ligne de lumière. */
export function colline(w: number, base: number, haut: number, h: number, c: string, seed: number, ligne: string = T.aube): string {
  const r = hasard(seed), n = 8, pts: Pt[] = Array.from({ length: n }, (_, i) => [((i - 0.5) / (n - 2)) * w, base - haut * (0.25 + r() * 0.75)]), d = courbe(pts, false);
  return fill(`${d}L${w * 1.2} ${h}L${-w * 0.2} ${h}Z`, c) + trait(d, ligne, 1.2, 0.35);
}
/** Grande case à toit conique : la salle d'un maître. `u` : largeur. */
export function caseHaute(x: number, y: number, u: number, o: { c?: string; feu?: boolean } = {}): string {
  const c = o.c ?? "#12403e";
  return pose(x, y, fill("M-34 0V-34H34V0Z", c) + fill("M-50-30C-30-52-12-86 0-122 12-86 30-52 50-30 30-22-30-22-50-30Z", c) + trait("M-50-30C-30-52-12-86 0-122M-22-28C-12-56-4-88 0-122", T.aube, 1.6, 0.55) + trait("M0-122C-1-130 6-134 6-140 6-146-4-145-3-139", T.aube, 1.8, 0.7) + (o.feu === false ? "" : fill("M-9 0V-18C-9-28 9-28 9-18V0Z", "#ffd9a0") + fill("M-26-20H-18V-10H-26ZM18-20H26V-10H18Z", "#ffd9a0", 0.8)), { s: u / 100 });
}
/** Fromager : tronc à contreforts, houppier en nuages plats. */
export function fromager(x: number, y: number, u: number, c = "#0d3533"): string {
  return pose(x, y, fill("M-20 0C-12-14-8-40-8-90L-34-120-28-124-4-102 0-140 6-140 6-100 30-126 36-120 10-88C10-40 14-14 24 0 14-6 8-6 4 0-2-8-10-6-20 0Z", c) + fill(rond(-32, -134, 34, 17) + rond(30, -138, 38, 19) + rond(0, -158, 42, 20) + rond(-4, -132, 30, 13), c) + trait("M-62-140C-54-152-36-152-28-148M-38-168C-20-180 20-180 36-168M20-156C36-162 58-158 66-144", T.aube, 1.4, 0.45), { s: u / 100 });
}
/** Dalle de la cour, vue de biais, avec ses anneaux gravés. */
export const dalle = (w: number, y: number, rx: number, ry: number, c = "#1d5a55") => fill(rond(w / 2, y, rx, ry), c) + [1, 0.8, 0.52, 0.24].map((s, i) => trait(rond(w / 2, y, rx * s, ry * s), T.brume, i ? 1 : 1.6, 0.35)).join("") + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283; return trait(`M${(w / 2 + Math.cos(a) * rx * 0.52).toFixed(1)} ${(y + Math.sin(a) * ry * 0.52).toFixed(1)}L${(w / 2 + Math.cos(a) * rx * 0.8).toFixed(1)} ${(y + Math.sin(a) * ry * 0.8).toFixed(1)}`, T.brume, 1, 0.3); }).join("");

/** La cour de l'Académie, au crépuscule. */
export function cour(w: number, h: number, sol: number, heure: Heure = "soir"): string {
  const u = Math.min(w / 4.2, h * 0.34), dark = heure === "orage" ? ["#3a1a44", "#2a1034", "#1a0a20"] : ["#2f6f67", "#164a47", "#0f3a39"];
  return svg(w, h, ciel(w, h, sol, heure) + colline(w, sol, h * 0.24, h, dark[0]!, 4) + caseHaute(w * 0.14, sol + 2, u * 0.8, { c: dark[1] }) + caseHaute(w * 0.33, sol, u * 0.56, { c: dark[1] }) + caseHaute(w * 0.9, sol + 2, u * 0.95, { c: dark[1] }) + colline(w, sol + 4, h * 0.05, h, dark[1]!, 9) + fromager(w * 0.03, sol + 12, u * 1.15, dark[2]) + `<rect y="${sol + 2}" width="${w}" height="${h - sol}" fill="${heure === "orage" ? "#241030" : "#134643"}"/>` + dalle(w, sol + (h - sol) * 0.46, w * 0.56, (h - sol) * 0.46, heure === "orage" ? "#33164a" : undefined) + pose(0, sol - h * 0.05, nappe(w, h * 0.16, heure === "orage" ? "#b0577c" : T.brume, 5, 0.5)));
}
/** Deux terrasses face à face, chacune aux couleurs de son école. */
export function stade(w: number, h: number, sol: number, c: readonly [string, string]): string {
  const u = Math.min(w / 4, h * 0.36), ban = (x: number, col: string, r: number) => pose(x, sol - u * 0.2, trait("M0 40V-96", "#7c5a3c", 4) + fill("M2-94C20-88 30-98 46-92 42-70 48-56 44-36 30-42 18-34 2-40Z", col) + trait("M12-74C22-70 30-76 38-72M12-60C22-56 30-62 38-58", "#fffef2", 1.6, 0.6), { s: (u / 110) * 1, sx: r });
  return svg(w, h, ciel(w, h, sol, "soir", { lune: 0.5 }) + colline(w, sol, h * 0.2, h, "#2f6f67", 7) + caseHaute(w * 0.5, sol + 2, u * 0.9, { c: "#1b524e" }) + ban(w * 0.1, c[0], 1) + ban(w * 0.27, c[0], 1) + ban(w * 0.9, c[1], -1) + ban(w * 0.73, c[1], -1)
    + fill(`M0 ${sol}C${w * 0.2} ${sol - 14} ${w * 0.4} ${sol - 6} ${w * 0.47} ${sol + 12}L${w * 0.44} ${h}H0Z`, "#145450") + fill(`M${w} ${sol}C${w * 0.8} ${sol - 14} ${w * 0.6} ${sol - 6} ${w * 0.53} ${sol + 12}L${w * 0.56} ${h}H${w}Z`, "#3c2b52") + trait(`M0 ${sol}C${w * 0.2} ${sol - 14} ${w * 0.4} ${sol - 6} ${w * 0.47} ${sol + 12}`, c[0], 3) + trait(`M${w} ${sol}C${w * 0.8} ${sol - 14} ${w * 0.6} ${sol - 6} ${w * 0.53} ${sol + 12}`, c[1], 3) + fill(`M${w * 0.47} ${sol + 12}H${w * 0.53}L${w * 0.56} ${h}H${w * 0.44}Z`, T.abysse) + pose(0, sol - h * 0.02, nappe(w, h * 0.12, T.brume, 3, 0.4)));
}
/** L'arène ronde des techniques : une cuvette de pierre sous la lune. */
export function arene(w: number, h: number, cy: number, rx: number, ry: number): string {
  const g = fondu([[0, "#2a6a63"], [1, T.nuit]], { r: true });
  return svg(w, h, `<rect width="${w}" height="${h}" fill="${T.nuit}"/>` + ciel(w, h, Math.max(60, cy - ry * 0.7), "nuit", { lune: 0.5 }) + colline(w, cy - ry * 0.6, h * 0.12, h, "#123f3d", 12) + [1.34, 1.2, 1.08].map((s, i) => fill(rond(w / 2, cy, rx * s, ry * s), ["#0f3937", "#16504c", "#1d615b"][i]!) + trait(rond(w / 2, cy, rx * s, ry * s), T.aube, 1.2, 0.35)).join("") + `<defs>${g.def}</defs>` + fill(rond(w / 2, cy, rx, ry), g.url) + trait(rond(w / 2, cy, rx, ry), T.brume, 2, 0.8) + trait(rond(w / 2, cy, rx * 0.62, ry * 0.62), T.brume, 1.2, 0.4) + trait(`M${w / 2 - rx * 0.62} ${cy}H${w / 2 + rx * 0.62}M${w / 2} ${cy - ry * 0.62}V${cy + ry * 0.62}`, T.brume, 1, 0.3));
}
/** Le terrain du domaine : nu quand il n'a pas de maître, transformé par la loi en vigueur. */
export const TEINTE_LOI: Record<string, readonly [string, string, string]> = { unique: ["#241a4a", "#5a4fb0", "#c9b8ff"], sommet: ["#0c2f4a", "#3f8fb8", "#d8f4ff"], tribut: ["#4a1240", "#a83a78", "#ffc3df"], renverse: ["#0f4a34", "#4fa060", "#e0ffb0"], silence: ["#15181f", "#4b5560", "#eef2f2"], "faux-pas": ["#4a1c0c", "#c0602c", "#ffd9a0"] };
export function terrain(w: number, h: number, sol: number, loi: string | null, glyph: string | null): string {
  if (!loi || !glyph) return svg(w, h, ciel(w, h, sol, "aube", { lune: 0.22 }) + colline(w, sol, h * 0.16, h, "#8fb39a", 5, "#fffef2") + colline(w, sol + 6, h * 0.07, h, "#5f9a86", 8, "#fffef2") + `<rect y="${sol + 4}" width="${w}" height="${h - sol}" fill="#3b7f74"/>` + Array.from({ length: 6 }, (_, i) => trait(`M0 ${sol + 14 + i * i * 7}C${w * 0.3} ${sol + 8 + i * i * 7} ${w * 0.7} ${sol + 20 + i * i * 7} ${w} ${sol + 12 + i * i * 7}`, "#d9ecd0", 1.2, 0.35)).join(""));
  const [a, b, c] = TEINTE_LOI[loi]!, g = fondu([[0, b], [1, a]], { r: true, cy: 40 }), s = Math.min(w, sol * 1.5) * 0.0062;
  const rays = Array.from({ length: 18 }, (_, i) => { const x = Math.cos((i / 18) * 6.283), y = Math.sin((i / 18) * 6.283); return `M${w / 2 + x * 60} ${sol * 0.5 + y * 60}L${w / 2 + x * w} ${sol * 0.5 + y * w}`; }).join("");
  return svg(w, h, `<defs>${g.def}</defs><rect width="${w}" height="${h}" fill="${g.url}"/>` + trait(rays, c, 1, 0.22) + [0.5, 0.72, 0.98, 1.3].map((k) => trait(rond(w / 2, sol, w * 0.5 * k, sol * 0.82 * k), c, 1.4, 0.5 - k * 0.2)).join("") + pose(w / 2 - 50 * s, sol * 0.48 - 50 * s, lueur(glyph, c, 3), { s, o: 0.6 }) + fill(`M0 ${sol}H${w}V${h}H0Z`, a, 0.85) + trait(`M0 ${sol}H${w}`, c, 2, 0.8) + Array.from({ length: 9 }, (_, i) => trait(`M${w / 2} ${sol}L${(i - 4) * w * 0.34 + w / 2} ${h}`, c, 1, 0.3)).join("") + [0.18, 0.42, 0.75].map((k) => trait(`M0 ${sol + (h - sol) * k}H${w}`, c, 1, 0.3)).join(""));
}

/** Où sont les huit lieux sur le plan, en parts de la largeur et de la hauteur. */
export const LIEUX: readonly (readonly [number, number])[] = [[0.4, 0.52], [0.13, 0.36], [0.63, 0.66], [0.36, 0.2], [0.15, 0.73], [0.88, 0.76], [0.85, 0.44], [0.63, 0.24]];
/** Petite silhouette de chaque lieu : marché, gare, pont, hôpital, école, carrière, phare, ravin. */
export const BATISSE: readonly string[] = [
  "M8 78V52H92V78M4 52 16 32H84L96 52C90 60 80 60 74 52 68 60 56 60 50 52 44 60 32 60 26 52 20 60 10 60 4 52Z", "M10 80V44C10 14 90 14 90 44V80M10 56H90M28 80V62H44V80M56 80V62H72V80M50 26V40M43 33H57", "M4 70H96M4 70C20 34 40 34 50 70 60 34 80 34 96 70M20 46V70M35 46V70M65 46V70M80 46V70M4 82C20 76 34 88 50 82S80 76 96 82", "M14 82V30H86V82ZM50 40V64M38 52H62M14 82H86M30 18H70V30",
  "M10 82V48L50 24 90 48V82ZM42 82V62H58V82M50 24V10L64 15 50 20M24 58H32M68 58H76", "M6 82 26 38 40 56 58 22 94 82ZM26 38 34 70M58 22 52 60 66 82M74 48 68 66", "M38 84 43 34H57L62 84ZM40 34H60V22H40ZM42 22 50 12 58 22M62 26 90 16M62 30 92 34M38 26 10 16M38 30 8 34M40 58H60", "M4 26C22 26 30 36 32 52S40 78 50 84C60 78 66 68 68 52S78 26 96 26M18 42C26 48 26 62 34 74M82 42C74 48 74 62 66 74",
];
/** La ville vue d'en haut, la nuit : le fleuve, les pistes, les courbes du relief. */
export function ville(w: number, h: number): string {
  const g = fondu([[0, "#123f3d"], [1, T.abysse]], { x2: 1, y2: 1 }), P = LIEUX.map(([x, y]) => [x * w, y * h] as const), r = hasard(21);
  const route = [[0, 1], [0, 2], [0, 3], [0, 4], [2, 5], [2, 6], [2, 7], [3, 7], [1, 3], [1, 4], [6, 7]].map(([a, b]) => { const [p, q] = [P[a!]!, P[b!]!], m = [(p[0] + q[0]) / 2 + (r() - 0.5) * w * 0.08, (p[1] + q[1]) / 2 + (r() - 0.5) * h * 0.1]; return `M${p[0]} ${p[1]}Q${m[0]!.toFixed(1)} ${m[1]!.toFixed(1)} ${q[0]} ${q[1]}`; }).join("");
  const relief = (cx: number, cy: number, s: number, seed: number) => { const q = hasard(seed), pts: Pt[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283, k = 0.75 + q() * 0.5; return [cx + Math.cos(a) * s * k, cy + Math.sin(a) * s * 0.7 * k]; }); return Array.from({ length: 5 }, (_, i) => trait(courbe(pts.map(([x, y]) => [cx + (x - cx) * (1 - i * 0.19), cy + (y - cy) * (1 - i * 0.19)] as Pt)), T.brume, 1, 0.22)).join(""); };
  const fleuve = `M${w * 1.02} ${h * 0.02}C${w * 0.86} ${h * 0.2} ${w * 0.8} ${h * 0.34} ${w * 0.74} ${h * 0.5}S${w * 0.56} ${h * 0.72} ${w * 0.5} ${h * 0.84} ${w * 0.36} ${h * 0.98} ${w * 0.32} ${h * 1.06}`;
  const maisons = Array.from({ length: Math.round(w / 7) }, () => { const [x, y] = [r() * w, r() * h], s = 2 + r() * 3; return `M${x.toFixed(1)} ${y.toFixed(1)}h${s.toFixed(1)}v${s.toFixed(1)}h${(-s).toFixed(1)}Z`; }).join("");
  return svg(w, h, `<defs>${g.def}</defs><rect width="${w}" height="${h}" fill="${g.url}"/>` + relief(w * 0.2, h * 0.18, Math.min(w, h) * 0.3, 3) + relief(w * 0.92, h * 0.84, Math.min(w, h) * 0.34, 8) + relief(w * 0.06, h * 0.94, Math.min(w, h) * 0.26, 5) + trait(fleuve, "#1d6a70", Math.max(14, w * 0.05)) + trait(fleuve, "#59d2e0", 1.4, 0.55) + trait(route, "#7fae9f", 3, 0.32) + trait(route, "#ffe9cf", 1, 0.5) + fill(maisons, "#ffd9a0", 0.55));
}

/** Le sanctuaire sous les racines du fromager : trois marches, et l'autel. */
export function sanctuaire(w: number, h: number, sol: number): string {
  const g = fondu([[0, "#2f6f67"], [0.5, "#134643"], [1, T.abysse]], { r: true, cy: 40 }), root = (x: number, d: number, k: number) => fill(`M${x} ${-10}C${x + d * 0.2} ${h * 0.3} ${x - d * 0.4} ${h * 0.5} ${x + d} ${h * 0.86}L${x + d + 26 * k} ${h}H${x + d - 40 * k}C${x - d * 0.2 - 30 * k} ${h * 0.6} ${x - 34 * k} ${h * 0.3} ${x - 30 * k} ${-10}Z`, "#0a2526") + trait(`M${x} ${-10}C${x + d * 0.2} ${h * 0.3} ${x - d * 0.4} ${h * 0.5} ${x + d} ${h * 0.86}`, T.lagune, 1.6, 0.7);
  return svg(w, h, `<defs>${g.def}</defs><rect width="${w}" height="${h}" fill="${g.url}"/>` + Array.from({ length: 7 }, (_, i) => trait(rond(w / 2, sol * 0.7, w * (0.14 + i * 0.09), sol * (0.2 + i * 0.13)), T.brume, 1, 0.22 - i * 0.02)).join("") + [[0.62, "#1b5450", 0.13], [0.5, "#226560", 0.075], [0.4, "#2c7a72", 0.02]].map(([k, c, d]) => fill(rond(w / 2, sol + h * (d as number), w * (k as number), h * 0.075), T.nuit, 0.8) + fill(rond(w / 2, sol + h * (d as number) - h * 0.018, w * (k as number), h * 0.07), c as string) + trait(rond(w / 2, sol + h * (d as number) - h * 0.018, w * (k as number), h * 0.07), T.aube, 1.2, 0.45)).join("") + root(w * 0.04, w * 0.06, w / 420) + root(w * 0.96, -w * 0.06, w / 420) + root(w * 0.2, -w * 0.16, w / 700) + root(w * 0.8, w * 0.16, w / 700) + `<rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="${T.abysse}" opacity=".5"/>`);
}
/** Le plateau d'orage : ciel d'encre, nuages en courbes de niveau, herbes couchées. */
export function plateau(w: number, h: number, sol: number): string {
  const g = fondu([[0, "#0d0714"], [0.55, "#33164a"], [1, "#8a3a78"]]), nuage = (cx: number, cy: number, s: number, seed: number) => { const q = hasard(seed), pts: Pt[] = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.283, k = 0.72 + q() * 0.5; return [cx + Math.cos(a) * s * 1.7 * k, cy + Math.sin(a) * s * 0.5 * k]; }); return fill(courbe(pts), "#170a20", 0.95) + Array.from({ length: 5 }, (_, i) => trait(courbe(pts.map(([x, y]) => [cx + (x - cx) * (1 - i * 0.18), cy + (y - cy) * (1 - i * 0.18)] as Pt)), i ? "#c58ab8" : "#f0a8cc", i ? 1 : 1.6, 0.6 - i * 0.09)).join(""); }, s = Math.min(w * 0.24, 260);
  return svg(w, h, `<defs>${g.def}</defs><rect width="${w}" height="${sol + 20}" fill="${g.url}"/>` + nuage(w * 0.2, h * 0.08, s, 4) + nuage(w * 0.82, h * 0.1, s * 1.05, 9) + nuage(w * 0.5, h * 0.03, s * 0.95, 15) + colline(w, sol, h * 0.1, h, "#2a1034", 6, "#f0a8cc") + `<rect y="${sol}" width="${w}" height="${h - sol}" fill="#1a0a20"/>` + dalle(w, sol + (h - sol) * 0.5, w * 0.6, (h - sol) * 0.46, "#2a1034") + trait(Array.from({ length: Math.round(w / 9) }, (_, i) => { const q = hasard(i + 40), x = q() * w, y = sol + q() * (h - sol), l = 6 + q() * 12; return `M${x.toFixed(1)} ${y.toFixed(1)}q${(l * 0.6).toFixed(1)} ${(-l * 0.7).toFixed(1)} ${(l * 1.3).toFixed(1)} ${(-l * 0.6).toFixed(1)}`; }).join(""), "#8a3a78", 1.4, 0.7));
}
/** Où sont les neuf quartiers : un treillis un peu bousculé. */
export const QUARTIERS: readonly (readonly [number, number])[] = [[0.17, 0.2], [0.5, 0.16], [0.84, 0.21], [0.14, 0.52], [0.5, 0.5], [0.86, 0.52], [0.18, 0.83], [0.51, 0.84], [0.83, 0.82]];
/** La ville serrée, vue de biais : des îlots de cases, et les rues qui les relient. */
export function quartiers(w: number, h: number, rues: readonly (readonly [number, number])[]): string {
  const g = fondu([[0, "#17504e"], [1, T.abysse]], { r: true }), P = QUARTIERS.map(([x, y]) => [x * w, y * (w < 520 ? h - 22 : h)] as const), rx = Math.min(w * 0.15, 150), ry = Math.min(h * 0.12, 90), d = rues.map(([a, b]) => `M${P[a]![0]} ${P[a]![1]}L${P[b]![0]} ${P[b]![1]}`).join("");
  return svg(w, h, `<defs>${g.def}</defs><rect width="${w}" height="${h}" fill="${g.url}"/>` + Array.from({ length: 9 }, (_, i) => trait(`M0 ${h * (i / 8)}C${w * 0.3} ${h * (i / 8) - 18} ${w * 0.7} ${h * (i / 8) + 18} ${w} ${h * (i / 8) - 6}`, T.brume, 1, 0.14)).join("") + trait(d, T.nuit, 15) + trait(d, "#2c7a72", 9) + trait(d, "#ffe9cf", 1.2, 0.55) + P.map(([x, y], i) => { const q = hasard(i + 3); return fill(rond(x, y + 5, rx, ry), T.nuit, 0.7) + fill(rond(x, y, rx, ry), "#1d615b") + trait(rond(x, y, rx, ry), T.aube, 1.3, 0.5) + Array.from({ length: 7 }, (_, k) => [x + Math.cos(k * 0.9 + q()) * rx * (0.55 + q() * 0.25), y + Math.sin(k * 0.9 + q()) * ry * 0.62] as const).sort((a, b) => a[1] - b[1]).map(([a, b]) => caseHaute(a, b + ry * 0.2, ry * (0.42 + q() * 0.2), { c: "#0f3433" })).join(""); }).join(""));
}
