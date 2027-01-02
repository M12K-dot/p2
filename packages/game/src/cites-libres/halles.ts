import { cites as P } from "@p2/pedagogy/client";
import { figure, habitant, inconnu } from "./gens";
import { BIEN, EVENEMENT, JAUGE, METIER, SPEC, signe } from "./icones";
import { C, Iso, ciel, droite, feuille, gauche, mix, r1 } from "./iso";
import { Page, type Plan } from "./plan";
import type { CitesModel } from "./types";

/** Les modes qui se jouent dans une salle ou sur une place : l'auberge, l'hôtel de ville, le conseil, la halle. */
/** Une pièce vue de trois quarts : deux murs, un plancher, des fenêtres sur le soir. */
function salle(p: Page, o: { mur: string; sol: string; y0: number; fenetres?: number }): void {
  const { W, H } = p, y = o.y0, q = W / 4, L = gauche(o.mur), R = droite(o.mur); let s = `<rect width="${W}" height="${H}" fill="${o.sol}"/>`;
  for (let i = -6; i < 30; i++) { const k = i * (p.grand ? 52 : 30); s += `<path d="M${W / 2 - k * 2} ${y + 0}l${W} ${W / 2}" stroke="${droite(o.sol)}" stroke-width="1.500" opacity=".35"/>`; }
  s += `<path d="M0 0H${W / 2}V${y}L0 ${y + q}z" fill="${L}"/><path d="M${W} 0H${W / 2}V${y}L${W} ${y + q}z" fill="${R}"/><path d="M0 ${y + q - 6}L${W / 2} ${y - 6}V${y}L0 ${y + q}z" fill="${mix(L, C.nuit, 0.25)}"/><path d="M${W} ${y + q - 6}L${W / 2} ${y - 6}V${y}L${W} ${y + q}z" fill="${mix(R, C.nuit, 0.25)}"/>`;
  const n = o.fenetres ?? 2, ww = W * 0.1, wh = y * 0.62; for (let i = 0; i < n; i++) { const x = W * (0.06 + i * 0.19), t = (W / 2 - x) / 2; const yy = y * 0.16 + t * 0.55; const win = (a: number, f: number) => `<path d="M${r1(a)} ${r1(yy)}l${r1(ww * f)} ${r1((-ww / 2) * 1)}v${r1(wh)}l${r1(-ww * f)} ${r1(ww / 2)}z" fill="#ffc98f"/><path d="M${r1(a)} ${r1(yy + wh * 0.62)}l${r1(ww * f)} ${r1(-ww / 2)}v${r1(wh * 0.38)}l${r1(-ww * f)} ${r1(ww / 2)}z" fill="#f39b86"/><path d="M${r1(a + (ww * f) / 2)} ${r1(yy - ww / 4)}v${r1(wh)}M${r1(a)} ${r1(yy + wh / 2)}l${r1(ww * f)} ${r1(-ww / 2)}" stroke="${mix(o.mur, C.nuit, 0.5)}" stroke-width="3" fill="none"/>`; s += win(x, 1) + win(W - x, -1); }
  p.decor(s);
}

// ───── la guilde ─────
export function guilde(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.GuildeView, A = H - p.quaiH, g = p.grand; salle(p, { mur: "#b56a58", sol: "#c98d5c", y0: A * 0.36 }); p.ancre("but", W / 2, 20);
  if (w.spec === null) {
    const cw = Math.min((W - 24) / 3, 250), ch = A * 0.47, x0 = W / 2 - (3 * cw + 12) / 2, y = 8; w.offre.forEach((s, i) => {
      const x = x0 + i * (cw + 6), c = x + cw / 2, sel = p.pris("spec") === s; p.carte(`spec${s}`, x, y, cw, ch, { sel, z: 20 }); p.image(`spec${s}:i`, feuille(ch * 0.4, ch * 0.4, signe(SPEC[s]!, 0, 0, ch * 0.4, ["#c9683a", "#2f8f86", "#4f62b0", "#b8507a", "#6f5aa0"][s]!)), c - ch * 0.2, y + 6, 21); p.texte(`spec${s}:t`, m.mots.specs[s]!, c, y + ch * 0.55, 14, { max: cw - 10 });
      const need = P.CHARTES[s]!.flatMap((n, k) => Array.from({ length: n }, () => k)), ic = Math.min((cw - 12) / need.length, g ? 26 : 18); p.image(`spec${s}:m`, feuille(ic * need.length, ic, need.map((k, j) => signe(METIER[k]!, j * ic + 1, 1, ic - 3, C.encre)).join("")), c - (ic * need.length) / 2, y + ch * 0.74, 21); p.zone(`spec${s}`, { spec: s }, c, y + ch / 2, cw / 2, ch / 2, { sel }); p.ancre(`spec${s}`, c, y + ch / 2);
    });
    const bs = Math.min(A * 0.38, W / 4.6, 130), y2 = y + ch + (A - y - ch) / 2 + 4; w.motifs.forEach((n, i) => { const c = W / 2 + (i - 1.5) * Math.min(W / 4, 190), sel = p.pris("motif") === n; if (sel) p.pose(`motif${n}:h`, c - bs * 0.62, y2 - bs * 0.62, bs * 1.24, bs * 1.24, `<circle cx="${c}" cy="${y2}" r="${bs * 0.6}" fill="${C.or}"/>`, 20); p.blason(`motif${n}`, { nom: [0, 0], forme: i % 5, motif: n, teinte: [0, 2, 3, 4][i]! }, c, y2, bs, 21); p.zone(`motif${n}`, { motif: n }, c, y2, Math.min(W / 8, 90) - 1, bs * 0.58, { sel }); p.ancre(`motif${n}`, c, y2); }); p.quai(); return p.fini();
  }
  const need = w.charte.flatMap((n, k) => (n ? [k] : [])), miss = P.manque(w), cs = Math.min((W - 8) / need.length, 150), y0 = g ? 24 : 15; need.forEach((k, i) => { const x = W / 2 + (i - (need.length - 1) / 2) * cs, ok = !miss[k]; p.plaque(`ch${k}`, `${Math.min(w.salle[k]!, w.charte[k]!)}/${w.charte[k]}`, x, y0, { signe: METIER[k]!, teinte: ok ? C.foret : C.corail, s: 13, max: cs - 4, ...(ok ? { fond: "#d6eccd" } : {}) }); p.ancre(`m${k}`, x, y0); });
  const cw = Math.min(W / 4, 200), fh = Math.min(A * 0.42, 190), yb = y0 + (g ? 40 : 22); w.table.forEach((v, i) => {
    const x = W / 2 + (i - 1.5) * cw, sel = p.pris("v") === i, useful = miss[v.metier]! > 0, y = yb + 4; if (sel) p.pose(`v${i}:h`, x - cw / 2, y, cw, fh + 8, `<ellipse cx="${x}" cy="${y + fh * 0.52}" rx="${cw * 0.48}" ry="${fh * 0.5}" fill="${C.or}" opacity=".55"/>`, 17); p.carte(`v${i}:c`, x - cw / 2 + 3, y + fh + 2, cw - 8, A - y - fh - 10, { sel, fond: useful ? "#ffe9c9" : "#d9c6c4", z: 18 });
    p.image(`v${i}`, habitant(inconnu(v.metier * 31 + v.sujet * 7 + Math.round(v.besoin * 10)), { metier: v.metier, haut: fh }), x - (fh * 60) / 168, y + 5, 22); p.ancre(`t${i}`, x, y + fh * 0.5);
    p.plaque(`v${i}:d`, String(v.part - w.round + 1), x + cw / 2 - (g ? 30 : 20), y + (g ? 20 : 13), { signe: "sablier", teinte: v.part <= w.round ? C.corail : "#6f5aa0", s: 10.5, max: 60 }); if (v.ami !== null) p.pastille(`v${i}:a`, METIER[v.ami]!, x - cw / 2 + (g ? 22 : 14), y + (g ? 22 : 14), g ? 28 : 19, "#c4567c", 24);
    const rest = A - 8 - (y + fh + 5), ty = y + fh + 5 + rest * 0.17; p.texte(`v${i}:n`, m.mots.metiers[v.metier]!, x, ty, 12, { max: cw - 14 }); p.pose(`v${i}:b`, x - cw * 0.38, ty + rest * 0.2, cw * 0.76, 7, p.barre(x - cw * 0.38, ty + rest * 0.2, cw * 0.76, 6, v.fait / v.besoin, C.corail), 24); p.plaque(`v${i}:s`, p.sujet(w.sujets[i]), x, ty + rest * 0.55, { max: cw - 14, sel }); p.zone(`v${i}`, { v: i }, x, (y + A - 8) / 2, cw / 2 - 2, (A - 8 - y) / 2, { sel });
  }); p.quai(); return p.fini();
}

// ───── le gouvernement ─────
export function gouvernement(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.GouvernementView, A = H - p.quaiH, g = p.grand; p.decor(ciel(W, H, { haut: "#4c5aa6", bas: "#ffc79a", astre: "#ffe9b0", seed: 23, niveau: 0.5 }));
  const I = new Iso(W * 0.17, W / 2, A * 0.34); p.decor(I.ile(-1.2, -1.2, 3.1, 3.1, "#d8c3a4", { seed: 4, fond: 0.6 })); let hall = I.bloc(-1, -1, 0, 1.5, 0.7, 0.5, C.mur); for (let i = 0; i < 5; i++) hall += I.rond(-0.85 + i * 0.3, -0.24, 0, 0.055, 0.5, "#fff1da"); p.decor(hall + I.faite(-1.08, -1.08, 0.5, 1.66, 0.94, 0.3, "#6a58a6", C.mur));
  if (w.candidats.length) {
    const cw = Math.min(W / 3, 260), fh = Math.min(A * 0.6, 250), y = A * 0.06; w.candidats.forEach((f, i) => { const x = W / 2 + (i - 1) * cw, sel = p.pris("figure") === f; p.carte(`f${f}:c`, x - cw / 2 + 4, y, cw - 11, A * 0.92, { sel, fond: "#fff0dc", z: 18 }); p.image(`f${f}`, figure(f, fh), x - (fh * 60) / 168, y + 6, 22); p.texte(`f${f}:n`, m.mots.figures[f]!, x, y + fh + A * 0.08, 14, { max: cw - 16 }); const d = P.domaine(f); p.plaque(`f${f}:d`, `+${w.lead} ${m.mots.jauges[d]}`, x, y + fh + A * 0.2, { signe: JAUGE[d]!, teinte: TJ[d]!, max: cw - 16, s: 11 }); p.zone(`f${f}`, { figure: f }, x, y + A * 0.46, cw / 2 - 2, A * 0.46, { sel }); p.ancre(`f${f}`, x, y + fh / 2); }); w.jauges.forEach((_, j) => p.ancre(`t${j}`, (W * (j + 0.5)) / 4, 26)); p.ancre("chef", W / 2, A * 0.4); p.ancre("but", W / 2, A / 2); p.quai(); return p.fini();
  }
  // les quatre jauges : des colonnes de verre, le seuil à tenir marqué d'un trait
  const chief = w.chef === null ? 0 : g ? 120 : 62, jw = (W - chief - 12) / 4, top = g ? 44 : 30, jh = A * 0.34, R = Math.min(jw * 0.3, 44), soon = w.besoins[0] ?? [], next = w.besoins[1] ?? [];
  w.jauges.forEach((v, j) => {
    const x = 6 + jw * (j + 0.5), yb = top + jh, k = v / P.JAUGE_MAX, fy = yb - (jh * w.floor) / P.JAUGE_MAX, low = v < w.floor, c = TJ[j]!, ry = R * 0.5, full = Math.max(1, jh * k); p.pose(`j${j}`, x - R - 4, top - ry - 2, 2 * R + 8, jh + R + 12, `<ellipse cx="${x}" cy="${yb + 5}" rx="${R + 3}" ry="${ry + 2}" fill="${droite(C.bois)}"/><ellipse cx="${x}" cy="${yb + 1}" rx="${R + 3}" ry="${ry + 2}" fill="${C.bois}"/><path d="M${x - R} ${top}V${yb}A${R} ${ry} 0 0 0 ${x + R} ${yb}V${top}z" fill="#fff4e2" opacity=".5"/>` + `<path d="M${x - R} ${r1(yb - full)}V${yb}A${R} ${ry} 0 0 0 ${x} ${yb + ry}V${r1(yb - full + ry)}A${R} ${ry} 0 0 1 ${x - R} ${r1(yb - full)}z" fill="${mix(c, "#fff3da", 0.18)}"/><path d="M${x + R} ${r1(yb - full)}V${yb}A${R} ${ry} 0 0 1 ${x} ${yb + ry}V${r1(yb - full + ry)}A${R} ${ry} 0 0 0 ${x + R} ${r1(yb - full)}z" fill="${droite(c)}"/><ellipse cx="${x}" cy="${r1(yb - full)}" rx="${R}" ry="${ry}" fill="${mix(c, "#fff3da", 0.45)}"/><ellipse cx="${x}" cy="${top}" rx="${R}" ry="${ry}" fill="none" stroke="#fff4e2" stroke-width="1.500"/><path d="M${x - R} ${r1(fy)}A${R} ${ry} 0 0 0 ${x + R} ${r1(fy)}" fill="none" stroke="${low ? C.corail : C.encre}" stroke-width="2.500" stroke-dasharray="4 3"/>`, 20);
    p.plaque(`j${j}:t`, String(v), x, top - (g ? 26 : 17), { signe: JAUGE[j]!, teinte: c, s: 13, max: jw - 4, ...(low ? { fond: "#ffc9b8" } : {}) }); p.ancre(`t${j}`, x, yb - full);
    const now = soon.find((b) => b.j === j), after = next.find((b) => b.j === j), side = x + R * 0.1; if (now) p.plaque(`j${j}:b`, `−${now.n}`, side, yb + ry + (g ? 14 : 9), { fond: C.corail, c: C.creme, s: 11.5, max: 50 }); else if (after) p.plaque(`j${j}:b`, `−${after.n}`, side, yb + ry + (g ? 14 : 9), { fond: "#c9b4cf", s: 10.5, max: 50, signe: "sablier" });
  });
  if (w.chef !== null) { const fh = Math.min(jh * 1.25, 190); p.image("chef", figure(w.chef, fh), W - chief / 2 - (fh * 60) / 168 - 4, top + jh - fh + 12, 22); p.texte("chef:n", m.mots.figures[w.chef]!, W - chief / 2 - 4, top + jh + (g ? 30 : 20), 11, { max: chief - 4, halo: C.creme }); p.ancre("chef", W - chief / 2, top + jh * 0.5); }
  const y = top + jh + (g ? 52 : 32), ch = A - y - 8, cw = Math.min((W - 8) / 3, 280); w.projets.forEach((l, i) => {
    const x = W / 2 + (i - 1) * cw, sel = p.pris("loi") === l; p.carte(`l${l}:c`, x - cw / 2 + 3, y, cw - 9, ch, { sel, fond: "#fff0d2", z: 26 }); p.texte(`l${l}:n`, m.mots.lois[l]!, x, y + ch * 0.24, 12, { max: cw - 16, lignes: 2 });
    const fx = P.LOIS[l]!.flatMap((n, j) => (n ? [{ j, n }] : [])), ew = (cw - 12) / Math.max(2, fx.length); fx.forEach((e, k) => { const X = x + (k - (fx.length - 1) / 2) * ew, s = g ? 20 : 14; p.image(`l${l}:e${k}`, feuille(s, s, signe(JAUGE[e.j]!, 0, 0, s, TJ[e.j]!)), X - s - 1, y + ch * 0.53 - s / 2, 27); p.texte(`l${l}:v${k}`, e.n > 0 ? `+${e.n}` : `−${-e.n}`, X + 1, y + ch * 0.53, 12.5, { ax: 0, c: e.n > 0 ? "#22704f" : "#b23a26", max: ew - s }); });
    p.plaque(`l${l}:s`, p.sujet(w.sujets[i]), x, y + ch * 0.82, { max: cw - 16, sel, fond: "#ffe1b0" }); p.zone(`l${l}`, { loi: l }, x, y + ch / 2, cw / 2 - 2, ch / 2, { sel }); p.ancre(`loi${l}`, x, y + ch / 2);
  }); p.ancre("but", W / 2, top + jh / 2); p.quai(); return p.fini();
}
export const TJ = ["#d9822b", "#4f62b0", "#d0a02a", "#c4567c"] as const;

// ───── le conseil des guildes ─────
export const TE = ["#e4553c", "#2f9d80", "#3b82cc", "#914ba6"] as const;
export function conseil(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.ConseilView, A = H - p.quaiH, g = p.grand, cw = Math.min((W - 6) / 4, 230), ch = A * 0.34, pe = p.pris("e"), pa = p.pris("a"); p.decor(ciel(W, H, { haut: "#7a4f9a", bas: "#ffbf9a", seed: 31, niveau: 0.55 }));
  // les gradins
  for (let k = 0; k < 3; k++) { const y = ch + 20 + k * (A - ch) * 0.4, rx = W * (0.5 + k * 0.09), c = mix("#c9a27a", "#fff3da", 0.3 - k * 0.1); p.decor(`<path d="M${W / 2 - rx} ${y}A${rx} ${rx * 0.16} 0 0 1 ${W / 2 + rx} ${y}V${H}H${W / 2 - rx}z" fill="${droite(c)}"/><path d="M${W / 2 - rx} ${y - 7}A${rx} ${rx * 0.16} 0 0 1 ${W / 2 + rx} ${y - 7}V${H}H${W / 2 - rx}z" fill="${c}"/>`); }
  w.evs.forEach((ev, e) => {
    const x = W / 2 + (e - 1.5) * cw, sel = pe === e, n = w.soutien.filter((s) => s === e).length, s = g ? 34 : 20; p.carte(`e${e}:c`, x - cw / 2 + 3, 5, cw - 8, ch, { sel, z: 18 }); p.pose(`e${e}:h`, x - cw / 2 + 3, 5, cw - 8, 5, `<path d="M${x - cw / 2 + 3} 5h${cw - 8}v5h${-(cw - 8)}z" fill="${TE[e]}"/>`, 19); p.image(`e${e}:i`, feuille(s, s, signe(EVENEMENT[ev]!, 0, 0, s, TE[e]!)), x - s / 2, 13, 20); p.texte(`e${e}:n`, m.mots.evenements[ev]!, x, 13 + s + (ch - s - 8) * 0.24, 11, { max: cw - 14, lignes: 2 });
    const r = Math.min(4.5, (cw - 20) / (w.agree * 2.6)); p.pose(`e${e}:p`, x - w.agree * r * 1.3 - 2, 5 + ch * 0.68 - r - 1, w.agree * r * 2.6 + 4, 2 * r + 2, Array.from({ length: w.agree }, (_, k) => `<circle cx="${r1(x + (k - (w.agree - 1) / 2) * r * 2.6)}" cy="${r1(5 + ch * 0.68)}" r="${r}" fill="${k < n ? TE[e] : "#d9c9bd"}"/>`).join(""), 21); p.plaque(`e${e}:s`, p.sujet(w.sujets[e]), x, 5 + ch * 0.86, { max: cw - 14, sel, fond: "#ffe1b0" }); p.zone(`e${e}`, { e }, x, 5 + ch / 2, cw / 2 - 2, ch / 2, { sel }); p.ancre(`e${e}`, x, 5 + ch / 2);
  });
  const dw = Math.min(W / 3, 260), rows = (A - ch - 10) / 2; w.ens.forEach((en, a) => {
    const x = W / 2 + ((a % 3) - 1) * dw, y = ch + 10 + Math.floor(a / 3) * rows, sel = pa === a, fh = Math.min(rows * 0.72, 130), so = w.soutien[a]!, top = Math.max(w.max, ...w.conviction[a]!), fx = x - dw * 0.24; p.carte(`a${a}:c`, x - dw / 2 + 4, y + rows * 0.42, dw - 11, rows * 0.54, { sel, fond: a === w.mine ? "#ffe9c9" : "#f6e3d4", z: 22 + a }); p.image(`a${a}`, habitant(inconnu(a * 13 + en.motif), { camp: en.teinte, haut: fh }), fx - (fh * 60) / 168, y + rows * 0.92 - fh, 30 + a); p.blason(`a${a}:b`, en, fx + fh * 0.3, y + rows * 0.3, g ? 34 : 21, 36); p.ancre(`t${a}`, fx, y + rows * 0.4);
    const bx = x + dw * 0.0, bw = dw * 0.4, bh = Math.min(6, rows * 0.085); p.pose(`a${a}:v`, bx, y + rows * 0.52, bw, bh * 6.2, w.conviction[a]!.map((v, e) => p.barre(bx, y + rows * 0.52 + e * bh * 1.5, bw, bh, v / top, TE[e]!)).join(""), 36); if (so !== null) p.pastille(`a${a}:so`, EVENEMENT[w.evs[so]!]!, x + dw * 0.27, y + rows * 0.24, g ? 36 : 23, TE[so]!, 37); else p.texte(`a${a}:so`, "…", x + dw * 0.27, y + rows * 0.24, 16, { max: 30 });
    p.zone(`a${a}`, { a }, x, y + rows * 0.56, dw / 2 - 2, rows * 0.42, { sel });
  }); p.ancre("but", W / 2, ch / 2); p.quai({ camp: (i) => w.ens[w.camp[i]!]?.teinte }); return p.fini();
}

// ───── l'économie du monde ─────
export const TB = ["#b06a35", "#7f7a96", "#d9a02a", "#4f7fc0"] as const;
export function economie(m: CitesModel, W: number, H: number): Plan {
  const p = new Page(W, H, m), w = m.world as P.EconomieView, A = H - p.quaiH, g = p.grand, act = p.pris("act"), st = w.mine === null ? [0, 0, 0, 0] : w.stock[w.mine]!, or = w.mine === null ? -1 : w.atout[w.mine]!; p.decor(ciel(W, H, { haut: "#3f7f9c", bas: "#ffd9a0", astre: "#fff0c0", seed: 37, niveau: 0.34 }));
  const I = new Iso(W * 0.2, W / 2, A * 0.3); p.decor(I.ile(-1.6, -1.6, 4.2, 4.2, "#dcb98a", { seed: 5 }));
  const cw = Math.min((W - 6) / 3, 290), ch = A * 0.32; w.commandes.forEach((c, k) => {
    const x = W / 2 + (k - 1) * cw, sel = act === "livrer" && p.pris("c") === k, can = c.besoin.every((n, b) => st[b]! >= n), kinds = c.besoin.flatMap((n, b) => (n ? [{ n, b }] : [])), ew = (cw - 14) / Math.max(2, kinds.length), s = g ? 26 : 17; p.carte(`c${k}:c`, x - cw / 2 + 3, 5, cw - 9, ch, { sel, fond: can ? "#e2f0d2" : C.creme, z: 18 });
    kinds.forEach((e, i) => { const X = x + (i - (kinds.length - 1) / 2) * ew; p.image(`c${k}:g${i}`, feuille(s, s, signe(BIEN[e.b]!, 0, 0, s, TB[e.b]!)), X - s * 0.95, 5 + ch * 0.2 - s / 2, 19); p.texte(`c${k}:n${i}`, String(e.n), X + 3, 5 + ch * 0.2, 13, { ax: 0, c: st[e.b]! >= e.n ? "#22704f" : C.encre, max: ew - s }); });
    p.plaque(`c${k}:p`, String(c.prix), x, 5 + ch * 0.5, { signe: "ecu", teinte: "#c98a1c", s: 13, max: cw - 20, fond: "#ffe1a0" }); p.plaque(`c${k}:s`, p.sujet(w.sujets[4 + k]), x, 5 + ch * 0.82, { max: cw - 16, sel }); p.zone(`c${k}`, { act: "livrer", c: k }, x, 5 + ch / 2, cw / 2 - 2, ch / 2, { sel, ok: can }); p.ancre(`c${k}`, x, 5 + ch / 2);
  });
  // la halle : un auvent, quatre étals
  const hy = ch + 14, hh = A * 0.25, hw = Math.min(W - 12, 720), hx = (W - hw) / 2; p.pose("halle", hx - 4, hy - 4, hw + 8, hh + 8, `<path d="M${hx} ${hy + hh * 0.42}H${hx + hw}V${hy + hh}H${hx}z" fill="${mix(C.bois, "#fff3da", 0.2)}"/><path d="M${hx} ${hy + hh * 0.86}H${hx + hw}V${hy + hh}H${hx}z" fill="${droite(C.bois)}"/>` + Array.from({ length: 12 }, (_, i) => { const q = hw / 12, a = hx + i * q; return `<path d="M${r1(a + 4)} ${hy}h${r1(q * 0.98)}l${i < 6 ? -3 : 3} ${r1(hh * 0.3)}a${r1(q / 2)} ${r1(q / 3)} 0 0 1 ${r1(-q)} 0z" fill="${i % 2 ? C.creme : C.corail}"/>`; }).join(""), 24);
  p.plaque("halle:t", `${m.mots.halle(w.swap, w.swap)} · ${p.sujet(w.sujets[7])}`, W / 2, hy + hh * 0.12, { s: 11, max: hw * 0.8, z: 56 }); w.halle.forEach((n, b) => { const x = hx + hw * ((b + 0.5) / 4), y = hy + hh * 0.66, sel = act === "echanger" && p.pris("prend") === b, s = g ? 34 : 24; p.plaque(`h${b}`, String(n), x + s * 0.4, y, { signe: BIEN[b]!, teinte: TB[b]!, s: 14, max: hw / 4 - 8, sel, z: 50 }); p.zone(`h${b}`, { act: "echanger", prend: b }, x, y, hw / 8 - 2, hh * 0.3, { sel, ok: n >= w.swap }); p.ancre(`h${b}`, x, y); });
  // ses propres réserves
  const y = hy + hh + 10, sh = A - y - 6, sw = Math.min((W - 8) / 4, 210); st.forEach((n, b) => {
    const x = W / 2 + (b - 1.5) * sw, giving = act === "echanger", sel = (act === "produire" && p.pris("bien") === b) || (giving && p.pris("donne") === b), full = n >= w.store, s = Math.min(sh * 0.4, 54, sw * 0.38); p.carte(`b${b}:c`, x - sw / 2 + 3, y, sw - 8, sh, { sel, fond: "#ffe9c9", z: 30 }); p.image(`b${b}:i`, feuille(s, s, signe(BIEN[b]!, 0, 0, s, TB[b]!)), x - sw * 0.24 - s / 2, y + sh * 0.3 - s / 2, 31); p.texte(`b${b}:n`, `${n}/${w.store}`, x + sw * 0.17, y + sh * 0.3, 14, { max: sw * 0.5 }); if (b === or) p.pastille(`b${b}:o`, "etoile", x + sw / 2 - (g ? 20 : 13), y + 2, g ? 24 : 16, "#c98a1c", 33);
    p.plaque(`b${b}:s`, giving ? m.mots.biens[b]! : p.sujet(w.sujets[b]), x, y + sh * 0.76, { max: sw - 14, sel, fond: "#fff6e6" }); p.zone(`b${b}`, giving ? { donne: b } : { act: "produire", bien: b }, x, y + sh / 2, sw / 2 - 2, sh / 2, { sel, ok: giving ? n >= w.swap : !full }); p.ancre(`t${b}`, x, y + sh / 2);
  }); p.ancre("but", W / 2, ch / 2); p.quai({ score: (i) => w.scores[i] ?? 0 }); return p.fini();
}
