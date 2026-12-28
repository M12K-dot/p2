/**
 * L'encre des Trois Épreuves : estampe sur bois et rouleau peint. Un contour d'encre qui
 * s'épaissit et s'amincit, une couleur posée un peu à côté du trait, des bandes de brume.
 * Tout le décor de l'univers, scènes de jeu et pages, est tracé avec ces fonctions.
 */
export const E = {
  encre: "#1b2a2f", nuit: "#22304a", indigo: "#33466b", pin: "#1f4a45", foret: "#2f6552", mousse: "#4f8560", tendre: "#9fbd6e", celadon: "#a8cbbb", brume: "#dfeadb",
  papier: "#f7eed6", lin: "#e8d6ab", bois: "#8a5a34", brun: "#5a3a25", kaki: "#f08a33", braise: "#cf5526", aube: "#f7bd93", lilas: "#8f82b5", blanc: "#fffaf0",
} as const;
/** Couleurs des quatre premières écharpes d'équipe, puis elles tournent. */
export const ECHARPES = [E.kaki, "#5aa9c4", E.tendre, "#b57fc0", "#e8c14a", "#e98b8b"] as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);
export type P = readonly [number, number];

const n1 = (x: number) => Math.round(x * 10) / 10;
/** Suite toujours pareille pour une graine : la main tremble, mais toujours au même endroit. */
export function main(seed: number) { let a = (seed + 1) * 2654435761; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Courbe douce qui passe par tous les points. */
export function courbe(p: readonly P[], ferme = true): string {
  const n = p.length, at = (i: number) => (ferme ? p[(i + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!);
  let d = `M${n1(p[0]![0])} ${n1(p[0]![1])}`;
  for (let i = 0; i < (ferme ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`; }
  return ferme ? `${d}Z` : d;
}
/** Points régulièrement pris le long de la courbe douce. */
export function pas(p: readonly P[], par = 6): P[] {
  const at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]!, out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); for (let k = 0; k < par; k++) { const t = k / par, t2 = t * t, t3 = t2 * t, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t3); out.push([f(0), f(1)]); } }
  out.push(at(p.length - 1)); return out;
}
/** Coup de pinceau : le contour d'un trait qui s'appuie puis se lève. `a`, `b` : épaisseur au départ et à l'arrivée. */
export function pinceau(p: readonly P[], w: number, o: { a?: number; b?: number; seed?: number; brut?: boolean } = {}): P[] {
  const q = o.brut ? [...p] : pas(p), r = main(o.seed ?? Math.round(p[0]![0] * 7 + p[0]![1] * 13)), a = o.a ?? 0.55, b = o.b ?? 0.12, up: P[] = [], down: P[] = [];
  q.forEach((c, i) => {
    const t = i / (q.length - 1), k = Math.min(a + (1 - a) * Math.sin(Math.min(1, t / 0.3) * (Math.PI / 2)), b + (1 - b) * Math.sin(Math.min(1, (1 - t) / 0.45) * (Math.PI / 2))) * (0.93 + r() * 0.14), u = q[Math.max(0, i - 1)]!, v = q[Math.min(q.length - 1, i + 1)]!, l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / l, ny = (v[0] - u[0]) / l, h = (w * k) / 2;
    up.push([c[0] + nx * h, c[1] + ny * h]); down.unshift([c[0] - nx * h, c[1] - ny * h]);
  });
  return [...up, ...down];
}
const droit = (p: readonly P[]) => `M${p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
export const trait = (p: readonly P[], w: number, c: string = E.encre, o: Parameters<typeof pinceau>[2] & { op?: number } = {}) => `<path d="${droit(pinceau(p, w, o))}" fill="${c}"${o.op ? ` opacity="${o.op}"` : ""}/>`;
export const aplat = (d: string, c: string, op = 1) => `<path d="${d}" fill="${c}"${op < 1 ? ` opacity="${op}"` : ""}/>`;
export const filet = (d: string, w = 3, c: string = E.encre, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
/** Une forme d'estampe : la couleur glisse d'un rien, le contour d'encre reste en place. */
export const estampe = (d: string, c: string, w = 3, k = 1) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="${c}" transform="translate(${1.3 * k} ${1.5 * k})"/>${filet(d, w)}`;
export const poser = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${n1(x)} ${n1(y)})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;
export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number; defs?: string } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${w} ${h}">${o.defs ? `<defs>${o.defs}</defs>` : ""}${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const corps = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
export const rond = (x: number, y: number, rx: number, ry = rx, seed = 1): string => { const r = main(seed + Math.round(x + y * 3)), n = 9; return courbe(Array.from({ length: n }, (_, i): P => { const a = (i / n) * 2 * Math.PI, k = 1 + (r() - 0.5) * 0.05; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; })); };

/** Dégradé posé au chiffon, de haut en bas. */
export const degrade = (id: string, stops: readonly [number, string, number?][], o: { x2?: number; y2?: number } = {}) => `<linearGradient id="${id}" x1="0" y1="0" x2="${o.x2 ?? 0}" y2="${o.y2 ?? 1}">${stops.map(([p, c, a]) => `<stop offset="${p}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;

/** Bandes de brume : des langues aux bouts ronds, empilées et décalées. */
export function brume(x: number, y: number, w: number, h: number, c: string = E.brume, op = 0.9): string {
  const r = h / 2, bar = (a: number, b: number, l: number) => `M${n1(a + r)} ${n1(b)}H${n1(a + l - r)}A${r} ${r} 0 0 1 ${n1(a + l - r)} ${n1(b + h)}H${n1(a + r)}A${r} ${r} 0 0 1 ${n1(a + r)} ${n1(b)}Z`;
  return aplat(bar(x + w * 0.18, y - h * 0.86, w * 0.5) + bar(x, y, w) + bar(x + w * 0.34, y + h * 0.86, w * 0.52), c, op);
}
/** Ligne de crête : des sommets, puis le bas de l'image. */
export function crete(w: number, y: number, amp: number, seed: number, bas: number, n = 6): { d: string; pts: P[] } {
  const r = main(seed), pts: P[] = Array.from({ length: n * 2 + 1 }, (_, i): P => [(i / (n * 2)) * (w + 40) - 20, i % 2 ? y - amp * (0.45 + r() * 0.55) : y + amp * (0.05 + r() * 0.25)]);
  return { d: `${courbe(pts, false)}L${w + 20} ${bas}L-20 ${bas}Z`, pts };
}
export const mont = (w: number, y: number, amp: number, seed: number, bas: number, c: string, o: { n?: number; trait?: number; ink?: string } = {}) => { const k = crete(w, y, amp, seed, bas, o.n); return aplat(k.d, c) + (o.trait === 0 ? "" : trait(k.pts, o.trait ?? 4, o.ink ?? E.encre, { a: 0.3, b: 0.3, seed })); };
/** Arbre parasol : un tronc penché et des nuages de feuilles à plat. */
export function parasol(x: number, y: number, h: number, c: string = E.mousse, seed = 1, ink = 3): string {
  const r = main(seed + Math.round(x)), k = h / 100, l = (r() - 0.5) * 22, g = (cx: number, cy: number, w: number) => estampe(courbe([[cx - w, cy + 5], [cx - w * 0.72, cy - 7], [cx - w * 0.2, cy - 14], [cx + w * 0.4, cy - 12], [cx + w * 0.85, cy - 4], [cx + w, cy + 5], [cx + w * 0.3, cy + 9], [cx - w * 0.4, cy + 9]]), c, ink / k, 1);
  return poser(x, y, trait([[0, 2], [l * 0.3 - 3, -30], [l * 0.7, -58], [l, -84]], 11, E.brun, { a: 1, b: 0.4 }) + trait([[l * 0.5, -46], [l + 14, -60], [l + 24, -68]], 6, E.brun, { a: 0.8, b: 0.4 }) + g(l + 22, -66, 22) + g(l - 14, -78, 27) + g(l + 8, -92, 30), { s: k });
}
/** Conifère d'encre : des coups de pinceau qui tombent. */
export function sapin(x: number, y: number, h: number, c: string = E.pin): string {
  const k = h / 100, b = [0, 1, 2, 3, 4].map((i) => { const w = 9 + i * 6.5, t = -92 + i * 18; return `M0 ${t - 10}C${w * 0.35} ${t + 2} ${w * 0.8} ${t + 9} ${w} ${t + 15}C${w * 0.5} ${t + 13} ${w * 0.3} ${t + 11} 0 ${t + 13}C${-w * 0.3} ${t + 11} ${-w * 0.5} ${t + 13} ${-w} ${t + 15}C${-w * 0.8} ${t + 9} ${-w * 0.35} ${t + 2} 0 ${t - 10}Z`; }).join("");
  return poser(x, y, aplat("M-3 0V-20H3V0Z", E.brun) + aplat(b, c), { s: k });
}
export const bambou = (x: number, y: number, h: number, c: string = E.mousse, seed = 1): string => { const r = main(seed), l = (r() - 0.5) * 16, n = Math.max(3, Math.round(h / 26)); return Array.from({ length: n }, (_, i) => { const a = i / n, b = (i + 1) / n; return filet(`M${n1(x + l * a)} ${n1(y - h * a)}L${n1(x + l * b)} ${n1(y - h * b + 3)}`, 6, c) + filet(`M${n1(x + l * a - 4)} ${n1(y - h * a)}H${n1(x + l * a + 4)}`, 2, E.encre, 0.6) + (i > 1 ? trait([[x + l * b, y - h * b], [x + l * b + (i % 2 ? 14 : -14), y - h * b - 2], [x + l * b + (i % 2 ? 27 : -27), y - h * b + 9]], 7, c, { a: 0.3, b: 0.05 }) : ""); }).join(""); };
/** Case au toit de chaume pointu, posée sur (x, y). */
export const casePointue = (x: number, y: number, s: number, o: { mur?: string; toit?: string; feu?: boolean } = {}) => poser(x, y, estampe("M-24 0V-28H24V0Z", o.mur ?? E.lin, 3) + aplat("M-7 0V-19H7V0Z", o.feu ? E.kaki : E.brun) + filet("M-15-26V-3M15-26V-3", 2, E.brun) + estampe("M0-74C6-60 20-40 34-24C20-20-20-20-34-24C-20-40-6-60 0-74Z", o.toit ?? E.bois, 3) + filet("M-3-58C-8-46-14-36-20-27M4-56C8-46 14-36 19-27M0-50V-25", 1.6, E.encre, 0.55) + trait([[0, -72], [0, -84]], 4, E.encre, { a: 1, b: 0.3 }), { s });
/** Une des trois tours : étages de chaume et de bois sculpté, un fanion en haut. */
export function tour(x: number, y: number, s: number, etages = 3, o: { toit?: string; mur?: string; fanion?: string; feu?: boolean } = {}): string {
  let b = "", yy = 0;
  for (let i = 0; i < etages; i++) { const w = 34 - i * 6, h = 30 - i * 2; b += estampe(`M${-w} ${yy}V${yy - h}H${w}V${yy}Z`, o.mur ?? E.lin, 3) + [-0.6, 0, 0.6].map((k) => aplat(`M${n1(k * w - 4)} ${yy - 6}V${yy - h + 9}C${n1(k * w - 4)} ${yy - h + 3} ${n1(k * w + 4)} ${yy - h + 3} ${n1(k * w + 4)} ${yy - h + 9}V${yy - 6}Z`, o.feu ? E.kaki : E.brun)).join("") + filet(`M${-w + 2} ${yy - 3}H${w - 2}`, 2, E.brun); yy -= h; const r = w + 16; b += estampe(`M${-r} ${yy + 6}C${-r * 0.6} ${yy - 1} ${-w * 0.7} ${yy - 8} ${-w * 0.62} ${yy - 15}H${w * 0.62}C${w * 0.7} ${yy - 8} ${r * 0.6} ${yy - 1} ${r} ${yy + 6}C${r * 0.5} ${yy + 3} ${-r * 0.5} ${yy + 3} ${-r} ${yy + 6}Z`, o.toit ?? E.bois, 3); yy -= 13; }
  b += estampe(`M0 ${yy - 34}C3 ${yy - 22} 10 ${yy - 8} 20 ${yy + 1}C8 ${yy + 4}-8 ${yy + 4}-20 ${yy + 1}C-10 ${yy - 8}-3 ${yy - 22} 0 ${yy - 34}Z`, o.toit ?? E.bois, 3) + filet(`M0 ${yy - 32}V${yy - 58}`, 3) + estampe(`M1 ${yy - 57}C10 ${yy - 62} 18 ${yy - 50} 30 ${yy - 55}C27 ${yy - 47} 28 ${yy - 43} 30 ${yy - 39}C18 ${yy - 35} 10 ${yy - 47} 1 ${yy - 41}Z`, o.fanion ?? E.kaki, 2.5);
  return poser(x, y, b, { s });
}
/** Rouleau de l'épreuve : fermé, avec son lien. */
export const parchemin = (c: string = E.kaki, signe = "") => estampe("M8 12H64V34H8Z", E.papier, 3) + estampe("M4 8H11V38H4ZM61 8H68V38H61Z", E.bois, 3) + aplat("M30 12H42V34H30Z", c) + filet("M30 12V34M42 12V34", 2) + signe;
export const SOLEIL = rond(36, 23, 4.6) + "", LUNE = "M38.500 18.500A5 5 0 1 0 38.500 27.500A6.500 6.500 0 0 1 38.500 18.500Z";
/** Lanterne : allumée, elle dit une étoile gagnée. */
export const lanterne = (on: boolean) => svg(40, 52, (on ? aplat(rond(20, 28, 19, 19), E.kaki, 0.35) : "") + filet("M20 2V10", 2.5) + estampe("M10 13C5 20 5 36 10 43H30C35 36 35 20 30 13Z", on ? "#ffd277" : E.brume, 3) + filet("M9 21H31M7.500 28H32.500M9 35H31", 1.6, on ? E.braise : E.encre, 0.7) + estampe("M11 9H29V13H11ZM12 43H28V47H12Z", E.brun, 2));
