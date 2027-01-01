/** Les Six Rôles, La Passe décisive, La Combinaison. */
import { six } from "@p2/pedagogy/client";
import { E } from "./encre";
import type { Pose } from "./gens";
import * as L from "./lieux";
import { geste, point, poste } from "./objets";
import { attend, ballon, dit, plus, qui, rates, reussites, son, teinte, type Lieu, type Scene, type Temps } from "./planche";

const POSTE = ["p0", "p1", "p2", "p3", "p4", "p5"] as const, FORME = ["f0", "f1", "f2", "f3", "f4", "f5"] as const, GESTE = ["g0", "g1", "g2", "g3", "g4"] as const;
/** Où se tient chaque poste sur un demi-terrain : colonne, puis rang (0 : au filet). */
const PLACE: readonly (readonly [number, 0 | 1])[] = [[0.84, 1], [0.52, 1], [0.2, 1], [0.5, 0], [0.17, 0], [0.83, 0]];
const ATTITUDE: readonly Pose[] = ["attend", "pret", "attend", "attend", "pret", "attend"], ACTION: readonly Pose[] = ["sert", "releve", "passe", "bloque", "bloque", "frappe"];

export const roles: Scene = {
  dessine(p) {
    const w = p.m.world as six.RolesView, k = p.m.pick as { poste?: number; ose?: boolean } | null, { W, H } = p;
    if (w.phase === "postes") {
      p.fond("epreuve", (a, b) => L.epreuve(a, b)); const S = H - p.ruban((s) => (w.poste[s.i]! >= 0 ? p.mots[POSTE[w.poste[s.i]!]!] : "…")), cw = W / 3, ch = (S - 6) / 2;
      w.postes.forEach((x, i) => { const cx = cw * ((i % 3) + 0.5), cy = 4 + ch * (Math.floor(i / 3) + 0.5); p.carte(`p${i}`, cx, cy, cw - 8, ch - 8, { titre: p.mots[POSTE[i]!], sous: p.t(0, 1) ? `${p.mots[FORME[i]!]}, ${p.sujet(x)}` : p.mots[FORME[i]!], c: i % 2 ? E.magenta : E.cyan, on: k?.poste === i || (k === null && w.mien === i), art: { cle: `poste:${i}`, svg: poste(i) } }); p.touche(cx, cy, cw - 4, ch - 4, { poste: i }, true); });
      return;
    }
    const b = p.boutons([{ titre: p.mots.assure, choix: { ose: false }, on: k?.ose === false }, { titre: p.mots.ose, choix: { ose: true }, on: k?.ose === true, c: E.prune }]), S = H - b, net = S * 0.4, jh = Math.min(S * 0.42, W * 0.3);
    p.fond("terrain", (a, h) => L.terrain(a, h, net, S)); p.img("filet", `filet:${W}:${Math.round(H * 0.11)}`, () => L.bandeFilet(W, Math.round(H * 0.11)), 0, net + H * 0.01, { w: W, ox: 0, oy: 1, z: 150 });
    for (const s of p.m.seats) {
      const q = w.poste[s.i]!; if (q < 0) continue; const [cx, r] = PLACE[q]!, eux = p.camp(s.team) === 1, x = eux ? W * (0.5 + (0.5 - cx) * 0.66) : W * cx, y = eux ? net - S * (r ? 0.12 : 0.01) : S * (r ? 0.97 : 0.68);
      if (p.m.seats.some((o) => o.i !== s.i && w.poste[o.i] === q && o.team === s.team && (o.me || (!s.me && o.i < s.i)))) { p.situe(s.i, { x, y: y - jh * 0.6 }); continue; }
      p.joueur(s, x, y, eux ? jh * (r ? 0.46 : 0.56) : jh * (r ? 1 : 0.84), { pose: ATTITUDE[q]!, gauche: eux ? x > W / 2 : cx > 0.6, z: eux ? (r ? 110 : 130) : r ? 320 : 220 });
      if (!eux) p.mot(`n${s.i}`, s.me ? `${p.mots.toi} : ${p.mots[POSTE[q]!]}` : p.mots[POSTE[q]!], x, r ? y - 5 : y - jh * 0.9, p.t(10, 13), { fond: s.me ? E.jaune : E.encre, c: s.me ? E.encre : "#ffffff", max: W * 0.32, z: r ? 330 : 230 });
    }
  },
  raconte(p, ev) {
    const w = p.m.world as six.RolesView; if (w.phase === "postes") return [son("semelle"), attend(200)];
    const mains = (i: number | undefined) => p.chez(i), loin = (i: number | undefined): Lieu => ({ x: p.W * (0.3 + ((i ?? 0) % 3) * 0.2), y: p.camp(p.siege(i).team) ? p.H * 0.72 : p.H * 0.24 }), pose = (i: number | undefined, q: number): Temps[] => p.prend(i, { pose: ACTION[q]!, mine: "calme" });
    return [...rates(p, ev), ...ev.flatMap((e): Temps[] => {
      const t = teinte(p, e.s), pos = w.poste[e.s ?? 0] ?? 0;
      if (e.k === "ace") return [son("frappe"), ...pose(e.s, 0), ballon(mains(e.s), loin(e.s), { haut: 70 }), son("ace"), { b: "eclate", ou: loin(e.s), c: t.fond }, dit(loin(e.s), `${p.mots.ace} ${plus(e.n)}`, { ...t, taille: p.t(16, 22) }), attend(300)];
      if (e.k === "recu") return [son("frappe"), ...pose(e.o, 0), ballon(mains(e.o), mains(e.s), { haut: 70 }), ...p.prend(e.s, { pose: "plonge" }), son("plonge"), dit(mains(e.s), p.mots.recu, t), attend(240)];
      if (e.k === "passe") return [son("passe"), ...pose(e.s, 2), ballon(mains(e.s), mains(e.o), { haut: 60 })];
      if (e.k === "attaque") return [...pose(e.s, 5), son("frappe"), ballon(mains(e.s), loin(e.s), { ms: 250, haut: 6, file: E.rouge }), { b: "secoue", n: 5 }, { b: "eclate", ou: loin(e.s), c: t.fond, r: 80 }, dit(loin(e.s), `${p.mots.point} ${plus(e.n)}`, { ...t, taille: p.t(17, 24) }), attend(320)];
      if (e.k === "contre") return [...pose(e.o, 5), ...pose(e.s, pos), son("frappe"), ballon(mains(e.o), mains(e.s), { ms: 230, haut: 8, file: E.rouge }), son("contre"), { b: "secoue", n: 7 }, ballon(mains(e.s), loin(e.s), { ms: 260, haut: 4 }), dit(mains(e.s), `${p.mots.contre} ${plus(e.n)}`, { ...t, taille: p.t(17, 24) }), attend(320)];
      return [];
    })];
  },
};

const HAUTE = ["haute", "tendue", "eclair"] as const;
/** Le chemin de chaque passe entre deux joueurs, et l'endroit où l'on écrit ce qu'elle vaut. */
const arc = (k: number, a: Lieu, b: Lieu, H: number) => { const c = [H * 0.34, H * 0.15, H * 0.02][k]!, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - c }; return { m, haut: c * 1.9 }; };
export const passe: Scene = {
  dessine(p) {
    const w = p.m.world as six.PasseView, k = p.m.pick as { coeur?: number; sujet?: number; hauteur?: number } | null, { W, H } = p, z = p.t(11, 15), moi = p.moi ?? p.m.seats[0]!, autre = w.autre === null ? null : p.siege(w.autre), pts = (i: number) => w.paires[Math.floor(i / 2)]?.points ?? 0;
    const S = H - p.ruban((s) => `${pts(s.i)}`, { qui: w.paires.map((x) => p.siege(x.sieges.includes(moi.i) ? moi.i : x.sieges[0])) }), sol = S * 0.98, jh = Math.min(S * (w.phase === "coeur" ? 0.5 : 0.62), W * 0.36);
    p.fond("soleil", (a, b) => L.soleil(a, b, S * 0.44));
    const xa = W * 0.15, xb = W * 0.85; p.joueur(moi, xa, sol, jh, { pose: w.phase === "coeur" ? "montre" : "passe", camp: 0 }); if (autre) p.joueur(autre, xb, sol, jh, { pose: "pret", gauche: true, camp: 0 });
    if (w.phase === "coeur") {
      const n = w.offre.length, cw = Math.min((W - 10) / 2, 260), ch = Math.min(S * 0.24, p.t(54, 86)); p.mot("titre", p.mots.coeur, W / 2, z * 1.3, z * 1.15, { fond: E.encre, c: E.jaune });
      w.offre.forEach((x, i) => { const cx = W / 2 + ((i % 2) - 0.5) * (cw + 6), cy = z * 2.8 + ch * (0.5 + Math.floor(i / 2) * 1.08), on = k?.coeur === i; p.box(`o${i}`, cx - cw / 2, cy - ch / 2, cw, ch, on ? E.jaune : E.encre, { z: 350 }); p.txt(`o-t${i}`, p.sujet(x), cx, cy - z * 0.6, z * 1.12, { c: on ? E.encre : "#ffffff", max: cw - 12, z: 351 }); p.txt(`o-m${i}`, p.matiere(x.subject), cx, cy + z * 0.9, z * 0.95, { c: on ? E.encre : E.ciel, max: cw - 12, z: 351 }); p.touche(cx, cy, cw, ch, { coeur: i }); });
      if (!n) p.mot("att", "…", W / 2, S * 0.3, z * 2); return;
    }
    const a = { x: xa + jh * 0.2, y: sol - jh * 0.82 }, b = { x: xb - jh * 0.2, y: sol - jh * 0.7 }, sujet = k?.sujet ?? 0, haut = k?.hauteur;
    w.menu.forEach((x, i) => { const cw = W / 3 - 6, ch = p.t(38, 56), cx = (W / 3) * (i + 0.5), cy = ch / 2 + 4, on = k?.sujet === i; p.box(`s${i}`, cx - cw / 2, cy - ch / 2, cw, ch, on ? E.jaune : E.encre, { z: 350 }); p.txt(`s-t${i}`, p.sujet(x), cx, cy - z * 0.66, z, { c: on ? E.encre : "#ffffff", max: cw - 8, z: 351 }); p.txt(`s-m${i}`, x.coeur ? `♥ ${plus(w.plus)}` : p.matiere(x.subject), cx, cy + z * 0.8, z * 0.95, { c: on ? E.encre : x.coeur ? E.jaune : E.ciel, max: cw - 8, z: 351 }); p.touche(cx, cy, W / 3, ch, { sujet: i, hauteur: haut ?? w.mini }); });
    for (const h of [0, 1, 2]) {
      if ((h === 2 && !w.rythme) || h < w.mini) continue; const { m } = arc(h, a, b, S), on = haut === h, y = Math.max(p.t(64, 92) + h * 2, m.y); for (const t of [0.12, 0.24, 0.36, 0.64, 0.76, 0.88]) { const u = 1 - t, cy = 2 * y - (a.y + b.y) / 2; p.img(`pt${h}-${t}`, on ? "point:r" : "point", () => point(on ? E.rouge : E.encre), u * u * a.x + 2 * u * t * W / 2 + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y, { h: on ? 9 : 6, z: 160, a: on ? 1 : 0.4 }); }
      p.mot(`h${h}`, `${p.mots[HAUTE[h]!]} ${plus(w.vaut[h])}`, W / 2, y, p.t(13, 18), { fond: on ? E.jaune : E.encre, c: on ? E.encre : "#ffffff", z: 360 }); if (w.menu.length) p.touche(W / 2, y, W * 0.36, p.t(36, 48), { sujet, hauteur: h }, true);
    }
    if (w.recu) p.mot("recu", `${w.recu.hauteur === null ? p.mots.secours : p.mots.recuPasse} ${plus(w.recu.vaut)}`, W / 2, sol - z * 0.9, z, { fond: w.recu.coeur ? E.rouge : E.papier, c: w.recu.coeur ? "#ffffff" : E.encre, max: W * 0.5, z: 361 });
    if (w.rythme && autre) p.mot("rythme", p.mots.rythme, xb, sol - jh * 1.04, z * 0.95, { fond: E.vert });
  },
  raconte(p, ev) {
    const w = p.m.world as six.PasseView; if (w.phase === "coeur") return [son("semelle"), ...ev.filter((e) => e.k === "coeur").map((e) => dit(p.chez(e.s), `♥ ${p.matiere(e.x ?? "")}`, { avec: true })), attend(600)];
    const nous = Math.floor((p.moi?.i ?? 0) / 2);
    return [...rates(p, ev), ...reussites(p, ev, ["frappe", "secours"], (e, moi): Temps[] => {
      const chez = p.chez(e.s), pp = ev.find((x) => x.k === "passe" && x.s === e.s); if (e.t !== nous) return [dit(chez, plus(e.n), { ...teinte(p, e.s), taille: p.t(12, 15), avec: true }), attend(110)];
      return [...p.prend(e.s, { pose: "passe", mine: "rire" }), son("passe"), dit({ x: chez.x, y: chez.y }, plus(e.n), { taille: p.t(20, 28) }), { b: "eclate", ou: chez, c: E.cyan, avec: true }, ...(pp && pp.o !== undefined ? [ballon(chez, p.chez(pp.o), { haut: arc(pp.n ?? 0, chez, p.chez(pp.o), p.H).haut, ms: [620, 440, 260][pp.n ?? 0], file: E.rouge }), son("rebond"), dit(p.chez(pp.o), p.mots[HAUTE[pp.n ?? 0]!], { fond: E.encre, c: "#ffffff" })] : []), attend(moi ? 280 : 200)];
    })];
  },
};

const TEMPS = ["premier", "deuxieme", "troisieme"] as const;
export const combinaison: Scene = {
  dessine(p) {
    const w = p.m.world as six.CombinaisonView, k = p.m.pick as { geste: number } | null, { W, H } = p, z = p.t(11, 15), S = H - p.ruban((s) => { const n = w.chaines[s.i]?.length ?? 0; return "●".repeat(n) + "○".repeat(3 - n); }), g = p.t(7, 14), cw = (W - g * 4) / 3, ch = S * 0.54, cy = p.t(18, 26), suite = [...w.chaine, ...(k && !w.chaine.includes(k.geste) ? [k.geste] : [])].slice(0, 3), v = six.etapes(suite);
    const c = [0, 1, 2].map((i): readonly [number, number, number, number] => [g + i * (cw + g), cy, cw, ch]); p.fond("cases", (a, b) => L.cases(a, b, c));
    c.forEach(([x, y, a, b], i) => {
      const q = suite[i], sur = i < w.chaine.length, cx = x + a / 2; p.mot(`mes${i}`, p.mots[TEMPS[i]!], x + 2, y, z * 0.95, { ox: 0, fond: E.encre, c: E.jaune, z: 210 }); if (q === undefined) { p.gros(`v${i}`, "?", cx, y + b * 0.54, b * 0.32, { c: E.voile, sous: null, z: 120 }); return; }
      p.img(`c${i}`, `geste:${q}`, geste(q), cx, y + b * 0.5, { h: Math.min(b * 0.8, a * 0.92), z: 130, a: sur ? 1 : 0.62 }); p.gros(`v${i}`, plus(v[i]), x + a - 6, y + b - p.t(18, 28), p.t(22, 36), { ox: 1, c: sur ? E.encre : E.magenta, z: 220, max: a * 0.6 }); p.mot(`g${i}`, p.mots[GESTE[q]!], cx, y + b - 2, z, { fond: sur ? E.encre : E.magenta, max: a, z: 215 });
    });
    if (suite.length === 3) p.gros("total", `= ${v.reduce((a, b) => a + b, 0)}`, W / 2, cy + ch + p.t(20, 32), p.t(20, 32), { c: E.jaune, sous: E.encre });
    const n = w.gestes.length, bw = W / n, by = cy + ch + p.t(36, 56), bh = S - by - 4;
    w.gestes.forEach((x, i) => { const cx = bw * (i + 0.5), fait = w.chaine.includes(i), on = k?.geste === i; p.carte(`b${i}`, cx, by + bh / 2, bw - 5, bh, { titre: p.mots[GESTE[i]!], sous: p.sujet(x), c: [E.cyan, E.violet, E.magenta, E.vert, E.rouge][i], on, eteint: fait, art: { cle: `geste:${i}`, svg: geste(i) }, taille: p.t(10, 14) }); if (!fait) p.touche(cx, by + bh / 2, bw, bh, { geste: i }, true); });
  },
  raconte(p, ev) {
    const w = p.m.world as six.CombinaisonView, n = w.chaine.length;
    return [...rates(p, ev), ...reussites(p, ev, ["geste"], (e, moi): Temps[] => {
      const combi = ev.find((x) => (x.k === "combi" || x.k === "combi-lue") && x.s === e.s); if (!moi) return combi ? [son("carte"), dit(p.chez(e.s), `${p.mots.combi} ${plus(combi.n)}`, { ...teinte(p, e.s), taille: p.t(13, 17) }), attend(160)] : [dit(p.chez(e.s), p.mots[GESTE[e.t ?? 0]!], { ...teinte(p, e.s), taille: p.t(11, 14), avec: true })];
      const ici = p.ou(`v${n}`); return [son("carte"), { b: "bouge", id: `c${n}`, vers: { a: 1, s: 1.12 }, ms: 160 }, { b: "bouge", id: `c${n}`, vers: { s: 1 }, ms: 120 }, { b: "eclate", ou: ici, c: E.magenta, avec: true }, dit(ici, p.mots[GESTE[e.t ?? 0]!]), ...(combi ? [attend(160), ...[0, 1, 2].flatMap((i): Temps[] => [son("frappe"), { b: "bouge", id: `c${i}`, vers: { s: 1.16 }, ms: 120 }, { b: "bouge", id: `c${i}`, vers: { s: 1 }, ms: 90 }]), { b: "affiche", t: `${combi.k === "combi" ? p.mots.combi : p.mots.dejaLue} ${plus(combi.n)}`, c: combi.k === "combi" ? E.encre : E.gris } as Temps] : [attend(260)])];
    }), ...ev.filter((e) => e.k === "echo").slice(0, 2).flatMap((e): Temps[] => [dit(p.chez(e.s), `${p.mots.echo} ${plus(e.n)}`, { fond: E.vert, c: "#ffffff", avec: true }), dit(p.chez(e.o), p.mots.echo, { fond: E.vert, c: "#ffffff" }), attend(280)]), ...ev.filter((e) => e.k === "reste" && p.siege(e.s).me).map((e) => dit({ x: p.W / 2, y: p.H * 0.4 }, `${qui(p, e.s)} ${plus(e.n)}`))];
  },
};
