/**
 * La gravure du Lycée Sang-Froid : papier de sûreté, guilloches et tailles, comme un diplôme ancien.
 * Tout le décor de l'univers, scènes et pages, est tracé avec ces fonctions. Aucune image à télécharger.
 */
export const G = {
  papier: "#dfe9e0", papier2: "#cbdccf", ombre: "#a9c2b2", encre: "#0d2b28", vert: "#1d5a4c", mousse: "#7da793",
  prune: "#8a1c45", lie: "#5c1130", rose: "#d98aa5", laiton: "#b98a26", or: "#dcb653", nuit: "#0a1f1c", nuit2: "#123832", craie: "#eef5ee",
} as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);
const n = (x: number) => Math.round(x * 100) / 100;

export const plein = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` fill-opacity="${o}"` : ""}/>`;
export const trait = (d: string, c: string, w = 1, o: { cap?: "round" | "butt"; o?: number; dash?: string } = {}) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${o.cap ?? "round"}" stroke-linejoin="round"${o.o ? ` stroke-opacity="${o.o}"` : ""}${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
export const rond = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"${o < 1 ? ` fill-opacity="${o}"` : ""}/>`;
export const cercle = (x: number, y: number, r: number, c: string, w = 1, o = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="${c}" stroke-width="${w}"${o < 1 ? ` stroke-opacity="${o}"` : ""}/>`;
export const boite = (x: number, y: number, w: number, h: number, c: string, o: { r?: number; o?: number; s?: string; sw?: number } = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${o.r ?? 0}" fill="${c}"${o.o !== undefined ? ` fill-opacity="${o.o}"` : ""}${o.s ? ` stroke="${o.s}" stroke-width="${o.sw ?? 1}"` : ""}/>`;
export const pose = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number; o?: number } = {}) => `<g transform="translate(${n(x)} ${n(y)})${o.r ? ` rotate(${n(o.r)})` : ""}${o.s || o.sx ? ` scale(${n((o.sx ?? 1) * (o.s ?? 1))} ${n(o.s ?? 1)})` : ""}"${o.o !== undefined ? ` opacity="${o.o}"` : ""}>${body}</g>`;
export const svg = (w: number, h: number, body: string, o: { x?: number; y?: number; vw?: number; vh?: number } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="${o.x ?? 0} ${o.y ?? 0} ${n(o.vw ?? w)} ${n(o.vh ?? h)}">${body}</svg>`;
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;

/** Des tailles : lignes parallèles, l'ombre de tout ce qui est gravé. `id` unique dans le dessin. */
export const tailles = (id: string, c: string, o: { a?: number; pas?: number; w?: number; o?: number } = {}) => `<pattern id="${id}" width="${o.pas ?? 3}" height="${o.pas ?? 3}" patternUnits="userSpaceOnUse" patternTransform="rotate(${o.a ?? 45})"><path d="M0 0H${o.pas ?? 3}" stroke="${c}" stroke-width="${o.w ?? 1}"${o.o ? ` stroke-opacity="${o.o}"` : ""}/></pattern>`;
export const ombre = (d: string, id: string) => `<path d="${d}" fill="url(#${id})"/>`;

/** Guilloche : une ligne qui tourne en ondulant, répétée en décalé. C'est le sceau de tout l'univers. */
export function rosace(cx: number, cy: number, r: number, c: string, o: { p?: number; k?: number; a?: number; w?: number; o?: number; q?: number } = {}): string {
  const petals = o.p ?? 12, turns = o.k ?? 6, amp = o.a ?? 0.22, second = o.q ?? 0, steps = petals * 14, out: string[] = [];
  for (let k = 0; k < turns; k++) {
    let d = ""; const ph = (k / turns) * Math.PI * 2;
    for (let i = 0; i <= steps; i++) { const t = (i / steps) * Math.PI * 2, rr = r * (1 - amp + amp * Math.cos(petals * t + ph) + second * Math.cos(petals * 3 * t - ph)); d += `${i ? "L" : "M"}${n(cx + Math.cos(t) * rr)} ${n(cy + Math.sin(t) * rr)}`; }
    out.push(d + "Z");
  }
  return `<path d="${out.join("")}" fill="none" stroke="${c}" stroke-width="${o.w ?? 0.7}"${o.o ? ` stroke-opacity="${o.o}"` : ""}/>`;
}
/** Bande guillochée : des ondes qui se croisent entre deux filets. */
export function frise(x: number, y: number, w: number, h: number, c: string, o: { f?: number; k?: number; w?: number; o?: number } = {}): string {
  const k = o.k ?? 5, period = o.f ?? h * 2.2, steps = Math.max(12, Math.round((w / period) * 16)), out: string[] = [];
  for (let j = 0; j < k; j++) { let d = ""; for (let i = 0; i <= steps; i++) { const u = (i / steps) * w; d += `${i ? "L" : "M"}${n(x + u)} ${n(y + h / 2 + Math.sin((u / period) * Math.PI * 2 + (j / k) * Math.PI) * h * 0.42 * Math.cos((j / k) * Math.PI))}`; } out.push(d); }
  return `<path d="${out.join("")}" fill="none" stroke="${c}" stroke-width="${o.w ?? 0.6}"${o.o ? ` stroke-opacity="${o.o}"` : ""}/>`;
}
/** Fond de papier de sûreté : ondes très pâles, sur toute la surface. */
export function filigrane(w: number, h: number, c: string, o = 0.5, gap = 11): string {
  const out: string[] = [];
  for (let y = -gap; y < h + gap; y += gap) { let d = `M-10 ${n(y)}`; for (let x = -10; x < w + 20; x += 24) d += `q6 ${-gap * 0.62} 12 0t12 0`; out.push(d); }
  return `<path d="${out.join("")}" fill="none" stroke="${c}" stroke-width=".7" stroke-opacity="${o}"/>`;
}
/** Cadre de diplôme : double filet, frises, rosaces aux coins. */
export function cadre(x: number, y: number, w: number, h: number, c: string, o: { e?: number; coin?: number } = {}): string {
  const e = o.e ?? 9, k = o.coin ?? e * 1.35;
  const v = (px: number) => `<g transform="translate(${n(px)} ${n(y + h - k)}) rotate(-90)">${frise(0, 0, h - k * 2, e, c)}</g>`;
  return trait(`M${x} ${y}H${n(x + w)}V${n(y + h)}H${x}Z`, c, 1.1, { cap: "butt" }) + trait(`M${n(x + e)} ${n(y + e)}H${n(x + w - e)}V${n(y + h - e)}H${n(x + e)}Z`, c, 0.7, { cap: "butt" })
    + frise(x + k, y, w - k * 2, e, c) + frise(x + k, y + h - e, w - k * 2, e, c) + v(x) + v(x + w - e)
    + [[x + e / 2, y + e / 2], [x + w - e / 2, y + e / 2], [x + e / 2, y + h - e / 2], [x + w - e / 2, y + h - e / 2]].map(([a, b]) => rosace(a!, b!, k * 0.72, c, { p: 8, k: 4, a: 0.3, w: 0.6 })).join("");
}
/** Une colonne cannelée. */
export const colonne = (x: number, y: number, w: number, h: number, c: string, t: string) => {
  const cap = w * 0.32, f = 5;
  return boite(x, y + cap, w, h - cap * 2, c) + Array.from({ length: f }, (_, i) => trait(`M${n(x + ((i + 0.5) * w) / f)} ${n(y + cap + 2)}V${n(y + h - cap - 2)}`, t, i > 2 ? 1.5 : 0.8, { cap: "butt" })).join("")
    + boite(x - w * 0.18, y, w * 1.36, cap * 0.55, c, { s: t, sw: 0.8 }) + boite(x - w * 0.08, y + cap * 0.55, w * 1.16, cap * 0.45, c, { s: t, sw: 0.8 }) + boite(x - w * 0.08, y + h - cap, w * 1.16, cap * 0.45, c, { s: t, sw: 0.8 }) + boite(x - w * 0.18, y + h - cap * 0.55, w * 1.36, cap * 0.55, c, { s: t, sw: 0.8 });
};
/** Rayons gravés autour d'un point : la lumière, dans une gravure, est faite de lignes. */
export function rayons(cx: number, cy: number, r0: number, r1: number, c: string, o: { n?: number; w?: number; o?: number; de?: number; a?: number } = {}): string {
  const k = o.n ?? 60, from = o.de ?? 0, to = o.a ?? Math.PI * 2; let d = "";
  for (let i = 0; i < k; i++) { const t = from + ((i + 0.5) / k) * (to - from), q = i % 2 ? 0.86 : 1; d += `M${n(cx + Math.cos(t) * r0)} ${n(cy + Math.sin(t) * r0)}L${n(cx + Math.cos(t) * r1 * q)} ${n(cy + Math.sin(t) * r1 * q)}`; }
  return trait(d, c, o.w ?? 0.8, { cap: "butt", ...(o.o ? { o: o.o } : {}) });
}
export const etoile = (cx: number, cy: number, r: number, k = 5, q = 0.42) => `M${Array.from({ length: k * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / k, rr = i % 2 ? r * q : r; return `${n(cx + Math.cos(a) * rr)} ${n(cy + Math.sin(a) * rr)}`; }).join("L")}Z`;

/** Le sceau du lycée : une flamme droite que rien ne fait trembler, entre deux branches de givre. */
export const flamme = (c: string, c2: string) => plein("M0-27C8-15 13-8 13 3A13 13 0 0 1-13 3C-13-8-8-15 0-27Z", c) + plein("M0-9C4-3 6.500 0 6.500 5A6.500 6.500 0 0 1-6.500 5C-6.500 0-4-3 0-9Z", c2) + [-1, 1].map((k) => trait(`M0 27C${k * 14} 25 ${k * 23} 14 ${k * 23}-2M${k * 11} 23l${k * 1}-7M${k * 11} 23l${k * 7} 2M${k * 18} 15l${k * -2}-7M${k * 18} 15l${k * 7} 0M${k * 22} 5l${k * -4}-6M${k * 22} 5l${k * 6}-3`, c, 1.9)).join("");
export const sceau = (c: string, f: string, c2: string = f) => rond(50, 50, 46, f) + rosace(50, 50, 47, c, { p: 16, k: 5, a: 0.13, w: 0.8 }) + cercle(50, 50, 35, c, 1.4) + cercle(50, 50, 32, c, 0.6) + pose(50, 49, flamme(c, c2), { s: 0.82 });
