/**
 * L'émail cloisonné de L'Atelier d'Or : un fil d'or dessine des cases, et chaque case reçoit une couleur vive.
 * Pas d'ombre portée, pas de noir : la profondeur vient du fil (un bord sombre, l'or, un reflet) et d'un éclat blanc.
 * Rien n'est partagé avec les autres univers.
 */
export const C = {
  nuit: "#2a1436", fil: "#cf9117", eclat: "#ffeab0", bord: "#70420a", porcelaine: "#f6f3fc", lilas: "#ddd6f3", lilas2: "#bdb2e4",
  cobalt: "#1f4fd8", vermillon: "#e8452c", jade: "#12a17e", safran: "#f5b81f", prune: "#7a2e86", ciel: "#8fd0f0", rose: "#f6a5b7", terre: "#c9705a", corail: "#ff7a62", turquoise: "#17b3b8",
} as const;
/** Les quatre teintes des pièces, toujours dans cet ordre. */
export const TEINTE = [C.cobalt, C.vermillon, C.jade, C.safran] as const;
/** La même couleur, plus claire : l'émail pris dans la lumière. */
export const CLAIR: Record<string, string> = { [C.cobalt]: "#5f8ff7", [C.vermillon]: "#ff8764", [C.jade]: "#5fd0ad", [C.safran]: "#ffe082", [C.prune]: "#b56cc4", [C.ciel]: "#c8ecfb", [C.rose]: "#ffd5de", [C.terre]: "#e39a83", [C.lilas]: "#eee9fb", [C.lilas2]: "#d6cef1", [C.nuit]: "#4c2b60", [C.corail]: "#ffac97", [C.turquoise]: "#6fd9d6", [C.porcelaine]: "#ffffff" };
export const hex = (c: string) => parseInt(c.slice(1), 16);
const n2 = (x: number) => Math.round(x * 100) / 100;

/** Une case d'émail, sans fil. */
export const cell = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** Le fil d'or : un bord sombre, l'or, puis le reflet. */
export const wire = (d: string, w = 2.6) => { const s = `fill="none" stroke-linejoin="round" stroke-linecap="round"`; return `<path d="${d}" ${s} stroke="${C.bord}" stroke-width="${n2(w + 1.7)}"/><path d="${d}" ${s} stroke="${C.fil}" stroke-width="${w}"/><path d="${d}" ${s} stroke="${C.eclat}" stroke-width="${n2(w * 0.34)}" transform="translate(${n2(-w * 0.14)} ${n2(-w * 0.2)})"/>`; };
/** Une forme complète : l'émail, ce qui vit dedans, le fil autour. */
export const shape = (d: string, c: string, o: { w?: number; in?: string } = {}) => cell(d, c) + (o.in ?? "") + wire(d, o.w ?? 2.6);
export const line = (d: string, c: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** L'éclat : un trait de lumière sur l'émail. */
export const shine = (d: string, w = 2.4, o = 0.75) => line(d, "#ffffff", w, o);
export const ring = (x: number, y: number, r: number, ry = r) => `M${n2(x - r)} ${n2(y)}a${n2(r)} ${n2(ry)} 0 1 0 ${n2(r * 2)} 0a${n2(r)} ${n2(ry)} 0 1 0 ${n2(-r * 2)} 0Z`;
export const disc = (x: number, y: number, r: number, c: string, w = 2.4, inside = "") => shape(ring(x, y, r), c, { w, in: inside });
export const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${c}"/>`;
export const at = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${n2(x)} ${n2(y)})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;
export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${w} ${h}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");

/** Spirale de fil : la signature des orfèvres de l'atelier. */
export function spirale(x: number, y: number, r: number, tours = 2.2, sens = 1): string {
  const k = 26, pts = Array.from({ length: Math.round(tours * k) + 1 }, (_, i) => { const a = (i / k) * Math.PI * 2 * sens, q = r * (1 - (i / (tours * k)) * 0.86); return `${n2(x + Math.cos(a) * q)} ${n2(y + Math.sin(a) * q)}`; });
  return `M${pts.join("L")}`;
}
/** Une fleur de `n` pétales : chaque pétale est une case. */
export const petale = (x: number, y: number, r0: number, r1: number, a: number, wide: number) => { const p = (r: number, t: number) => `${n2(x + Math.cos(t) * r)} ${n2(y + Math.sin(t) * r)}`, m = r0 + (r1 - r0) * 0.62; return `M${p(r0, a - wide * 0.55)}C${p(m, a - wide * 1.02)} ${p(r1, a - wide * 0.72)} ${p(r1, a)}C${p(r1, a + wide * 0.72)} ${p(m, a + wide * 1.02)} ${p(r0, a + wide * 0.55)}A${n2(r0)} ${n2(r0)} 0 0 0 ${p(r0, a - wide * 0.55)}Z`; };

// ───────── les murs : une seule grande plaque d'émail, un motif par salle ─────────

export type Motif = "ecailles" | "vagues" | "rayons" | "nuages" | "feuilles" | "roues" | "flammes" | "losanges";
const seq = (n: number) => Array.from({ length: Math.max(0, Math.ceil(n)) }, (_, i) => i);
/** Un pan de mur. `a`, `b` : deux teintes proches ; le fil reste fin pour laisser vivre ce qui est devant. */
export function mur(w: number, h: number, m: Motif, a: string, b: string, o: { u?: number; x?: number; y?: number; fil?: number } = {}): string {
  const u = o.u ?? Math.max(38, Math.min(84, w / 9)), f = o.fil ?? 1.5, cells: [string, string][] = [], W = (d: string) => `<path d="${d}" fill="none" stroke="${C.fil}" stroke-width="${f}" opacity="0.62"/>`, tint = (i: number) => (i % 2 ? a : b);
  if (m === "ecailles") for (const r of seq(h / (u * 0.5) + 2).reverse()) for (const c of seq(w / u + 2)) { const x = c * u - (r % 2 ? u / 2 : 0), y = h - r * u * 0.5 + u * 0.1; cells.push([ring(x, y, u / 2), tint(r + c)]); cells.push([ring(x, y, u * 0.3), tint(r + c + 1)]); }
  if (m === "vagues") for (const r of seq(h / (u * 0.55) + 2)) { const y = r * u * 0.55 - u * 0.4, s = r % 2 ? u * 0.6 : 0; cells.push([`M${-u - s} ${n2(y)}${seq(w / (u * 1.2) + 3).map(() => `q${n2(u * 0.3)} ${n2(-u * 0.4)} ${n2(u * 0.6)} 0t${n2(u * 0.6)} 0`).join("")}V${h + 9}H${-u - s}Z`, tint(r)]); }
  if (m === "rayons") { const x = o.x ?? w / 2, y = o.y ?? h * 0.72, R = Math.hypot(w, h) * 1.1, n = 26; for (const i of seq(n)) { const t = (k: number) => `${n2(x + Math.cos((k / n) * Math.PI * 2) * R)} ${n2(y + Math.sin((k / n) * Math.PI * 2) * R)}`; cells.push([`M${n2(x)} ${n2(y)}L${t(i)}L${t(i + 1)}Z`, tint(i)]); } }
  if (m === "nuages") for (const r of seq(h / (u * 0.85) + 2)) { const y = r * u * 0.85 - u * 0.2, s = (r * u * 0.63) % (u * 1.9); cells.push([`M${n2(-u * 2 - s)} ${n2(y + u * 0.5)}${seq(w / (u * 1.9) + 3).map(() => `c0 ${n2(-u * 0.45)} ${n2(u * 0.55)} ${n2(-u * 0.5)} ${n2(u * 0.65)} ${n2(-u * 0.18)}c${n2(u * 0.1)} ${n2(-u * 0.55)} ${n2(u * 0.75)} ${n2(-u * 0.4)} ${n2(u * 0.7)} ${n2(u * 0.05)}c${n2(u * 0.35)} ${n2(-u * 0.1)} ${n2(u * 0.55)} ${n2(u * 0.05)} ${n2(u * 0.55)} ${n2(u * 0.13)}`).join("")}V${h + 9}H${n2(-u * 2 - s)}Z`, tint(r)]); }
  if (m === "feuilles") for (const r of seq(h / (u * 0.5) + 3)) for (const c of seq(w / u + 2)) { const x = c * u + (r % 2 ? u / 2 : 0), y = r * u * 0.5 - u * 0.25; cells.push([`M${n2(x)} ${n2(y - u * 0.5)}Q${n2(x + u * 0.5)} ${n2(y)} ${n2(x)} ${n2(y + u * 0.5)}Q${n2(x - u * 0.5)} ${n2(y)} ${n2(x)} ${n2(y - u * 0.5)}Z`, tint(r % 4 < 2 ? c : c + 1)]); }
  if (m === "roues") for (const r of seq(h / (u * 1.2) + 2)) for (const c of seq(w / (u * 1.2) + 2)) { const x = c * u * 1.2 + (r % 2 ? u * 0.6 : 0) - u * 0.2, y = r * u * 1.05; cells.push([ring(x, y, u * 0.52), tint(r + c)]); for (const k of seq(6)) cells.push([petale(x, y, u * 0.1, u * 0.44, (k / 6) * Math.PI * 2 + r, 0.5), tint(r + c + 1)]); }
  if (m === "flammes") for (const r of seq(h / (u * 0.8) + 2).reverse()) for (const c of seq(w / (u * 0.7) + 2)) { const x = c * u * 0.7 - (r % 2 ? u * 0.35 : 0), y = h - r * u * 0.72 + u * 0.5; cells.push([`M${n2(x)} ${n2(y - u)}C${n2(x + u * 0.1)} ${n2(y - u * 0.6)} ${n2(x + u * 0.46)} ${n2(y - u * 0.5)} ${n2(x + u * 0.36)} ${n2(y)}H${n2(x - u * 0.36)}C${n2(x - u * 0.46)} ${n2(y - u * 0.45)} ${n2(x - u * 0.06)} ${n2(y - u * 0.6)} ${n2(x)} ${n2(y - u)}Z`, tint(r + c)]); }
  if (m === "losanges") for (const r of seq(h / (u * 0.5) + 3)) for (const c of seq(w / u + 2)) { const x = c * u + (r % 2 ? u / 2 : 0), y = r * u * 0.5 - u * 0.25; cells.push([`M${n2(x)} ${n2(y - u * 0.5)}L${n2(x + u * 0.5)} ${n2(y)}L${n2(x)} ${n2(y + u * 0.5)}L${n2(x - u * 0.5)} ${n2(y)}Z`, tint(r % 2 ? c : c + r / 2)]); }
  return cell(`M0 0H${w}V${h}H0Z`, a) + cells.map(([d, c]) => cell(d, c) + W(d)).join("");
}
