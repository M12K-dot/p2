/** Halle, étude et carte : la crise, le dernier solvable, le grand jeu. */
import type { comptoir } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { COFFRE, MAISON, PAPIER, facture, pilier } from "./objets";
import { dit, ici, nombre, pluie, qui, rates, reussites, type Planche, type Scene, type Temps } from "./planche";

export const crise: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.CriseView, k = p.m.pick as { pilier: number } | { abri: true } | null, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.abri ?? 0)), z = p.t(12, 16), sol = S - p.t(32, 52), lw = p.t(p.W * 0.74, p.W * 0.72), pas = lw / 3, toit = p.t(50, 86), ph = sol - toit - p.t(4, 8), pw = (ph * 110) / 260, on = (i: number) => !!k && "pilier" in k && k.pilier === i;
    p.fond("tempete", (W, H) => L.tempete(W, H, sol));
    p.img("toit", "fronton", () => L.fronton(lw, toit), 2, 4, { w: lw, ox: 0, oy: 0, z: 120 });
    w.piliers.forEach((x, i) => {
      const cx = 2 + pas * (i + 0.5), part = x.vie / Math.max(1, w.plein), gros = x.coup === Math.max(...w.piliers.map((y) => y.coup)), jw = Math.max(10, pw * 0.22), jx = cx + pw * 0.5 + 6;
      p.img(`p${i}`, `pilier:${part > 0.6 ? 3 : part >= 0.45 ? 2 : part >= 0.2 ? 1 : 0}:${part < 0.75 ? 1 : 0}`, () => pilier(part), cx, sol + 2, { h: ph, oy: 1, z: 110 });
      // la jauge : ce qui reste, et ce que la crue va prendre
      p.box(`jf${i}`, jx - 2, toit + 8, jw + 4, ph - 12, E.encre, { z: 112 }); const jh = ph - 16, v = jh * part, c = Math.min(v, (jh * x.coup) / Math.max(1, w.plein)); p.box(`jv${i}`, jx, toit + 10 + jh - v, jw, v, part > 0.45 ? E.menthe : part > 0.25 ? E.or : E.vermillon, { z: 113 }); p.box(`jc${i}`, jx, toit + 10 + jh - v, jw, c, E.vermillon, { z: 114, a: 0.75 });
      p.mot(`m${i}`, p.matiere(x.subject), cx, toit + ph * 0.36, z, { fond: on(i) ? E.vermillon : E.clair, c: on(i) ? E.clair : E.encre, max: pas - 4 }); p.box(`nf${i}`, cx - p.t(22, 36), toit + ph * 0.6 - p.t(15, 25), p.t(44, 72), p.t(30, 50), E.clair, { z: 115 }); p.grave(`n${i}`, String(x.vie), cx, toit + ph * 0.6, p.t(20, 34), { c: on(i) ? E.vermillon : E.encre, max: pas * 0.6 }); p.mot(`u${i}`, `${p.mots.crue} −${x.coup}`, cx, sol + p.t(16, 26), z, { fond: gros ? E.vermillon : E.encre, c: E.clair, max: pas - 4 });
      p.touche(cx, S / 2, pas, S, { pilier: i });
    });
    const ax = lw + (p.W - lw) / 2 + 2, aw = p.W - lw - 10, oa = !!k && "abri" in k; p.box("ab-f", ax - aw / 2, p.t(26, 40), aw, sol - p.t(30, 46), oa ? E.vermillon : E.encre, { z: 100 }); p.txt("ab-t", p.mots.abri, ax, p.t(42, 62), z, { c: E.clair, max: aw - 6 }); p.img("coffre", "coffre", COFFRE, ax, p.t(88, 136), { h: Math.min(p.t(52, 88), aw * 0.8), z: 125 }); p.jetons("ab-n", w.abri, ax, p.t(132, 206), p.t(17, 28), { c: E.or, filet: E.encre }); p.txt("ab-m", p.matiere(w.abriSujet.subject), ax, p.t(158, 246), z, { c: E.clair, max: aw - 6 }); p.txt("ab-p", `+${w.abriPar}`, ax, p.t(176, 274), z * 1.1, { c: E.or }); p.touche(ax, S / 2, aw, S, { abri: true });
    const eau = S - (S - sol) * (0.16 + (0.5 * w.round) / w.rounds); p.box("eau", 0, eau, p.W, S - eau, E.violet, { z: 118, a: 0.9 }); p.box("ecume", 0, eau, p.W, 3, E.lilas, { z: 119 });
  },
  raconte(p, ev) {
    const cede = ev.filter((e) => e.k === "pilier-cede"), y = p.a("eau") ? p.ou("eau").y : p.H * 0.7;
    return [...rates(p, ev), ...reussites(p, ev, ["etaie", "abrite"], (e, moi): Temps[] => (e.k === "etaie" ? [{ b: "son", n: "bois" }, { b: "bouge", id: `p${e.t}`, vers: { s: 1.03 }, ms: 110, avec: true }, dit({ x: p.ou(`p${e.t}`).x, y: p.H * 0.44 }, qui(p, e.s, `+${e.n}`), { taille: p.t(13, 18), avec: !moi })] : [{ b: "son", n: "jeton" }, ...(moi ? [pluie(p.chez(e.s), p.ou("coffre"), 3)] : []), dit(moi ? p.ou("ab-n") : p.chez(e.s), ici(p, e.s, `+${e.n}`), { fond: E.encre, c: E.or, taille: p.t(12, 16), avec: !moi })]), 5),
      { b: "attend", ms: 320 }, { b: "son", n: "eau" }, { b: "bouge", id: "eau", vers: { y: y - p.H * 0.12, h: p.H * 0.3 }, ms: 380, avec: true }, { b: "bouge", id: "ecume", vers: { y: y - p.H * 0.12 }, ms: 380 }, { b: "secoue", n: 6 }, ...ev.filter((e) => e.k === "crue").map((e) => dit({ x: p.ou(`p${e.t}`).x, y: p.H * 0.62 }, `−${e.n}`, { fond: E.violet, taille: p.t(15, 20), avec: true })), { b: "attend", ms: 760 },
      ...cede.flatMap((e): Temps[] => [{ b: "son", n: "chute" }, { b: "eclair", c: E.clair }, { b: "bouge", id: `p${e.t}`, vers: { r: 70, a: 0.4 }, ms: 520, ease: "Quad.easeIn", avec: true }]), ...(cede.length ? [{ b: "bouge", id: "toit", vers: { y: p.H * 0.4, r: 7 }, ms: 560, ease: "Quad.easeIn" } as Temps, { b: "secoue", n: 9 } as Temps, { b: "voile", t: p.mots.cede } as Temps] : [])];
  },
};

const etude = (p: Planche, w: comptoir.SolvableView) => { const moi = p.moi, vus = [...(moi ? [moi] : []), ...p.m.seats.filter((s) => s !== moi)].slice(0, p.t(6, 10)), pas = p.W / vus.length, zero = p.H * 0.8, haut = p.H * p.t(0.4, 0.42), plein = Math.max(50, ...w.joueurs.map((j) => j.reserve)), th = Math.min(p.t(40, 64), pas * 0.8), H = (r: number) => (r >= 0 ? ((zero - haut - th) * r) / plein : -p.H * 0.04); return { vus, pas, zero, th, H }; };
export const solvable: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.SolvableView, k = p.m.pick as { act: string; a?: number } | null, { vus, pas, zero, th, H } = etude(p, w), z = p.t(12, 16), fh = p.H * 0.32;
    p.fond("etude", (a, b) => L.etude(a, b, zero));
    p.img("facture", `facture:${w.facture}`, () => facture(w.facture), p.W / 2, p.t(6, 12), { h: fh, oy: 0, z: 150 }); p.mot("fac-t", p.mots.facture, p.W / 2 - fh * 0.44 - p.t(8, 18), p.t(24, 38), z * 1.1, { ox: 1, fond: E.encre, c: E.clair }); p.txt("suite-t", p.mots.prochaine, p.W / 2 + fh * 0.44 + p.t(12, 22), p.t(18, 28), z, { ox: 0 }); p.grave("suite", String(w.prochaine), p.W / 2 + fh * 0.44 + p.t(12, 22), p.t(40, 62), p.t(20, 32), { ox: 0, c: E.vermillon, a: 0.8 });
    if (!w.dette) p.touche(p.W / 2, fh / 2 + 6, fh, fh, { act: "tache" });
    vus.forEach((s, i) => {
      const j = w.joueurs[s.i]!, x = pas * (i + 0.5), h = H(j.reserve), top = zero - h, l = Math.min(pas * 0.62, p.t(44, 74)), vise = k?.a === s.i;
      if (vise) p.box(`v${s.i}`, x - pas / 2 + 1, zero - p.H * 0.36, pas - 2, p.H, E.vermillon, { z: 98, a: 0.9 }); if (h > 0) { p.box(`b${s.i}`, x - l / 2, top, l, h, s.me ? E.or : E.violet, { z: 110 }); p.box(`bo${s.i}`, x + l * 0.18, top, l * 0.32, h, s.me ? E.cuivre : E.encre, { z: 111, a: 0.7 }); }
      p.tete(s, x, top - th * 0.52, th, { eteint: j.dette, z: 300 }); if (h > p.t(16, 24)) p.txt(`r${s.i}`, nombre(j.reserve), x, zero - p.t(10, 14), z * 1.05, { c: s.me ? E.encre : E.clair, z: 312 });
      p.txt(`q${s.i}`, j.dette ? p.mots.endette : h > p.t(16, 24) ? p.nom(s) : `${p.nom(s)} ${j.reserve}`, x, zero + p.t(15, 24), z, { c: j.dette ? E.or : E.clair, max: pas - 4 }); if (w.envoi && !s.me && !j.dette && !w.dette) p.touche(x, zero - p.H * 0.12, pas, p.H * 0.4, { act: "envoi", a: s.i });
    });
    p.txt("debout", `${w.debout}/${w.joueurs.length}`, p.W - 8, p.t(16, 26), z * 1.1, { ox: 1 });
  },
  raconte(p, ev, apres) {
    const n = apres.world as comptoir.SolvableView, w = p.m.world as comptoir.SolvableView, { zero, H, th } = etude(p, w), fac = p.ou("facture"), sur = { x: fac.x, y: fac.y + p.H * 0.16 }, bouge = (i: number): Temps[] => { const h = H(n.joueurs[i]?.reserve ?? 0); return [{ b: "bouge", id: `b${i}`, vers: { y: zero - Math.max(0, h), h: Math.max(0.01, h) }, ms: 320, avec: true }, { b: "bouge", id: `bo${i}`, vers: { y: zero - Math.max(0, h), h: Math.max(0.01, h) }, ms: 320, avec: true }, { b: "bouge", id: `t${i}`, vers: { y: zero - h - th * 0.52 }, ms: 320, avec: true }]; };
    return [{ b: "son", n: "papier" }, { b: "bouge", id: "facture", vers: { s: 1.14 }, ms: 150 }, { b: "bouge", id: "facture", vers: { s: 1 }, ms: 150 }, ...rates(p, ev, ["facture-due"]), ...reussites(p, ev, ["tache-payee", "effort", "rachat", "envoi", "envoi-perdu"], (e, moi): Temps[] => {
      if (e.k === "envoi") return [{ b: "son", n: "papier" }, { b: "vole", de: p.chez(e.s), a: p.chez(e.o), cle: `facture:${w.facture}`, svg: facture(w.facture), h: p.t(40, 60), ms: 480 }, dit(p.chez(e.o), `${moi ? p.mots.toi : p.siege(e.s).short} : −${e.n}`, { fond: E.brique, taille: p.t(13, 17) })];
      const t = e.k === "tache-payee" ? p.mots.payee : e.k === "envoi-perdu" ? p.mots.perdu : `+${e.n}`; return [...(moi ? [{ b: "son", n: e.k === "tache-payee" ? "tampon" : "pluie" } as Temps] : []), ...(e.k === "effort" || e.k === "rachat" ? [pluie(sur, p.chez(e.s), 3, !moi)] : []), dit(p.chez(e.s), ici(p, e.s, t), { fond: e.k === "envoi-perdu" ? E.violet : E.vert, taille: p.t(12, 16), avec: !moi })];
    }, 5), { b: "attend", ms: 200 }, ...p.m.seats.flatMap((s) => (p.a(`t${s.i}`) ? bouge(s.i) : [])), { b: "attend", ms: 340 }, ...ev.filter((e) => e.k === "en-dette" || e.k === "de-retour").slice(0, 4).map((e) => dit(p.chez(e.s), ici(p, e.s, e.k === "en-dette" ? p.mots.endette.toLowerCase() : p.mots.retour), { fond: e.k === "en-dette" ? E.encre : E.vert, c: E.or, taille: p.t(13, 17) }))];
  },
};

type BoursePick = { fonde: number } | { ordre: string; c: number; n?: number } | null;
export const bourse: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.BourseView, k = p.m.pick as BoursePick, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.valeur ?? 0)), z = p.t(11, 15), haut = p.t(36, 52), cols = p.W / S > 2.6 ? 6 : 3, rg = 6 / cols, pas = p.W / cols, h = (S - haut) / rg, sel = k ? ("fonde" in k ? k.fonde : k.c) : null;
    p.fond("carte", (W, H) => L.carte(W, H));
    p.box("bandeau", 0, 0, p.W, haut - 3, E.encre, { z: 105 }); p.jetons("caisse", w.caisse, 8, haut / 2, p.t(16, 24), { ox: 0, c: E.or, filet: E.encre }); p.txt("valeur", `${p.mots.valeur} ${nombre(w.valeur)}`, p.W * 0.44, haut / 2, z * 1.05, { c: E.clair, max: p.W * 0.36 }); if (!w.fonde) p.txt("div", `${p.mots.dividende} ${w.avant ? p.mots.dans.replace("{n}", String(w.avant)) : p.mots.maintenant}`, p.W - 8, haut / 2, z, { c: w.avant ? E.lilas : E.or, ox: 1, max: p.W * 0.38 });
    w.maisons.forEach((x, i) => {
      const cx = pas * ((i % cols) + 0.5), g = cx - pas / 2, y = haut + h * Math.floor(i / cols), on = sel === i, mh = Math.min(h * 0.52, pas * 0.5), mx = g + pas * 0.3, key = x.histoire.slice(-10).join(".");
      if (on) p.box(`on${i}`, g + 2, y + 2, pas - 4, h - 4, E.vermillon, { z: 100 }); p.img(`m${i}`, `maison:${i}`, MAISON[i]!, mx, y + h * 0.62, { h: mh, oy: 1, z: 120 }); p.grave(`c${i}`, nombre(x.cours), g + pas * 0.77, y + h * 0.2, Math.min(p.t(22, 36), h * 0.2), { max: pas * 0.4, c: on ? E.clair : E.encre, filet: on ? E.vermillon : E.clair });
      p.img(`h${i}`, `courbe-m:${key}:${on ? 1 : 0}`, () => L.courbe(x.histoire, 90, 50, 60, on ? E.clair : E.vert, on ? "#b3240f" : E.clair), g + pas * 0.77, y + h * 0.48, { w: Math.min(pas * 0.4, h * 0.62), z: 118 });
      p.mot(`s${i}`, p.matiere(x.subject), g + pas * 0.3, y + h * 0.74, z, { max: pas * 0.58 }); if (x.parts) p.mot(`q${i}`, `${x.parts} ${p.mots.parts}`, g + pas * 0.79, y + h * 0.74, z * 0.94, { fond: on ? E.clair : E.vert, c: on ? E.vert : E.clair, max: pas * 0.4 });
      if (x.nouvelle) p.mot(`nv${i}`, `${x.nouvelle > 0 ? "▲" : "▼"} ${x.nouvelle > 0 ? "+" : "−"}${Math.abs(x.nouvelle)} ${p.mots.demain.toLowerCase()}`, cx, y + h * 0.91, z * 0.92, { fond: x.nouvelle > 0 ? E.vert : E.brique, c: E.clair, max: pas - 8 });
      const o = k && "ordre" in k ? k : null, n = o?.ordre === "achat" ? Math.min(o.n ?? 1, Math.floor(w.caisse / Math.max(1, x.cours))) : o?.ordre === "vente" ? Math.min(o.n ?? 1, x.parts) : 0; p.touche(cx, y + h / 2, pas - 2, h - 2, w.fonde ? { fonde: i } : n > 0 ? { ordre: o!.ordre, c: i, n } : { ordre: "travail", c: i });
    });
  },
  raconte(p, ev) {
    const m = (t: number | undefined) => p.ou(`m${t ?? 0}`), haut = (t: number | undefined) => ({ x: m(t).x, y: m(t).y - 34 });
    return [...rates(p, ev), ...reussites(p, ev, ["fonde", "travaille", "achat", "vente"], (e, moi): Temps[] => {
      const t = e.k === "fonde" ? p.mots.fonde : e.k === "travaille" ? `+${e.n}` : `${e.k === "achat" ? p.mots.achat : p.mots.vente} ${e.n}`;
      return [...(moi ? [{ b: "son", n: e.k === "travaille" ? "pluie" : "tampon" } as Temps, ...(e.k === "travaille" || e.k === "vente" ? [pluie(haut(e.t), p.ou("caisse-j"), 4)] : e.k === "achat" ? [{ b: "vole", de: haut(e.t), a: p.chez(e.s), cle: "papier", svg: PAPIER, h: 34, n: 2 } as Temps] : [{ b: "rosace", ou: haut(e.t), c: E.vermillon, avec: true } as Temps])] : []), dit(moi ? haut(e.t) : p.chez(e.s), ici(p, e.s, t), { taille: p.t(12, 16), avec: !moi })];
    }, 5), { b: "attend", ms: 260 }, ...reussites(p, ev, ["dividende"], (e, moi): Temps[] => [...(moi ? [{ b: "son", n: "cloche" } as Temps] : []), dit(moi ? p.ou("caisse") : p.chez(e.s), ici(p, e.s, `${p.mots.dividende} +${e.n}`), { fond: E.encre, c: E.or, taille: p.t(12, 16), avec: !moi })], 4), { b: "son", n: "papier" }, ...ev.filter((e) => e.k === "cours-monte" || e.k === "cours-baisse").map((e) => dit({ x: p.ou(`c${e.t}`).x, y: p.ou(`c${e.t}`).y + 10 }, `${e.k === "cours-monte" ? "▲" : "▼"} ${e.n}`, { fond: e.k === "cours-monte" ? E.vert : E.brique, taille: p.t(13, 17), avec: true })), { b: "attend", ms: 760 }];
  },
};
