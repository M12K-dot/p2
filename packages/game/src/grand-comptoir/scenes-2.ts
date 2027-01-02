/** Quai, criée et puits : les bateaux, le marché, la remontée. */
import type { comptoir } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { BATEAU, CHARIOT, NACELLE, TACHE, caisse } from "./objets";
import { dit, ici, nombre, pluie, qui, rates, reussites, type Scene, type Temps } from "./planche";

export const risque: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.RisqueView, k = p.m.pick as { bateau: number } | null, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.bourse ?? 0)), z = p.t(12, 16), eau = S * 0.74, pas = p.W / 3, gains = [`+${w.barge}`, `+${w.tresor}`, `+${w.navire}`], dessous = [p.mots.sur, p.mots.partager, p.mots.siassez.replace("{n}", String(w.equipage))], lar = [0.72, 0.62, 0.9], hier = w.journal.at(-1);
    p.fond("port", (W, H) => L.port(W, H, eau));
    [0, 1, 2].forEach((i) => {
      const cx = pas * (i + 0.5), on = k?.bateau === i, x = w.bateaux[i]!, max = Math.min(pas * lar[i]!, S * 0.62);
      p.img(`b${i}`, `bateau:${i}`, BATEAU[i]!, cx, eau + p.t(8, 14), { w: max, oy: 1, z: 110 });
      if (on) p.box(`on${i}`, cx - pas / 2 + 3, eau + p.t(11, 18), pas - 6, S - eau - p.t(14, 22), E.vermillon, { z: 108 });
      p.grave(`g${i}`, gains[i]!, cx, p.t(54, 74), p.t(24, 40), { max: pas * 0.8, c: i === 0 ? E.vert : i === 1 ? E.violet : E.vermillon, z: 215 }); p.txt(`d${i}`, dessous[i]!, cx, p.t(76, 108), z, { max: pas - 6 });
      p.mot(`m${i}`, p.matiere(x.subject), cx, eau + p.t(24, 38), z, { max: pas - 10 }); p.mot(`c${i}`, `${p.mots.rate} : ${w.mises[i] ? `−${w.mises[i]}` : 0}`, cx, eau + p.t(43, 66), z * 0.94, { fond: on ? E.vermillon : E.encre, c: E.clair, max: pas - 8 });
      if (hier) p.mot(`h${i}`, `${hier.justes[i]}/${hier.choix[i]} ${p.mots.hier}`, cx, eau + p.t(59, 92), z * 0.86, { fond: on ? E.vermillon : E.encre, c: on ? E.clair : E.lilas, max: pas - 8 });
      if (w.vent === i) p.mot("vent", `${p.mots.vent} ×1,5`.replace(",", p.mots.toi === "You" ? "." : ","), cx, p.t(32, 34), z * 0.95, { fond: E.encre, c: E.or, max: pas });
      p.touche(cx, S / 2, pas, S, { bateau: i });
    });
    if (w.vent === null) { p.img("brume", "brume", () => L.brume(900, 200), p.W / 2, S * 0.5, { w: p.W * 1.02, z: 150, a: 0.9 }); p.mot("vent", p.mots.brume, p.W / 2, p.t(32, 34), z, { fond: E.clair }); }
    p.jetons("bourse", w.bourse, 8, p.t(15, 26), p.t(17, 28), { ox: 0 });
  },
  raconte(p, ev, apres) {
    const w = p.m.world as comptoir.RisqueView, v = ev.find((e) => e.k === "vent")?.t ?? 0, quai = ev.find((e) => e.k === "reste-a-quai"), reussi = [0, 1, 2].filter((i) => ev.some((e) => e.k === "debarque" && e.t === i)); void apres;
    return [...(w.vent === null ? [{ b: "bouge", id: "brume", vers: { a: 0, x: p.W * 0.9 }, ms: 380 } as Temps, dit({ x: p.ou(`b${v}`).x, y: p.t(40, 60) }, p.mots.vent, { fond: E.encre, c: E.or })] : []), ...rates(p, ev, ["passe-pas"]),
      ...(quai ? [{ b: "bouge", id: "b2", vers: { r: -3 }, ms: 120 } as Temps, { b: "bouge", id: "b2", vers: { r: 0 }, ms: 160 } as Temps, dit({ x: p.ou("b2").x, y: p.ou("b2").y - 30 }, `${p.mots.quai} : ${quai.n}/${quai.o}`, { fond: E.encre, taille: p.t(14, 18) }), { b: "attend", ms: 260 } as Temps] : []),
      ...(reussi.length ? [{ b: "son", n: "eau" } as Temps, ...reussi.map((i): Temps => ({ b: "bouge", id: `b${i}`, vers: { x: p.ou(`b${i}`).x + p.W * 0.06, r: 2 }, ms: 420, avec: true })), { b: "attend", ms: 420 } as Temps] : []),
      ...reussites(p, ev, ["debarque"], (e, moi) => [{ b: "son", n: "pluie" }, pluie(p.ou(`b${e.t}`), moi ? p.ou("bourse-j") : p.chez(e.s), moi ? 5 : 2, !moi), dit(moi ? p.ou("bourse") : p.chez(e.s), ici(p, e.s, `+${nombre(e.n ?? 0)}`), { taille: p.t(13, 17) })])];
  },
};

export const marche: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.MarcheView, k = p.m.pick as { t: number; garde: boolean } | null, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.bourse ?? 0)), z = p.t(11, 16), sol = S - p.t(30, 50), pas = (p.W - 8) / 5, haut = p.t(36, 56), hc = sol - haut - p.t(66, 100);
    p.fond("criee", (W, H) => L.criee(W, H, sol));
    w.etals.forEach((x, i) => {
      const g = 4 + pas * i, cx = g + pas / 2, on = k?.t === i, car = w.caravane === i, key = x.histoire.slice(-10).join("."); p.box(`f${i}`, g + 2, haut, pas - 4, sol - haut, on ? E.vermillon : E.clair, { z: 100 });
      p.txt(`m${i}`, p.matiere(x.subject), cx, haut + z * 0.95, z, { c: on ? E.clair : E.encre, max: pas - 10 }); p.grave(`p${i}`, nombre(x.prix), cx, haut + p.t(36, 54), p.t(24, 42), { max: pas * 0.7, c: car ? E.vert : on ? E.nuit : E.encre });
      p.img(`c${i}`, `courbe:${key}:${on ? 1 : 0}`, () => L.courbe(x.histoire, 100, (100 * hc) / (pas - 10), 62, on ? E.clair : E.violet, on ? "#b3240f" : E.saumon), cx, haut + p.t(56, 86), { w: pas - 10, oy: 0, z: 105 });
      for (let q = 0; q < Math.min(3, x.stock); q++) p.img(`s${i}-${q}`, "caisse:petite", () => caisse(), cx + (q - (Math.min(3, x.stock) - 1) / 2) * pas * 0.28, S - 2, { h: p.t(24, 42), oy: 1, z: 130 });
      if (car) p.img("chariot", "chariot", CHARIOT, cx, haut - 2, { h: p.t(28, 46), oy: 1, z: 120 }); if (w.suivante === i) p.mot("demain", p.mots.demain, cx, haut - z * 0.9, z * 0.9, { fond: E.violet, c: E.clair, max: pas });
      p.touche(cx, S / 2, pas, S, { t: i, garde: k?.garde ?? false });
    });
    p.jetons("bourse", w.bourse, 8, p.t(16, 26), p.t(18, 28), { ox: 0, c: E.or, filet: E.nuit });
  },
  raconte(p, ev) {
    return [...rates(p, ev), ...reussites(p, ev, ["vend", "depose"], (e, moi): Temps[] => {
      const c = p.ou(`p${e.t}`), lots = Number(e.x ?? 1);
      if (e.k === "depose") return [{ b: "son", n: "bois" }, { b: "vole", de: p.chez(e.s), a: { x: c.x, y: p.H - p.bas - 14 }, cle: "caisse:petite", svg: caisse(), h: 26 }, dit(moi ? { x: c.x, y: p.H - p.bas - 20 } : p.chez(e.s), ici(p, e.s, p.mots.depot), { fond: E.violet, taille: p.t(12, 16) })];
      return [{ b: "son", n: "pluie" }, pluie(c, moi ? p.ou("bourse-j") : p.chez(e.s), 2 + lots, !moi), dit(moi ? p.ou("bourse") : p.chez(e.s), ici(p, e.s, `+${nombre(e.n ?? 0)}${lots > 1 ? ` (${lots} ${p.mots.lots})` : ""}`), { taille: p.t(12, 17) })];
    }), { b: "son", n: "papier" }, ...ev.filter((e) => e.k === "monte" || e.k === "baisse").map((e) => dit({ x: p.ou(`p${e.t}`).x, y: p.ou(`p${e.t}`).y + 8 }, `${e.k === "monte" ? "▲" : "▼"} ${e.n}`, { fond: e.k === "monte" ? E.vert : E.brique, taille: p.t(13, 18), avec: true })), { b: "attend", ms: 620 }];
  },
};

type TravailPick = { tache: number; pour: string } | null;
export const travail: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.TravailView, k = p.m.pick as TravailPick, { W, H } = p, z = p.t(12, 16), jour = H * 0.2, large = p.t(W * 0.5, W * 0.56), moi = p.moi, bas = H - 6, th = p.t(38, 60), Y = (solde: number) => { const t = Math.min(1, Math.max(0, -solde / w.fond)); return solde >= 0 ? jour - 2 : jour + th * 1.5 + t * (bas - jour - th * 1.5); };
    p.fond("puits", (a, b) => L.puits(a, b, jour));
    const vus = [...(moi ? [moi] : []), ...p.m.seats.filter((s) => s !== moi)].slice(0, p.t(5, 8)), pas = large / vus.length;
    vus.forEach((s, i) => { const j = w.joueurs[s.i]; if (!j) return; const x = 4 + pas * (i + 0.5), y = Y(j.solde), n = Math.min(th * 1.12, pas * 0.94), t = n * 0.9; if (!j.dehors) { p.box(`c${s.i}`, x - 1, jour - 6, 2, Math.max(4, y - n * 1.1 - jour + 6), E.or, { z: 150 }); p.img(`n${s.i}`, "nacelle", NACELLE, x, y, { w: n, oy: 1, z: 320 }); } p.tete(s, x, j.dehors ? jour - t * 0.55 : y - n * 0.74, t, { z: 300, fond: j.dehors ? E.or : undefined }); if (!j.dehors) p.mot(`s${s.i}`, `${j.solde}`, x, Math.min(H - z * 0.8, y - n * 0.2), z * 0.92, { fond: s.me ? E.or : E.clair, z: 330, max: pas }); });
    if (p.m.seats.length > vus.length) p.txt("plus", `+${p.m.seats.length - vus.length}`, large - 4, H - z, z, { c: E.clair, ox: 1 });
    p.txt("jour", p.mots.jour, 8, z, z, { c: E.encre, ox: 0 });
    // le tableau des tâches
    const g = large + 8, tw = W - g - 6, haut = p.t(8, 14), ch = (H - haut - 8 - (w.dehors ? 0 : p.t(24, 38))) / 4;
    w.taches.forEach((x, i) => { const y = haut + ch * i, on = k?.tache === i, c = on ? E.clair : E.encre, ih = Math.min(ch * 0.66, tw * 0.28); p.img(`tb${i}`, `tache-f:${on ? 1 : 0}`, () => L.carton(200, 72, on ? E.vermillon : E.clair, E.encre, on ? E.clair : E.saumon), g, y, { w: tw, ox: 0, oy: 0, z: 140 }); const d = p.pieces.at(-1)!; if (d.k === "img") d.h = ch - 5; p.img(`ti${i}`, `tache:${x.quoi}`, TACHE[i]!, g + ih * 0.7, y + (ch - 5) / 2, { h: ih, z: 145 }); p.txt(`tm${i}`, p.matiere(x.subject), g + ih * 1.4, y + ch * 0.28, z * 0.98, { c, ox: 0, max: tw - ih * 1.4 - 8 }); p.grave(`tp${i}`, `+${x.paie}`, g + ih * 1.4, y + ch * 0.62, Math.min(p.t(17, 26), ch * 0.34), { ox: 0, c: on ? E.clair : E.vert, filet: on ? E.vermillon : E.clair, ombre: null }); p.touche(g + tw / 2, y + ch / 2, tw, ch, { tache: i, pour: w.dehors ? "corde" : k?.pour ?? "ardoise" }); });
    if (!w.dehors) { p.box("outils-f", g, H - p.t(27, 42), tw, p.t(24, 37), E.lilas, { z: 140 }); p.txt("outils", p.mots.outils, g + 8, H - p.t(15, 24), z, { ox: 0, max: tw * 0.5 }); for (let i = 0; i < w.outilsMax; i++) p.img(`o${i}`, "tache:reparer", TACHE[2], W - 10 - (w.outilsMax - 1 - i) * p.t(24, 36) - 8, H - p.t(15, 24), { h: p.t(22, 34), z: 150, a: i < w.outils ? 1 : 0.28 }); }
  },
  raconte(p, ev, apres) {
    const w = apres.world as comptoir.TravailView, { H } = p, jour = H * 0.2, th = p.t(38, 60), Y = (solde: number) => { const t = Math.min(1, Math.max(0, -solde / w.fond)); return solde >= 0 ? jour - 2 : jour + th * 1.5 + t * (H - 6 - jour - th * 1.5); };
    const monte = (i: number, avec: boolean): Temps[] => { if (!p.a(`n${i}`)) return []; const dy = Y(w.joueurs[i]!.solde) - p.ou(`n${i}`).y; return [...["n", "t"].map((x): Temps => ({ b: "bouge", id: `${x}${i}`, vers: { y: p.ou(`${x}${i}`).y + dy }, ms: 460, avec: true })), { b: "bouge", id: `s${i}`, vers: { a: 0 }, ms: 80, avec: true }, { b: "bouge", id: `s${i}-f`, vers: { a: 0 }, ms: 80, avec: true }, ...(avec ? [] : [{ b: "attend", ms: 460 } as Temps])]; };
    return [...rates(p, ev), ...reussites(p, ev, ["remonte", "outil", "corde", "corde-libre"], (e, moi): Temps[] => {
      const c = p.chez(e.s);
      if (e.k === "outil") return [{ b: "son", n: "verrou" }, { b: "vole", de: p.ou(`ti${e.t ?? 2}`), a: moi ? p.ou("outils") : c, cle: "tache:reparer", svg: TACHE[2], h: 26 }, dit(c, qui(p, e.s, `+1 ${p.mots.outils.toLowerCase()}`), { fond: E.violet, taille: p.t(12, 16) })];
      if (e.k === "corde") return [{ b: "son", n: "monte" }, dit(p.chez(e.o), `${p.siege(e.s).me ? p.mots.toi : p.siege(e.s).short} : ${p.mots.corde} +${e.n}`, { taille: p.t(12, 16) }), ...monte(e.o ?? 0, false)];
      if (e.k === "corde-libre") return [dit(c, qui(p, e.s, p.mots.corde), { fond: E.violet, taille: p.t(12, 15) })];
      return [{ b: "son", n: "monte" }, dit(c, ici(p, e.s, `+${e.n}`), { taille: p.t(13, 17), avec: true }), ...monte(e.s ?? 0, !moi)];
    }, 4), { b: "attend", ms: 200 }, ...ev.filter((e) => e.k === "dehors").slice(0, 3).flatMap((e): Temps[] => [{ b: "son", n: "cloche" }, { b: "rosace", ou: { x: p.chez(e.s).x, y: jour }, c: E.vermillon, avec: true }, dit({ x: p.chez(e.s).x, y: jour }, qui(p, e.s, p.mots.dehors), { fond: E.encre })])];
  },
};
