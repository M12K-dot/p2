/** Composer : les fils, la cueillette, les frises, le plateau partagé. */
import type { cartes } from "@p2/pedagogy/client";
import { mis } from "./mots";
import { metier, oiseau, panier, serpent } from "./objets";
import { Grille, P } from "./perles";
import { dit, perle, poignee, qui, rates, reussites, type Lieu, type Scene, type Temps, type Trame } from "./trame";

/** Les choix déjà faits par ceux qui jouent avec moi : leur tête, à l'endroit choisi. */
export function voisins(p: Trame, ou: (choix: never) => Lieu | null, h = p.t(26, 40)) { const pile = new Map<string, number>(); for (const q of p.m.picks.slice(0, 24)) { const l = ou(q.choice as never), s = p.m.seats[q.seat]; if (!l || !s) continue; const k = `${l.x}|${l.y}`, n = pile.get(k) ?? 0; pile.set(k, n + 1); if (n < 5) p.tete(s, l.x + n * h * 0.5, l.y, h, { id: `v${q.seat}`, z: 320 + n }); } }

export const correspondance: Scene = {
  haut: "losange", bas: "losange", dos: 2,
  dessine(p) {
    const w = p.m.world as cartes.CorrespondanceView, k = (p.m.pick as { table: number } | null)?.table; p.fond("losange", "losange"); const S = p.rangee((s) => String(w.score[s.i] ?? 0)), z = p.t(13.5, 18), pas = p.W / 2, H = S - p.haut, h = Math.min(H - z * 5.2, pas * 0.8);
    w.tables.forEach((x, i) => { const cx = pas * (i + 0.5), on = k === i, y = p.haut + 8 + h / 2; if (on) p.box(`on${i}`, cx - h / 2 - 6, y - h / 2 - 4, h + 12, h + 8, P.jaune, { z: 104 }); p.obj(`m${i}`, `metier:${i}`, () => metier(), cx, y, h, { z: 110 }); p.mot(`n${i}`, i ? p.mots.familles : p.mots.paires, cx, y + h / 2 + z * 1.3, z * 1.1, { fond: on ? P.corail : P.noir, max: pas - 8 }); p.txt(`s${i}`, p.matiere(x.subject), cx, y + h / 2 + z * 2.75, z, { max: pas - 8 }); p.txt(`g${i}`, `${mis(p.mots.cartes, x.cartes)}, ${mis(p.mots.parfil, x.points)}`, cx, y + h / 2 + z * 4, z * 0.9, { max: pas - 6, min: 10 }); p.touche(cx, (p.haut + S) / 2, pas, H, { table: i }); });
  },
  raconte: (p, ev) => [...rates(p, ev), ...reussites(p, ev, ["toile", "fils", "presque"], (e, moi): Temps[] => { if (e.k === "presque") return [dit(p.chez(e.s), qui(p, e.s, p.mots.presque), { fond: P.ocre, taille: p.t(13, 16) })]; const la = p.chez(e.s), m = p.ou(`m${((p.m.pick as { table?: number } | null)?.table ?? 0) ? 1 : 0}`); return [...[P.corail, P.cobalt, P.jaune].slice(0, moi ? 3 : 1).map((c): Temps => ({ b: "vole", de: m, a: la, ...perle(c), h: 11, n: moi ? 7 : 3, ms: 460, avec: true })), { b: "son", n: "fil" }, { b: "attend", ms: 300 }, ...(e.k === "toile" && moi ? [{ b: "eclat", ou: m, c: [P.corail, P.cobalt, P.jaune, P.turquoise], n: 20, avec: true } as Temps, { b: "bandeau", t: p.mots.toile } as Temps] : []), dit(la, qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(15, 20) })]; })],
};

export const interdite: Scene = {
  haut: "damier", bas: "damier", dos: 1,
  dessine(p) {
    const w = p.m.world as cartes.InterditeView, k = (p.m.pick as { n: number } | null)?.n; p.fond("damier", "damier", { seme: "#e23b2e" }); const S = p.rangee((s) => String(w.score[s.i] ?? 0)), z = p.t(13.5, 18), pas = p.W / 3, H = S - p.haut, h = Math.min(H * 0.34, pas * 0.68);
    const n = w.cartes, cw = Math.min(p.t(44, 84), (p.W - 20) / n - 6), ch = cw * 1.3, y = p.haut + p.t(10, 18); for (let i = 0; i < n; i++) p.carte(`c${i}`, p.W / 2 + (i - n / 2) * (cw + 6) + 3, y + Math.abs(i - (n - 1) / 2) * 3, cw, ch, { dos: 1, r: (i - (n - 1) / 2) * 2.5 });
    p.obj("serpent", "serpent", serpent, p.W / 2 + cw * 0.9, y + ch + 4, p.t(32, 60), { z: 140 }); p.txt("piege", w.pieges > 1 ? p.mots.pieges : p.mots.piege, p.W / 2, y + ch + p.t(32, 52), z, { max: p.W - 16 });
    w.gains.forEach((g, i) => { const cx = pas * (i + 0.5), on = k === g.n, yb = S - z * 3.1; if (on) p.box(`on${i}`, cx - pas / 2 + 5, yb - h - 4, pas - 10, h + 6, P.jaune, { z: 104 }); p.obj(`p${g.n}`, `panier:${g.n}`, () => panier(g.n), cx, yb, h, { oy: 1, z: 120 }); p.mot(`n${i}`, mis(p.mots.oser, g.n), cx, yb + z * 1.05, z, { fond: on ? P.corail : P.noir, max: pas - 6 }); p.txt(`g${i}`, mis(p.mots.points, g.points), cx, yb + z * 2.45, z * 0.95, { max: pas - 6 }); p.touche(cx, S - H * 0.28, pas, H * 0.56, { n: g.n }); });
  },
  raconte: (p, ev) => [...rates(p, ev), ...reussites(p, ev, ["cueille"], (e, moi): Temps[] => { const de = p.ou(`p${e.t}`), la = p.chez(e.s); return [...(moi ? Array.from({ length: Math.min(4, e.t ?? 2) }, (_, i): Temps => ({ b: "vole", de: p.ou(`c${i}`), a: { x: de.x, y: de.y - 20 }, cle: "obj:petite:1", svg: petite().svg(6), h: p.t(26, 44), tour: 1, ms: 300 })) : []), { b: "son", n: "carte" }, poignee({ x: de.x, y: de.y - 20 }, la, P.jaune, moi ? 6 : 3), dit(la, qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(15, 20) })]; }, 3)],
};
const petite = () => new Grille(6, 8).bloc(0, 0, 6, 8, "w").cadre(0, 0, 6, 8, "t");

/** Une frise : un long mur de cartes, rempli à mesure que la salle avance. */
const frise = (part: number, n: number, on: boolean) => { const g = new Grille(n * 6 + 1, 9).bloc(0, 0, n * 6 + 1, 9, on ? "r" : "1"), pleines = part * n; for (let i = 0; i < n; i++) { const ok = i < Math.floor(pleines + 0.001), demi = !ok && i < pleines; g.bloc(1 + i * 6, 1, 5, 7, ok ? (["b", "t", "j"] as const)[i % 3]! : demi ? "s" : "k"); if (ok) g.losange(3 + i * 6, 4, 1, "w"); else if (demi) g.px(3 + i * 6, 4, "j"); } return g; };
export const serieScene: Scene = {
  haut: "pas", bas: "pas", dos: 0,
  dessine(p) {
    const w = p.m.world as cartes.SerieView, k = (p.m.pick as { mur: number } | null)?.mur; p.fond("pas", "pas"); const S = p.rangee((s) => `+${w.apport[s.i] ?? 0}`), z = p.t(13.5, 18), H = (S - p.haut) / 3, n = p.t(9, 14), fw = Math.min(p.W - p.t(20, 60), 860);
    w.murs.forEach((x, i) => { const y = p.haut + H * i, on = k === i, part = x / w.but, fini = part >= 1; if (on) p.box(`on${i}`, 2, y + 2, p.W - 4, H - 4, P.jaune, { a: 0.55, z: 92 }); p.obj(`f${i}`, `frise:${Math.round(part * n * 2)}:${n}:${on ? 1 : 0}`, () => frise(Math.round(part * n * 2) / (2 * n), n, on), p.W / 2, y + H - p.t(8, 12), Math.min(H - z * 2.2, (fw * 9) / (n * 6 + 1)), { oy: 1, z: 110 }); const s = w.series[i]!; p.txt(`n${i}`, fini ? p.mots.finie : `${mis(p.mots.mur, i + 1)}, ${p.matiere(s.subject)}`, 12, y + z * 1.05, z, { ox: 0, max: p.W * 0.7 }); p.txt(`c${i}`, `${Math.min(x, w.but)}/${w.but}`, p.W - 12, y + z * 1.05, z, { ox: 1, max: p.W * 0.25, c: fini ? P.lagon : P.noir }); p.touche(p.W / 2, y + H / 2, p.W, H, { mur: i }, true); });
    voisins(p, (c: { mur: number }) => ({ x: p.W * 0.5, y: p.haut + H * (c.mur + 1) - p.t(20, 40) }));
  },
  raconte: (p, ev) => [...rates(p, ev), ...reussites(p, ev, ["pose"], (e, moi): Temps[] => [{ b: "son", n: "pose" }, { b: "vole", de: p.chez(e.s), a: p.ou(`f${e.t}`), cle: "obj:petite:1", svg: petite().svg(6), h: p.t(26, 44), n: Math.min(3, e.n ?? 1), ms: moi ? 440 : 300 }, { b: "eclat", ou: p.ou(`f${e.t}`), c: [P.cobalt, P.turquoise, P.jaune], n: moi ? 12 : 6, avec: true }, dit(p.ou(`f${e.t}`), p.siege(e.s).me ? `+${e.n ?? 0}` : `${p.siege(e.s).short} +${e.n ?? 0}`, { taille: p.t(14, 19) })], 5), ...(ev.some((e) => e.k === "frise-finie") ? [{ b: "son", n: "gong" } as Temps, { b: "bandeau", t: p.mots.finie } as Temps] : [])],
};

const COUL = ["r", "b", "j", "t", "o", "l"] as const;
/** Le plateau rond, un quartier par groupe ; un quartier retenu s'allume. */
const roue = (n: number, on: number, allume: readonly boolean[]) => { const g = new Grille(33, 33); for (let y = 0; y < 33; y++) for (let x = 0; x < 33; x++) { const a = x - 16, b = y - 16, d = Math.hypot(a, b); if (d > 16.3) continue; const t = ((Math.atan2(b, a) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI), k = Math.floor(t * n), f = t * n - k, bord = Math.min(f, 1 - f) * ((2 * Math.PI) / n) * d < 0.75; g.px(x, y, d > 15 ? "k" : d < 3 ? "w" : bord ? "k" : k === on && d > 12.5 ? "w" : allume[k] ? ((x + y) % 2 ? "w" : COUL[k]!) : COUL[k]!); } return g; };
export const collectif: Scene = {
  haut: "grenouille", bas: "grenouille", dos: 0,
  dessine(p) {
    const w = p.m.world as cartes.CollectifView, k = (p.m.pick as { secteur: number } | null)?.secteur ?? -1; p.fond("grenouille", "grenouille"); const S = p.rangee((s) => `+${w.apport[s.i] ?? 0}`), z = p.t(13.5, 18), H = S - p.haut, h = Math.min(H - z * 4.6, p.W * 0.72), cx = p.W / 2, cy = p.haut + z * 2.4 + h / 2; p.obj("roue", `roue:${w.secteurs}:${k}:${w.derniers.map(Number).join("")}`, () => roue(w.secteurs, k, w.derniers), cx, cy, h, { z: 110 });
    const centre = (i: number, r = 0.33): Lieu => { const a = ((i + 0.5) / w.secteurs) * 2 * Math.PI - Math.PI / 2; return { x: cx + Math.cos(a) * h * r, y: cy + Math.sin(a) * h * r }; };
    for (let i = 0; i < w.secteurs; i++) { const c = centre(i), on = k === i; p.mot(`s${i}`, on ? p.mots.secteur : String(i + 1), c.x, c.y, on ? z : z * 1.25, { fond: on ? P.noir : P.ivoire, c: on ? P.jaune : P.noir, max: h * 0.5 }); p.touche(c.x, c.y, h * 0.36, h * 0.36, { secteur: i }, h * 0.36 > 44); }
    p.mot("lampes", mis(p.mots.lampes, w.lampes).replace("{t}", String(w.but)), cx, p.haut + z * 1.2, z, { max: p.W - 20 }); const m = p.W * 0.8, q = m / w.but; for (let i = 0; i < w.but; i++) p.box(`j${i}`, p.W * 0.1 + i * q + 1, S - z * 1.3, Math.max(1, q - 2), z * 0.8, i < w.lampes ? P.jaune : P.sable, { z: 120 });
    voisins(p, (c: { secteur: number }) => centre(c.secteur, 0.5));
  },
  raconte: (p, ev) => [...rates(p, ev), ...reussites(p, ev, ["retient"], (e, moi): Temps[] => { const id = `s${e.t}`, la = p.a(id) ? p.ou(id) : p.ou("roue"); return [{ b: "son", n: "lampe" }, poignee(p.chez(e.s), la, P.ivoire, moi ? 6 : 3, !moi), ...(moi ? [{ b: "onde", ou: la, c: P.ivoire, r: p.t(40, 80) } as Temps] : [{ b: "attend", ms: 140 } as Temps])]; }, 8), ...ev.filter((e) => e.k === "secteur").flatMap((e): Temps[] => [{ b: "eclat", ou: p.ou(`s${e.t}`), c: [P.ivoire, P.jaune], n: 12, avec: true }]), ...(ev.some((e) => e.k === "plein") ? [{ b: "son", n: "gong" } as Temps, { b: "bandeau", t: p.mots.plein } as Temps] : ev.some((e) => e.k === "lampes") ? [{ b: "son", n: "perles" } as Temps, dit({ x: p.W / 2, y: p.haut + 30 }, `+${ev.find((e) => e.k === "lampes")!.n ?? 0}`, { taille: p.t(18, 26) })] : [])],
};
export { oiseau };
