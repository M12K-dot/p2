import { mix, r1, r3, signe, type Nom } from "./icones";

/**
 * La matière des Cités Libres : des îles qui flottent au-dessus des nuages, vues de trois quarts, le soir.
 * La lumière vient d'en haut à gauche et ne change jamais : dessus chaud, flanc gauche corail, flanc droit indigo.
 * Aucun trait noir : les formes se lisent par leurs faces.
 */
export type XY = { x: number; y: number };
export const C = {
  nuit: "#2b2150", encre: "#33264f", creme: "#fff4e2", or: "#f6b544", corail: "#e8664a", rose: "#f4a08c", indigo: "#4a3a86", lilas: "#a996d6", herbe: "#8fbf6a", mousse: "#5f9c62", terre: "#c98a5e", roche: "#b9a0a4", sable: "#eccb8f", eau: "#57b4c9", bois: "#b8774a", mur: "#f6e3c8", tuile: "#dc6a4c", foret: "#3f8a68", brume: "#8f86ab", ombre: "#41306e", braise: "#ff8a3c",
} as const;
/** Les couleurs des guildes. Le motif du blason les double toujours : la couleur ne dit rien seule. */
export const TEINTE = ["#e4553c", "#eba021", "#2f9d80", "#3b82cc", "#914ba6", "#56607f"] as const;
export const LIBRE = "#d9c8b4";
export const teinte = (t: number) => (t < 0 ? LIBRE : TEINTE[t % 6]!);
export const dessus = (c: string) => mix(c, "#fff3da", 0.3), gauche = (c: string) => mix(mix(c, "#e0523a", 0.16), "#2a1b4e", 0.1), droite = (c: string) => mix(c, "#33235f", 0.46);

/** Un repère à trois quarts : `u` est la demi-largeur d'une case. */
export class Iso {
  constructor(readonly u: number, readonly ox = 0, readonly oy = 0) {}
  p(x: number, y: number, z = 0): [number, number] { return [r1(this.ox + (x - y) * this.u), r1(this.oy + ((x + y) * this.u) / 2 - z * this.u)]; }
  xy(x: number, y: number, z = 0): XY { const [a, b] = this.p(x, y, z); return { x: a, y: b }; }
  poly(pts: [number, number, number?][], c: string, extra = ""): string { return `<path d="M${pts.map(([x, y, z]) => this.p(x, y, z ?? 0).join(" ")).join("L")}z" fill="${c}"${extra}/>`; }
  /** Un pavé : dessus, flanc gauche, flanc droit. */
  bloc(x: number, y: number, z: number, w: number, d: number, h: number, c: string, top?: string): string {
    const X = x + w, Y = y + d, Z = z + h; return this.poly([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], gauche(c)) + this.poly([[X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z]], droite(c)) + this.poly([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], top ?? dessus(c));
  }
  /** Un toit à quatre pans. */
  pointe(x: number, y: number, z: number, w: number, d: number, h: number, c: string): string { const a: [number, number, number] = [x + w / 2, y + d / 2, z + h], X = x + w, Y = y + d; return this.poly([[x, y, z], [X, y, z], a], dessus(c)) + this.poly([[x, y, z], [x, Y, z], a], dessus(c)) + this.poly([[x, Y, z], [X, Y, z], a], gauche(c)) + this.poly([[X, Y, z], [X, y, z], a], droite(c)); }
  /** Un toit à deux pans, le faîte le long de x. */
  faite(x: number, y: number, z: number, w: number, d: number, h: number, c: string, mur: string): string { const X = x + w, Y = y + d, m = y + d / 2; return this.poly([[x, y, z], [X, y, z], [X, m, z + h], [x, m, z + h]], dessus(c)) + this.poly([[X, Y, z], [X, y, z], [X, m, z + h]], droite(mur)) + this.poly([[x, Y, z], [X, Y, z], [X, m, z + h], [x, m, z + h]], gauche(c)); }
  /** Une porte ou une fenêtre sur le flanc gauche (`g`) ou droit (`d`). `k` : place le long du mur, de 0 à 1. */
  trou(f: "g" | "d", x: number, y: number, z: number, w: number, d: number, k: number, l: number, h: number, c: string): string { return f === "g" ? this.poly([[x + w * k, y + d, z], [x + w * k + l, y + d, z], [x + w * k + l, y + d, z + h], [x + w * k, y + d, z + h]], c) : this.poly([[x + w, y + d * (1 - k), z], [x + w, y + d * (1 - k) - l, z], [x + w, y + d * (1 - k) - l, z + h], [x + w, y + d * (1 - k), z + h]], c); }
  rond(x: number, y: number, z: number, r: number, h: number, c: string): string { const [a, b] = this.p(x, y, z), R = r * this.u, H = h * this.u, id = `c${c.slice(1)}`; return `<defs><linearGradient id="${id}"><stop offset="0" stop-color="${gauche(c)}"/><stop offset=".48" stop-color="${mix(c, "#fff3da", 0.16)}"/><stop offset="1" stop-color="${droite(c)}"/></linearGradient></defs><path d="M${r1(a - R)} ${r1(b - H)}V${b}A${r1(R)} ${r1(R / 2)} 0 0 0 ${r1(a + R)} ${b}V${r1(b - H)}z" fill="url(#${id})"/><ellipse cx="${a}" cy="${r1(b - H)}" rx="${r1(R)}" ry="${r1(R / 2)}" fill="${dessus(c)}"/>`; }
  ombre(x: number, y: number, r: number, a = 0.28): string { const [p, q] = this.p(x, y); return `<ellipse cx="${r1(p + r * this.u * 0.25)}" cy="${q}" rx="${r1(r * this.u * 1.15)}" ry="${r1(r * this.u * 0.55)}" fill="${C.nuit}" opacity="${a}"/>`; }
  arbre(x: number, y: number, s = 1, c: string = C.foret): string {
    const [a, b] = this.p(x, y), k = this.u * s, t = (w: number, h0: number, h1: number, q: string) => { const L = r1(a - w * k), R = r1(a + w * k), B = r1(b - h0 * k), T = r1(b - h1 * k), M = r1(b - h0 * k + w * k * 0.42); return `<path d="M${L} ${B}L${a} ${M}V${T}z" fill="${mix(q, "#fff0c4", 0.24)}"/><path d="M${R} ${B}L${a} ${M}V${T}z" fill="${droite(q)}"/>`; };
    return this.ombre(x, y, 0.2 * s) + `<path d="M${r1(a - 0.05 * k)} ${b}h${r1(0.1 * k)}v${r1(-0.25 * k)}h${r1(-0.1 * k)}z" fill="${C.ombre}"/>` + t(0.27, 0.16, 0.62, c) + t(0.21, 0.42, 0.92, mix(c, "#fff0c4", 0.1));
  }
  /** Une île entière : un plateau de `w` sur `d`, sa tranche de terre et sa roche qui se perd dans les nuages. */
  ile(x: number, y: number, w: number, d: number, c: string, o: { fond?: number; terre?: string; seed?: number } = {}): string {
    const X = x + w, Y = y + d, t = o.terre ?? C.terre, F = o.fond ?? Math.max(0.6, (w + d) * 0.34), s = o.seed ?? 1, r = (k: number) => alea(s * 13 + k), e = 0.13, n = Math.max(2, Math.round(w * 1.5)), m = Math.max(2, Math.round(d * 1.5)), roche = mix(t, C.roche, 0.5);
    // la roche : deux étages de pans, le second plus étroit, qui finissent en pointe
    const cx = x + w * (0.5 + r(1) * 0.08), cy = y + d * (0.5 + r(2) * 0.08), tip: [number, number, number] = [cx, cy, -F - e]; let rock = ""; type Q = [number, number, number]; const L: Q[] = [], R: Q[] = [], k = 0.62, shrink = (q: Q, z: number): Q => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k, z];
    for (let i = 0; i <= n; i++) L.push([x + (w * i) / n, Y, -e]); for (let i = 0; i <= m; i++) R.push([X, Y - (d * i) / m, -e]);
    const pans = (P: Q[], f: (c: string) => string, q: number) => { const low = P.map((p, i) => shrink(p, -e - F * (0.34 + r(i === (q === 5 ? P.length - 1 : 0) ? 99 : i + q) * 0.2))); for (let i = 0; i < P.length - 1; i++) { const t = ((i * 7 + q) % 3) * 0.09; rock += this.poly([low[i]!, low[i + 1]!, tip], mix(f(roche), C.nuit, t + 0.16)) + this.poly([P[i]!, P[i + 1]!, low[i + 1]!, low[i]!], mix(f(roche), C.nuit, t)); } };
    pans(L, gauche, 5); pans(R, droite, 25);
    return rock + this.bloc(x, y, -e, w, d, e, t, dessus(c));
  }
  /** Une maison simple. `n` change sa taille et la couleur de son toit. */
  maison(x: number, y: number, s = 1, toit: string = C.tuile, mur: string = C.mur): string { const w = 0.5 * s, h = 0.3 * s, a = x - w / 2, b = y - w / 2; return this.ombre(x + 0.05, y + 0.05, 0.34 * s) + this.bloc(a, b, 0, w, w, h, mur) + this.trou("g", a, b, 0, w, w, 0.38, 0.14 * s, 0.19 * s, C.ombre) + this.trou("d", a, b, 0.1 * s, w, w, 0.3, 0.13 * s, 0.1 * s, C.or) + this.faite(a - 0.04, b - 0.04, h, w + 0.08, w + 0.08, 0.28 * s, toit, mur); }
  /** Un drapeau planté, avec le signe de la guilde. */
  drapeau(x: number, y: number, s: number, c: string, motif: Nom, z = 0): string { const [a, b] = this.p(x, y, z), k = this.u * s, H = 1.05 * k, l = 0.62 * k, h = 0.5 * k; return `<path d="M${r1(a - 0.03 * k)} ${b}V${r1(b - H)}h${r1(0.06 * k)}V${b}z" fill="${C.ombre}"/><path d="M${a} ${r1(b - H)}q${r1(l * 0.3)} ${r1(0.1 * k)} ${r1(l * 0.55)} 0t${r1(l * 0.45)} ${r1(0.02 * k)}v${r1(h)}q${r1(-l * 0.2)} ${r1(-0.08 * k)} ${r1(-l * 0.45)} ${r1(-0.02 * k)}t${r1(-l * 0.55)} 0z" fill="${c}"/><path d="M${r1(a + l * 0.55)} ${r1(b - H)}t${r1(l * 0.45)} ${r1(0.02 * k)}v${r1(h)}q${r1(-l * 0.2)} ${r1(-0.08 * k)} ${r1(-l * 0.45)} ${r1(-0.02 * k)}z" fill="${droite(c)}" opacity=".5"/>` + signe(motif, a + l * 0.5 - h * 0.36, b - H + h * 0.16, h * 0.72, C.creme, c); }
}
/** Un tirage stable : le même rang donne toujours la même valeur. */
export const alea = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Une image indépendante, avec sa taille. */
export const feuille = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}">${body}</svg>`;
/** Un nuage à base plate, éclairé par la gauche. */
export function nuage(w: number, h: number, seed: number, clair: string = C.creme, sombre: string = C.rose): string {
  const k = 5 + Math.round(alea(seed) * 2), puffs = Array.from({ length: k }, (_, i) => { const t = i / (k - 1), R = h * (0.34 + 0.3 * Math.sin(Math.PI * (0.15 + t * 0.7)) + alea(seed + i * 7) * 0.12); return { x: R + t * (w - 2 * R), R }; }), y = h * 0.98, id = `n${seed}-${Math.round(w)}-${Math.round(h)}${clair.slice(1)}${sombre.slice(1)}`;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${r1(y)}"><stop offset=".2" stop-color="${clair}"/><stop offset="1" stop-color="${sombre}"/></linearGradient><clipPath id="${id}c"><path d="M0 0H${w}V${r1(y)}H0z"/></clipPath></defs><g clip-path="url(#${id}c)" fill="url(#${id})">${puffs.map((p) => `<circle cx="${r1(p.x)}" cy="${r1(y - p.R * 0.5)}" r="${r1(p.R)}"/>`).join("")}<path d="M${r1(puffs[0]!.x * 0.6)} ${r1(y)}V${r1(y - puffs[0]!.R * 0.7)}H${r1(w - puffs[0]!.x * 0.6)}V${r1(y)}z"/></g>`;
}
/** Le ciel d'une scène, ses rayons et la mer de nuages du bas. */
export function ciel(w: number, h: number, o: { haut: string; bas: string; mer?: string; merOmbre?: string; astre?: string; seed?: number; niveau?: number }): string {
  const s = o.seed ?? 1, y = h * (o.niveau ?? 0.72), mer = o.mer ?? C.creme, om = o.merOmbre ?? C.rose, R = Math.min(w, h) * 0.13, ax = w * (0.2 + alea(s + 3) * 0.1), ay = h * 0.2, bank = (k: number, yy: number, hh: number, a: string, b: string) => { let x = -hh, out = "", i = 0; while (x < w + hh) { const R = hh * (0.42 + alea(s + k * 11 + i) * 0.5); out += `<circle cx="${r1(x)}" cy="${r1(yy + hh * 0.15 - R * 0.3)}" r="${r1(R)}"/>`; x += R * (0.9 + alea(s * 5 + i + k) * 0.5); i++; } const id = `m${k}`; return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${r1(yy - hh)}" y2="${r1(yy + hh * 1.1)}"><stop offset=".1" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><g fill="url(#${id})">${out}<rect x="0" y="${r1(yy)}" width="${w}" height="${r1(h - yy + 2)}"/></g>`; };
  return `<defs><linearGradient id="ci" x2="0" y2="1"><stop offset="0" stop-color="${o.haut}"/><stop offset=".8" stop-color="${o.bas}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#ci)"/>${o.astre ? `<circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(R * 1.9)}" fill="${o.astre}" opacity=".18"/><circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(R * 1.35)}" fill="${o.astre}" opacity=".25"/><circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(R)}" fill="${o.astre}"/>` : ""}${bank(1, y, h * 0.16, mix(mer, o.bas, 0.45), mix(om, o.bas, 0.5))}${bank(5, y + (h - y) * 0.38, h * 0.18, mix(mer, o.bas, 0.18), mix(om, o.bas, 0.2))}${bank(9, y + (h - y) * 0.85, h * 0.2, mer, om)}`;
}
/** Une plaque de texte : une dalle vue de trois quarts, la tranche dans l'ombre. */
export const dalle = (w: number, h: number, c: string, e = 3) => `<path d="M0 0H${r1(w)}V${r1(h)}H0z" fill="${c}"/><path d="M0 ${r1(h)}H${r1(w)}l${e} ${e}H${e}z" fill="${gauche(mix(c, C.encre, 0.25))}"/><path d="M${r1(w)} 0l${e} ${e}V${r1(h + e)}l${-e} ${-e}z" fill="${droite(mix(c, C.encre, 0.25))}"/>`;
/** Le blason d'une guilde : une forme, une couleur, un motif. */
const ECUS = ["M2 2H30V18C30 28 22 33 16 36 10 33 2 28 2 18z", "M16 1L31 10V27L16 37 1 27V10z", "M3 2H29V35L16 29 3 35z", "M16 1A16 18 0 1 1 15.990 1z", "M16 1L31 19 16 37 1 19z"];
export function blason(e: { forme: number; motif: number; teinte: number }, s: number, motif: Nom): string { const c = teinte(e.teinte), id = `b${e.forme % 5}`; return `<g transform="scale(${r3(s / 38)})"><clipPath id="${id}"><path d="${ECUS[e.forme % 5]!}"/></clipPath><path d="${ECUS[e.forme % 5]!}" fill="${mix(c, "#2a1b4e", 0.5)}" transform="translate(1.500 1.800)"/><path d="${ECUS[e.forme % 5]!}" fill="${c}"/><path d="M16 -2H40V40H16z" fill="${droite(c)}" opacity=".45" clip-path="url(#${id})"/>${signe(motif, 7, e.forme === 2 ? 6 : 9, 18, C.creme, c)}</g>`; }
export { mix, r1, r3, signe };
