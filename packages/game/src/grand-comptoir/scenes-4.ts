/** Tour, plateau et bureau : la course au million, la double ou rien, le contrat. */
import type { comptoir } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import type { Mot } from "./mots";
import { COFFRE, JETON, VERROU, pile } from "./objets";
import { dit, ici, nombre, pluie, qui, rates, reussites, type Planche, type Scene, type Temps } from "./planche";

const sol = (p: Planche) => p.H - p.t(8, 16);
const palier = (p: Planche, k: number, n: number) => sol(p) - ((sol(p) - p.t(18, 28)) * k) / n;
export const million: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.MillionView, k = p.m.pick as { monte: number } | { verrou: true } | null, { W } = p, n = w.paliers.length, bas = sol(p), eh = (bas - p.t(18, 28)) / n, z = Math.min(p.t(12, 17), eh * 0.62), tw = p.t(W * 0.42, W * 0.36), tx = p.t(W * 0.3, W * 0.36), moi = p.moi, mh = Math.min(p.t(48, 76), eh * 2.1), th = Math.min(p.t(26, 44), eh * 1.18);
    p.fond("tour", (a, b) => L.tour(a, b, bas));
    w.paliers.forEach((v, i) => {
      const y = palier(p, i, n), on = i <= w.ou, vise = !!k && "monte" in k && i > w.ou && i <= w.ou + k.monte, fixe = w.fixes.includes(i), d = tw * (1 - i * 0.022);
      p.img(`e${i}`, `etage:${on ? 1 : 0}:${fixe ? 1 : 0}:${i}`, () => L.etage(d, eh, on, fixe), tx, y, { h: eh, ox: 0, oy: 1, z: 100 }); if (vise) p.box(`v${i}`, tx, y - eh, d, eh - 1, E.vermillon, { z: 104, a: 0.92 });
      p.txt(`n${i}`, nombre(v), tx + d * 0.3, y - eh / 2, z * 1.15, { c: vise ? E.clair : on ? E.encre : E.clair, max: d * 0.54 }); if (fixe) p.img(`f${i}`, "verrou", VERROU, tx + d - eh * 0.4, y - eh * 0.48, { h: eh * 0.72, z: 130 });
      const pas = i - w.ou; if (pas === 1 || pas === 2) p.touche(tx + d / 2, y - eh / 2, tw + p.t(40, 80), eh, { monte: pas }, true);
    });
    // moi à gauche de la tour, les autres à droite, chacun à son étage
    if (moi) { p.tete(moi, tx - mh * 0.6, palier(p, w.ou, n) - mh * 0.5, mh, { z: 340 }); if (w.sur > 0) p.img("mon-verrou", "verrou", VERROU, p.t(24, 60), palier(p, w.sur, n) - eh * 0.5, { h: Math.min(p.t(30, 44), eh * 1.4), z: 150 }); }
    const rang = new Map<number, number>(), place = Math.max(2, Math.floor((W - tx - tw - 6) / (th * 0.86)));
    for (const s of p.m.seats) { if (s === moi) continue; const j = w.joueurs[s.i]; if (!j) continue; const q = rang.get(j.ou) ?? 0; rang.set(j.ou, q + 1); if (q < place) p.tete(s, tx + tw + 4 + th * (0.5 + q * 0.86), palier(p, j.ou, n) - th * 0.5, th, { z: 320 - q }); }
    const bw = p.t(94, 180), vx = 4 + bw / 2, vy = p.H - p.t(24, 38), on = !!k && "verrou" in k; if (moi && w.ou > w.sur) { p.mot("verrou", p.mots.verrou, vx, vy, p.t(12, 17), { fond: on ? E.vermillon : E.clair, c: on ? E.clair : E.encre, max: bw, z: 230 }); p.touche(vx, vy, bw, 46, { verrou: true }); }
  },
  raconte(p, ev) {
    const w = p.m.world as comptoir.MillionView, n = w.paliers.length, va = (e: { s?: number; t?: number }, ms: number): Temps[] => [{ b: "bouge", id: `t${e.s}`, vers: { y: p.chez(e.s).y + palier(p, e.t ?? 0, n) - palier(p, w.joueurs[e.s ?? 0]?.ou ?? 0, n) }, ms }];
    const chute = ev.filter((e) => e.k === "retombe");
    return [...rates(p, ev), ...(chute.length ? [{ b: "son", n: "chute" } as Temps, ...chute.slice(0, 6).flatMap((e) => va(e, 420).map((t) => ({ ...t, avec: true }))), { b: "attend", ms: 460 } as Temps] : []),
      ...reussites(p, ev, ["monte-palier"], (e, moi) => [{ b: "son", n: "monte" }, ...va(e, 380).map((t) => ({ ...t, avec: !moi })), dit({ x: p.chez(e.s).x, y: palier(p, e.t ?? 0, n) - 16 }, qui(p, e.s, nombre(w.paliers[e.t ?? 0] ?? 0)), { taille: p.t(12, 16), avec: !moi })], 4), { b: "attend", ms: 180 },
      ...reussites(p, ev, ["verrou"], (e, moi) => [{ b: "son", n: "verrou" }, dit({ x: p.chez(e.s).x, y: palier(p, e.t ?? 0, n) - 20 }, qui(p, e.s, p.mots.verrou), { fond: E.encre, c: E.or, taille: p.t(12, 16), avec: !moi })], 2),
      ...(ev.some((e) => e.k === "million") ? [{ b: "son", n: "cloche" } as Temps, { b: "voile", t: p.mots.million } as Temps] : [])];
  },
};

export const double: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.DoubleView, k = p.m.pick as { sujet: number; garde: boolean } | null, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.coffre ?? 0)), z = p.t(12, 16), bas = S - p.t(14, 26), garde = !!k?.garde, libre = w.main.findIndex((x) => !x.pris);
    p.fond("plateau", (W, H) => L.plateau(W, H, bas));
    // la pile : un étage par bonne réponse, chacun deux fois plus épais que le précédent
    const cx = p.W * p.t(0.31, 0.36), haut = bas - p.t(62, 96), jet = w.etage ? Math.min(26, w.fois ** w.etage) : 0, h = Math.min(haut * 0.94, p.t(18, 30) + (haut * 0.92 * w.etage) / w.etages);
    p.box("socle", cx - p.t(52, 96), bas - 4, p.t(104, 192), 8, E.encre, { z: 110 }); if (w.etage) p.img("pile", `pile:${jet}:${w.etage}`, () => pile(jet, { w: 60, e: Math.max(4, Math.min(12, (h * 60) / (p.t(70, 120) * jet))) }), cx, bas - 2, { h, oy: 1, z: 120, a: garde ? 0.5 : 1 }); else p.img("pile", "pile:vide", JETON, cx, bas - p.t(18, 30), { h: p.t(30, 48), z: 120, a: 0.35 });
    p.grave("valeur", w.pile ? nombre(w.pile) : `+${w.pose}`, cx, Math.max(p.t(26, 44), bas - h - p.t(24, 42)), p.t(30, 52), { max: p.W * 0.4, c: w.pile ? E.encre : E.brique, filet: E.clair });
    for (let i = 1; i <= w.etages; i++) { const y = bas - (haut * 0.92 * i) / w.etages, on = i <= w.etage; p.box(`r${i}`, cx + p.t(48, 92), y, p.t(18, 30), 4, on ? E.vermillon : E.encre, { z: 112 }); p.txt(`rn${i}`, `×${w.fois ** (i - 1)}`, cx + p.t(70, 130), y, z * 0.92, { c: on ? E.vermillon : E.encre, ox: 0 }); }
    // le coffre
    const kx = p.t(40, 74), ky = p.t(40, 66); p.box("coffre-f", 4, 4, p.t(82, 142), p.t(74, 122), garde ? E.vermillon : E.encre, { z: 114 }); p.img("coffre", "coffre", COFFRE, kx + p.t(4, 0), ky - p.t(8, 12), { h: p.t(42, 72), z: 125 }); p.jetons("coffre-n", w.coffre, kx + p.t(4, 0), ky + p.t(26, 42), p.t(14, 22), { c: E.or, filet: E.encre });
    if (w.pile > 0 && libre >= 0) p.touche(kx, ky, p.t(84, 140), p.t(78, 124), { sujet: garde && k && w.main[k.sujet]?.pris ? libre : k?.sujet ?? libre, garde: !garde });
    // la main : cinq sujets, chacun sert une fois
    const g = p.W * p.t(0.6, 0.62), mw = p.W - g - 6, mh = (S - p.t(12, 24)) / w.main.length;
    w.main.forEach((x, i) => { const y = p.t(6, 12) + mh * i, on = k?.sujet === i, use = x.pris && !garde; p.img(`m${i}`, `main:${on ? 2 : use ? 1 : 0}:${p.petit ? 0 : 1}`, () => L.carton(mw, mh - 5, on ? E.vermillon : use ? E.cuivre : E.clair, E.encre, on ? E.clair : E.saumon), g, y, { h: mh - 5, ox: 0, oy: 0, z: 130 }); p.txt(`mt${i}`, use ? `${p.matiere(x.subject)} (${p.mots.depense.toLowerCase()})` : p.matiere(x.subject), g + mw / 2, y + (mh - 5) * 0.42, z * 1.05, { c: on || use ? E.clair : E.encre, max: mw - 12 }); if (!use) p.touche(g + mw / 2, y + mh / 2, mw, mh, { sujet: i, garde }); });
  },
  raconte(p, ev) {
    const c = p.ou("pile"), coffre = p.ou("coffre"), moi = (e: { s?: number }) => p.siege(e.s).me, mien = ev.filter((e) => moi(e)), garde = mien.find((e) => e.k === "coffre" && mien.indexOf(e) === 0), tombe = mien.find((e) => e.k === "pile-tombe"), rentre = (n: number): Temps[] => [{ b: "son", n: "verrou" }, pluie(c, coffre, 6), { b: "bouge", id: "pile", vers: { a: 0.15 }, ms: 120 }, dit(p.ou("coffre-n"), `+${nombre(n)}`, { fond: E.encre, c: E.or })];
    return [...(garde ? rentre(garde.n ?? 0) : []), ...(tombe ? [{ b: "son", n: "rate" } as Temps, ...p.mine(p.m.me ?? 0, "peine"), dit(p.chez(p.m.me ?? 0), p.mots.rate, { fond: E.vermillon, taille: p.t(17, 22) }), { b: "son", n: "chute" } as Temps, { b: "bouge", id: "pile", vers: { r: 78, a: 0, x: c.x + 50 }, ms: 460, ease: "Quad.easeIn" } as Temps, { b: "bouge", id: "valeur", vers: { a: 0 }, ms: 160 } as Temps] : []), ...rates(p, tombe ? ev.filter((e) => e !== tombe) : ev),
      ...reussites(p, ev, ["double"], (e, me) => (me ? [{ b: "son", n: "jeton" }, { b: "vole", de: { x: p.W * 0.7, y: p.H * 0.3 }, a: { x: c.x, y: p.ou("valeur").y + 26 }, cle: "jeton", svg: JETON, h: 24, n: 5 }, { b: "bouge", id: "pile", vers: { s: 1.1 }, ms: 130 }, { b: "bouge", id: "pile", vers: { s: 1 }, ms: 130 }, dit(p.ou("valeur"), nombre(e.n ?? 0), { taille: p.t(18, 26) })] : [dit(p.chez(e.s), `${p.siege(e.s).short} ${nombre(e.n ?? 0)}`, { taille: p.t(11, 14), avec: true })]), 5), { b: "attend", ms: 300 },
      ...mien.filter((e) => e.k === "pile-pleine").flatMap((e): Temps[] => [{ b: "rosace", ou: c, c: E.vermillon, r: 90, avec: true }, { b: "voile", t: p.mots.pleine }, ...rentre(e.n ?? 0)])];
  },
};

/** Une clause écrite en calcul, dans la langue de l'élève. */
export function formule(m: Readonly<Record<Mot, string>>, c: { k: string; n: readonly number[]; dit: number }): string {
  const [a = 0, b = 0, d = 0] = c.n;
  switch (c.k) {
    case "versements": return `${a} × ${b} = ${c.dit}`;
    case "remise": return `${b} − ${a} % = ${c.dit}`;
    case "duree": return `${m.du} ${a} ${m.au} ${b} = ${c.dit} ${m.jours}`;
    case "sacs": return `${a} × ${b} − ${d} = ${c.dit}`;
    case "partage": return `${a} ÷ ${b} = ${c.dit}`;
    case "interet": return `${a} + ${b} % = ${c.dit}`;
    default: return `${m.moyenne} ${a}, ${b}, ${d} = ${c.dit}`;
  }
}
export const contrat: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.ContratView, k = p.m.pick as { contrat: number; piege: number | null } | null, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.bourse ?? 0)), z = p.t(12, 17), haut = p.t(34, 48), pw = Math.min(p.W / 2 - 10, 400), ph = S - haut - 8;
    p.fond("bureau", (W, H) => L.bureau(W, H));
    w.bureau.forEach((c, i) => {
      const g = p.W / 2 + (i ? 5 : -5 - pw), on = k?.contrat === i, pied = p.t(38, 54), tete = p.t(36, 56), ch = (ph - pied - tete) / c.clauses.length, signe = on && k!.piege === null;
      p.img(`c${i}`, `contrat:${on ? 1 : 0}:${p.petit ? 0 : 1}`, () => L.contratPapier(pw, ph, on), g, haut, { h: ph, ox: 0, oy: 0, z: 100 }); p.jetons(`v${i}`, c.vaut, g + pw / 2, haut + tete * 0.84, p.t(15, 24), {});
      c.clauses.forEach((x, j) => { const y = haut + tete + p.t(8, 10) + ch * j, vise = on && k!.piege === j; p.box(`l${i}-${j}`, g + 9, y, pw - 22, ch - 5, vise ? E.vermillon : j % 2 ? E.saumon : E.clair, { z: 110, a: vise ? 1 : 0.86 }); p.txt(`t${i}-${j}`, formule(p.mots, x), g + pw / 2 - 2, y + (ch - 5) / 2, Math.max(9, Math.min(p.t(15, 22), ch * 0.5)), { c: vise ? E.clair : E.encre, max: pw - 32 }); p.touche(g + pw / 2, y + ch / 2 - 2, pw - 18, ch - 2, { contrat: i, piege: j }, true); });
      p.mot(`s${i}`, p.mots.signer, g + pw / 2, haut + ph - pied * 0.56, z * 1.05, { fond: signe ? E.vermillon : E.encre, c: E.clair, max: pw - 26 }); p.touche(g + pw / 2, haut + ph - pied * 0.5, pw - 18, pied, { contrat: i, piege: null });
    });
    p.jetons("bourse", w.bourse, 8, p.t(17, 25), p.t(19, 30), { ox: 0, c: E.or, filet: E.nuit });
  },
  raconte(p, ev, apres) {
    const v = apres.world as comptoir.ContratView, papier = (t: number | undefined) => ({ x: p.ou(`v${t ?? 0}-j`).x + 20, y: p.H * 0.42 });
    return [...rates(p, ev), ...ev.filter((e) => e.s !== undefined && p.siege(e.s).me && ["signe-bien", "denonce", "signe-piege", "denonce-tort"].includes(e.k)).flatMap((e): Temps[] => { const bon = e.k === "signe-bien" || e.k === "denonce", signe = e.k.startsWith("signe"); return [{ b: "son", n: "tampon" }, { b: "secoue", n: 4 }, dit(papier(e.t), signe ? p.mots.signe : p.mots.piege, { fond: E.encre, taille: p.t(20, 28) }), { b: "attend", ms: 300 }, ...p.mine(e.s, bon ? "rire" : "peine"), ...(bon ? [{ b: "son", n: "pluie" } as Temps, pluie(papier(e.t), p.ou("bourse-j"), 5), dit(p.ou("bourse"), `+${nombre(e.n ?? 0)}`)] : e.n ? [dit(p.ou("bourse"), `−${nombre(e.n)}`, { fond: E.vermillon })] : [])]; }),
      // les comptes refaits, pour tout le monde
      { b: "son", n: "papier" }, ...ev.filter((e) => e.k === "piege-montre" || e.k === "contrat-sain").flatMap((e): Temps[] => { if (e.k === "contrat-sain") return [dit({ x: papier(e.t).x, y: p.H * 0.3 }, p.mots.sain, { taille: p.t(13, 18), avec: true })]; const id = `t${e.t}-${e.n}`, c = v.hier[e.t ?? 0]?.clauses[e.n ?? 0]; return [{ b: "bouge", id: `l${e.t}-${e.n}`, vers: { a: 1 }, ms: 60, avec: true }, dit({ x: p.ou(id).x, y: p.ou(id).y + 22 }, c ? `${p.mots.piege} : ${nombre(c.juste)}` : p.mots.piege, { fond: E.vermillon, taille: p.t(15, 20), avec: true })]; }), { b: "attend", ms: 1100 },
      ...reussites(p, ev.filter((e) => !p.siege(e.s).me), ["signe-bien", "denonce"], (e) => [dit(p.chez(e.s), ici(p, e.s, `+${nombre(e.n ?? 0)}`), { taille: p.t(11, 14), avec: true })], 6)];
  },
};
