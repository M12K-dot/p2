/** Le Blocage, La Réception, La Synchronisation. */
import { six } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { OMBRE, vague } from "./objets";
import { attend, ballon, dit, plus, rates, reussites, son, teinte, type Lieu, type Scene, type Temps } from "./planche";

const ENCRES = [E.rouge, E.violet, E.vert, E.mer] as const;
export const blocage: Scene = {
  dessine(p) {
    const w = p.m.world as six.BlocageView, k = p.m.pick as { carte: number; bloc: number } | null, { W, H } = p, z = p.t(11, 15), S = H - p.ruban((s) => String(w.contres[s.i] ?? 0)), ch = S * 0.25, filet = S * 0.5, moi = p.moi ?? p.m.seats[0]!, face = w.face === null ? p.m.seats.find((s) => s.team !== moi.team) : p.siege(w.face), jh = S * 0.56;
    p.fond("contre-filet", (a, b) => L.contreFilet(a, b, filet, S * 0.12));
    if (face) p.joueur(face, W * 0.62, filet + S * 0.19, jh * 0.9, { pose: "frappe", gauche: true, z: 110 }); p.img("masque", `filet:${W}:${Math.round(S * 0.12)}`, () => L.bandeFilet(W, Math.round(S * 0.12)), 0, filet, { w: W, ox: 0, oy: 0, z: 150 }); p.joueur(moi, W * 0.4, S * 1.02, jh, { pose: "bloque", dos: true, camp: 0, z: 160 }); p.ballon("balle", W * 0.55, filet - S * 0.12, p.t(24, 40), { z: 155 });
    const rang = (l: typeof w.main, haut: boolean) => l.forEach((c, i) => {
      const cw = Math.min((W - 8) / l.length, p.t(130, 230)), x = W / 2 + (i - (l.length - 1) / 2) * cw, y = haut ? z * 1.9 + ch / 2 : S - ch / 2 - 4, id = `${haut ? "e" : "m"}${i}`, on = haut ? k?.bloc === i : k?.carte === i, d = on ? (haut ? 6 : -6) : 0;
      p.box(`${id}-o`, x - cw / 2 + 6, y - ch / 2 + 3 + d, cw - 8, ch, E.encre, { z: 200 }); p.box(`${id}-c`, x - cw / 2 + 3, y - ch / 2 + d, cw - 8, ch, c.repos ? E.gris : on ? E.jaune : haut ? E.papier : E.papier, { z: 201 }); p.box(`${id}-b`, x - cw / 2 + 3, y - ch / 2 + d, cw - 8, ch * 0.14, c.repos ? E.encre : ENCRES[i % 4]!, { z: 202 });
      p.txt(`${id}-t`, p.sujet(c), x - 1, y - ch * 0.12 + d, z * 1.05, { c: c.repos ? "#ffffff" : E.encre, max: cw - 16, z: 203 }); p.txt(`${id}-m`, c.repos ? p.mots.repos : p.matiere(c.subject), x - 1, y + ch * 0.16 + d, z * 0.92, { c: c.repos ? E.jaune : E.prune, max: cw - 16, z: 203 }); p.txt(`${id}-v`, `${i === 0 ? `${p.mots.forte} ` : ""}${plus(c.vaut)}`, x - 1, y + ch * 0.38 + d, z * 0.95, { c: c.repos ? "#ffffff" : E.encre, max: cw - 12, z: 203 });
      if (!c.repos) p.touche(x, y, cw, ch, haut ? { carte: k?.carte ?? Math.max(0, w.main.findIndex((q) => !q.repos)), bloc: i } : { carte: i, bloc: k?.bloc ?? Math.max(0, w.sienne.findIndex((q) => !q.repos)) }, true);
    });
    rang(w.sienne, true); rang(w.main, false); p.mot("th", p.mots.tadevine, 6, z * 0.95, z, { ox: 0, fond: E.encre, c: E.jaune }); p.mot("tb", p.mots.tacarte, 6, S - ch - z * 1.3, z, { ox: 0, fond: E.encre, c: E.jaune });
  },
  raconte(p, ev) {
    const w = p.m.world as six.BlocageView, moi = p.moi?.i, k = p.m.pick as { carte: number; bloc: number } | null, mains = { x: p.W * 0.4, y: p.H * 0.34 };
    const out: Temps[] = [...rates(p, ev)];
    for (const e of ev.filter((x) => ["frappe", "frappe-forte", "contre"].includes(x.k)).sort((a, b) => Number(b.s === moi || b.o === moi || b.s === w.face) - Number(a.s === moi || a.o === moi || a.s === w.face)).slice(0, 5)) {
      const t = teinte(p, e.s), duel = e.s === moi || e.s === w.face; if (!duel) { out.push(dit(p.chez(e.s), plus(e.n), { ...t, taille: p.t(12, 15), avec: true }), attend(110)); continue; }
      const lui = e.s === w.face;
      if (e.k === "contre") out.push(son("contre"), ...p.prend(e.s, { pose: "bloque", mine: "rire" }), ballon(lui ? p.ou(`m${k?.carte ?? 0}-t`) : p.ou("balle"), mains, { ms: 220, haut: 6, file: E.rouge }), { b: "secoue", n: 8 }, { b: "affiche", t: `${p.mots.contre} ${plus(e.n)}`, c: lui ? E.prune : E.encre });
      else { const but: Lieu = lui ? { x: p.W * 0.2, y: p.H * 0.66 } : { x: p.W * 0.78, y: p.H * 0.2 }; out.push(son("frappe"), ballon(lui ? p.ou("balle") : p.ou(`m${k?.carte ?? 0}-t`), but, { ms: 300, haut: 20, file: e.k === "frappe-forte" ? E.rouge : E.jaune }), { b: "eclate", ou: but, c: t.fond, r: e.k === "frappe-forte" ? 90 : 60, avec: true }, dit(but, `${e.x ? `${p.matiere(e.x)} ` : ""}${plus(e.n)}`, { ...t, taille: p.t(16, 22) }), attend(300)); }
    }
    return out;
  },
};

export const reception: Scene = {
  dessine(p) {
    const w = p.m.world as six.ReceptionView, k = p.m.pick as { sauve?: number; attaque?: boolean } | null, { W, H } = p, z = p.t(11, 15), S = H - p.ruban((s) => String(w.sauves[s.i] ?? 0)), sol = S * 0.92, jh = Math.min(S * 0.48, W * 0.29), d = p.t(34, 56);
    p.fond("cotes", (a, b) => L.cotes(a, b, sol));
    for (const t of [0, 1] as const) { const eux = p.camp(t) === 1, l = p.siens(t).sort((a, b) => Number(b.me) - Number(a.me)), vus = l.slice(0, 3); vus.forEach((s, i) => p.joueur(s, W / 2 + (eux ? 1 : -1) * W * [0.1, 0.25, 0.4][i]!, sol + 4, jh * [1, 0.84, 0.74][i]!, { pose: s.me && k?.attaque ? "frappe" : "pret", gauche: eux, z: 260 - i * 10 })); for (const s of l.slice(3)) p.situe(s.i, { x: W / 2 + (eux ? 1 : -1) * W * 0.45, y: sol - jh * 0.5 }); }
    for (const cote of [0, 1] as const) {
      const l = w.balles.filter((b) => b.cote === cote).slice(0, 8), eux = p.camp(cote) === 1, place = W / 2 - 16, n = Math.max(1, l.length);
      l.forEach((b, i) => {
        const x = eux ? W / 2 + 12 + (place * (i + 0.5)) / n : 4 + (place * (i + 0.5)) / n, bas = b.haut <= 1, y = bas ? sol - jh * 1.12 : S * 0.17 + (i % 2) * d * 0.3, on = k?.sauve === b.id, lw = Math.min(place / n - 4, p.t(96, 170)); p.img(`o${b.id}`, "ombre", OMBRE, x, sol - 3, { w: bas ? d * 1.3 : d * 0.7, z: 180, a: bas ? 0.95 : 0.5 }); p.ballon(`b${b.id}`, x, y, d * (on ? 1.16 : 1), { z: 350 });
        if (!eux) { p.mot(`s${b.id}`, p.sujet(b), x, y + d * 0.78, z, { fond: on ? E.jaune : E.encre, c: on ? E.encre : "#ffffff", max: lw, z: 352 }); p.mot(`v${b.id}`, bas ? `${p.mots.dernier} ${plus(w.points.rattrape)}` : plus(w.points.releve), x, y - d * 0.75, z * 0.95, { fond: bas ? E.rouge : E.mer, max: lw, z: 352 }); p.touche(x, y, lw, d * 2.3, { sauve: b.id }); }
      });
    }
    if (p.moi) { const on = !!k?.attaque, lw = Math.min(W * 0.34, p.t(128, 220)), y = S * 0.48; p.box("at", W / 2 - lw - 10, y, lw, z * 3.4, on ? E.jaune : w.plein ? E.gris : E.rouge, { z: 360 }); p.txt("at-t", p.mots.attaque, W / 2 - lw / 2 - 10, y + z * 0.95, z * 1.1, { c: on ? E.encre : "#ffffff", max: lw - 8, z: 361 }); p.txt("at-s", w.plein ? p.mots.plein : p.sujet(w.attaque), W / 2 - lw / 2 - 10, y + z * 2.4, z, { c: on ? E.encre : E.citron, max: lw - 8, z: 361 }); p.touche(W / 2 - lw / 2 - 10, y + z * 1.7, lw, z * 3.4, { attaque: true }); }
  },
  raconte(p, ev, apres) {
    const w = p.m.world as six.ReceptionView, sol = (p.H - p.bas) * 0.92, neuf = new Map((apres.world as six.ReceptionView).balles.map((b) => [b.id, b])), deja = (id: number | undefined) => p.a(`b${id}`), cote = (c: 0 | 1): number => (p.camp(c) ? p.W * 0.76 : p.W * 0.24);
    return [...rates(p, ev), ...reussites(p, ev, ["releve", "rattrape"], (e): Temps[] => { const c = deja(e.t) ? p.ou(`b${e.t}`) : p.chez(e.s), t = teinte(p, e.s), r = e.k === "rattrape"; return [...p.prend(e.s, { pose: r ? "plonge" : "releve", mine: "rire" }), son("plonge"), ...(deja(e.t) ? [{ b: "bouge", id: `b${e.t}`, vers: { y: c.y - 60, a: 0 }, ms: 260, avec: true } as Temps] : []), { b: "eclate", ou: c, c: t.fond, r: r ? 70 : 46, avec: true }, dit(c, `${r ? p.mots.rattrape : p.mots.releve} ${plus(e.n)}`, t), attend(210)]; }),
      ...ev.filter((e) => e.k === "sol").slice(0, 4).flatMap((e): Temps[] => { const b = w.balles.find((x) => x.id === e.t), c = { x: deja(e.t) ? p.ou(`b${e.t}`).x : p.W / 2, y: sol - 8 }, t = teinte(p, e.s); return [...(b ? [{ b: "bouge", id: `b${e.t}`, vers: { y: sol - 12 }, ms: 260, ease: "Quad.easeIn" } as Temps] : []), son("rebond"), { b: "secoue", n: 4 }, { b: "eclate", ou: c, c: t.fond, r: 60, avec: true }, dit(c, `${p.mots.ausol} ${plus(e.n)}`, t), attend(200)]; }),
      ...reussites(p, ev, ["envoie"], (e, moi): Temps[] => { const b = neuf.get(e.t ?? -1), x = cote(b?.cote ?? ((1 - p.siege(e.s).team) as 0 | 1)); return [...p.prend(e.s, { pose: "frappe" }), son("frappe"), ballon(p.chez(e.s), { x, y: p.H * 0.14 }, { ms: 360, haut: 50, file: E.rouge, avec: !moi }), ...(moi ? [dit({ x, y: p.H * 0.2 }, b ? p.sujet(b) : p.mots.envoye)] : []), attend(140)]; })];
  },
};

const BANDES = [E.cyan, E.magenta, E.jaune] as const;
export const synchro: Scene = {
  dessine(p) {
    const w = p.m.world as six.SynchroView, k = p.m.pick as { vague: number } | null, { W, H } = p, z = p.t(12, 16), S = H - p.ruban((s) => String(w.leves[s.i] ?? 0)), mx = p.t(34, 60), mh = S - p.t(44, 62), my = p.t(30, 42), x0 = mx + p.t(20, 40), lw = W - x0 - 6, bh = (S - 10) / w.vagues.length, part = Math.min(1, w.hauteur / w.but);
    p.fond("gradins", (a, b) => L.gradins(a, b)); p.box("m", p.t(10, 20), my, mx - p.t(8, 14), mh, "#ffffff", { z: 120 }); p.box("m-v", p.t(10, 20) + 3, my + mh - 3 - (mh - 6) * part, mx - p.t(8, 14) - 6, (mh - 6) * part, E.cyan, { z: 121 }); p.gros("m-n", String(w.hauteur), p.t(10, 20) + (mx - p.t(8, 14)) / 2, p.t(17, 24), p.t(18, 26), { c: E.jaune, sous: null, max: mx + 6 }); p.txt("m-b", String(w.but), p.t(10, 20) + (mx - p.t(8, 14)) / 2, S - p.t(7, 10), z, { c: "#ffffff", max: mx });
    const voix = [...p.m.picks.map((x) => ({ s: x.seat, v: (x.choice as { vague?: number } | null)?.vague })), ...(k && p.moi ? [{ s: p.moi.i, v: k.vague }] : [])];
    w.vagues.forEach((v, i) => {
      const r = w.vagues.length - 1 - i, y = 5 + bh * r, cx = x0 + lw / 2, on = k?.vague === i, c = BANDES[i % 3]!; p.box(`w${i}`, x0, y + 2, lw, bh - 6, on ? "#ffffff" : E.encre, { z: 130 }); p.img(`w-i${i}`, `vague:${i}`, () => vague(c), cx, y + bh - 4, { w: lw, oy: 1, z: 131 });
      p.mot(`w-t${i}`, p.sujet(v), x0 + 6, y + z * 1.05, z * 1.05, { fond: on ? E.jaune : E.encre, c: on ? E.encre : "#ffffff", ox: 0, max: lw * 0.6, z: 134 }); p.mot(`w-m${i}`, p.matiere(v.subject), x0 + 6, y + z * 2.55, z * 0.8, { fond: E.encre, c: E.jaune, ox: 0, max: lw * 0.5, z: 133 }); p.gros(`w-v${i}`, plus(v.vaut + w.bonus), x0 + lw - 8, y + p.t(17, 26), p.t(21, 34), { ox: 1, c: on ? E.jaune : "#ffffff", sous: E.encre, z: 135, max: lw * 0.3 });
      const qui = voix.filter((q) => q.v === i), th = Math.min(bh * 0.44, p.t(26, 46)), pas = Math.min(th * 0.92, (lw - 12) / Math.max(v.faut, qui.length)), g = x0 + 8 + th / 2, cy = y + bh - th * 0.62 - 4;
      for (let n = 0; n < Math.min(v.faut, 24); n++) { const s = qui[n]; if (s) p.tete(p.siege(s.s), g + n * pas, cy, th, { id: `w-q${i}-${n}`, z: 136 + n }); else p.box(`w-c${i}-${n}`, g + n * pas - Math.min(pas, th) * 0.36, cy - th * 0.36, Math.min(pas, th) * 0.72, th * 0.72, E.papier, { z: 136, a: 0.75 }); } p.mot(`w-f${i}`, `${v.faut} ${p.mots.ensemble}`, x0 + lw - 6, y + bh - z * 1.05 - 2, z * 0.9, { ox: 1, fond: E.encre, z: 160, max: lw * 0.42 });
      p.touche(cx, y + bh / 2, lw, bh, { vague: i }, true);
    });
    if (w.bonus > 0) p.mot("cad", `${p.mots.cadence} ${plus(w.bonus)}`, W - 12, 5 + bh * 0.52, z * 0.95, { ox: 1, fond: E.vert, z: 170 });
  },
  raconte(p, ev) {
    const part: Temps[] = [...rates(p, ev)], bonds = ev.filter((e) => e.k === "bond").slice(0, 8);
    part.push(...bonds.flatMap((e): Temps[] => [...p.prend(e.s, { mine: "rire" }), dit({ x: p.ou(`w-i${e.t}`).x + ((e.s ?? 0) % 5 - 2) * p.W * 0.12, y: p.ou(`w-i${e.t}`).y - 20 }, p.nom(p.siege(e.s)), { ...teinte(p, e.s), taille: p.t(11, 14), avec: true })]), ...(bonds.length ? [son("semelle") as Temps, attend(420)] : []));
    for (const e of ev.filter((x) => x.k === "vague")) { const c = p.ou(`w-i${e.t}`); part.push(son("vague"), { b: "bouge", id: `w-i${e.t}`, vers: { y: c.y - p.t(26, 44), s: 1.12 }, ms: 300, ease: "Back.easeOut" }, { b: "eclate", ou: { x: c.x, y: c.y - 30 }, c: E.magenta, r: 120, avec: true }, { b: "affiche", t: `${p.mots.vague} ${plus(e.n)}` }); }
    for (const e of ev.filter((x) => x.k === "presque")) part.push(dit({ x: p.ou(`w-i${e.t}`).x, y: p.ou(`w-i${e.t}`).y - 20 }, p.mots.presque.replace("{n}", String(e.n)), { fond: E.gris, c: "#ffffff" }), attend(360));
    return part;
  },
};
