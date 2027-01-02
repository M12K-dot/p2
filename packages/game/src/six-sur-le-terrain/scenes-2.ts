/** Le Match multidisciplinaire, Le Remplacement, Le Service décisif. */
import { six } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { ETOILE, GARDE, figurant, point, service as courbe, souffle } from "./objets";
import { attend, ballon, dit, etoile, plus, qui, rates, reussites, son, teinte, type Lieu, type Planche, type Scene, type SceneSeat, type Temps } from "./planche";

/** Les zones d'un demi-terrain : trois colonnes au plus, mon côté en bas, l'autre en haut. */
function zones(p: Planche, n: number, S: number) {
  const cols = n <= 3 ? n : Math.ceil(n / 2), rangs = Math.ceil(n / cols), x = p.t(8, 40), y = p.t(7, 12), w = p.W - 2 * x, h = S - 2 * y, tw = w / cols, th = h / 2 / rangs;
  return { x, y, w, h, tw, th, de: (k: number, eux: boolean): Lieu => { const c = k % cols, r = Math.floor(k / cols); return eux ? { x: x + w - tw * (c + 0.5), y: y + h / 2 - th * (r + 0.5) } : { x: x + tw * (c + 0.5), y: y + h / 2 + th * (r + 0.5) }; } };
}
export const matieres: Scene = {
  dessine(p) {
    const w = p.m.world as six.MatieresView, k = p.m.pick as { matiere?: number; vise?: number; garde?: boolean } | null, z = p.t(11, 15), choisir = w.phase === "matiere", S = p.H - p.ruban((s) => { const j = w.joueurs[s.i]; return String(j?.bien ?? 0); }, { double: !choisir }), g = zones(p, w.zones.length, S), nom = (i: number) => w.zones[i]!.label || p.matiere(w.zones[i]!.subject), teintes = [E.cyan, E.magenta, E.vert, E.violet, E.rouge, E.mer];
    p.fond(`plafond:${w.zones.length}`, (a, b) => L.plafond(a, b, g.x, g.y, g.w, g.h)); p.box("filet", g.x - 12, g.y + g.h / 2 - 4, g.w + 24, 8, E.papier, { z: 180 }); p.box("filet-l", g.x - 12, g.y + g.h / 2 - 1, g.w + 24, 2, E.encre, { z: 181 });
    for (const eux of [true, false]) w.zones.forEach((_, i) => {
      const c = g.de(i, eux), id = `${eux ? "h" : "b"}${i}`, t = eux ? 1 - p.nous : p.nous, orph = !choisir && w.orphelines[t as 0 | 1].includes(i), moi = !eux && w.mienne === i, on = choisir ? !eux && k?.matiere === i : eux ? k?.vise === i : moi && k?.garde === true;
      p.box(`z${id}`, c.x - g.tw / 2 + 2, c.y - g.th / 2 + 2, g.tw - 4, g.th - 4, on ? E.jaune : eux ? E.rose : moi ? E.papier : E.ciel, { z: 100 }); p.box(`y${id}`, c.x - g.tw / 2 + 2, c.y - g.th / 2 + 2, g.tw - 4, z * 1.7, teintes[i % 6]!, { z: 101 }); p.txt(`m${id}`, nom(i), c.x, c.y - g.th / 2 + 2 + z * 0.87, z, { c: "#ffffff", max: g.tw - 12, z: 102 });
      const dessous = c.y + z * 0.75, th = Math.min(g.th - z * 2.2, p.t(32, 60)); if (choisir) { if (!eux && p.m.can) p.touche(c.x, c.y, g.tw, g.th, { matiere: i }, true); return; }
      const l = p.siens(t).filter((s) => w.tient[s.i] === i).sort((a, b) => Number(b.me) - Number(a.me)), vus = l.slice(0, Math.max(1, Math.floor((g.tw - 6) / (th * 0.8)))); vus.forEach((s, n) => p.tete(s, c.x + (n - (vus.length - 1) / 2) * th * 0.8, dessous, th, { z: 110 + n })); for (const s of l.slice(vus.length)) p.situe(s.i, { x: c.x, y: dessous });
      if (orph) p.mot(`o${id}`, `${p.mots.libre} ×${w.libre}`, c.x, dessous, z, { fond: eux ? E.jaune : E.encre, c: eux ? E.encre : "#ffffff", max: g.tw - 8, z: 130 }); if (moi) p.mot(`o${id}`, k?.garde ? p.mots.garde : p.mots.couvre, c.x, c.y + g.th / 2 - z * 0.8, z * 0.9, { fond: k?.garde ? E.rouge : E.encre, max: g.tw - 6, z: 131 });
      if (eux) p.touche(c.x, c.y, g.tw, g.th, { vise: i }, true); else if (moi) p.touche(c.x, c.y, g.tw, g.th, { garde: true }, true);
    });
  },
  raconte(p, ev) {
    const w = p.m.world as six.MatieresView, g = zones(p, w.zones.length, p.H - p.bas); if (w.phase === "matiere") return [son("semelle"), ...ev.filter((e) => e.k === "couvre" && p.camp(p.siege(e.s).team) === 0).map((e) => dit(g.de(e.t ?? 0, false), qui(p, e.s), { ...teinte(p, e.s), avec: true })), attend(650)];
    return [...rates(p, ev), ...reussites(p, ev, ["marque", "zone-libre", "releve"], (e): Temps[] => {
      const att = e.k === "releve" ? e.o : e.s, cible = g.de(e.t ?? 0, p.camp(p.siege(att).team) === 0), t = teinte(p, e.s);
      return [son("frappe"), ballon(p.chez(att), cible, { ms: 340, haut: 24 }), ...(e.k === "releve" ? [son("plonge") as Temps, dit(cible, `${p.mots.releve} ${plus(e.n)}`, t)] : [son("rebond") as Temps, { b: "eclate", ou: cible, c: t.fond, r: e.k === "zone-libre" ? 90 : 55, avec: true } as Temps, dit(cible, plus(e.n), { ...t, taille: p.t(18, 26) })]), attend(170)];
    }, 5)];
  },
};

export const remplacement: Scene = {
  dessine(p) {
    const w = p.m.world as six.RemplacementView, k = p.m.pick as { joue: number } | null, { W, H } = p, z = p.t(11, 15), S = H - p.ruban((s) => { const a = w.autres[s.i]; return a ? `${a.souffle}/${six.SOUFFLE}` : ""; }), sol = S * 0.96, assise = S * 0.74, jh = Math.min(S * 0.52, W * 0.32), me = p.moi?.i ?? 0, joue = k?.joue ?? w.court;
    p.fond("banc", (a, b) => L.banc(a, b, S * 0.9, assise));
    const n = w.rounds, tw = Math.min(W / n, p.t(34, 56)), x0 = (W - tw * n) / 2; for (let i = 1; i <= n; i++) { const fort = w.forts.includes(i), ici = i === w.round; p.box(`b${i}`, x0 + tw * (i - 1) + 2, p.t(6, 10), tw - 4, p.t(20, 30), ici ? E.jaune : i < w.round ? E.gris : fort ? E.rouge : E.encre, { z: 200 }); p.txt(`b-t${i}`, fort ? "" : String(i), x0 + tw * (i - 0.5), p.t(16, 25), p.t(11, 15), { c: ici ? E.encre : "#ffffff", z: 201 }); if (fort) p.img(`b-e${i}`, "etoile", ETOILE, x0 + tw * (i - 0.5), p.t(16, 25), { h: p.t(16, 24), z: 202 }); }
    if (w.fort) p.mot("fort", `${p.mots.tempsFort} ×${w.fois}`, x0 + tw * (w.round - 0.5), p.t(38, 56), z * 1.1, { fond: E.rouge, z: 210 });
    const banc = w.banc.map((_, i) => i).filter((i) => i !== joue), X = new Map<number, number>([[joue, W * 0.18], ...banc.map((i, q): [number, number] => [i, W * [0.54, 0.84][q]!])]);
    w.banc.forEach((j, i) => {
      const x = X.get(i)!, en = i === joue, faux: SceneSeat = { i: i + 1, short: "", look: figurant(me * 3 + i), me: false, team: p.nous, ready: false }; p.joueur(faux, x, en ? sol : assise + jh * 0.36, jh * (en ? 1.05 : 0.9), { id: `v${i}`, pose: en ? "pret" : "assis", numero: (me * 3 + i) % 20 + 1, camp: 0, z: en ? 320 : 260 } as never);
      const q = Math.min(W * 0.3, p.t(112, 190)), y = S * (en ? 0.3 : 0.3), on = k?.joue === i; p.box(`f${i}`, x - q / 2, y - z * 1.9, q, z * 5, on ? E.jaune : E.encre, { z: 240 }); const c = on ? E.encre : "#ffffff"; p.txt(`f-s${i}`, p.sujet(j), x, y - z * 0.9, z, { c, max: q - 8, z: 241 }); p.img(`f-b${i}`, `souffle:${j.souffle}`, () => souffle(j.souffle), x - q * 0.2, y + z * 0.8, { h: z * 1.15, z: 242 }); p.gros(`f-v${i}`, plus(j.vaut), x + q * 0.27, y + z * 0.8, z * 1.5, { c: on ? E.rouge : E.jaune, sous: null, z: 242 }); p.txt(`f-d${i}`, j.dur ? p.mots.essouffle : p.matiere(j.subject), x, y + z * 2.4, z * 0.9, { c: j.dur ? (on ? E.rouge : E.rose) : on ? E.encre : E.ciel, max: q - 8, z: 241 });
      if (w.reste > 0 || i === w.court) p.touche(x, S * 0.58, W * (en ? 0.34 : 0.3), S * 0.82, { joue: i }, true);
    });
    if (joue !== w.court) p.mot("entre", p.mots.entre, W * 0.18, S * 0.3 + z * 4.3, z * 1.05, { fond: E.vert, z: 330 }); p.mot("reste", `${w.reste} ${p.mots.changements}`, W - 6, S - z * 1.1, z, { ox: 1, fond: E.papier, c: E.encre, z: 330 });
  },
  raconte(p, ev) {
    const w = p.m.world as six.RemplacementView, k = (p.m.pick as { joue: number } | null)?.joue ?? w.court, chez = { x: p.W * 0.18, y: p.ou(`v${k}`).y - p.H * 0.4 }, moi = ev.find((e) => e.k === "entre" && p.siege(e.s).me);
    return [...(moi ? [son("sifflet") as Temps] : []), ...rates(p, ev), ...reussites(p, ev, ["balle", "temps-fort"], (e, m): Temps[] => {
      const fort = e.k === "temps-fort", t = teinte(p, e.s); if (!m) return [dit(p.chez(e.s), plus(e.n), { ...t, taille: p.t(12, 16), avec: true }), attend(120)];
      const loin = { x: p.W * 0.7, y: p.H * 0.14 }; return [son("frappe"), ballon(chez, loin, { ms: 380, file: fort ? E.rouge : E.jaune }), ...(fort ? [son("foule") as Temps, { b: "secoue", n: 5 } as Temps] : []), { b: "eclate", ou: loin, c: fort ? E.rouge : E.cyan, r: fort ? 90 : 60, avec: true }, dit(loin, plus(e.n), { taille: p.t(fort ? 26 : 20, fort ? 36 : 28) }), attend(260)];
    })];
  },
};

const SERV = ["s0", "s1", "s2"] as const;
/** Le centre et la largeur d'une zone du camp d'en face, vu de la ligne de service. */
const perspective = (p: Planche, S: number) => { const y0 = S * 0.2, y1 = S * 0.56, h0 = p.W * 0.33, h1 = p.W * 0.47; return { y0, y1, h0, h1, de: (z: number) => { const c = z % 3, r = Math.floor(z / 3), t = r ? 0.72 : 0.24, y = y0 + (y1 - y0) * t, h = h0 + (h1 - h0) * t; return { x: p.W / 2 + ((c - 1) * 2 * h) / 3, y, w: (2 * h) / 3 }; } }; };
export const service: Scene = {
  dessine(p) {
    const w = p.m.world as six.ServiceView, k = p.m.pick as { zone: number; risque: number; garde: number } | null, { W, H } = p, z = p.t(10, 15), S = H - p.ruban((s) => { const j = w.joueurs[s.i]; return String(j?.aces ?? 0); }), q = perspective(p, S), jh = S * 0.56, rs = k?.risque ?? 0, bloc = (g: number) => (k ? six.arrete(rs, k.zone, g) : false);
    p.fond("fuite", (a, b) => L.fuite(a, b, q.y0, q.y1, q.h0, q.h1));
    w.zones.forEach((x, i) => {
      const c = q.de(i), on = k?.zone === i, hh = (q.y1 - q.y0) / 2; p.box(`z${i}`, c.x - c.w / 2 + 3, c.y - hh / 2 + 3, c.w - 6, hh - 6, on ? E.jaune : bloc(i) ? E.rouge : i % 2 ? E.magenta : E.prune, { z: 110, a: on ? 1 : bloc(i) ? 0.85 : 0.72 }); p.txt(`z-t${i}`, p.sujet(x), c.x, c.y - z * 0.55, z, { c: on ? E.encre : "#ffffff", max: c.w - 10, z: 120 }); p.txt(`z-n${i}`, p.matiere(x.subject), c.x, c.y + z * 0.75, z * 0.88, { c: on ? E.encre : E.citron, max: c.w - 10, z: 120 }); p.touche(c.x, c.y, c.w, hh, { zone: i, risque: rs, garde: k?.garde ?? 1 }, true);
      w.miens.slice(0, 6).forEach((m, n) => { if (m === i) p.img(`tr${i}-${n}`, "point:c", () => point(E.cyan), c.x + c.w * 0.36 - n * 5, c.y + hh * 0.3, { h: 7, z: 125 }); });
    });
    p.img("filet", `filet:${W}:${Math.round(H * 0.07)}`, () => L.bandeFilet(W, Math.round(H * 0.07)), 0, q.y1 + H * 0.06, { w: W, ox: 0, oy: 1, z: 150 });
    const moi = p.moi ?? p.m.seats[0]!; p.joueur(moi, W * 0.3, S * 1.03, jh, { pose: "dos", camp: 0, z: 320 }); p.ballon("balle", W * 0.3 + jh * 0.2, S * 1.03 - jh * 0.86, p.t(20, 34));
    const bw = p.t(70, 120), bx = W * 0.07; if (k) { p.img("courbe", `service:${rs}`, () => courbe(rs), bx + bw / 2 - 8, S - bw * 0.36, { w: bw, z: 322 }); p.mot("serv", `${p.mots[SERV[rs]!]} ${plus(w.vaut[rs])}`, bx + bw / 2 - 8, S - bw * 0.36 - z * 2.2, z * 1.1, { fond: [E.mer, E.violet, E.rouge][rs], max: W * 0.3, z: 323 }); }
    // ma moitié, en plan : où je garde, et où servent ceux d'en face
    const cw = Math.min(W * 0.155, p.t(52, 92)), ch = Math.min(S * 0.15, cw * 0.72), gx = W - cw * 3 - 8, gy = S - ch * 2 - 6, tr = w.face[0]?.traces ?? []; p.mot("gt", p.mots.tagarde, W - 8, gy - z * 1.1, z, { ox: 1, z: 330 });
    for (let i = 0; i < 6; i++) { const x = gx + cw * (i % 3), y = gy + ch * Math.floor(i / 3), on = k?.garde === i; p.box(`g${i}`, x + 1, y + 1, cw - 2, ch - 2, on ? E.jaune : E.papier, { z: 330 }); if (on) p.img(`g-t${i}`, "garde", GARDE, x + cw / 2, y + ch / 2, { h: ch * 0.8, z: 333 }); tr.slice(0, 5).forEach((t, n) => { if (t.zone === i) p.img(`g-p${i}-${n}`, `point:${t.risque}`, () => point([E.magenta, E.prune, E.rouge][t.risque]!), x + 8 + n * 7, y + ch - 8, { h: p.t(7, 10) + t.risque * 2, z: 332, a: 1 - n * 0.14 }); }); if (k || p.m.can) p.touche(x + cw / 2, y + ch / 2, cw, ch, { zone: k?.zone ?? 1, risque: rs, garde: i }, true); }
  },
  raconte(p, ev) {
    const S = p.H - p.bas, q = perspective(p, S), mien = (i: number): Lieu => p.ou(`g${i}`), but = (i: number | undefined, t: number): Lieu => (p.camp(p.siege(i).team) ? mien(t) : q.de(t)), part = (i: number | undefined): Lieu => (p.siege(i).me ? p.ou("balle") : p.camp(p.siege(i).team) ? { x: p.W * (0.3 + ((i ?? 0) % 4) * 0.12), y: q.y0 } : p.chez(i));
    return [...rates(p, ev), ...reussites(p, ev, ["flottant", "coupe", "canon", "arret"], (e): Temps[] => {
      const arr = e.k === "arret", serv = arr ? e.o : e.s, c = but(serv, e.t ?? 0), t = teinte(p, e.s), r = ["flottant", "coupe", "canon"].indexOf(e.k);
      return [son("frappe"), ballon(part(serv), c, { ms: r === 2 ? 240 : 430, haut: r === 2 ? 10 : 70, file: r === 2 ? E.rouge : E.jaune }), ...(arr ? [son("plonge") as Temps, dit(c, `${p.mots.arret} ${plus(e.n)}`, t)] : [son(r === 2 ? "ace" : "rebond") as Temps, { b: "eclate", ou: c, c: t.fond, r: 40 + r * 22, avec: true } as Temps, ...(r === 2 ? [{ b: "secoue", n: 6 } as Temps] : []), dit(c, plus(e.n), { ...t, taille: p.t(17 + r * 3, 24 + r * 4) })]), attend(180)];
    }, 5), ...ev.filter((e) => e.k === "etoile").map((e) => etoile(p.chez(e.s), p.chez(e.s)))];
  },
};
