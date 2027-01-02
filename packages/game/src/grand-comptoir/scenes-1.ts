/** Place, vente et pont : le capital, l'enchère, la dette. */
import type { comptoir } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { MARTEAU, SAC, caisse, cachet, etal, pile } from "./objets";
import { dit, ici, nombre, pluie, qui, rates, reussites, type Scene, type Temps } from "./planche";

const TONS = [E.vermillon, E.vert, E.violet, E.cuivre] as const;
type EtalPick = { etal: number; place: number } | null;
export const capital: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.CapitalView, k = p.m.pick as EtalPick, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.bourse ?? 0)), z = p.t(12, 16), sol = S - z * 3.1, pas = p.W / 4, e = Math.min((pas * 0.88) / 120, (sol - p.t(30, 40)) / 250);
    p.fond("place", (W, H) => L.place(W, H, sol));
    w.etals.forEach((x, i) => {
      const cx = pas * (i + 0.5), on = k?.etal === i, h = (118 + x.niveau * 42) * e;
      p.img(`e${i}`, `etal:${x.niveau}:${i}:${x.vogue ? 1 : 0}`, () => etal(x.niveau, TONS[i % 4]!, { vogue: x.vogue }), cx, sol + 3, { h, oy: 1, z: 110 });
      p.mot(`m${i}`, p.matiere(x.subject), cx, sol + z * 1.05, z, { fond: on ? E.vermillon : E.clair, c: on ? E.clair : E.encre, max: pas - 6 }); p.txt(`g${i}`, `+${x.taux} %`, cx, sol + z * 2.45, z, { c: E.or, max: pas - 6 });
      if (x.vogue) p.mot(`v${i}`, p.mots.vogue, cx, Math.max(z, sol - h - z), z * 0.9, { fond: E.vermillon, c: E.clair, max: pas });
      if (on) p.img("pile", `pile:${k!.place}`, () => pile(k!.place >= 50 ? 6 : k!.place >= 25 ? 4 : 2), cx + pas * 0.33, sol + 4, { h: (k!.place >= 50 ? 64 : k!.place >= 25 ? 48 : 32) * e * 0.86, oy: 1, z: 130 });
      p.touche(cx, S / 2, pas, S, { etal: i, place: k?.place ?? 10 });
    });
    p.jetons("bourse", w.bourse, 10, p.t(18, 26), p.t(20, 30), { ox: 0 });
  },
  raconte(p, ev, apres) {
    const w = p.m.world as comptoir.CapitalView, n = apres.world as comptoir.CapitalView;
    return [...rates(p, ev, ["place-perdue"]), ...reussites(p, ev, ["rapporte"], (e, moi): Temps[] => {
      if (!moi) return [dit(p.chez(e.s), ici(p, e.s, `+${nombre(e.n ?? 0)}`), { taille: p.t(12, 15) })];
      const id = `e${e.t}`, c = p.ou(id), x = n.etals[e.t ?? 0]!, monte = x.niveau > (w.etals[e.t ?? 0]?.niveau ?? 0);
      return [{ b: "son", n: "pluie" }, pluie({ x: c.x, y: c.y - 30 }, p.ou("bourse-j"), 5), dit(p.ou("bourse"), `+${nombre(e.n ?? 0)}`), ...(monte ? [{ b: "son", n: "monte" } as Temps, { b: "rosace", ou: { x: c.x, y: c.y - p.H * 0.2 }, c: E.vermillon, avec: true } as Temps, { b: "bouge", id, vers: { s: 1.12 }, ms: 160 } as Temps, { b: "bouge", id, vers: { s: 1 }, ms: 160 } as Temps] : [])];
    })];
  },
};

type VentePick = { mise: number } | { ouvre: true; porteur: boolean } | { petite: number } | null;
export const vente: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.VenteView, k = p.m.pick as VentePick, ouvert = w.phase === "epreuve", S = p.H - p.rangee((s) => { const j = w.joueurs[s.i]; return ouvert ? (j?.gagne ? `−${j.mise}` : nombre(j?.bourse ?? 0)) : nombre(j?.bourse ?? 0); }), z = p.t(12, 16), sol = S - p.t(24, 40), h = Math.min(S * 0.52, p.W * 0.34), cx = p.W * 0.5, seul = ouvert && !w.gagne;
    p.fond("vente", (W, H) => L.salleDesVentes(W, H, sol));
    p.img("lot", "caisse:lot", () => caisse({ c: E.saumon, ombre: E.brique }), cx, sol + 8, { h, oy: 1, z: 110 });
    p.img("cachet", `cachet:${w.lot.de}:${w.lot.a}:${w.lot.dur ?? 0}`, () => cachet(w.lot.de, w.lot.a, w.lot.dur), cx, sol + 8 - h * 0.36, { h: h * 0.48, z: 120 });
    p.mot("lot-m", p.matiere(w.lot.subject), cx, sol + 8 - h * 0.84 - z, z * 1.15, { max: p.W * 0.44 });
    // le tarif : ce que vaut la caisse selon son cachet
    const tx = p.W - p.t(8, 26), ty = p.t(50, 74), tw = p.t(88, 140), tz = p.t(16, 24);
    w.valeurs.forEach((v, i) => { const d = i + 1, on = w.lot.dur ? w.lot.dur === d : d >= w.lot.de && d <= w.lot.a, y = ty + i * tz * 1.7; p.box(`p${i}`, tx - tw, y - tz * 0.75, tw, tz * 1.5, on ? E.clair : E.encre, { a: on ? 1 : 0.75, z: 105 }); p.txt(`pg${i}`, "●".repeat(d), tx - tw + 7, y, tz * 0.6, { c: on ? E.vermillon : E.violet, ox: 0, z: 210 }); p.grave(`pv${i}`, nombre(v), tx - 6, y, tz * 0.85, { ox: 1, ombre: null, c: on ? E.encre : E.mauve, filet: on ? E.clair : E.encre, z: 210 }); });
    p.img("marteau", "marteau", MARTEAU, p.t(44, 92), sol - p.t(8, 4), { h: p.t(58, 110), z: 115, r: -14 });
    if (!ouvert && k && "mise" in k) { p.mot("pli", `${p.mots.pli} : ${k.mise}`, p.t(56, 110), sol - p.t(60, 104), z, { max: p.t(110, 200) }); }
    if (ouvert && w.gagne) { p.mot("atoi", p.mots.achetee, cx, sol + 8 - h * 0.84 - z * 3, z, { fond: E.vert, c: E.clair }); p.touche(cx, sol - h / 2, h * 1.1, h + 20, { ouvre: true, porteur: k && "porteur" in k ? k.porteur : false }); }
    w.petites.forEach((x, i) => { const on = !!k && "petite" in k && k.petite === i, px = p.W * (i ? 0.8 : 0.2), ph = h * 0.42; if (!seul) return; p.img(`q${i}`, "caisse:petite", () => caisse(), px, sol + 6, { h: ph, oy: 1, z: 125 }); p.mot(`qm${i}`, p.matiere(x.subject), px, sol - ph - 2, z * 0.95, { fond: on ? E.vermillon : E.clair, c: on ? E.clair : E.encre, max: p.W * 0.3 }); p.touche(px, sol - ph / 2, p.W * 0.3, ph + 40, { petite: i }); });
    p.jetons("bourse", w.bourse, 10, p.t(44, 62), p.t(20, 30), { ox: 0, c: E.or, filet: E.nuit });
  },
  raconte(p, ev, apres) {
    const lot = p.ou("lot"), la = { x: lot.x, y: lot.y - p.H * 0.18 }, w = apres.world as comptoir.VenteView;
    if (ev.some((e) => e.k === "cachet-rompu")) {
      const vendu = ev.some((e) => e.k === "adjuge"), dur = ev.find((e) => e.k === "cachet-rompu")?.n ?? 1, v = p.m.world as comptoir.VenteView;
      return [{ b: "bouge", id: "marteau", vers: { r: -48 }, ms: 260 }, { b: "bouge", id: "marteau", vers: { r: 16 }, ms: 110 }, { b: "son", n: "marteau" }, { b: "secoue", n: 5 }, { b: "voile", t: vendu ? p.mots.adjuge : p.mots.invendue }, ...reussites(p, ev, ["adjuge"], (e) => [dit(p.chez(e.s), ici(p, e.s, `−${nombre(e.n ?? 0)}`), { fond: E.encre, taille: p.t(13, 16) })], 5), { b: "son", n: "tampon" }, { b: "change", id: "cachet", cle: `cachet:${v.lot.de}:${v.lot.a}:${dur}`, svg: cachet(v.lot.de, v.lot.a, dur) }, { b: "rosace", ou: p.ou("cachet"), c: E.or, r: p.H * 0.24 }, dit(p.ou("cachet"), nombre(w.valeurs[dur - 1] ?? 0), { fond: E.encre, taille: p.t(18, 26) })];
    }
    return [...rates(p, ev), ...reussites(p, ev, ["caisse", "petite"], (e, moi): Temps[] => {
      const grande = e.k === "caisse", de = grande ? la : p.a(`q${e.t}`) ? p.ou(`q${e.t}`) : la, c = grande ? "lot" : `q${e.t}`;
      return [...(moi || grande ? [{ b: "change", id: c, cle: `caisse:ouverte:${grande ? 1 : 0}`, svg: caisse(grande ? { c: E.saumon, ombre: E.brique, ouverte: true } : { ouverte: true }) } as Temps] : []), ...(grande ? [{ b: "bouge", id: "cachet", vers: { a: 0 }, ms: 120, avec: true } as Temps] : []), { b: "son", n: "pluie" }, pluie(de, moi ? p.ou("bourse-j") : p.chez(e.s), grande ? 6 : 3), dit(moi ? p.ou("bourse") : p.chez(e.s), ici(p, e.s, `+${nombre(e.n ?? 0)}`), { taille: p.t(14, 18) })];
    })];
  },
};

type DettePick = { pas: number } | { rembourse: true } | null;
export const dette: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.DetteView, k = p.m.pick as DettePick, { W, H } = p, z = p.t(12, 16), y = H * 0.7, m = p.t(26, 60), X = (i: number) => m + (i * (W - 2 * m)) / w.travees, pw = (W - 2 * m) / w.travees;
    p.fond("fleuve", (a, b) => L.fleuve(a, b, H * 0.78));
    p.box("rive-g", 0, y, m - pw * 0.5, H - y, E.encre, { z: 95 }); p.box("rive-d", X(w.travees) - pw * 0.5, y, W, H - y, E.encre, { z: 95 }); p.box("rive-gf", 0, y, m - pw * 0.5, 5, E.or, { z: 96 }); p.box("rive-df", X(w.travees) - pw * 0.5, y, W, 5, E.or, { z: 96 });
    for (let i = 1; i < w.travees; i++) { const pas = i - w.ou, ok = p.m.can && pas >= 1 && pas <= Math.min(3, w.permis), on = !!k && "pas" in k && k.pas === pas; p.box(`pl${i}`, X(i) - pw * 0.46, y, pw * 0.92, p.t(9, 14), on ? E.vermillon : ok ? E.or : E.cuivre, { z: 98 }); p.box(`pp${i}`, X(i) - 2, y + p.t(9, 14), 4, H * 0.13, "#6e3413", { z: 94 }); }
    p.box("rampe", X(0), y - H * 0.13, X(w.travees) - X(0), 3, "#6e3413", { z: 93 });
    [1, 2, 3].forEach((pas) => { const i = w.ou + pas; if (pas > w.permis || i > w.travees || w.ou >= w.travees) return; const on = !!k && "pas" in k && k.pas === pas; p.mot(`px${pas}`, `+${w.prix[pas - 1]}`, X(i), y + p.t(22, 32), z, { fond: on ? E.vermillon : E.clair, c: on ? E.clair : E.encre, max: pw * 0.98 }); p.touche(X(i), y - H * 0.06, pw, H * 0.34, { pas }); });
    // les joueurs, empilés par travée ; moi, plus grand, avec mes sacs sur le dos
    const lieu = new Map<number, number>(), th = p.t(30, 44), moi = p.moi, mh = p.t(54, 84);
    if (moi) { const sacs = Math.min(8, Math.ceil(w.dette / 20)); p.tete(moi, X(w.ou), y - mh * 0.5, mh, { z: 340 }); for (let i = 0; i < sacs; i++) p.img(`sac${i}`, "sac", SAC, X(w.ou) - mh * 0.36 - (i % 2) * mh * 0.2, y - mh * (0.22 + Math.floor(i / 2) * 0.26), { h: mh * 0.36, z: 330 + i }); lieu.set(w.ou, 1); }
    for (const s of p.m.seats) { if (s === moi) continue; const j = w.joueurs[s.i]; if (!j) continue; const n = lieu.get(j.ou) ?? 0, socle = j.ou === w.ou && moi ? mh : 0; if (n > 4) continue; lieu.set(j.ou, n + 1); p.tete(s, X(j.ou), y - socle - th * (0.5 + (socle ? n - 1 : n) * 0.86), th, { fond: j.fini ? E.or : undefined, z: 320 - n }); }
    // l'ardoise, et le guichet du péage
    p.box("ard", 6, 6, p.t(116, 190), p.t(48, 74), E.encre, { z: 150 }); p.txt("ard-t", p.mots.dette, 14, p.t(17, 24), z, { c: E.lilas, ox: 0 }); if (w.dette) p.jetons("ard-n", w.dette, 14, p.t(38, 56), p.t(20, 30), { ox: 0, c: E.vermillon, filet: E.clair }); else p.txt("ard-0", p.mots.libre, 14, p.t(38, 56), z * 1.1, { c: E.menthe, ox: 0 });
    const gx = W - p.t(56, 100), gy = p.t(38, 60), on = !!k && "rembourse" in k;
    p.img("guichet", `guichet:${on ? 1 : 0}`, () => L.carton(100, 60, on ? E.vermillon : E.clair, E.encre, on ? E.clair : E.violet), gx, gy, { w: p.t(104, 180), z: 150 }); p.txt("gui-t", p.mots.guichet, gx, gy - p.t(10, 18), z, { c: on ? E.clair : E.encre, max: p.t(94, 164) }); p.grave("gui-n", `−${w.rembourse}`, gx, gy + p.t(9, 14), p.t(16, 26), { ombre: null, c: on ? E.clair : E.vert, filet: on ? E.vermillon : E.clair });
    if (w.dette > 0 && w.ou >= 0) p.touche(gx, gy, p.t(108, 184), p.t(64, 110), { rembourse: true });
    if (w.vent) p.mot("vent", p.mots.vent, W * 0.5, p.t(16, 24), z, { fond: E.vermillon, c: E.clair });
  },
  raconte(p, ev, apres) {
    const w = p.m.world as comptoir.DetteView, m = p.t(26, 60), X = (i: number) => m + (i * (p.W - 2 * m)) / w.travees, guichet = p.ou("guichet"), sacs = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => p.a(`sac${i}`)), v = apres.world as comptoir.DetteView;
    return [...rates(p, ev), ...reussites(p, ev, ["avance", "rembourse"], (e, moi): Temps[] => {
      const c = p.chez(e.s);
      if (e.k === "avance") { const dx = X(e.t ?? 0) - c.x; return [{ b: "son", n: "bois" }, ...(moi ? sacs.map((i): Temps => ({ b: "bouge", id: `sac${i}`, vers: { x: p.ou(`sac${i}`).x + dx }, ms: 420, avec: true })) : []), { b: "bouge", id: `t${e.s}`, vers: { x: c.x + dx }, ms: 420, avec: !moi }, ...(moi ? [dit(p.a("ard-n-j") ? p.ou("ard-n") : p.ou("ard-0"), `+${w.prix[(e.n ?? 1) - 1]}`, { fond: E.brique })] : [dit({ x: c.x + dx, y: c.y - 14 }, qui(p, e.s, `+${e.n}`), { taille: p.t(12, 15), avec: true })])]; }
      return [{ b: "son", n: "jeton" }, ...(moi ? [{ b: "vole", de: c, a: guichet, cle: "sac", svg: SAC, h: 28, n: Math.max(1, sacs.length - Math.ceil(v.dette / 20)) } as Temps] : []), dit(moi && p.a("ard-n") ? p.ou("ard-n") : c, qui(p, e.s, `−${nombre(e.n ?? 0)}`), { taille: p.t(13, 17) })];
    }, 5), ...ev.filter((e) => e.k === "traverse").slice(0, 3).flatMap((e): Temps[] => [{ b: "son", n: "cloche" }, { b: "rosace", ou: { x: X(w.travees), y: p.H * 0.56 }, c: E.vermillon, r: 60, avec: true }, dit({ x: X(w.travees), y: p.H * 0.44 }, qui(p, e.s, p.mots.passe), { fond: E.encre })])];
  },
};
