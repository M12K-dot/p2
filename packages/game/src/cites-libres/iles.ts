import { cites as P } from "@p2/pedagogy/client";
import { MOTIF, PROJET, type Nom } from "./icones";
import { C, Iso, alea, ciel, dessus, droite, feuille, mix, nuage, r1, teinte } from "./iso";
import { Page, nomPlace, type Plan } from "./plan";
import type { CitesModel } from "./types";

/** Les quatre modes qui se jouent sur un damier d'îles ou de parcelles. */
/** Le plus grand damier qui tient entre le haut et le quai. `haut` et `bas` : pixels gardés pour ce qui dépasse. */
function damier(p: Page, cols: number, rows: number, haut: number, bas: number, max = 90): Iso {
  const H = p.H - p.quaiH - haut - bas, u = Math.min((p.W - 10) / (cols + rows), (H * 2) / (cols + rows), max), w = (cols + rows) * u, h = (w / 2); return new Iso(u, (p.W - w) / 2 + rows * u, haut + (H - h) / 2);
}
/** Le contour doré de la case choisie, ou le lisere des cases ouvertes. */
const lisere = (I: Iso, x: number, y: number, k: number, c: string, t: number, z = 0) => { const e = (1 - k) / 2; return I.poly([[x + e, y + e, z], [x + 1 - e, y + e, z], [x + 1 - e, y + 1 - e, z], [x + e, y + 1 - e, z]], "none", ` stroke="${c}" stroke-width="${t}" stroke-linejoin="round"`); };
const dansCase = (I: Iso, i: number, cols: number) => ({ x: i % cols, y: Math.floor(i / cols) });

// ───── la conquête des territoires ─────
export function conquete(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.ConqueteView, top = p.grand ? 62 : 36, I = damier(p, 4, 4, top, p.grand ? 30 : 16), u = I.u, k = 0.8, e = (1 - k) / 2, CO = [0, 3, 12, 15], near = P.voisines(4, 4), team = (i: number) => teinte(w.ens[i]?.teinte ?? -1);
  p.decor(ciel(W, H, { haut: "#5d6fc0", bas: "#ffcf9e", astre: "#fff1c4", seed: 4, niveau: 0.66 }));
  // les ponts de corde, sous les îles
  let ponts = ""; for (let i = 0; i < 16; i++) for (const j of near[i]!) if (j > i) { const a = dansCase(I, i, 4), b = dansCase(I, j, 4), [x1, y1] = I.p(a.x + 0.5, a.y + 0.5), [x2, y2] = I.p(b.x + 0.5, b.y + 0.5); ponts += `<path d="M${x1} ${y1}Q${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2 + u * 0.16)} ${x2} ${y2}" fill="none" stroke="${C.ombre}" stroke-width="${r1(u * 0.13)}" opacity=".85"/><path d="M${x1} ${y1}Q${r1((x1 + x2) / 2)} ${r1((y1 + y2) / 2 + u * 0.16)} ${x2} ${y2}" fill="none" stroke="${C.bois}" stroke-width="${r1(u * 0.09)}" stroke-dasharray="${r1(u * 0.06)} ${r1(u * 0.035)}"/>`; }
  p.decor(ponts);
  w.a.forEach((o, i) => {
    const { x, y } = dansCase(I, i, 4), at = I.xy(x + 0.5, y + 0.5), sel = p.pris("at") === i, open = w.open.includes(i), lift = sel ? u * 0.14 : 0, J = new Iso(u, I.ox, I.oy - lift), sol = o < 0 ? mix(C.herbe, C.sable, alea(i + 3) * 0.6) : mix(team(o), C.herbe, 0.18), cap = CO.includes(i), rich = w.valeur[i]! > 1;
    let b = J.ile(x + e, y + e, k, k, sol, { seed: i + 2, fond: 0.34 }); if (open && m.can) b += lisere(J, x, y, k - 0.05, sel ? C.or : C.creme, sel ? 3.2 : 1.6);
    const X = x + 0.5, Y = y + 0.5; if (cap && o >= 0) b += J.bloc(X - 0.34, Y - 0.34, 0, 0.3, 0.3, 0.42, C.mur) + J.pointe(X - 0.38, Y - 0.38, 0.42, 0.38, 0.38, 0.34, team(o)) + J.drapeau(X + 0.12, Y - 0.26, 0.72, team(o), MOTIF[w.ens[o]!.motif]!); else if (o >= 0) b += J.drapeau(X - 0.24, Y - 0.24, 0.72, team(o), MOTIF[w.ens[o]!.motif]!); else b += J.arbre(X - 0.3, Y - 0.16, 0.7) + J.arbre(X - 0.1, Y - 0.32, 0.55, C.mousse);
    if (rich) { const [a, c] = J.p(X + 0.34, Y - 0.12); b += `<path d="M${a} ${r1(c - u * 0.52)}l${r1(u * 0.13)} ${r1(u * 0.2)}l${r1(-u * 0.13)} ${r1(u * 0.32)}z" fill="#ffe08a"/><path d="M${a} ${r1(c - u * 0.52)}l${r1(-u * 0.13)} ${r1(u * 0.2)}l${r1(u * 0.13)} ${r1(u * 0.32)}z" fill="${C.or}"/>`; }
    // l'influence de la semaine : une pile de jetons par camp, au bord de l'île
    w.poids[i]!.forEach((n, c) => { if (n > 0.05) b += J.rond(x + 0.2 + c * 0.2, y + e + k - 0.1, 0, 0.085, Math.min(0.62, 0.08 + n * 0.09), team(c)); });
    p.pose(`ile${i}`, at.x - u - 2, at.y - u * 1.3 - lift, 2 * u + 4, u * 2.45 + lift, b, 10 + (x + y) * 2, { flotte: 1 + alea(i) * 1.4 }); p.ancre(`t${i}`, at.x, at.y - u * 0.15);
    if (open && m.can) p.plaque(`n${i}`, `${nomPlace(i, 4)} ${p.sujet(w.sujets[i])}`, at.x, at.y + u * 0.2 - lift * 0.4, { max: u * 1.86, s: 10.5, sel }); else p.texte(`n${i}`, nomPlace(i, 4), at.x, at.y + u * 0.24, 10, { c: C.encre, max: u, halo: C.creme });
    p.zone(`at${i}`, { at: i }, at.x, at.y, u * 0.95, u * 0.48, { ok: open, sel, losange: true });
  });
  camps(p, w.ens, w.scores, w.mine, top); p.ancre("but", W / 2, top * 0.6); p.quai({ camp: (i) => w.ens[w.camp[i]!]?.teinte }); return p.fini();
}
/** Les camps en haut : le blason et les points, le sien souligné. */
export function camps(p: Page, ens: P.Enseigne[], scores: number[], mine: number | null, h: number) {
  const n = ens.length, s = p.grand ? 40 : 25, step = Math.min((p.W - 8) / n, p.grand ? 190 : 98), x0 = p.W / 2 - (step * (n - 1)) / 2; ens.forEach((e, c) => { const x = x0 + c * step, y = h / 2; p.blason(`camp${c}`, e, x - s * 0.55, y, s, 50); p.plaque(`camp${c}:s`, String(scores[c] ?? 0), x + s * 0.5, y, { s: 12.5, max: 60, ...(mine === c ? { fond: C.or } : {}) }); p.ancre(`c${c}`, x, y); });
}

// ───── la construction de ville ─────
/** Un bâtiment par famille de matières. Il monte d'un étage à la fois. */
export function batiment(J: Iso, x: number, y: number, b: number, et: number, s = 1): string {
  const w = 0.56 * s, a = x - w / 2, d = y - w / 2, h = 0.26 * s, f = Math.max(1, et), c = ["#f0dcc0", "#d9d2ee", "#f3d3c0", "#d3ead0", "#f6e0b5", "#cfe3ee", "#ead0d6", "#e6d2b8"][b % 8]!, t = ["#3b82cc", "#5b4fa6", "#c4567c", "#3f9a68", "#e4553c", "#2f9db0", "#a8743e", "#eba021"][b % 8]!; let o = J.ombre(x + 0.06, y + 0.06, 0.38 * s);
  for (let k = 0; k < f; k++) { const r = k * 0.035 * s; o += J.bloc(a + r, d + r, k * h, w - 2 * r, w - 2 * r, h, c) + J.trou("g", a + r, d + r, k * h + 0.07 * s, w - 2 * r, w - 2 * r, 0.2, 0.1 * s, 0.11 * s, k ? C.or : C.ombre) + J.trou("g", a + r, d + r, k * h + 0.07 * s, w - 2 * r, w - 2 * r, 0.62, 0.1 * s, 0.11 * s, C.or) + J.trou("d", a + r, d + r, k * h + 0.07 * s, w - 2 * r, w - 2 * r, 0.4, 0.12 * s, 0.11 * s, mix(C.or, C.ombre, 0.2)); }
  const Z = f * h, q = f * 0.035 * s, A = a + q - 0.03, D = d + q - 0.03, w2 = w - 2 * q + 0.06, m = A + w2 / 2, n = D + w2 / 2;
  switch (b % 8) {
    case 0: return o + J.pointe(A, D, Z, w2, w2, 0.34 * s, t); // tour des mesures : une flèche
    case 1: { const [px, py] = J.p(m, n, Z), R = 0.24 * s * J.u; return o + `<path d="M${r1(px - R)} ${py}A${r1(R)} ${r1(R)} 0 0 1 ${px} ${r1(py - R)}V${py}z" fill="${dessus(t)}"/><path d="M${r1(px + R)} ${py}A${r1(R)} ${r1(R)} 0 0 0 ${px} ${r1(py - R)}V${py}z" fill="${droite(t)}"/><path d="M${px} ${r1(py - R * 0.7)}l${r1(R * 1.1)} ${r1(-R * 0.7)}l${r1(R * 0.15)} ${r1(R * 0.25)}l${r1(-R * 1.1)} ${r1(R * 0.7)}z" fill="${C.or}"/>`; } // observatoire
    case 2: return o + J.bloc(A, D, Z, w2, w2, 0.05, t) + J.rond(m - 0.08 * s, n + 0.08 * s, Z + 0.05, 0.09 * s, 0.26 * s, t) + J.rond(m + 0.12 * s, n - 0.1 * s, Z + 0.05, 0.07 * s, 0.4 * s, C.or); // distillerie
    case 3: return o + J.faite(A, D, Z, w2, w2, 0.26 * s, "#8fd0c0", "#cfeee2"); // serre
    case 4: return o + J.faite(A, D, Z, w2, w2, 0.2 * s, t, c) + J.drapeau(m, n, 0.45 * s, C.or, "fete", Z + 0.16 * s); // théâtre
    case 5: return o + J.bloc(A, D, Z, w2 * 0.34, w2, 0.2 * s, t) + J.bloc(A + w2 * 0.66, D, Z, w2 * 0.34, w2, 0.2 * s, t); // porte des langues
    case 6: return o + J.bloc(A, D, Z, w2, w2, 0.07 * s, t) + J.faite(A, D, Z + 0.07 * s, w2, w2, 0.14 * s, C.mur, t); // musée
    default: return o + J.faite(A, D, Z, w2, w2 * 0.5, 0.15 * s, t, c) + J.faite(A, D + w2 * 0.5, Z, w2, w2 * 0.5, 0.15 * s, t, c); // atelier
  }
}
export function construction(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.ConstructionView, top = p.grand ? 74 : 54, I = damier(p, 4, 4, top, p.grand ? 46 : 24), u = I.u, plan = p.pris("plan"), at = p.pris("at");
  p.decor(ciel(W, H, { haut: "#8a6bb8", bas: "#ffd0a0", astre: "#ffdd92", seed: 9, niveau: 0.62 }));
  const c = I.xy(2, 2); p.pose("sol", c.x - 4 * u - 6, c.y - 2 * u - 6, 8 * u + 12, 4 * u + u * 1.5 + 12, I.ile(-0.06, -0.06, 4.12, 4.12, "#c9b58a", { seed: 3, fond: 0.95 }), 4, { flotte: 0 });
  w.sol.forEach((q, i) => {
    const { x, y } = dansCase(I, i, 4), xy = I.xy(x + 0.5, y + 0.5), sel = at === i, libre = q.b === P.LIBRE, open = typeof plan === "number" ? w.open[plan]!.includes(i) : w.open.some((o) => o.includes(i)), b0 = sel && libre && typeof plan === "number" ? w.plans[plan]! : q.b;
    let b = I.poly([[x + 0.04, y + 0.04], [x + 0.96, y + 0.04], [x + 0.96, y + 0.96], [x + 0.04, y + 0.96]], i === w.belvedere ? "#f4cf78" : mix("#dccb9e", "#b8cf8a", (i * 5) % 3 ? 0.3 : 0.75)); if (sel) b += lisere(I, x, y, 0.9, C.or, 3); else if (open && m.can) b += lisere(I, x, y, 0.86, C.creme, 1.4);
    if (q.b === P.ROCHER) { const X = x + 0.5, Y = y + 0.5; b += I.pointe(X - 0.36, Y - 0.3, 0, 0.5, 0.5, 0.5, C.roche) + I.pointe(X - 0.02, Y - 0.04, 0, 0.36, 0.36, 0.3, mix(C.roche, C.indigo, 0.25)); }
    else if (q.b >= 0 && q.etages) b += batiment(I, x + 0.5, y + 0.5, q.b, q.etages);
    else if (q.b >= 0) b += I.bloc(x + 0.24, y + 0.24, 0, 0.52, 0.52, 0.1, "#e6d2b8") + [0, 1, 2].map((k) => I.bloc(x + 0.3 + k * 0.14, y + 0.3, 0.1, 0.05, 0.05, 0.34, C.bois)).join("");
    if (sel && libre && b0 >= 0) b += `<g opacity=".55">${batiment(I, x + 0.5, y + 0.5, b0, 1)}</g>`;
    p.pose(`lot${i}`, xy.x - u - 2, xy.y - u * 1.5, 2 * u + 4, u * 2.1, b, 10 + (x + y) * 2); p.ancre(`t${i}`, xy.x, xy.y - u * 0.3);
    if (q.b >= 0 && q.etages < w.floors && q.pierres > 0) p.pose(`pi${i}`, xy.x - u * 0.45, xy.y + u * 0.28, u * 0.9, 6, p.barre(xy.x - u * 0.45, xy.y + u * 0.28, u * 0.9, 5, q.pierres / w.besoin, C.corail), 50);
    if (libre && !sel) p.texte(`n${i}`, nomPlace(i, 4), xy.x, xy.y, 10, { c: i === w.belvedere ? "#7a4a10" : "#5d5838", max: u, halo: "#e6dcb4" }); p.zone(`at${i}`, { at: i }, xy.x, xy.y, u * 0.95, u * 0.48, { ok: open, sel, losange: true });
  });
  // le charme de la ville, et la cible à atteindre
  const bw = Math.min(W * 0.5, 320), bx = (W - bw) / 2, by = p.grand ? 18 : 14; p.pose("charme", bx, by, bw + 2, 14, p.barre(bx, by, bw, 12, w.charme / w.but, C.or), 50); p.plaque("charme:t", `${m.mots.charme} ${w.charme} / ${w.but}`, W / 2, by + 28, { s: 11.5, max: W * 0.7 }); p.ancre("but", W / 2, by + 6); p.quai(); return p.fini();
}

// ───── la grande menace ─────
/** Le Grondeur : une montagne de nuages, deux yeux de braise, une gueule de vent. */
export function grondeur(w: number, vie: number, colere: boolean): string {
  const h = w * 0.62, a = colere ? "#7a4f94" : "#7d78b4", b = colere ? "#3a1f52" : "#3f3670", eye = colere ? "#ff6a2a" : "#ffb04a", ex = [0.37, 0.61];
  return feuille(w, h, `<g transform="translate(0 ${r1(h * 0.1)})">${nuage(w, h * 0.9, 21, a, b)}</g><g transform="translate(${r1(w * 0.14)} 0)">${nuage(w * 0.7, h * 0.78, 34, mix(a, "#fff3da", 0.2), mix(b, a, 0.3))}</g>${ex.map((k, i) => `<path d="M${r1(w * (k - 0.07))} ${r1(h * (0.46 + (i ? 0.05 : -0.03)))}L${r1(w * (k + 0.07))} ${r1(h * (0.46 + (i ? -0.03 : 0.05)))}l${r1(-w * 0.03)} ${r1(h * 0.1)}h${r1(-w * 0.07)}z" fill="${eye}"/><circle cx="${r1(w * k)}" cy="${r1(h * 0.53)}" r="${r1(w * 0.012)}" fill="${C.nuit}"/>`).join("")}<path d="M${r1(w * 0.36)} ${r1(h * 0.7)}q${r1(w * 0.13)} ${r1(h * (colere ? 0.2 : 0.12))} ${r1(w * 0.27)} 0l${r1(-w * 0.04)} ${r1(h * 0.03)}l${r1(-w * 0.03)} ${r1(-h * 0.03)}l${r1(-w * 0.04)} ${r1(h * 0.05)}l${r1(-w * 0.04)} ${r1(-h * 0.04)}l${r1(-w * 0.04)} ${r1(h * 0.04)}z" fill="${C.nuit}"/>${vie < 0.5 ? `<path d="M${r1(w * 0.72)} ${r1(h * 0.3)}l${r1(w * 0.06)} ${r1(h * 0.1)}l${r1(-w * 0.03)} ${r1(h * 0.02)}l${r1(w * 0.05)} ${r1(h * 0.14)}" fill="none" stroke="${eye}" stroke-width="2"/>` : ""}`);
}
export function menace(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.MenaceView, haut = p.grand ? H * 0.26 : Math.max(66, H * 0.22), I = damier(p, P.LARGE, P.HAUT, haut, p.grand ? 40 : 14, 78), u = I.u, k = 0.88, e = (1 - k) / 2, act = p.pris("act"), at = p.pris("at"), now = [w.chemin[0]![0], ...(w.gronde ? [w.chemin[0]![1]] : [])];
  p.decor(ciel(W, H, { haut: "#2c2358", bas: "#b2668c", mer: "#e6b7c2", merOmbre: "#7d5a94", seed: 13, niveau: 0.66 }));
  w.brume.forEach((dark, i) => {
    const { x, y } = dansCase(I, i, P.LARGE), xy = I.xy(x + 0.5, y + 0.5), sel = at === i && act !== "harpon", cible = now.includes(i), soon = w.chemin.slice(1).findIndex((c) => c[0] === i), sh = w.paravent[i]!, rl = w.relance[i]!; let b = I.ile(x + e, y + e, k, k, dark ? "#6f668f" : C.herbe, { seed: i + 30, fond: 0.34, terre: dark ? "#5a4f7c" : C.terre }); if (cible) b += lisere(I, x, y, k - 0.04, C.braise, 3); if (sel) b += lisere(I, x, y, k - 0.16, C.or, 3);
    if (!dark) b += I.bloc(x + 0.3, y + 0.24, 0, 0.16, 0.16, 0.3, C.mur) + I.bloc(x + 0.28, y + 0.22, 0.3, 0.2, 0.2, 0.14, C.or, "#ffe9a8") + I.pointe(x + 0.26, y + 0.2, 0.44, 0.24, 0.24, 0.18, C.tuile) + I.arbre(x + 0.7, y + 0.3, 0.55);
    if (sh > 0) { const q = Math.min(1, sh / w.besoin), N = 3; for (let j = 0; j < N; j++) if (q > j / N) b += I.bloc(x + 0.12 + j * 0.26, y + 0.8, 0, 0.22, 0.05, 0.4, C.bois); }
    p.pose(`ile${i}`, xy.x - u - 2, xy.y - u * 1.15, 2 * u + 4, u * 2.2, b, 10 + (x + y) * 2, { flotte: 1.2 }); if (dark) p.image(`brume${i}`, feuille(u * 1.7, u * 0.8, nuage(u * 1.7, u * 0.8, i + 3, "#cfc5e0", "#8f86ab")), xy.x - u * 0.85, xy.y - u * 0.72, 11 + (x + y) * 2, { flotte: 2, alpha: 0.9 });
    p.ancre(`t${i}`, xy.x, xy.y - u * 0.2); p.plaque(`n${i}`, `${nomPlace(i, P.LARGE)} ${p.sujet(w.sujets[i])}`, xy.x, xy.y + u * 0.2, { max: u * 1.86, sel, s: 10.5, ...(dark ? { fond: "#cfc5e0" } : {}) });
    if (rl > 0) p.pose(`rl${i}`, xy.x - u * 0.45, xy.y - u * 0.16, u * 0.9, 6, p.barre(xy.x - u * 0.45, xy.y - u * 0.16, u * 0.9, 5, rl / w.besoin, C.or), 50);
    // le calendrier de son passage : 1 tout de suite, puis 2 et 3
    const rank = cible ? 1 : soon >= 0 ? soon + 2 : 0; if (rank) { const s = p.grand ? 26 : Math.min(18, u * 0.36), X = xy.x + u * 0.06, Y = xy.y - u * 0.4; p.pose(`cible${i}`, X - s / 2, Y - s / 2, s, s, `<circle cx="${r1(X)}" cy="${r1(Y)}" r="${s / 2}" fill="${rank === 1 ? C.braise : "#8a5a9a"}"/>`, 52); p.texte(`cible${i}:n`, String(rank), X, Y, p.grand ? 12 : 11.5, { c: C.creme, z: 62 }); }
    p.zone(`at${i}`, { at: i }, xy.x, xy.y, u * 0.95, u * 0.48, { sel, losange: true });
  });
  // il se tient au-dessus de l'île qu'il vise, dans le ciel, sans rien cacher
  const bw = Math.min(W * 0.36, haut * 1.45, 330), t = dansCase(I, now[0]!, P.LARGE), tx = Math.max(bw / 2 + 4, Math.min(W - bw / 2 - 4, I.xy(t.x + 0.5, t.y + 0.5).x)), q = w.vie / w.max; p.image("grondeur", grondeur(bw, q, w.gronde), tx - bw / 2, Math.max(2, haut * 0.9 - bw * 0.62), 6, { flotte: 4 }); p.ancre("boss", tx, haut * 0.96 - bw * 0.3);
  const L = Math.min(W * 0.42, 300), left = tx > W / 2, lx = left ? 8 : W - L - 10; p.pose("vie", lx, 8, L + 2, 14, p.barre(lx, 8, L, 11, q, C.corail, "#8c7fb0"), 50); p.plaque("vie:t", m.mots.grondeur, lx + L / 2, p.grand ? 36 : 30, { s: 11, max: L });
  const hr = Math.max(52, W * 0.15), hx = left ? hr + 4 : W - hr - 6, hy = haut - (p.grand ? 26 : 12); p.plaque("harpon", `${m.mots.harpon} ${p.sujet(w.sujets[P.PLACES])}`, hx, hy, { signe: "harpon", teinte: C.corail, max: Math.max(104, W * 0.3), sel: act === "harpon", s: 11 }); p.zone("harpon", { act: "harpon" }, hx, hy, hr, 18, { sel: act === "harpon" });
  p.quai(); return p.fini();
}

// ───── le monde vivant ─────
const SOL = [C.eau, "#79ab5c", "#e9c25a", "#d9b98e", "#efd9a6", "#b5a3b0"] as const;
export function parcelle(I: Iso, x: number, y: number, k: number, seed: number): string {
  const X = x + 0.5, Y = y + 0.5, tile = I.poly([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], dessus(SOL[k]!)) + I.poly([[x + 0.03, y + 0.03], [x + 0.97, y + 0.03], [x + 0.97, y + 0.97], [x + 0.03, y + 0.97]], SOL[k]!);
  if (k === P.EAU) return tile + [0.3, 0.62].map((q, i) => { const [a, b] = I.p(x + q, y + 0.3 + i * 0.3); return `<path d="M${r1(a - I.u * 0.2)} ${b}q${r1(I.u * 0.1)} ${r1(-I.u * 0.07)} ${r1(I.u * 0.2)} 0t${r1(I.u * 0.2)} 0" fill="none" stroke="#dff4f2" stroke-width="1.600" stroke-linecap="round"/>`; }).join("");
  if (k === P.FORET) return tile + I.arbre(X - 0.26, Y - 0.2, 0.85) + I.arbre(X + 0.2, Y - 0.26, 0.75, C.mousse) + I.arbre(X - 0.02, Y + 0.16, 0.95);
  if (k === P.CHAMP) return tile + [0, 1, 2, 3].map((i) => I.bloc(x + 0.1, y + 0.1 + i * 0.22, 0, 0.8, 0.09, 0.1, i % 2 ? "#d9a03a" : "#f0cf6a")).join("");
  if (k === P.VILLAGE) return tile + I.maison(X - 0.2, Y - 0.18, 0.72, C.tuile) + I.maison(X + 0.18, Y + 0.14, 0.8, C.indigo);
  if (k === P.ROC) return tile + I.pointe(X - 0.36, Y - 0.3, 0, 0.56, 0.56, 0.5, C.roche) + I.pointe(X + 0.02, Y, 0, 0.36, 0.36, 0.3, mix(C.roche, C.indigo, 0.25));
  return tile + [0, 1].map((i) => { const [a, b] = I.p(x + 0.3 + alea(seed + i) * 0.4, y + 0.3 + alea(seed * 3 + i) * 0.4); return `<path d="M${r1(a - I.u * 0.18)} ${b}q${r1(I.u * 0.18)} ${r1(-I.u * 0.1)} ${r1(I.u * 0.36)} 0" fill="none" stroke="${mix(SOL[4], C.terre, 0.4)}" stroke-width="1.500"/>`; }).join("");
}
export function vivant(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.VivantView, top = p.grand ? 74 : 50, I = damier(p, P.L5, P.H4, top, p.grand ? 50 : 26, 84), u = I.u, pr = p.pris("p"), at = p.pris("at"), mid = I.xy(P.L5 / 2, P.H4 / 2);
  p.decor(ciel(W, H, { haut: "#4f8fb8", bas: "#ffe0b0", astre: "#fff3cf", mer: "#fff8ea", merOmbre: "#f0b9a4", seed: 17, niveau: 0.64 }));
  p.pose("sol", mid.x - 4.5 * u - 6, mid.y - 2.25 * u - 6, 9 * u + 12, 4.5 * u + u * 1.5 + 12, I.ile(-0.05, -0.05, P.L5 + 0.1, P.H4 + 0.1, "#cdb98c", { seed: 6, fond: 1 }), 4);
  w.sol.forEach((s, i) => {
    const { x, y } = dansCase(I, i, P.L5), xy = I.xy(x + 0.5, y + 0.5), sel = at === i, open = typeof pr === "number" ? w.open[pr]!.includes(i) : w.open.some((o) => o.includes(i)), next = w.suite.find((q) => q.at === i), ch = w.chantier.filter((q) => q.at === i).sort((a, b) => b.n - a.n)[0];
    p.pose(`lot${i}`, xy.x - u - 2, xy.y - u * 1.1, 2 * u + 4, u * 1.75, parcelle(I, x, y, s, i) + (sel ? lisere(I, x, y, 0.9, C.or, 3.2) : open && m.can && typeof pr === "number" ? lisere(I, x, y, 0.84, C.creme, 1.8) : ""), 10 + (x + y) * 2); p.ancre(`t${i}`, xy.x, xy.y - u * 0.15);
    p.texte(`n${i}`, nomPlace(i, P.L5), xy.x, xy.y + u * 0.3, 10, { c: C.encre, max: u, halo: C.creme });
    if (ch) p.pose(`ch${i}`, xy.x - u * 0.4, xy.y + u * 0.06, u * 0.8, 6, p.barre(xy.x - u * 0.4, xy.y + u * 0.06, u * 0.8, 5, ch.n / w.besoin, C.corail), 50); if (ch) p.pastille(`chi${i}`, PROJET[ch.p]!, xy.x, xy.y - u * 0.22, p.grand ? 26 : 17, C.corail, 51);
    if (next && !ch) p.pastille(`su${i}`, next.en === P.SABLE ? "vent" : "foret", xy.x + u * 0.42, xy.y - u * 0.1, p.grand ? 24 : 16, next.en === P.SABLE ? "#b5563a" : C.foret, 51); p.zone(`at${i}`, { at: i }, xy.x, xy.y, u * 0.95, u * 0.48, { ok: open, sel, losange: true });
  });
  const sg: Nom[] = ["foret", "village", "champ"], step = Math.min(W / 3.3, 170), y0 = p.grand ? 26 : 16; sg.forEach((n, i) => { const ok = w.compte[i]! >= w.but[i]!; p.plaque(`but${i}`, `${w.compte[i]} / ${w.but[i]}`, W / 2 + (i - 1) * step, y0, { signe: n, teinte: ok ? C.foret : C.corail, s: 12.5, max: 110, ...(ok ? { fond: "#d6eccd" } : {}) }); }); p.ancre("but", W / 2, y0);
  p.plaque("vent", w.vent === 0 ? m.mots.dans(0) : m.mots.dans(w.vent), W / 2, y0 + (p.grand ? 32 : 21), { signe: "vent", teinte: "#5a7fa8", s: 10.5, max: W * 0.7 }); p.quai(); return p.fini();
}
