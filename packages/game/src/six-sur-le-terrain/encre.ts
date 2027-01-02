/**
 * L'atelier de Six sur le Terrain : une affiche tirée en trois encres. Cyan, magenta et jaune se posent l'une sur
 * l'autre et se mélangent ; des points de trame font les ombres ; un léger décalage entre les passages laisse voir
 * le papier. Aucun contour, aucun dégradé, aucun flou. Rien n'est partagé avec les autres univers.
 */
export const E = {
  cyan: "#00a7d8", magenta: "#ec1e79", jaune: "#ffd400", encre: "#1c1a4a", papier: "#f6f8fb", voile: "#dfe7f0",
  /** Les mélanges : cyan et magenta, cyan et jaune, magenta et jaune. */
  violet: "#2f2a8f", vert: "#0d8f52", rouge: "#f2402b", mer: "#0079ad", prune: "#b00f58", ciel: "#9fdcf0", rose: "#f9a9ca", citron: "#fff0a3", gris: "#6a7391",
} as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);
const f = (n: number) => String(Math.round(n * 10) / 10);

/** Une trame : des points de rayon `r`, tous les `g` pixels, à l'angle de son encre. S'emploie comme un remplissage. */
export const trame = (c: string, g = 7, r = 2.2, ang = 15) => `url(#t_${Math.round(ang)}_${Math.round(g * 10)}_${Math.round(r * 10)}_${c.slice(1)})`;
const TRAME = /url\(#(t_(\d+)_(\d+)_(\d+)_([0-9a-f]{6}))\)/g;
/** Une image SVG autonome. Les trames du corps y sont définies une fois. */
export function svg(w: number, h: number, body: string, o: { x?: number; y?: number } = {}): string {
  const defs = new Map<string, string>();
  for (const m of body.matchAll(TRAME)) { const g = Number(m[3]) / 10, r = Number(m[4]) / 10; defs.set(m[1]!, `<pattern id="${m[1]}" patternUnits="userSpaceOnUse" width="${g}" height="${g}" patternTransform="rotate(${m[2]})"><circle cx="${f(g / 2)}" cy="${f(g / 2)}" r="${r}" fill="#${m[5]}"/></pattern>`); }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(w)}" height="${f(h)}" viewBox="${f(o.x ?? 0)} ${f(o.y ?? 0)} ${f(w)} ${f(h)}">${defs.size ? `<defs>${[...defs.values()].join("")}</defs>` : ""}${body}</svg>`;
}
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
export const dims = (s: string) => { const m = /width="([\d.]+)" height="([\d.]+)"/.exec(s)!; return { w: Number(m[1]), h: Number(m[2]) }; };

export const p = (d: string, fill: string, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const trait = (d: string, w: number, c: string = E.encre, cap: "butt" | "round" | "square" = "round") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
export const rond = (x: number, y: number, r: number, fill: string) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"/>`;
export const pave = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"/>`;
export const poly = (l: readonly (readonly [number, number])[], fill: string) => `<path d="M${l.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z" fill="${fill}"/>`;
export const pose = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${f(x)} ${f(y)})${o.r ? ` rotate(${f(o.r)})` : ""}${o.s || o.sx ? ` scale(${Math.round((o.sx ?? 1) * (o.s ?? 1) * 1000) / 1000} ${o.s ?? 1})` : ""}">${body}</g>`;
/** Un passage d'encre posé par-dessus les autres : il les assombrit au lieu de les couvrir. */
export const passe = (body: string, dx = 0, dy = 0) => `<g style="mix-blend-mode:multiply"${dx || dy ? ` transform="translate(${f(dx)} ${f(dy)})"` : ""}>${body}</g>`;
/** Une forme et son ombre tramée, décalée comme un second passage. */
export const tire = (d: string, fill: string, ombre: string, c: string = E.encre, g = 6, r = 1.8) => p(d, fill) + p(ombre, trame(c, g, r));
/** Des rayons, comme derrière un héros d'affiche. */
export const rayons = (cx: number, cy: number, R: number, n: number, c: string, part = 0.5, a0 = 0) => `<path d="${Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2, b = a + (Math.PI * 2 * part) / n; return `M${f(cx)} ${f(cy)}L${f(cx + Math.cos(a) * R)} ${f(cy + Math.sin(a) * R)}L${f(cx + Math.cos(b) * R)} ${f(cy + Math.sin(b) * R)}Z`; }).join("")}" fill="${c}"/>`;
/** Une trame qui s'éteint : les points rapetissent du bord `de` au bord opposé. */
export function fondu(x: number, y: number, w: number, h: number, c: string, o: { g?: number; vers?: "haut" | "bas" | "droite" | "gauche"; max?: number } = {}): string {
  const g = o.g ?? 11, max = o.max ?? 0.62, vers = o.vers ?? "haut"; let d = "";
  for (let j = 0, yy = y + g / 2; yy < y + h + g / 2; j++, yy += g * 0.87) for (let xx = x + (j % 2 ? g : g / 2); xx < x + w; xx += g) {
    const t = vers === "haut" ? (yy - y) / h : vers === "bas" ? 1 - (yy - y) / h : vers === "gauche" ? (xx - x) / w : 1 - (xx - x) / w, r = g * max * Math.max(0, Math.min(1, t)); if (r > 0.5) d += `M${f(xx - r)} ${f(yy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
  }
  return `<path d="${d}" fill="${c}"/>`;
}

// ───────── les lettres de bois ─────────
/** Chaque signe sur une grille de douze de haut, sans une seule courbe : des coins coupés, comme un numéro de maillot. */
const SIGNES: Record<string, readonly [number, string]> = {
  A: [8, "M0 12V3L3 0H5L8 3V12M0 7.500H8"], B: [8, "M0 0V12H5.500L8 9.700V8L6 6L7.500 4V2L5.500 0ZM0 6H6"], C: [8, "M8 3V2.500L5.500 0H2.500L0 2.500V9.500L2.500 12H5.500L8 9.500V9"], D: [8, "M0 0V12H5L8 9V3L5 0Z"], E: [7, "M7 0H0V12H7M0 6H5.800"], F: [7, "M7 0H0V12M0 6H5.800"],
  G: [8, "M8 3V2.500L5.500 0H2.500L0 2.500V9.500L2.500 12H5.500L8 9.500V6.500H4.500"], H: [8, "M0 0V12M8 0V12M0 6H8"], I: [0, "M0 0V12"], J: [6.500, "M6.500 0V9.500L4.300 12H2.300L0 9.700V8.700"], K: [8, "M0 0V12M7.500 0L0 7M2.800 4.600L8 12"], L: [6.800, "M0 0V12H6.800"], M: [10, "M0 12V0L5 6.500L10 0V12"], N: [8, "M0 12V0L8 12V0"],
  O: [8, "M2.500 0H5.500L8 2.500V9.500L5.500 12H2.500L0 9.500V2.500Z"], P: [8, "M0 12V0H5.500L8 2.500V4.800L5.500 7.300H0"], Q: [8, "M2.500 0H5.500L8 2.500V9.500L5.500 12H2.500L0 9.500V2.500ZM5 8.500L8.800 12.800"], R: [8, "M0 12V0H5.500L8 2.500V4.800L5.500 7.300H0M4 7.300L8 12"], S: [8, "M7.700 2.400L5.400 0H2.400L0 2.200V3.800L2.200 6H5.700L8 8.200V9.800L5.700 12H2.400L0 9.700"],
  T: [8, "M0 0H8M4 0V12"], U: [8, "M0 0V9.500L2.500 12H5.500L8 9.500V0"], V: [8, "M0 0L4 12L8 0"], W: [12, "M0 0L3 12L6 3L9 12L12 0"], X: [8, "M0 0L8 12M8 0L0 12"], Y: [8, "M0 0L4 6L8 0M4 6V12"], Z: [8, "M0 0H8L0 12H8"],
  0: [7.500, "M2.400 0H5.100L7.500 2.400V9.600L5.100 12H2.400L0 9.600V2.400Z"], 1: [3, "M0 2.600L3 0V12"], 2: [7.500, "M0 2.500L2.400 0H5.100L7.500 2.400V4.600L0 12H7.500"], 3: [7.500, "M0 0H7.200L3.900 4.800H5.200L7.500 7V9.700L5.200 12H2.300L0 9.800"], 4: [8.300, "M6.200 12V0L0 8.600H8.300"], 5: [7.500, "M7 0H.6V5H5.100L7.500 7.300V9.700L5.100 12H2.300L0 9.800"],
  6: [7.500, "M6.500 0H4L0 5V9.600L2.400 12H5.100L7.500 9.600V7.500L5.100 5.200H.3"], 7: [7.500, "M0 0H7.500L3 12"], 8: [7.500, "M2.200 0H5.300L7.200 1.800V4L5.300 5.800H2.200L.3 4V1.800ZM2.200 5.800H5.300L7.500 8V9.800L5.300 12H2.200L0 9.800V8Z"], 9: [7.500, "M1 12H3.500L7.500 7V2.400L5.100 0H2.400L0 2.400V4.500L2.400 6.800H7.200"],
  "!": [0, "M0 0V7.500M0 11.800V12"], "?": [7, "M0 2.400L2.300 0H4.700L7 2.300V4.300L3.500 7.400V8M3.500 11.800V12"], ":": [0, "M0 4V4.200M0 11V11.200"], ".": [0, "M0 11.800V12"], ",": [1, "M1 11.500L0 14"], "=": [6, "M0 4.200H6M0 8.800H6"], "-": [4.500, "M0 6.500H4.500"], "−": [6, "M0 6.500H6"], "+": [7, "M3.500 3V10M0 6.500H7"], "×": [6, "M0 3.500L6 9.500M6 3.500L0 9.500"], "’": [0, "M.5 0L0 2.500"], "'": [0, "M.5 0L0 2.500"], "/": [5, "M5 0L0 12"], "%": [9, "M8 0L1 12M0 .5H2.500V3.500H0ZM6.500 8.500H9V11.500H6.500Z"],
};
const ACCENTS: Record<string, readonly [string, string]> = { É: ["E", "M2.800 -3L5.200 -5"], È: ["E", "M2 -5L4.400 -3"], Ê: ["E", "M1.300 -3L3.500 -5L5.700 -3"], À: ["A", "M2.800 -5L5.200 -3"], Â: ["A", "M1.800 -3L4 -5L6.200 -3"], Ô: ["O", "M1.800 -3L4 -5L6.200 -3"], Î: ["I", "M-2.200 -3L0 -5L2.200 -3"], Û: ["U", "M1.800 -3L4 -5L6.200 -3"], Ç: ["C", "M4.500 13V15.500"] };
export type Lettrage = { c?: string; /** Le passage décalé, sous les lettres. */ sous?: string | null; corps?: number; penche?: number };
/** Un mot en lettres de bois, penché, tiré en deux passages. `h` : hauteur des capitales. */
export function lettres(t: string, h: number, o: Lettrage = {}): string {
  const { c = E.encre, sous = E.jaune, corps = 3.5, penche = 9 } = o, d = sous ? 1.5 : 0; let x = corps / 2, haut = 0, bas = 0; const at: string[] = [];
  for (const ch of t.toUpperCase()) {
    if (/\s/.test(ch)) { x += 5; continue; }
    const a = ACCENTS[ch], g = SIGNES[a?.[0] ?? ch] ?? SIGNES["?"]!; if (a) { if (ch === "Ç") bas = 4; else haut = 5.5; }
    at.push(`<path transform="translate(${f(x)} 0)" d="${g[1]}${a?.[1] ?? ""}"/>`); x += g[0] + corps + 1.5;
  }
  const H = 12 + corps + haut + bas + d, biais = Math.tan((penche * Math.PI) / 180) * H, w = x - corps / 2 - 1.5 + biais + d, k = h / (12 + corps), ligne = (col: string, dx: number) => `<g fill="none" stroke="${col}" stroke-width="${corps}" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="2.6" transform="translate(${dx} ${dx})">${at.join("")}</g>`;
  return svg(w * k, H * k, `<g transform="scale(${Math.round(k * 1e4) / 1e4}) translate(${f(biais)} ${f(corps / 2 + haut)}) skewX(${-penche})">${sous ? ligne(sous, d) : ""}${ligne(c, 0)}</g>`);
}
