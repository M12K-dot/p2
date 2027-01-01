/**
 * La gravure du Grand Comptoir. Tout y est imprimé comme un billet de banque : des aplats d'encre, des
 * tailles parallèles pour l'ombre, des rosaces calculées, des lettres creusées d'un filet clair, sur du papier
 * saumon de journal de bourse. Aucun dégradé, aucun flou. Rien n'est partagé avec les autres univers.
 */
export const E = {
  encre: "#22134f", nuit: "#150a36", violet: "#4a2f94", mauve: "#9a86d6", lilas: "#d3c6f2",
  saumon: "#f7bfa0", clair: "#fde3d2", peche: "#f3a583", brique: "#c9553a",
  vermillon: "#e0331c", vert: "#00755c", menthe: "#8fd6b8", or: "#f2b327", cuivre: "#b8612a",
} as const;
export const hex = (c: string) => parseInt(c.slice(1), 16);
const f = (n: number) => String(Math.round(n * 10) / 10);

/** Des tailles parallèles : angle, écart, épaisseur, encre. À employer comme remplissage ou comme trait. */
export const tailles = (ang: number, gap: number, w: number, c: string) => `url(#h_${ang < 0 ? `m${-ang}` : ang}_${Math.round(gap * 10)}_${Math.round(w * 10)}_${c.slice(1)})`;
const TAILLE = /url\(#(h_(m?)(\d+)_(\d+)_(\d+)_([0-9a-f]{6}))\)/g;
/** Une image SVG autonome. Les tailles employées dans le corps y sont définies une fois. */
export function svg(w: number, h: number, body: string, o: { x?: number; y?: number } = {}): string {
  const defs = new Map<string, string>();
  for (const m of body.matchAll(TAILLE)) defs.set(m[1]!, `<pattern id="${m[1]}" patternUnits="userSpaceOnUse" width="${Number(m[4]) / 10}" height="${Number(m[4]) / 10}" patternTransform="rotate(${m[2] ? "-" : ""}${m[3]})"><rect width="${Number(m[4]) / 10}" height="${Number(m[5]) / 10}" fill="#${m[6]}"/></pattern>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(w)}" height="${f(h)}" viewBox="${f(o.x ?? 0)} ${f(o.y ?? 0)} ${f(w)} ${f(h)}">${defs.size ? `<defs>${[...defs.values()].join("")}</defs>` : ""}${body}</svg>`;
}
export const uri = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
export const inner = (s: string) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
export const dims = (s: string) => { const m = /width="([\d.]+)" height="([\d.]+)"/.exec(s)!; return { w: Number(m[1]), h: Number(m[2]) }; };

export const p = (d: string, fill: string = E.encre, o = 1) => `<path d="${d}" fill="${fill}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const trait = (d: string, w = 1.6, c: string = E.encre, cap: "butt" | "round" | "square" = "round") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
export const rond = (x: number, y: number, r: number, fill: string) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"/>`;
export const cadre = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"/>`;
export const pose = (x: number, y: number, body: string, o: { r?: number; s?: number; sx?: number } = {}) => `<g transform="translate(${f(x)} ${f(y)})${o.r ? ` rotate(${o.r})` : ""}${o.s || o.sx ? ` scale(${(o.sx ?? 1) * (o.s ?? 1)} ${o.s ?? 1})` : ""}">${body}</g>`;
/** Une forme et son ombre taillée : l'aplat, puis les tailles sur la partie à l'ombre. */
export const grave = (d: string, fill: string, ombre: string, o: { ang?: number; gap?: number; w?: number; c?: string } = {}) => p(d, fill) + p(ombre, tailles(o.ang ?? 45, o.gap ?? 3, o.w ?? 1.1, o.c ?? E.encre));

/** Rosace de guilloche : des cercles ondulés, chacun décalé du précédent, comme au tour à guillocher. */
export function rosace(cx: number, cy: number, r: number, o: { n?: number; petales?: number; creux?: number; tours?: number; c?: string; w?: number; trou?: number; /** Points par pétale : moins, c'est plus léger. */ fin?: number } = {}): string {
  const { n = 9, petales = 12, creux = 0.13, tours = 0.9, c = E.encre, w = 0.8, trou = 0.32, fin = 10 } = o, pts = Math.max(fin < 10 ? 0 : 90, petales * fin); let d = "";
  for (let k = 0; k < n; k++) {
    const R = r * (trou + ((1 - trou) * (k + 1)) / n), ph = (k / n) * tours * Math.PI * 2;
    for (let i = 0; i <= pts; i++) { const a = (i / pts) * Math.PI * 2, q = R * (1 - creux + creux * Math.sin(petales * a + ph)); d += `${i ? "L" : "M"}${f(cx + Math.cos(a) * q)} ${f(cy + Math.sin(a) * q)}`; }
    d += "Z";
  }
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
}
/** La même frise en quelques octets, pour les images nombreuses d'une page. */
export const ondes = (x: number, y: number, w: number, h: number, pas: number, c: string, e = 0.8) => `<path d="${[1, -1, 0.5, -0.5].map((k) => `M${f(x)} ${f(y + h / 2)}q${f(pas / 4)} ${f(k * h)} ${f(pas / 2)} 0${`t${f(pas / 2)} 0`.repeat(Math.max(1, Math.floor((w / pas) * 2) - 1))}`).join("")}" fill="none" stroke="${c}" stroke-width="${e}"/>`;
/** Frise de guilloche : des ondes entrelacées, dans une bande de `w` sur `h`. */
export function frise(x: number, y: number, w: number, h: number, o: { n?: number; pas?: number; c?: string; e?: number } = {}): string {
  const { n = 5, pas = 26, c = E.encre, e = 0.8 } = o, step = pas / 8; let d = "";
  for (let k = 0; k < n; k++) for (const s of [1, -1]) for (let i = 0, t = 0; t <= w + 0.01; i++, t = Math.min(w, i * step)) { const v = Math.sin((t / pas) * Math.PI * 2 + (k / n) * Math.PI) * s * (0.55 + 0.45 * Math.cos((t / pas) * Math.PI)); d += `${i ? "L" : "M"}${f(x + t)} ${f(y + h / 2 + (v * h) / 2)}`; if (t >= w) break; }
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}"/>`;
}

// ───────── lettres gravées ─────────
/** Squelette de chaque signe, sur 14 de haut. Le trait lui donne son corps, un filet clair le creuse. */
const SIGNES: Record<string, readonly [number, string]> = {
  A: [10, "M0 14L5 0L10 14M2 9.500H8"], B: [9.500, "M0 0V14H5Q9.500 14 9.500 10.500Q9.500 7 5 7H0M5 7Q9 7 9 3.500Q9 0 5 0H0"], C: [9.500, "M9.500 3.200Q8.300 0 5 0Q0 0 0 7Q0 14 5 14Q8.300 14 9.500 10.800"], D: [9.500, "M0 0V14H4Q9.500 14 9.500 7Q9.500 0 4 0Z"], E: [8.500, "M8.500 0H0V14H8.500M0 7H6.800"], F: [8.500, "M8.500 0H0V14M0 7H6.800"],
  G: [9.500, "M9.300 3Q8 0 5 0Q0 0 0 7Q0 14 5 14Q9.500 14 9.500 8H5.500"], H: [9, "M0 0V14M9 0V14M0 7H9"], I: [0, "M0 0V14"], J: [6, "M6 0V10Q6 14 3 14Q0 14 0 11"], K: [9, "M0 0V14M9 0L0 8.500M3.200 5.700L9 14"], L: [7.500, "M0 0V14H7.500"], M: [11, "M0 14V0L5.500 9L11 0V14"], N: [9, "M0 14V0L9 14V0"],
  O: [10, "M5 0Q10 0 10 7Q10 14 5 14Q0 14 0 7Q0 0 5 0Z"], P: [9.500, "M0 14V0H5Q9.500 0 9.500 4Q9.500 8 5 8H0"], Q: [10, "M5 0Q10 0 10 7Q10 14 5 14Q0 14 0 7Q0 0 5 0ZM6 10L10.500 15"], R: [9.500, "M0 14V0H5Q9.500 0 9.500 4Q9.500 8 5 8H0M5 8L9.500 14"], S: [9.300, "M9 2.800Q7.800 0 4.800 0Q.5 0 .5 3.400Q.5 6.200 4.800 7Q9.300 7.800 9.300 10.600Q9.300 14 4.800 14Q1.200 14 0 11"],
  T: [10, "M0 0H10M5 0V14"], U: [9.400, "M0 0V9Q0 14 4.700 14Q9.400 14 9.400 9V0"], V: [10, "M0 0L5 14L10 0"], W: [14, "M0 0L3.500 14L7 3L10.500 14L14 0"], X: [9.500, "M0 0L9.500 14M9.500 0L0 14"], Y: [10, "M0 0L5 7.500L10 0M5 7.500V14"], Z: [9, "M0 0H9L0 14H9"],
  0: [8.600, "M4.300 0Q8.600 0 8.600 7Q8.600 14 4.300 14Q0 14 0 7Q0 0 4.300 0Z"], 1: [3.800, "M0 3.200L3.800 0V14"], 2: [9, "M.3 3.200Q1.300 0 4.700 0Q9 0 9 3.700Q9 6 5 9.500L0 14H9"], 3: [9, "M.5 2.300Q2 0 4.600 0Q8.500 0 8.500 3.400Q8.500 6.600 4 6.600Q9 6.600 9 10.300Q9 14 4.600 14Q1.200 14 0 11.500"], 4: [9.300, "M6.800 14V0L0 10H9.300"],
  5: [9, "M8.400 0H1.500L.8 6.400Q2.400 5.200 4.700 5.200Q9 5.200 9 9.600Q9 14 4.500 14Q1.200 14 0 11.600"], 6: [9, "M8.300 2Q7 0 4.700 0Q0 0 0 8.500Q0 14 4.600 14Q9 14 9 9.700Q9 5.700 4.800 5.700Q.8 5.700 0 9.300"], 7: [8.800, "M0 0H8.800L3.500 14"], 8: [9, "M4.500 6.600Q.8 6.200 .8 3.300Q.8 0 4.500 0Q8.200 0 8.200 3.300Q8.200 6.200 4.500 6.600Q0 7 0 10.300Q0 14 4.500 14Q9 14 9 10.300Q9 7 4.500 6.600Z"], 9: [9, "M.7 12Q2 14 4.300 14Q9 14 9 5.500Q9 0 4.400 0Q0 0 0 4.300Q0 8.300 4.200 8.300Q8.200 8.300 9 4.700"],
  "!": [0, "M0 0V9M0 13.700V14"], ",": [1, "M1 13L0 16"], ":": [0, "M0 5V5.300M0 13.700V14"], "÷": [8, "M0 7H8M4 3V3.200M4 11V11.200"], "=": [8, "M0 5H8M0 10H8"], "+": [8, "M4 3V11M0 7H8"], "−": [7, "M0 7H7"], "-": [5, "M0 7H5"], "×": [7, "M0 3.500L7 10.500M7 3.500L0 10.500"], "%": [11, "M9.500 0L1.500 14M2.500 0Q5 0 5 2.800Q5 5.600 2.500 5.600Q0 5.600 0 2.800Q0 0 2.500 0ZM8.500 8.400Q11 8.400 11 11.200Q11 14 8.500 14Q6 14 6 11.200Q6 8.400 8.500 8.400Z"], ".": [0, "M0 13.700V14"], "?": [8, "M0 3Q1 0 4 0Q8 0 8 3.600Q8 6 4 8V10M4 13.700V14"], "’": [0, "M.5 0L0 3"], "'": [0, "M.5 0L0 3"], "/": [6, "M6 0L0 14"],
};
const ACCENTS: Record<string, readonly [string, string]> = { É: ["E", "M3.200 -3L6 -5"], È: ["E", "M2.800 -5L5.600 -3"], Ê: ["E", "M2 -3L4.300 -5L6.600 -3"], À: ["A", "M3.200 -5L6 -3"], Â: ["A", "M2.700 -3L5 -5L7.300 -3"], Ô: ["O", "M2.700 -3L5 -5L7.300 -3"], Î: ["I", "M-2.200 -3L0 -5L2.200 -3"], Û: ["U", "M2.400 -3L4.700 -5L7 -3"], Ç: ["C", "M5 14.500V17"] };
export type Gravure = { c?: string; filet?: string; ombre?: string | null; corps?: number };
/** Un mot gravé, de `h` pixels de haut hors accents. Rend l'image et rien d'autre : le texte reste écrit à côté. */
export function lettres(t: string, h: number, o: Gravure = {}): string {
  const { c = E.encre, filet = E.clair, ombre = E.encre, corps = 3.1 } = o, e = 1.15; let x = corps / 2, high = 0, low = 0; const at: string[] = [];
  for (const ch of t.toUpperCase()) {
    if (/\s/.test(ch)) { x += 5.5; continue; }
    const a = ACCENTS[ch], g = SIGNES[a?.[0] ?? ch] ?? SIGNES["?"]!; if (a) { if (ch === "Ç") low = 3; else high = 5; }
    at.push(`<g transform="translate(${f(x)} 0)"><path d="${g[1]}${a?.[1] ?? ""}"/></g>`); x += g[0] + corps + 1.7;
  }
  const w = x - corps / 2 - 1.7, line = (sw: number, col: string, dx = 0) => `<g fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="6" transform="translate(${dx} ${dx})">${at.join("")}</g>`, k = h / (14 + corps), W = w + (ombre ? e : 0), H = 14 + corps + high + low + (ombre ? e : 0);
  return svg(W * k, H * k, `<g transform="scale(${Math.round(k * 1e4) / 1e4}) translate(0 ${corps / 2 + high})">${ombre ? line(corps, tailles(45, 0.9, 0.42, ombre), e) : ""}${line(corps, c)}${line(corps * 0.17, filet)}</g>`);
}
