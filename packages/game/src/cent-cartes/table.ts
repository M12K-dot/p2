/**
 * La table d'un défi : où se pose chaque carte, à quelle taille, sur combien de lignes. Tout se calcule avant de
 * dessiner, du téléphone de 320 pixels au grand écran. Une carte grandit avec son texte : rien n'est jamais coupé.
 */
import type { cartes } from "@p2/pedagogy/client";
import { trousDe, type Jeu, type Rep } from "./geste";
import { coupe, largeur } from "./mesure";
import { P, TAILLE_MIN, type DefiScene, type Scene, type Trame } from "./trame";
import { Grille, type EtatCarte, rang, svg } from "./perles";

type Case = { x: number; y: number; w: number; h: number; lignes: string[]; taille: number };
const INTER = 1.24, MARGE = 9;
/** Hauteur d'une carte de `n` lignes ; sur grand écran, elle respire. */
const haut = (n: number, taille: number, large = false) => Math.max(large ? 92 : 46, Math.ceil(n * taille * INTER + (large ? 40 : 20)));
const mots = (t: string, taille: number, max: number) => t.split(/[ \n]+/).every((m) => largeur(m, taille) <= max);

/** Des textes en `c` colonnes de largeur `w` : la plus grande taille qui garde les mots entiers. */
function rangs(l: readonly string[], w: number, c: number, x0: number, y0: number, g: number, tailles: readonly number[], egal = false): { cases: Case[]; h: number; taille: number; entier: boolean } {
  let choix = tailles.at(-1)!, entier = false; for (const t of tailles) if (l.every((s) => mots(s, t, w - 20) && coupe(s, t, w - 20).length <= (t > 15 ? 4 : 6))) { choix = t; entier = true; break; }
  const lig = l.map((s) => coupe(s, choix, w - 20)), plus = Math.max(...lig.map((s) => haut(s.length, choix, tailles[0]! > 20))), cases: Case[] = []; let y = y0;
  for (let i = 0; i < l.length; i += c) { const h = egal ? plus : Math.max(...lig.slice(i, i + c).map((s) => haut(s.length, choix, tailles[0]! > 20))), n = Math.min(c, l.length - i), dx = egal ? 0 : ((c - n) * (w + g)) / 2; for (let k = 0; k < n; k++) cases.push({ x: x0 + dx + k * (w + g), y, w, h, lignes: lig[i + k]!, taille: choix }); y += h + g; }
  return { cases, h: y - y0 - g, taille: choix, entier };
}
/** La meilleure grille : de grandes lettres d'abord, puis le moins de hauteur. */
export function grille(l: readonly string[], W: number, y0: number, cible: number, o: { max?: number; x0?: number; large?: number } = {}): { cases: Case[]; h: number } {
  const L = o.large ?? W, x0 = o.x0 ?? 0, g = W < 560 ? 8 : 14, cmax = Math.max(1, Math.min(o.max ?? 5, l.length, Math.floor((L - 2 * MARGE + g) / (W < 560 ? 104 : 150)))); let bon: ReturnType<typeof rangs> | null = null, note = -Infinity;
  for (let c = 1; c <= cmax; c++) { const plein = Math.min(L - 2 * MARGE, c * 360 + (c - 1) * g), w = (plein - (c - 1) * g) / c, r = rangs(l, w, c, x0 + (L - plein) / 2, y0, g, W < 560 ? [18, 17, 16, 15, 14, TAILLE_MIN] : [24, 22, 20, 18, 16, 15]), n = r.taille * 2 - Math.max(0, r.h - cible) * 0.25 - r.h * 0.012 - (r.entier ? 0 : 30) - (l.length % c ? 1.5 : 0); if (n > note) { note = n; bon = r; } }
  return bon!;
}
/** Un plateau qu'on regarde puis qu'on cache : les mêmes cases avant et après, toutes de la même taille. */
export const colonnes = (n: number, W: number) => (W < 480 ? 2 : n <= 4 ? 2 : W < 760 ? 3 : n >= 8 ? 4 : 3);
export function plateau(l: readonly string[], W: number, y0: number, h0 = 0): { cases: Case[]; h: number; case: number } {
  const c = colonnes(l.length, W), g = W < 560 ? 7 : 12, L = Math.min(W - 2 * MARGE, c * 260 + (c - 1) * g), w = (L - (c - 1) * g) / c, r = rangs(l, w, c, (W - L) / 2, 0, g, W < 560 ? [17, 16, 15, 14, TAILLE_MIN] : [22, 20, 18, 16, 15], true), h = Math.max(r.cases[0]?.h ?? 46, h0, W < 560 ? 58 : 76);
  const cases = r.cases.map((x, i) => ({ ...x, y: y0 + Math.floor(i / c) * (h + g), h })); return { cases, h: Math.ceil(l.length / c) * (h + g) - g, case: h };
}
/** Une carte retrouvée se dévoile à la correction : ce qui est écrit dessus, à sa place. */
const devoilees = (d: DefiScene): string[] => { const f = d.fin; return d.vue.phase !== "jeu" ? [] : d.vue.table.map((x, i) => { const at = d.rep.v.indexOf(i); return x === "" && f && at >= 0 && f.justes[at] ? (f.correction[at]?.split(" → ").slice(1).join(" → ") ?? "") : x; }); };
export const memoire = (v: cartes.DefiView) => v.phase === "regard" || v.table.some((x) => x === "");

type Disposition = { H: number; cartes: Case[]; /** Relier : les têtes. Trous : la rangée. Manquante : ce qui est resté. */ autres: Case[]; etiquettes?: { t: string; x: number; y: number }[]; /** Hauteur d'une case de plateau, à garder pour la suite. */ case?: number };
const bandes = (W: number) => 6 * (W < 560 ? 4 : 6);
export const estDuel = (mode: string) => mode === "le-duel-de-reflexes";

export function dispose(d: DefiScene, W: number, o: { duel?: boolean; cible?: number; mots: { reste: string; choix: string } }): Disposition {
  const v = d.vue, b = bandes(W), petit = W < 560, y0 = b + (petit ? 10 : 18), fin = (h: number) => Math.ceil(y0 + h + b + (petit ? 12 : 18)), cible = (o.cible ?? (petit ? 380 : 520)) - 2 * b;
  if (v.phase === "regard") { const p = plateau(v.cartes, W, y0); return { H: fin(p.h), cartes: p.cases, autres: [], case: p.case }; }
  if (memoire(v)) { const p = plateau(devoilees(d), W, y0, d.case); return { H: fin(p.h), cartes: p.cases, autres: [] }; }
  const g = petit ? 8 : 14;
  if (v.forme === "signal") { const w = Math.min(W - 2 * MARGE, 520), t = [30, 28, 26, 24, 22, 20, 18, 17, 16].filter((x) => !petit || x <= 24), ligs = (s: number) => v.table.map((x) => coupe(x, s, w - 34)), s = t.find((x) => v.table.every((q) => mots(q, x, w - 34)) && ligs(x).every((q) => q.length * x * INTER <= (petit ? 150 : 210))) ?? t.at(-1)!, l = ligs(s), h = Math.max(petit ? 130 : 190, ...l.map((q) => q.length * s * INTER + 44)); return { H: fin(h + (petit ? 46 : 60)), cartes: l.map((q) => ({ x: (W - w) / 2, y: y0 + 4, w, h, lignes: q, taille: s })), autres: [] }; }
  if (v.forme === "ordre") {
    // les cartes choisies montent, dans l'ordre ; les autres attendent dessous
    const w = Math.min(W - 2 * MARGE, 620), x = (W - w) / 2, t = (petit ? [17, 16, 15, 14, TAILLE_MIN] : [20, 18, 17, 16]).find((s) => v.table.every((q) => coupe(q, s, w - 64).length <= 2)) ?? (petit ? TAILLE_MIN : 15), ordre = [...d.rep.v, ...v.table.map((_, i) => i).filter((i) => !d.rep.v.includes(i))], out: Case[] = []; let y = y0;
    for (const [k, i] of ordre.entries()) { const l = coupe(v.table[i]!, t, w - 64), h = haut(l.length, t) + (petit ? 0 : 10); if (k === d.rep.v.length && k > 0) y += petit ? 10 : 14; out[i] = { x, y, w, h, lignes: l, taille: t }; y += h + (petit ? 6 : 8); } return { H: fin(y - y0 + 14), cartes: out, autres: [] };
  }
  if (v.forme === "trous") {
    const cote = !petit && W >= 700, L = cote ? W * 0.56 : W, w = Math.min(L - 2 * MARGE, 560), x = (L - w) / 2, t = (petit ? [16, 15, 14, TAILLE_MIN] : [19, 18, 17, 16]), tous = [...v.rangee!.filter((s): s is string => s !== null), ...v.table], s = t.find((q) => tous.every((z) => coupe(z, q, w - 64).length <= 2)) ?? t.at(-1)!, autres: Case[] = [], tr = trousDe(v); let y = y0;
    v.rangee!.forEach((q, i) => { const pris = q === null ? d.rep.v[tr.indexOf(i)]! : -1, l = q !== null ? coupe(q, s, w - 64) : pris >= 0 ? coupe(v.table[pris]!, s, w - 64) : [], h = haut(Math.max(1, l.length), s) + (petit ? 0 : 6); autres.push({ x, y, w, h, lignes: l, taille: s }); y += h + 6; });
    const gr = cote ? grille(v.table, W, y0, cible, { x0: W * 0.56, large: W * 0.44 - 6, max: 1 }) : grille(v.table, W, y + 12, 200, { max: 2 }); return { H: fin(Math.max(y - y0, cote ? gr.h : y - y0 + 12 + gr.h)), cartes: gr.cases, autres };
  }
  if (v.forme === "relier") {
    const lt = petit ? 0.4 : 0.36, wt = W * lt - MARGE, xc = W * (petit ? 0.53 : 0.56), wc = W - xc - MARGE, T = petit ? [16, 15, 14, TAILLE_MIN] : [20, 18, 17, 16], te = rangs(v.lectures.map((x) => x.lu), wt, 1, MARGE, y0, petit ? 12 : 20, T), ca = rangs(v.table, wc, 1, xc, y0, g, T), h = Math.max(te.h, ca.h), cale = (r: { cases: Case[]; h: number }) => { const jeu = r.cases.length > 1 ? Math.min(60, (h - r.h) / (r.cases.length - 1)) : 0, dy = (h - r.h - jeu * (r.cases.length - 1)) / 2; return r.cases.map((z, i) => ({ ...z, y: z.y + dy + jeu * i })); };
    return { H: fin(h), cartes: cale(ca), autres: cale(te) };
  }
  if (o.duel && v.table.length === 9) { const c = petit ? 1 : 3, x0 = petit ? 26 : 0, w = petit ? W - x0 - MARGE : (Math.min(W - 2 * MARGE, 860) - 2 * g) / 3, r = rangs(v.table, w, c, petit ? x0 : (W - 3 * w - 2 * g) / 2, y0, 6, petit ? [17, 16, 15, 14, TAILLE_MIN] : [22, 20, 18, 16], true), e = petit ? 8 : 12; return { H: fin(r.h + 2 * e), cartes: r.cases.map((z, i) => ({ ...z, y: z.y + Math.floor(i / 3) * e })), autres: [] }; }
  const et: { t: string; x: number; y: number }[] = []; let y = y0, autres: Case[] = [];
  if (v.reste?.length) { et.push({ t: o.mots.reste, x: W / 2, y: y + 9 }); const r = grille(v.reste, W, y + 24, 150, { max: petit ? 3 : 5 }); autres = r.cases; y += 24 + r.h + 14; et.push({ t: o.mots.choix, x: W / 2, y: y + 9 }); y += 24; }
  const r = grille(v.table, W, y, Math.max(200, cible - (y - y0)), { max: v.forme === "cueillir" ? 2 : 5 }); return { H: fin(y - y0 + r.h), cartes: r.cases, autres, etiquettes: et };
}

/** Un fil de perles tendu entre deux points. */
export const fil = (dx: number, dy: number, c: string) => { const L = Math.hypot(dx, dy), n = Math.max(2, Math.round(L / 7)), w = Math.abs(dx) + 12, h = Math.abs(dy) + 12, k = 6.4, x0 = 6, y0 = dy < 0 ? h - 6 : 6; return svg(w, h, rang(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, creux = Math.sin(Math.PI * t) * 5; return { x: (x0 + dx * t) / k - 0.5, y: (y0 + dy * t + creux * (dy < 0 ? -0.2 : 0.2)) / k - 0.5, c: i % 5 === 4 ? P.ivoire : c }; }), k)); };
const FILS = [P.corail, P.cobalt, P.ocre, P.lagon] as const;

/** Dessine le défi en cours : mêmes cartes pour tous les modes, chacun avec ses bandes, son dos et sa façon de jouer. */
export function dessineTable(p: Trame, s: Pick<Scene, "haut" | "bas" | "dos">, d: DefiScene): void {
  const v = d.vue, duel = estDuel(p.m.mode), r = dispose(d, p.W, { duel, mots: { reste: p.mots.reste, choix: p.mots.laquelle } }), rep: Rep = d.rep, f = d.fin ?? null, can = !f; p.fond(s.haut, s.bas);
  const dy = Math.max(0, Math.round((p.H - r.H) / 2)), put = (id: string, c: Case, o: Parameters<Trame["carte"]>[5]) => p.carte(id, c.x, c.y + dy, c.w, c.h, { lignes: c.lignes, taille: c.taille, ...o });
  const pastille = (id: string, t: string, c: Case, fond: string, coin = false) => { const q = p.t(24, 30), x = coin ? c.x + c.w - 4 : c.x + 24, y = c.y + dy + (coin ? 2 : c.h / 2); p.box(`${id}-f`, x - q / 2, y - q / 2, q, q, fond, { z: 150 }); p.txt(id, t, x, y, q * 0.62, { c: P.ivoire, z: 151 }); };
  if (v.phase === "regard") { r.cartes.forEach((c, i) => put(`c${i}`, c, v.cartes[i] ? {} : { lignes: undefined, dos: s.dos, etat: "eteinte" })); return; }
  const jeu = v as Jeu, bon = (k: number) => f?.justes[k] ?? false;
  if (jeu.forme === "signal") {
    const n = jeu.table.length, k = Math.min(rep.v.length, n - 1), c = r.cartes[k]!, fini = rep.v.length >= n; for (let j = Math.min(2, n - 1 - k); j > 0; j--) p.carte(`sous${k + j}`, c.x + j * 6, c.y + dy + j * 6, c.w, c.h, { dos: s.dos, z: 110 - j });
    put(`s${k}`, c, { etat: f ? (bon(k) ? "juste" : "faux") : "libre" }); if (can && !fini) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { passe: true });
    const q = p.t(18, 24), x0 = p.W / 2 - ((n - 1) * q * 1.3) / 2, y = c.y + dy + c.h + p.t(30, 38); for (let j = 0; j < n; j++) p.obj(`jet${j}`, `point:${f ? (bon(j) ? "t" : "r") : j < rep.v.length ? (rep.v[j] ? "j" : "s") : j === k ? "b" : "w"}`, () => point(f ? (bon(j) ? "t" : "r") : j < rep.v.length ? (rep.v[j] ? "j" : "s") : j === k ? "b" : "w"), x0 + j * q * 1.3, y, q); return;
  }
  if (jeu.forme === "ordre") { r.cartes.forEach((c, i) => { const at = rep.v.indexOf(i); put(`c${i}`, c, { gauche: 42, etat: f ? (bon(at) ? "juste" : "faux") : at >= 0 ? "prise" : "libre" }); if (at >= 0) pastille(`n${i}`, String(at + 1), c, f ? (bon(at) ? P.lagon : P.brique) : P.cobalt); if (can) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { carte: i }); }); return; }
  if (jeu.forme === "trous") {
    const tr = trousDe(jeu); r.autres.forEach((c, i) => { const k = tr.indexOf(i), pris = k >= 0 ? rep.v[k]! : -1; if (k < 0) put(`r${i}`, c, { gauche: 42, a: "t" }); else if (pris >= 0) put(`r${i}`, c, { gauche: 42, etat: f ? (bon(k) ? "juste" : "faux") : "prise" }); else { p.carte(`r${i}`, c.x, c.y + dy, c.w, c.h, { etat: f ? "faux" : "eteinte", t: "?" , gauche: 42, taille: 20 }); } pastille(`n${i}`, String(i + 1), c, k < 0 ? P.lagon : P.cobalt); if (can && pris >= 0) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { tete: k }); });
    r.cartes.forEach((c, i) => { if (rep.v.includes(i)) { p.box(`vide${i}`, c.x + 3, c.y + dy + 3, c.w - 6, c.h - 6, P.sable, { a: 0.5 }); return; } put(`c${i}`, c, { etat: f ? "eteinte" : "libre" }); if (can) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { carte: i }); }); return;
  }
  if (jeu.forme === "relier") {
    const t = ["r", "b", "o", "l"] as const; r.autres.forEach((c, k) => { put(`h${k}`, c, { a: t[k % 4] }); if (can) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { tete: k }); });
    r.cartes.forEach((c, i) => { const k = rep.v[i]!; put(`c${i}`, c, { etat: f ? (bon(i) ? "juste" : "faux") : rep.tenu === i ? "prise" : "libre", a: k >= 0 ? t[k % 4] : "s" }); if (can) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { carte: i }); const h = k >= 0 ? r.autres[k] : undefined; if (!h) return; const x0 = h.x + h.w + 2, y1 = h.y + dy + h.h / 2, dx = c.x - x0 - 1, e = c.y + dy + c.h / 2 - y1, s2 = fil(dx, e, FILS[k % 4]!); p.img(`f${i}`, `fil:${Math.round(dx)}:${Math.round(e)}:${k % 4}`, s2, x0 - 6, Math.min(y1, y1 + e) - 6, { h: Math.abs(e) + 12, ox: 0, oy: 0, z: 140 }); }); return;
  }
  for (const [i, e] of (r.etiquettes ?? []).entries()) p.txt(`et${i}`, e.t, e.x, e.y + dy, p.t(14, 17), { max: p.W - 16 });
  if (jeu.reste) r.autres.forEach((c, i) => put(`r${i}`, c, { etat: "eteinte", z: 100 }));
  if (duel && jeu.table.length === 9) for (let b = 0; b < 3; b++) { const a = r.cartes[b * 3]!, z = r.cartes[b * 3 + 2]!, garde = (p.m.pick as { garde?: number } | null)?.garde === b; p.box(`bande${b}`, a.x - p.t(20, 10), a.y + dy - 4, p.t(a.w + 26, z.x + z.w - a.x + 20), z.y + z.h - a.y + 8, garde ? P.jaune : [P.cobalt, P.turquoise, P.corail][b]!, { a: garde ? 0.9 : 0.28, z: 95 }); }
  const vu = devoilees(d);
  r.cartes.forEach((c, i) => {
    const at = rep.v.indexOf(i), cache = jeu.table[i] === "", trouve = cache ? vu[i] || null : null, etat: EtatCarte = f ? (at >= 0 ? (bon(at) ? "juste" : "faux") : "eteinte") : at >= 0 ? "prise" : "libre";
    if (trouve) put(`c${i}`, c, { etat }); else put(`c${i}`, c, cache ? { lignes: undefined, dos: s.dos, etat } : { etat });
    if (at >= 0 && (jeu.lectures.length > 1 || jeu.forme === "cueillir")) pastille(`n${i}`, String(at + 1), c, f ? (bon(at) ? P.lagon : P.brique) : P.cobalt, true);
    if (can) p.geste(c.x + c.w / 2, c.y + dy + c.h / 2, c.w, c.h, { carte: i });
  });
}
const point = (c: string) => new Grille(5, 5).disque(2, 2, 2, "k").disque(2, 2, 1, c);
