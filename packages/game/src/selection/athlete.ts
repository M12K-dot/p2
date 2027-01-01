import { BIB, C, fill, lanes, oval, put, stroke, svg, word } from "./piste";

/** Le même combattant que dans l'arène, dessiné pour le stade : chasuble, dossard, corps en mouvement. */
export type Look = { hair: number; hairColor: number; skin: number; eyes: number; mark: number; outfit: number };
export type Pose = "pret" | "course" | "frappe" | "garde" | "plonge" | "gagne" | "genou" | "balle" | "bras" | "assis" | "grimpe" | "main";
const SKIN = [["#8a5230", "#643719"], ["#6b3e26", "#472514"], ["#a9683f", "#7f4826"], ["#4f2d1e", "#321a0f"]] as const;
const HAIR = ["#17131f", "#f7f5ef", "#ff7a35", "#e9c13b", "#5a4fd0", "#1f8f86"] as const;
/** Short, chaussettes, chaussures. */
const KIT = [[C.nuit, C.chaux, C.braise], [C.nuit2, C.citron, C.chaux], [C.encre, C.braise, C.ciel], [C.chaux, C.nuit2, C.citron], [C.nuit3, C.chaux, C.nuit]] as const;

type P = readonly [number, number];
/** Articulations de chaque pose, dans 140 sur 180. `lean` : inclinaison du buste ; `turn` : la tête. */
type Rig = { hip: P; neck: P; armL: [P, P]; armR: [P, P]; legL: [P, P]; legR: [P, P]; head?: P; turn?: number; back?: "L" | "R" };
const RIG: Record<Pose, Rig> = {
  pret: { hip: [70, 104], neck: [70, 58], armL: [[45, 82], [50, 104]], armR: [[95, 82], [90, 104]], legL: [[56, 134], [52, 164]], legR: [[84, 134], [88, 164]] },
  bras: { hip: [70, 104], neck: [70, 58], armL: [[46, 84], [78, 88]], armR: [[94, 84], [62, 81]], legL: [[58, 134], [56, 164]], legR: [[82, 134], [84, 164]] },
  course: { hip: [66, 102], neck: [78, 58], armL: [[56, 80], [36, 66]], armR: [[100, 84], [112, 62]], legL: [[92, 122], [84, 150]], legR: [[42, 124], [16, 128]], turn: 4, back: "R" },
  frappe: { hip: [66, 100], neck: [54, 57], armL: [[28, 68], [10, 52]], armR: [[82, 76], [104, 68]], legL: [[62, 134], [56, 164]], legR: [[98, 104], [126, 88]], turn: -4 },
  garde: { hip: [70, 110], neck: [70, 66], armL: [[42, 82], [22, 98]], armR: [[98, 82], [118, 98]], legL: [[44, 132], [36, 164]], legR: [[96, 132], [104, 164]] },
  plonge: { hip: [58, 112], neck: [92, 82], armL: [[112, 62], [130, 44]], armR: [[118, 76], [138, 62]], legL: [[34, 126], [10, 134]], legR: [[36, 112], [10, 108]], turn: 30, back: "R" },
  gagne: { hip: [70, 104], neck: [70, 58], armL: [[42, 44], [36, 14]], armR: [[98, 44], [106, 16]], legL: [[56, 134], [48, 164]], legR: [[84, 134], [92, 164]] },
  genou: { hip: [70, 124], neck: [76, 82], armL: [[52, 104], [58, 128]], armR: [[98, 108], [90, 134]], legL: [[50, 142], [48, 166]], legR: [[92, 150], [66, 164]], turn: 14 },
  balle: { hip: [68, 104], neck: [70, 58], armL: [[46, 78], [62, 92]], armR: [[98, 74], [88, 94]], legL: [[54, 134], [50, 164]], legR: [[84, 132], [90, 164]] },
  assis: { hip: [70, 120], neck: [70, 74], armL: [[44, 96], [38, 118]], armR: [[96, 96], [102, 118]], legL: [[52, 134], [46, 164]], legR: [[88, 134], [94, 164]] },
  grimpe: { hip: [72, 108], neck: [68, 62], armL: [[46, 46], [52, 14]], armR: [[94, 80], [104, 58]], legL: [[46, 116], [54, 144]], legR: [[84, 138], [86, 168]], turn: -6 },
  main: { hip: [68, 104], neck: [70, 58], armL: [[46, 82], [50, 104]], armR: [[104, 74], [132, 68]], legL: [[54, 134], [48, 164]], legR: [[84, 134], [92, 164]] },
};
/** Coiffures : derrière, puis devant ; tête centrée en (0, 0), rayon 19. */
const HAIRS: readonly (readonly [string, string])[] = [
  ["M-21 4C-28 -10 -20 -26 -6 -27L4 -36 6 -27 20 -32 17 -21C26 -12 25 0 20 8Z", "M-19 0C-20 -14 -10 -21 2 -20S20 -12 19 0L11 -9 2 -4 -5 -11 -13 -3Z"],
  ["M-20 -6C-30 6 -24 24 -30 38L-18 40C-15 26 -18 14 -16 6ZM20 -6C30 6 24 24 30 38L18 40C15 26 18 14 16 6Z", "M-20 2C-22 -15 -11 -23 0 -23S22 -15 20 2L13 -10H-6L-13 -4Z"],
  ["M-19 -4C-34 -4 -36 -26 -21 -27 -21 -39 -4 -41 0 -33 6 -41 22 -38 21 -27 36 -25 33 -4 19 -4Z", "M-19 -1C-19 -15 -10 -20 0 -20S19 -15 19 -1L13 -9H-13Z"],
  ["M-8 -17 -10 -37 0 -28 6 -42 11 -28 22 -34 13 -14Z", "M-12 -14 -9 -31 -1 -20 5 -34 9 -20 16 -25 13 -13Z"],
  ["M12 -14C32 -24 40 -2 32 14 29 24 34 32 24 42 25 26 17 18 17 4Z", "M-20 0C-20 -16 -10 -22 2 -22S21 -14 20 0L6 -12 -8 -2 -14 -7Z"],
  ["M-21 2C-24 -20 -12 -28 0 -28S24 -20 21 2L25 26 16 20 14 30 -14 30 -16 20 -25 26Z", "M-20 1 -16 -15 0 -21 16 -15 20 1 13 -7 7 2 0 -8 -7 2 -13 -7Z"],
  ["M-19 -2C-24 -4 -24 -10 -19 -12 -22 -20 -12 -26 -7 -22 -3 -30 8 -28 9 -21 18 -24 24 -15 19 -10 25 -7 23 0 19 0Z", "M-19 0C-19 -13 -10 -19 0 -19S19 -13 19 0L14 -8 8 -4 2 -9 -4 -4 -10 -9 -14 -3Z"],
  ["M-22 18C-26 -14 -18 -28 0 -28S26 -14 22 18L13 20 14 4H-14L-13 20Z", "M-20 4 -18 -14 0 -22 18 -14 20 4 12 2 11 -8H-11L-10 2Z"],
];
const EYES = ["M-13 -1 -3 2 -4 5 -12 4ZM13 -1 3 2 4 5 12 4Z", "M-13 1H-3L-4 5H-12ZM13 1H3L4 5H12Z", "M-14 -3 -3 2 -5 6 -12 4ZM14 -3 3 2 5 6 12 4Z", "M-13 0 -8 -2 -3 1 -5 5H-11ZM13 0 8 -2 3 1 5 5H11Z"];
const MARKS = ["", stroke("M6 8 12 14M8 6 14 12", C.chaux, 1.8), fill("M-14 8 -6 9 -7 12 -13 11ZM14 8 6 9 7 12 13 11Z", C.braise), fill("M-20 -8 20 -12V-6L-20 -2Z", C.chaux), stroke("M-9 7V13M9 7V13", C.citron, 2.4)];

function head(l: Look, at: P, turn: number, dir: 1 | -1): string {
  const [skin, shade] = SKIN[l.skin % 4]!, hair = HAIR[l.hairColor % 6]!, [back, front] = HAIRS[l.hair % 8]!, eyes = EYES[l.eyes % 4]!;
  return put(at[0], at[1], fill(back, hair) + fill("M-18 -4C-18 -20 18 -20 18 -4L16 9 6 19H-6L-16 9Z", skin) + fill("M4 -17C14 -16 18 -12 18 -4L16 9 6 19H0C8 10 10 -4 4 -17Z", shade, 0.75) + fill(eyes, C.chaux) + fill("M-7 1H-4L-5 5H-8ZM7 1H4L5 5H8Z", C.encre) + stroke("M-14 -4 -3 -1M14 -4 3 -1", l.hairColor % 6 === 1 ? C.encre : hair, 2.6) + stroke("M-4 12H4", C.encre, 1.8) + MARKS[l.mark % 5] + fill(front, hair), { r: turn, sx: dir });
}
const poly = (...ps: P[]) => `M${ps.map((p) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`).join("L")}Z`;
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Le contour du corps entier, en un tracé : il sert à faire rayonner l'ego. */
function bones(r: Rig): string {
  const s = shoulders(r), h = hips(r), l = (a: P, b: P, c: P) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]} ${c[0]} ${c[1]}`, hd = headAt(r);
  return `${l(s[0], ...r.armL)}${l(s[1], ...r.armR)}${l(h[0], ...r.legL)}${l(h[1], ...r.legR)}M${r.neck[0]} ${r.neck[1]}L${r.hip[0]} ${r.hip[1]}M${hd[0]} ${hd[1] - 8}V${hd[1] + 8}`;
}
const axis = (r: Rig): P => { const dx = r.hip[0] - r.neck[0], dy = r.hip[1] - r.neck[1], n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n]; };
const shoulders = (r: Rig): [P, P] => { const [ux, uy] = axis(r); return [[r.neck[0] - uy * 18 + ux * 5, r.neck[1] + ux * 18 + uy * 5], [r.neck[0] + uy * 18 + ux * 5, r.neck[1] - ux * 18 + uy * 5]]; };
const hips = (r: Rig): [P, P] => { const [ux, uy] = axis(r); return [[r.hip[0] - uy * 10, r.hip[1] + ux * 10], [r.hip[0] + uy * 10, r.hip[1] - ux * 10]]; };
const headAt = (r: Rig): P => { const [ux, uy] = axis(r); return r.head ?? [r.neck[0] - ux * 21, r.neck[1] - uy * 21]; };

export type AthleteOptions = { pose?: Pose; /** Couleur de la chasuble. */ bib?: string; n?: number | string; /** Couloirs d'ego autour du corps, de 0 à 4. */ aura?: number; glow?: string; flip?: boolean; shadow?: boolean; ball?: boolean };
/** Un joueur en pied, cadré sur 140 sur 180 ; les pieds touchent y = 172. */
export function athlete(l: Look, o: AthleteOptions = {}): string {
  const pose = o.pose ?? "pret", r = RIG[pose], [skin, shade] = SKIN[l.skin % 4]!, [shorts, socks, shoes] = KIT[l.outfit % 5]!, bib = o.bib ?? BIB[0], s = shoulders(r), h = hips(r), [ux, uy] = axis(r);
  const limb = (a: P, b: P, c: P, w: number, col: string) => stroke(`M${a[0]} ${a[1]}L${b[0]} ${b[1]} ${c[0]} ${c[1]}`, col, w, { cap: "round" });
  const arm = (k: 0 | 1) => { const [e, w] = k ? r.armR : r.armL; return limb(s[k], e, w, 11, k ? shade : skin) + fill(oval(w[0], w[1], 6.5), k ? shade : skin); };
  const leg = (k: 0 | 1) => {
    const [kn, ft] = k ? r.legR : r.legL, col = k ? shade : skin, dx = ft[0] - kn[0], dy = ft[1] - kn[1], n = Math.hypot(dx, dy) || 1, sock = mix(kn, ft, 0.35), toe = Math.abs(dy) > Math.abs(dx) ? (ft[0] >= r.hip[0] ? 1 : -1) : 0, a = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
    return limb(h[k], kn, ft, 13, col) + stroke(`M${h[k][0]} ${h[k][1]}L${mix(h[k], kn, 0.62).join(" ")}`, shorts, 20) + stroke(`M${sock.join(" ")}L${ft[0]} ${ft[1]}`, socks, 13) + put(ft[0] + (dx / n) * 3, ft[1] + (dy / n) * 3, fill(toe >= 0 ? "M-7 -5H7L17 3V7H-8Z" : "M7 -5H-7L-17 3V7H8Z", shoes) + fill(toe >= 0 ? "M-8 5H17V8H-8Z" : "M8 5H-17V8H8Z", C.encre), { r: a });
  };
  const chest = poly([s[0][0] - ux * 4, s[0][1] - uy * 4], [r.neck[0] - ux * 3, r.neck[1] - uy * 3], [s[1][0] - ux * 4, s[1][1] - uy * 4], [h[1][0] + uy * 5, h[1][1] - ux * 5], [h[0][0] - uy * 5, h[0][1] + ux * 5]);
  const side = poly([s[1][0] - ux * 4, s[1][1] - uy * 4], [h[1][0] + uy * 5, h[1][1] - ux * 5], mix(h[0], h[1], 0.62), mix(s[0], s[1], 0.72));
  const tilt = (Math.atan2(uy, ux) * 180) / Math.PI - 90, mid = mix(r.neck, r.hip, 0.55), num = o.n === undefined ? null : word(String(o.n), [C.nuit], { gap: 5, w: 24 }), k = num ? Math.min(0.27, 28 / num.w) : 0;
  const body = [
    o.shadow === false ? "" : [-34, -12, 12, 34].map((a) => put(r.hip[0], 170, fill(oval(0, 9, 5, 15), C.encre, 0.26), { r: a * 1.9, sx: 1.4 })).join(""),
    o.aura ? lanes(bones(r), Array.from({ length: o.aura * 2 }, (_, i) => (i % 2 ? C.nuit : o.glow ?? bib)), 26 + o.aura * 13, { cap: "round", join: "round" }) : "",
    r.back === "R" ? leg(1) + arm(1) + leg(0) : leg(1) + leg(0) + arm(1),
    stroke(`M${h[0][0]} ${h[0][1]}L${h[1][0]} ${h[1][1]}`, shorts, 18, { cap: "round" }),
    stroke(`M${r.neck[0]} ${r.neck[1] + 2}L${headAt(r)[0]} ${headAt(r)[1] + 6}`, shade, 11), fill(chest, bib), fill(side, C.nuit, 0.2), stroke(`M${s[0].join(" ")}L${r.neck[0]} ${r.neck[1] + 6} ${s[1].join(" ")}`, C.nuit, 2.5),
    num ? put(mid[0], mid[1], put((-num.w * k) / 2, -50 * k, num.body, { s: k, sx: o.flip ? -1 : 1 }).replace("translate(", o.flip ? `translate(${num.w * k} 0) translate(` : "translate("), { r: tilt }) : "",
    arm(0), pose === "bras" ? stroke(`M${r.armR[0].join(" ")}L${r.armR[1].join(" ")}`, shade, 11, { cap: "round" }) : "", head(l, headAt(r), (r.turn ?? 0) + tilt * 0.4, 1),
  ].join("");
  return svg(156, 196, put(o.flip ? 148 : 8, 12, body, { sx: o.flip ? -1 : 1 }));
}
/** Marge autour du corps dans les scènes : l'ego rayonne sans être coupé, et le cadre ne change pas d'une pose à l'autre. */
const PAD = 20;
export const FRAME = { grow: (196 + 2 * PAD) / 196, foot: (184 + PAD) / (196 + 2 * PAD) } as const;
export const framed = (l: Look, o: AthleteOptions) => athlete(l, o).replace(/width="156" height="196" viewBox="0 0 156 196"/, `width="${156 + 2 * PAD}" height="${196 + 2 * PAD}" viewBox="${-PAD} ${-PAD} ${156 + 2 * PAD} ${196 + 2 * PAD}"`);

/** Portrait serré : visage, col de chasuble, cadre rond d'un anneau du Cratère. 100 sur 100. */
export function bust(l: Look, o: { bib?: string; ring?: string; back?: string; out?: boolean; flip?: boolean } = {}): string {
  const [, shade] = SKIN[l.skin % 4]!, bib = o.bib ?? BIB[0];
  const body = fill(oval(50, 50, 46), o.back ?? C.nuit2) + `<clipPath id="r"><path d="${oval(50, 50, 46)}"/></clipPath><g clip-path="url(#r)">` + stroke(oval(50, 58, 34), C.nuit3, 5) + stroke(oval(50, 58, 46), C.nuit3, 5) + put(50, 0, fill("M-40 104 -34 84 -12 74H12L34 84 40 104Z", bib) + fill("M12 74 34 84 40 104H8Z", C.nuit, 0.2) + fill("M-9 62H9V78L0 84 -9 78Z", shade) + stroke("M-13 74 0 86 13 74", C.nuit, 3) + put(0, 48, head(l, [0, 0], 0, 1), { s: 1.35 }), { sx: o.flip ? -1 : 1 }) + (o.out ? fill("M0 0H100V100H0Z", C.nuit, 0.62) : "") + "</g>" + stroke(oval(50, 50, 46), o.ring ?? C.chaux, 5);
  return svg(100, 100, body);
}

/** Portrait géant d'un duel : l'ego rayonne en couloirs autour de la tête. 260 sur 300. */
export function face(l: Look, o: { bib: string; /** De 0 à 1. */ ego: number; flip?: boolean; hurt?: boolean }): string {
  const [, shade] = SKIN[l.skin % 4]!, n = Math.round(1 + o.ego * 7);
  const rings = Array.from({ length: n }, (_, i) => stroke(oval(130, 112, 62 + (n - i) * 9, 66 + (n - i) * 9), i % 2 ? C.nuit : o.bib, 9.5)).join("");
  return svg(260, 300, put(o.flip ? 260 : 0, 0, rings + fill(oval(130, 112, 62, 66), C.nuit2) + fill("M22 262 40 212 96 190H164L220 212 238 262Z", o.bib) + fill("M164 190 220 212 238 262H150Z", C.nuit, 0.2) + fill("M106 160H154V200L130 214 106 200Z", shade) + stroke("M96 190 130 216 164 190", C.nuit, 6) + put(130, 124, head(l, [0, 0], o.hurt ? 8 : 0, 1), { s: 3 }), { sx: o.flip ? -1 : 1 }), { y: -40 });
}
/** La personne qui dirige le Cratère : Coach Sirocco, grand manteau de pluie, visière, chronomètre. 150 sur 260. */
export const COACH = svg(150, 260, put(0, 6, fill(oval(75, 246, 52, 7), C.encre, 0.35) + fill("M30 246 40 118 58 92H94L112 118 124 246 78 238Z", C.nuit2) + fill("M78 98 94 92 112 118 124 246 84 239Z", C.nuit) + stroke("M44 130 38 244M58 104V240M96 108 106 243", C.citron, 3) + fill("M60 90 76 118 92 90 86 80H66Z", C.chaux) + stroke("M106 122 124 158 104 176", C.nuit, 17, { cap: "round" }) + fill(oval(101, 178, 8), "#6b3e26") + stroke("M101 184V196", C.chaux, 2.5) + fill(oval(101, 208, 14), C.chaux) + stroke(oval(101, 208, 10), C.braise, 3) + stroke("M101 208V201M101 208 106 211", C.nuit, 2.5) + stroke("M46 122 34 160 46 188", C.nuit2, 17, { cap: "round" }) + fill("M66 66H86V88L76 96 66 88Z", "#472514") + fill("M56 40C56 18 96 18 96 40L93 62 82 74H70L59 62Z", "#6b3e26") + fill("M80 22C92 24 96 30 96 40L93 62 82 74H76C86 60 88 40 80 22Z", "#472514", 0.8) + fill("M50 42C46 14 104 14 102 42L108 48 44 50Z", C.citron) + fill("M56 28C62 16 92 16 96 30L98 38H54Z", C.chaux) + fill("M57 50H95L92 57H60Z", C.encre) + stroke("M62 53H72M80 53H90", C.ciel, 2.5) + stroke("M70 66H82", C.encre, 2.2) + fill("M50 48C40 60 42 78 50 86L56 60ZM102 46C110 58 108 76 100 84L96 60Z", C.chaux)));
