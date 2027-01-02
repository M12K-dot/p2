/**
 * Le dessin de L'Académie des Sceaux : un crépuscule de saison des pluies, traversé de traits de
 * lumière. Des masses douces en dégradé, de la brume, et par-dessus des lignes fines qui brillent.
 * Les fléaux sont faits de courbes de niveau, comme une empreinte de pouce. Rien n'est découpé,
 * rien n'est droit : tout passe par des courbes.
 */
export const TEINTE = {
  abysse: "#061a1d", nuit: "#0b2a2c", sarcelle: "#17504e", lagune: "#2c7a72", brume: "#8fc0b2", aube: "#f6c9a0", corail: "#ee8f6a", porcelaine: "#f3f7ea", citron: "#e6ff7a",
  orchidee: "#d6468f", lie: "#4a1240", ombre: "#200a24", encre: "#0a2225",
} as const;
/** Une couleur par sceau : onde, braise, racine, roc, souffle. */
export const LUMIERE = ["#59d2e0", "#ff8a4a", "#8fd35a", "#e0b47c", "#c9b8ff"] as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);

const n1 = (x: number) => Math.round(x * 10) / 10;
export const fill = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const trait = (d: string, c: string, w = 2, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** Un trait de lumière : un halo large, un halo serré, un cœur presque blanc. Sans filtre, donc léger. */
export const lueur = (d: string, c: string, w = 3, o = 1) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ""}><path d="${d}" stroke="${c}" stroke-width="${n1(w * 4)}" opacity=".13"/><path d="${d}" stroke="${c}" stroke-width="${n1(w * 2.1)}" opacity=".34"/><path d="${d}" stroke="${c}" stroke-width="${w}"/><path d="${d}" stroke="#fffef2" stroke-width="${n1(w * 0.38)}" opacity=".85"/></g>`;
export const rond = (cx: number, cy: number, r: number, ry = r) => `M${n1(cx - r)} ${n1(cy)}A${n1(r)} ${n1(ry)} 0 1 1 ${n1(cx + r)} ${n1(cy)}A${n1(r)} ${n1(ry)} 0 1 1 ${n1(cx - r)} ${n1(cy)}Z`;
export const pose = (x: number, y: number, body: string, o: { s?: number; sx?: number; r?: number; o?: number } = {}) => `<g transform="translate(${n1(x)} ${n1(y)})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}"${o.o !== undefined ? ` opacity="${o.o}"` : ""}>${body}</g>`;
export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${w} ${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;

/** Dégradé, nommé par ses couleurs : deux dessins de la même page peuvent partager le même. */
export function fondu(stops: readonly (readonly [number, string, number?])[], o: { r?: boolean; x2?: number; y2?: number; cx?: number; cy?: number; /** Rayon du dégradé rond, en %. */ rr?: number } = {}): { def: string; url: string } {
  const id = `d${stops.map(([at, c, a]) => `${Math.round(at * 100)}${c.slice(1)}${a === undefined ? "" : Math.round(a * 100)}`).join("")}${o.r ? `r${o.cx ?? 50}x${o.cy ?? 50}x${o.rr ?? 62}` : `l${o.x2 ?? 0}x${o.y2 ?? 1}`}`.replace(/[^a-z0-9]/gi, "_");
  const s = stops.map(([at, c, a]) => `<stop offset="${at}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
  return { url: `url(#${id})`, def: o.r ? `<radialGradient id="${id}" cx="${o.cx ?? 50}%" cy="${o.cy ?? 50}%" r="${o.rr ?? 62}%">${s}</radialGradient>` : `<linearGradient id="${id}" x1="0" y1="0" x2="${o.x2 ?? 0}" y2="${o.y2 ?? 1}">${s}</linearGradient>` };
}
/** Suite toujours pareille pour une graine. */
export function hasard(seed: number) { let a = (seed + 1) * 2654435761; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export type Pt = readonly [number, number];
/** Courbe douce qui passe par tous les points. */
export function courbe(pts: readonly Pt[], closed = true, k = 0.17): string {
  const n = pts.length, at = (i: number): Pt => (closed ? pts[(i + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  let d = `M${n1(pts[0]![0])} ${n1(pts[0]![1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; d += `C${n1(b[0] + (c[0] - a[0]) * k)} ${n1(b[1] + (c[1] - a[1]) * k)} ${n1(c[0] - (e[0] - b[0]) * k)} ${n1(c[1] - (e[1] - b[1]) * k)} ${n1(c[0])} ${n1(c[1])}`; }
  return closed ? `${d}Z` : d;
}
/** Rétrécit une forme vers un point : c'est ainsi que naissent les courbes de niveau. */
export const vers = (pts: readonly Pt[], cx: number, cy: number, s: number): Pt[] => pts.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * s]);
export const niveaux = (pts: readonly Pt[], cx: number, cy: number, c: string, o: { from?: number; to?: number; n?: number; w?: number; a?: number; k?: number } = {}) => {
  const n = o.n ?? 5, from = o.from ?? 0.9, to = o.to ?? 0.3;
  return Array.from({ length: n }, (_, i) => trait(courbe(vers(pts, cx, cy, from + ((to - from) * i) / Math.max(1, n - 1)), true, o.k), c, o.w ?? 1.4, (o.a ?? 0.75) * (1 - i / (n + 2)))).join("");
};
/** Nappe de brume : une bande aux bords fondus, à empiler. */
export function nappe(w: number, h: number, c: string, seed = 1, a = 0.7): string {
  const r = hasard(seed), g = fondu([[0, c, a], [1, c, 0]]), n = 7, top: Pt[] = Array.from({ length: n }, (_, i) => [(-0.08 + (i / (n - 1)) * 1.16) * w, h * (0.12 + r() * 0.3)]);
  return `<defs>${g.def}</defs>` + fill(`${courbe(top, false)}L${w * 1.1} ${h}L${-w * 0.1} ${h}Z`, g.url);
}
