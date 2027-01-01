/** Écouter, ranger, assaillir, retourner. */
import type { cartes } from "@p2/pedagogy/client";
import { coupe } from "./mesure";
import { mis, type Mot } from "./mots";
import { etendard, oiseau, tambour } from "./objets";
import { Grille, P } from "./perles";
import { dit, poignee, qui, rates, reussites, type Scene, type SceneModel, type Temps } from "./trame";
import { voisins } from "./scenes-2";

export const sonore: Scene = {
  haut: "serpent", bas: "chevron", dos: 2,
  dessine(p) {
    const w = p.m.world as cartes.SonoreView, k = (p.m.pick as { n: number } | null)?.n; p.fond("serpent", "chevron", { seme: "#07706e" }); const S = p.rangee((s) => String(w.score[s.i] ?? 0)), z = p.t(13.5, 18), pas = p.W / 3, H = S - p.haut, th = Math.min(H * 0.34, p.W * 0.28), by = p.haut + H * 0.56;
    p.obj("tambour", "tambour", tambour, p.W / 2, by, th, { oy: 1, z: 110 }); p.obj("tala", "tala:lit", () => oiseau("lit"), p.W / 2, by - th * 0.86, th * 0.82, { oy: 1, z: 120 });
    for (const [i, d] of [-1, 1].entries()) for (let q = 1; q < 4; q++) p.obj(`onde${i}${q}`, `arc:${i}:${q}`, () => arc(q, d < 0), p.W / 2 + d * (th * 0.6 + q * p.t(16, 34)), by - th * 0.9, p.t(22, 40) + q * p.t(8, 16), { z: 105, a: 1 - q * 0.2 }); if (w.echo) p.mot("echo", p.mots.envers, p.W / 2, p.haut + z * 1.2, z, { fond: P.corail });
    [1, 2, 3].forEach((n, i) => { const cx = pas * (i + 0.5), on = k === n, y = S - H * 0.24, q = p.t(30, 52); if (on) p.box(`on${n}`, cx - pas / 2 + 5, y - q * 0.75, pas - 10, S - y + q * 0.7, P.jaune, { z: 104 }); for (let j = 0; j < n; j++) p.obj(`b${n}${j}`, `bulle:${n}`, () => bulle((["t", "b", "r"] as const)[n - 1]!), cx + (j - (n - 1) / 2) * q * 0.9, y, q, { z: 120 }); p.mot(`n${n}`, n > 1 ? mis(p.mots.lectures, n) : p.mots.lecture, cx, y + q * 0.8 + z * 0.3, z, { fond: on ? P.corail : P.noir, max: pas - 6 }); p.txt(`g${n}`, mis(p.mots.points, n * w.chaque[i]!), cx, y + q * 0.8 + z * 1.75, z * 0.95, { max: pas - 6 }); p.touche(cx, S - H * 0.2, pas, H * 0.4, { n }); });
  },
  raconte: (p, ev) => [...rates(p, ev), ...(ev.some((e) => e.k === "entend") ? [{ b: "son", n: "tambour" } as Temps, { b: "bouge", id: "tambour", vers: { s: 1.1 }, ms: 90 } as Temps, { b: "onde", ou: p.ou("tambour"), c: P.turquoise, r: p.W * 0.4, avec: true } as Temps, { b: "bouge", id: "tambour", vers: { s: 1 }, ms: 120 } as Temps] : []), ...reussites(p, ev, ["entend"], (e, moi): Temps[] => [poignee(p.ou("tala"), p.chez(e.s), P.turquoise, moi ? 7 : 3), { b: "son", n: "juste" }, dit(p.chez(e.s), qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(15, 20) })])],
};
const arc = (n: number, g: boolean) => { const h = 7 + n * 4, a = new Grille(4, h); for (let y = 0; y < h; y++) a.px(Math.round(Math.sin((Math.PI * y) / (h - 1)) * 2.6), y, n % 2 ? "t" : "b"); return g ? a.miroir() : a; };
const bulle = (c: string) => new Grille(9, 9).disque(4, 4, 4, "k").disque(4, 4, 3, c).px(3, 2, "w").px(2, 3, "w").losange(4, 4, 1, "w");

const marche = () => new Grille(8, 4).bloc(0, 0, 8, 4, "t").bloc(0, 0, 8, 1, "w").px(2, 2, "j").px(5, 2, "j");
export const classement: Scene = {
  haut: "pas", bas: "dent", dos: 0,
  hauteur: (_m, W) => (W < 560 ? 440 : 520),
  dessine(p) {
    const w = p.m.world as cartes.ClassementEclairView, k = (p.m.pick as { pile: number } | null)?.pile; p.fond("pas", "dent"); const S = p.rangee((s) => `${w.marches[s.i] ?? 0}/${w.but}`), z = p.t(13.5, 18), H = S - p.haut, n = 10, gauche = p.W * 0.34, lw = p.W - gauche - 10, mw = lw / n, mh = Math.min((H - p.t(50, 90)) / n, mw * 0.6), base = S - 6;
    for (let i = 0; i < n; i++) p.obj(`m${i}`, "marche", marche, gauche + mw * (i + 0.5), base - i * mh, mw / 2, { z: 105 + i }); p.obj("but", "drapeau", () => etendard("r", 1), gauche + lw - mw * 0.35, base - (n - 1) * mh - mw * 0.2, p.t(40, 76), { oy: 1, z: 104 });
    const gens = [...p.m.seats].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, p.t(8, 14)), pile = new Map<number, number>(); for (const s of [...gens].reverse()) { const e = Math.min(n - 1, Math.floor(((w.marches[s.i] ?? 0) / w.but) * (n - 1) + 0.001)), q = pile.get(e) ?? 0; pile.set(e, q + 1); const h = s.me ? p.t(36, 62) : p.t(27, 44); p.tete(s, Math.min(p.W - h / 2 - 2, gauche + mw * (e + 0.5) + (s.me ? 0 : (q % 3) * p.t(7, 12))), base - e * mh - mw * 0.25 - h / 2 - Math.floor(q / 3) * h * 0.5, h, { id: `g${s.i}`, z: s.me ? 260 : 220 + q }); }
    w.piles.forEach((x, i) => { const on = k === i, hh = H / 2, y = p.haut + hh * i, cw = Math.min(gauche - 24, p.t(62, 120)); if (on) p.box(`on${i}`, 4, y + 4, gauche - 8, hh - 6, P.jaune, { z: 92 }); for (let j = Math.min(4, x.cartes - 1); j >= 0; j--) p.carte(`p${i}${j}`, gauche / 2 - cw / 2 + j * 3, y + 10 + j * 3, cw, Math.min(hh - z * 4.3 - 14, cw * 0.72), { dos: i, z: 112 - j }); p.txt(`pn${i}`, mis(p.mots.pile, x.cartes), gauche / 2, y + hh - z * 2.55, z * 0.95, { max: gauche - 12, lignes: 2, min: 11 }); p.txt(`ps${i}`, p.matiere(x.subject), gauche / 2, y + hh - z * 0.95, z * 0.9, { max: gauche - 12, min: 10 }); p.touche(gauche / 2, y + hh / 2, gauche, hh, { pile: i }, true); });
  },
  raconte(p, ev, apres) {
    const w = apres.world as cartes.ClassementEclairView, v = p.m.world as cartes.ClassementEclairView;
    return [...rates(p, ev), ...reussites(p, ev, ["vif", "monte", "presque"], (e, moi): Temps[] => { const id = `g${e.s}`, la = p.a(id) ? p.ou(id) : p.chez(e.s); if (e.k === "presque") return [dit(la, qui(p, e.s, p.mots.presque), { fond: P.ocre, taille: p.t(13, 16) })]; const d = Math.floor(((w.marches[e.s!] ?? 0) / w.but) * 9 + 0.001) - Math.floor(((v.marches[e.s!] ?? 0) / v.but) * 9 + 0.001), mw = (p.W * 0.66 - 10) / 10, mh = Math.min((p.H - p.haut - p.bas - p.hauteurRang - p.t(50, 90)) / 10, mw * 0.6); return [...(e.k === "vif" ? [{ b: "son", n: "vole" } as Temps, { b: "onde", ou: la, c: P.jaune, r: p.t(40, 70), avec: true } as Temps] : []), ...(p.a(id) ? Array.from({ length: Math.min(moi ? 5 : 1, Math.max(0, d)) }, (_, i): Temps[] => { const f = moi ? i + 1 : d; return [{ b: "son", n: "marche" }, { b: "bouge", id, vers: { x: Math.min(p.W - 20, la.x + mw * f), y: la.y - mh * f }, ms: moi ? 170 : 220, ease: "Back.easeOut" }]; }).flat() : []), dit(p.chez(e.s), qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(15, 20) })]; }, 5), ...(ev.some((e) => e.k === "sommet" && p.siege(e.s).me) ? [{ b: "son", n: "victoire" } as Temps, { b: "bandeau", t: p.mots.sommet } as Temps] : [])];
  },
};

type BP = { carte: number; cible: number } | null;
const mainDe = (m: SceneModel, W: number) => { const w = m.world as cartes.BatailleView, n = Math.max(1, w.main.length), g = 6, petit = W < 560, cw = Math.min(260, (W - 12 - (n - 1) * g) / n), t = (petit ? [15, 14, 13] : [19, 17, 16]).find((s) => w.main.every((x) => coupe(x.lu, s, cw - 18).length <= 4 && x.lu.split(/\s+/).every((q) => coupe(q, s, cw - 18).length === 1))) ?? (petit ? 13 : 15), l = w.main.map((x) => coupe(x.lu, t, cw - 18)); return { cw, g, t, l, h: Math.max(64, Math.max(1, ...l.map((x) => x.length)) * t * 1.24 + (petit ? 46 : 58)) }; };
export const bataille: Scene = {
  haut: "damier", bas: "chevron", dos: 0,
  hauteur: (m, W) => (W < 560 ? 48 + 58 + 150 : 72 + 84 + 260) + mainDe(m, W).h,
  dessine(p) {
    const w = p.m.world as cartes.BatailleView, k = p.m.pick as BP, me = w.monCamp, M = mainDe(p.m, p.W); p.fond("damier", "chevron"); const S = p.rangee((s) => String(w.coups[s.i] ?? 0), { fond: (s) => (s.team ? "b" : "r") }), ym = S - M.h - 8, H = ym - p.haut, z = p.t(13.5, 18), pas = p.W / 6, h = Math.min(H - z * 3.2, pas * 1.35);
    for (const [c, e] of [[0, me], [1, 1 - me]] as const) { p.txt(`camp${c}`, c ? p.mots.lesleurs : p.mots.tesetendards, p.W * (c ? 0.75 : 0.25), p.haut + z, z, { max: p.W / 2 - 10 }); w.etendards[e as 0 | 1]!.forEach((x, i) => { const cx = pas * (c * 3 + i + 0.5), on = c === 1 && k?.cible === i, y = p.haut + z * 1.9; if (on) p.box(`on${i}`, cx - pas / 2 + 2, y - 2, pas - 4, h + z * 1.5, P.jaune, { z: 92 }); const part = Math.ceil((x / w.plein) * 13) / 13; p.obj(`e${c}${i}`, `etendard:${e}:${Math.round(part * 13)}`, () => etendard(e ? "b" : "r", part), cx, y + h / 2, h, { z: 110 }); p.txt(`v${c}${i}`, String(x), cx, y + h + z * 0.75, z, { max: pas - 2, c: x ? P.noir : P.brique }); if (c === 1 && x > 0) p.touche(cx, p.haut + H / 2, pas, H, { carte: k?.carte ?? 0, cible: i }, true); }); }
    p.box("mur", p.W / 2 - 1, p.haut, 2, H, P.noir, { z: 91 });
    w.main.forEach((x, i) => { const cx = p.W / 2 + (i - w.main.length / 2) * (M.cw + M.g) + M.g / 2, on = k?.carte === i, y = ym - (on ? 7 : 0); p.carte(`c${i}`, cx, y, M.cw, M.h - 4, { etat: on ? "prise" : "libre" }); p.txt(`ct${i}`, M.l[i]!.join(" "), cx + M.cw / 2, y + (M.h - 4 - p.t(24, 32)) / 2 + 4, M.t, { max: M.cw - 18, lignes: 6, z: 130 }); p.mot(`cf${i}`, `${p.matiere(x.subject)} · ${x.force}`, cx + M.cw / 2, y + M.h - p.t(20, 27), p.t(12, 15), { max: M.cw - 12, fond: on ? P.corail : P.cobalt }); p.touche(cx + M.cw / 2, ym + M.h / 2, M.cw, M.h, { carte: i, cible: k?.cible ?? w.etendards[(1 - me) as 0 | 1]!.findIndex((q) => q > 0) }, true); });
    voisins(p, (c: { cible: number }) => ({ x: pas * (3 + c.cible + 0.2), y: p.haut + H - p.t(14, 26) }), p.t(22, 36));
  },
  raconte(p, ev) {
    const w = p.m.world as cartes.BatailleView;
    return [...rates(p, ev), ...reussites(p, ev, ["assaut"], (e, moi): Temps[] => { const c = w.equipe[e.s!] === w.monCamp ? 1 : 0, id = `e${c}${e.t}`, la = p.ou(id); return [{ b: "son", n: "vole" }, { b: "vole", de: moi && p.a("c0") ? p.ou(`c${(p.m.pick as BP)?.carte ?? 0}`) : p.chez(e.s), a: la, cle: `obj:lame:${w.equipe[e.s!]}`, svg: lame(w.equipe[e.s!] ? "b" : "r").svg(6), h: p.t(26, 46), tour: 2, ms: moi ? 430 : 280 }, { b: "son", n: "coup" }, { b: "eclat", ou: la, c: [P.corail, P.jaune, P.noir], n: moi ? 14 : 7, avec: true }, { b: "bouge", id, vers: { r: 9 }, ms: 70 }, { b: "bouge", id, vers: { r: 0 }, ms: 110 }, dit(la, p.siege(e.s).me ? `−${e.n ?? 0}` : `${p.siege(e.s).short} −${e.n ?? 0}`, { fond: c ? P.lagon : P.brique, taille: p.t(14, 19) })]; }, 6), ...ev.filter((e) => e.k === "sue" && p.siege(e.s).me).map((): Temps => ({ b: "bandeau", t: p.mots.sue, c: "t" })), ...(ev.some((e) => e.k === "etendard") ? [{ b: "secoue", n: 7 } as Temps, { b: "son", n: "gong" } as Temps, { b: "bandeau", t: p.mots.tombe } as Temps] : [])];
  },
};
const lame = (c: string) => new Grille(6, 8).bloc(0, 0, 6, 8, c).cadre(0, 0, 6, 8, "w").losange(2, 3, 1, "j");

const dosSurprise = (c: string, on: boolean) => new Grille(17, 23).bloc(0, 0, 17, 23, c).cadre(0, 0, 17, 23, on ? "j" : "w").cadre(2, 2, 13, 19, on ? "r" : "j").motif(5, 6, [".wwwww.", "ww...ww", "ww...ww", ".....ww", "...www.", "..ww...", "..ww...", ".......", "..ww...", "..ww..."]);
export const surprise: Scene = {
  haut: "araignee", bas: "losange", dos: 1,
  dessine(p) {
    const w = p.m.world as cartes.SurpriseView, k = (p.m.pick as { dos: number } | null)?.dos; p.fond("araignee", "losange", { seme: "#ffc22e" }); const S = p.rangee((s) => String(w.score[s.i] ?? 0)), z = p.t(14, 19), pas = p.W / 3, H = S - p.haut, h = Math.min(H - z * 4, pas * 1.22);
    for (let i = 0; i < 3; i++) { const cx = pas * (i + 0.5), on = k === i, y = p.haut + 8 + h / 2; p.obj(`d${i}`, `surprise:${i}:${on ? 1 : 0}`, () => dosSurprise((["b", "l", "r"] as const)[i]!, on), cx, y - (on ? 5 : 0), h, { z: 110, r: (i - 1) * 2 }); p.touche(cx, p.haut + H / 2, pas, H, { dos: i }); const x = w.derniers[i]; if (x) p.mot(`x${i}`, p.mots[x as Mot], cx, S - z * 1.1, z * 0.95, { fond: "#5d554e", max: pas - 6 }); }
    p.txt("dis", p.mots.retourne, p.W / 2, p.haut + h + z * 1.5 + 6, z, { max: p.W - 12 });
  },
  raconte(p, ev, apres) {
    const l = (apres.world as cartes.SurpriseView).derniers, k = (p.m.pick as { dos: number } | null)?.dos;
    return [...rates(p, ev), { b: "son", n: "retourne" }, ...l.map((x, i): Temps => ({ b: "change", id: `d${i}`, cle: `obj:effet:${x}`, svg: effet(x).svg(6), tourne: true })), { b: "attend", ms: 320 }, ...l.map((x, i): Temps => dit(p.ou(`d${i}`), p.mots[x as Mot], { fond: k === i ? P.corail : P.noir, taille: p.t(14, 20), avec: true })), { b: "attend", ms: 520 }, ...reussites(p, ev, ["surprise"], (e, moi): Temps[] => [{ b: "son", n: "perles" }, poignee(p.ou(`d${Math.max(0, l.indexOf(e.x as never))}`), p.chez(e.s), P.jaune, moi ? 7 : 3), dit(p.chez(e.s), qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(15, 20) })]), ...ev.filter((e) => e.k === "cadeau").slice(0, 3).flatMap((e): Temps[] => [poignee(p.chez(e.s), p.chez(e.o), P.corail, 3), dit(p.chez(e.o), qui(p, e.o, `+${e.n ?? 0}`), { fond: P.corail, taille: p.t(13, 17) })])];
  },
};
/** La face d'une carte surprise : chaque effet a son image. */
export const effet = (x: string): Grille => { const g = new Grille(17, 23).bloc(0, 0, 17, 23, "w").cadre(0, 0, 17, 23, "r").cadre(1, 1, 15, 21, "j"), m: Record<string, () => unknown> = { double: () => g.disque(6, 8, 3, "j").disque(10, 14, 3, "j").px(6, 8, "r").px(10, 14, "r"), miroir: () => { for (let y = 5; y < 18; y++) g.px(8, y, "k"); g.bloc(3, 8, 4, 6, "b").bloc(10, 8, 4, 6, "t"); }, brume: () => { for (let y = 5; y < 19; y += 3) for (let i = 3; i < 14; i++) g.px(i, y + (Math.floor(i / 2) % 2), "g"); }, foule: () => { for (let i = 0; i < 9; i++) g.bloc(3 + (i % 3) * 4, 4 + Math.floor(i / 3) * 5, 3, 4, (["b", "r", "t"] as const)[i % 3]!); }, etoile: () => g.motif(4, 6, ["....j....", "....j....", "...jjj...", "jjjjjjjjj", ".jjjrjjj.", "..jjjjj..", "..jjjjj..", ".jjj.jjj.", ".jj...jj."]), eclaircie: () => { g.disque(8, 11, 3, "j"); for (const [a, b] of [[8, 5], [8, 17], [2, 11], [14, 11], [4, 7], [12, 7], [4, 15], [12, 15]] as const) g.px(a, b, "o"); }, cadeau: () => g.bloc(4, 9, 9, 8, "r").bloc(8, 9, 1, 8, "j").bloc(3, 8, 11, 2, "r").bloc(8, 8, 1, 2, "j").px(6, 6, "j").px(7, 7, "j").px(9, 7, "j").px(10, 6, "j") }; m[x]?.(); return g; };
