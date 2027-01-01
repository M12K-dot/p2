/** Regarder et toucher : la carte manquante, la mémoire éclair, le signal, le duel. */
import type { cartes } from "@p2/pedagogy/client";
import { mis } from "./mots";
import { lanterne, oeil, oiseau, sablier } from "./objets";
import { Grille, P } from "./perles";
import { dispose, estDuel, plateau } from "./table";
import { dit, perle, poignee, qui, rates, reussites, type DefiScene, type Scene, type SceneModel, type Temps, type Trame } from "./trame";

const B = (W: number) => 6 * (W < 560 ? 4 : 6), RANG = (W: number) => (W < 560 ? 58 : 84);
/** Un petit plateau de bois, avec ses cartes retournées. */
const planchette = (n: number, on: boolean) => { const c = n > 6 ? 3 : n > 4 ? 3 : 2, l = Math.ceil(n / c), g = new Grille(c * 5 + 3, l * 6 + 3).bloc(0, 0, c * 5 + 3, l * 6 + 3, on ? "j" : "o").cadre(0, 0, c * 5 + 3, l * 6 + 3, on ? "r" : "1"); for (let i = 0; i < n; i++) g.bloc(2 + (i % c) * 5, 2 + Math.floor(i / c) * 6, 4, 5, "b").cadre(2 + (i % c) * 5, 2 + Math.floor(i / c) * 6, 4, 5, "w"); return g; };

export const manquante: Scene = {
  haut: "chevron", bas: "chevron", dos: 0,
  dessine(p) {
    const w = p.m.world as cartes.ManquanteView, k = (p.m.pick as { taille: number } | null)?.taille; p.fond("chevron", "chevron", { seme: "#1746d1" });
    const S = p.rangee((s) => String(w.score[s.i] ?? 0)), z = p.t(13, 17), pas = p.W / 3, fin = S - z * 3.7, dispo = fin - p.haut - p.t(40, 84);
    p.obj("tala", "tala:calme", () => oiseau("calme"), p.W / 2, p.haut + p.t(24, 46), p.t(40, 76), { z: 130 });
    w.plateaux.forEach((x, i) => { const on = k === i, cx = pas * (i + 0.5), h = Math.min(dispo, pas * 0.95) * [0.66, 0.84, 1][i]!; p.obj(`p${i}`, `planchette:${x.cartes}:${on ? 1 : 0}`, () => planchette(x.cartes, on), cx, fin, h, { oy: 1, z: 110 }); p.mot(`n${i}`, mis(p.mots.cartes, x.cartes), cx, fin + z * 1.1, z, { fond: on ? P.corail : P.noir, max: pas - 6 }); p.txt(`v${i}`, mis(p.mots.points, x.points), cx, fin + z * 2.75, z, { max: pas - 6 }); p.touche(cx, (p.haut + S) / 2, pas, S - p.haut, { taille: i }); });
  },
  raconte: (p, ev) => [...rates(p, ev), ...reussites(p, ev, ["nommee"], (e, moi): Temps[] => { const de = p.ou(`p${e.t}`), la = p.chez(e.s); return [{ b: "son", n: "vole" }, { b: "vole", de: { x: p.W * 0.96, y: p.haut }, a: { x: de.x, y: de.y - p.t(50, 110) }, cle: "obj:tala:vole:e", svg: oiseau("vole", false).svg(6), h: p.t(34, 60), ms: moi ? 480 : 300 }, { b: "eclat", ou: { x: de.x, y: de.y - p.t(50, 110) }, c: [P.corail, P.jaune, P.cobalt], avec: true }, poignee(de, la, P.jaune, moi ? 6 : 3), dit(la, qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(15, 20) })]; }, 3)],
};

const mienDe = (w: cartes.EclairView) => w.mien.map((x) => x ?? "");
export const eclair: Scene = {
  haut: "dent", bas: "dent", dos: 1,
  hauteur: (m, W) => 2 * B(W) + RANG(W) + plateau(mienDe(m.world as cartes.EclairView), W, 0).h + (W < 560 ? 96 : 140),
  dessine(p) {
    const w = p.m.world as cartes.EclairView, k = (p.m.pick as { regard: number } | null)?.regard; p.fond("dent", "dent"); const S = p.rangee((s) => `${w.ouvertes[s.i] ?? 0}/${w.cartes}`), l = mienDe(w), bas = p.t(84, 124), h0 = S - bas - p.haut - p.t(12, 20), r0 = plateau(l, p.W, 0), nl = Math.ceil(l.length / (r0.cases.filter((c) => c.y === r0.cases[0]!.y).length || 1)), r = plateau(l, p.W, p.haut + p.t(8, 14), Math.min(r0.case * 1.35, (h0 - (nl - 1) * 10) / nl));
    r.cases.forEach((c, i) => p.carte(`c${i}`, c.x, c.y, c.w, c.h, l[i] ? { lignes: c.lignes, taille: c.taille, etat: "juste" } : { dos: 1 }));
    const z = p.t(12.5, 16), y = S - bas / 2 - p.t(6, 8), pas = (p.W - p.t(54, 110)) / 3; p.obj("sablier", `sablier:${Math.round(Math.min(1, w.sable / 46) * 6)}`, () => sablier(w.sable / 46), p.t(30, 62), y - 6, p.t(46, 74), { z: 130 }); p.txt("sable", `${w.sable} s`, p.t(30, 62), S - z * 0.9, z, { max: p.t(52, 100) });
    w.regards.forEach((s, i) => { const cx = p.t(54, 110) + pas * (i + 0.5), on = k === i; if (on) p.box(`on${i}`, cx - pas / 2 + 4, y - bas * 0.42, pas - 8, bas * 0.88, P.jaune, { z: 105 }); p.obj(`o${i}`, `oeil:${i}`, () => oeil(i as 0 | 1 | 2), cx, y - p.t(12, 16), p.t([22, 24, 30][i]!, [34, 38, 48][i]!), { z: 130 }); p.txt(`ot${i}`, `${[p.mots.bref, p.mots.moyen, p.mots.long][i]}, ${s} s`, cx, y + p.t(18, 28), z, { max: pas - 8 }); p.touche(cx, y, pas, bas, { regard: i }, true); });
  },
  raconte(p, ev, apres) {
    const w = p.m.world as cartes.EclairView, n = apres.world as cartes.EclairView;
    return [...rates(p, ev), ...reussites(p, ev, ["ouvre"], (e, moi): Temps[] => {
      if (!moi) return [dit(p.chez(e.s), qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(12, 15) })];
      return [...n.mien.flatMap((t, i): Temps[] => (t && !w.mien[i] ? [{ b: "son", n: "retourne" }, { b: "bouge", id: `c${i}`, vers: { s: 1.08 }, ms: 110 }, { b: "eclat", ou: p.ou(`c${i}`), c: [P.turquoise, P.jaune], avec: true }, { b: "bouge", id: `c${i}`, vers: { s: 1 }, ms: 110 }] : [])), dit(p.chez(e.s), `+${e.n ?? 0}`, { taille: p.t(16, 22) })];
    }), ...(ev.some((e) => e.k === "plateau-ouvert" && p.siege(e.s).me) ? [{ b: "son", n: "victoire" } as Temps, { b: "bandeau", t: p.mots.fini } as Temps] : [])];
  },
};

export const signal: Scene = {
  haut: "serpent", bas: "serpent", dos: 2,
  dessine(p) {
    const w = p.m.world as cartes.SignalView, k = (p.m.pick as { lampe: number } | null)?.lampe, moi = p.m.me === null ? 0 : w.lampes[p.m.me] ?? 0; p.fond("serpent", "serpent", { seme: "#16b3b0" });
    const S = p.rangee((s) => `${w.lampes[s.i] ?? 0}/${w.but}`, { eteint: (s) => (w.lampes[s.i] ?? 0) >= w.but && false }), z = p.t(14, 19), pas = p.W / 2, par = Math.min(w.but, Math.floor((p.W - 20) / p.t(21, 32))), rg = Math.ceil(w.but / par), gh = p.t(24, 38);
    for (let i = 0; i < w.but; i++) { const l = Math.floor(i / par), n = Math.min(par, w.but - l * par), cx = p.W / 2 + ((i % par) - (n - 1) / 2) * p.t(21, 32); p.obj(`l${i}`, `lanterne:${i < moi ? 1 : 0}`, () => lanterne(i < moi), cx, p.haut + 4 + l * (gh + 2), gh, { oy: 0, z: 120 }); }
    const y0 = p.haut + 8 + rg * (gh + 2), H = S - y0;
    w.signaux.forEach((x, i) => { const cx = pas * (i + 0.5), on = k === i, h = Math.min(H * 0.5, p.t(84, 170)); p.box(`mat${i}`, cx - p.t(3, 4), y0 + h * 0.8, p.t(6, 8), H - h * 0.8 - z * 1.8, P.noir, { z: 100 }); p.obj(`s${i}`, `lanterne:${on ? 1 : 0}`, () => lanterne(on), cx, y0 + h * 0.5, h, { z: 130 }); p.mot(`c${i}`, x.condition, cx, y0 + h + (H - h) * 0.4, z, { fond: on ? P.corail : P.noir, max: pas - 10, lignes: 3 }); p.txt(`m${i}`, `${p.matiere(x.subject)}, ${mis(p.mots.cartes, x.cartes)}`, cx, S - z * 0.85, z * 0.88, { max: pas - 8, min: 10 }); p.touche(cx, (y0 + S) / 2, pas, H, { lampe: i }); });
  },
  raconte: (p, ev) => [...rates(p, ev), ...reussites(p, ev, ["allume"], (e, moi): Temps[] => { const n = e.t ?? 0, l = Array.from({ length: e.n ?? 0 }, (_, i) => `l${n - (e.n ?? 0) + i}`).filter((id) => p.a(id)); return moi ? [...l.flatMap((id): Temps[] => [{ b: "son", n: "lampe" }, { b: "change", id, cle: "obj:lanterne:1", svg: lanterne(true).svg(6) }, { b: "onde", ou: p.ou(id), c: P.jaune, r: p.t(26, 46), avec: true }, { b: "attend", ms: 170 }]), dit(p.chez(e.s), `+${e.n ?? 0}`, { taille: p.t(16, 21) })] : [dit(p.chez(e.s), qui(p, e.s, `+${e.n ?? 0}`), { taille: p.t(12, 15) })]; }), ...(ev.some((e) => e.k === "phare" && p.siege(e.s).me) ? [{ b: "son", n: "victoire" } as Temps, { b: "bandeau", t: p.mots.toutes } as Temps] : [])],
};

const faux = (w: cartes.DuelView): DefiScene => ({ vue: { forme: "toucher", n: 1, revu: false, phase: "jeu", ask: null, table: w.table, lectures: [{ lu: "", ctx: null }], revoir: false }, rep: { v: [], tenu: null }, fin: null });
const tableDuel = (m: SceneModel, W: number, duel = true) => dispose(faux(m.world as cartes.DuelView), W, { duel: duel && estDuel(m.mode), mots: { reste: "", choix: "" } });
const TETE = (W: number) => (W < 560 ? 58 : 96);
export const duel: Scene = {
  haut: "araignee", bas: "araignee", dos: 1,
  hauteur: (m, W) => tableDuel(m, W).H + 2 * TETE(W),
  dessine(p) {
    const w = p.m.world as cartes.DuelView, k = (p.m.pick as { garde: number } | null)?.garde, r = tableDuel(p.m, p.W), h = TETE(p.W), dy = h + Math.max(0, (p.H - r.H - 2 * h) / 2), lui = w.face === null ? p.m.seats[1] : p.m.seats[w.face], moi = p.moi ?? p.m.seats[0]!; p.fond("araignee", "araignee");
    const coin = (s: Trame["m"]["seats"][number] | undefined, y: number, id: string) => { if (!s) return; const t = h * 0.86, n = w.pris[s.i] ?? 0; p.box(`${id}-f`, 0, y, p.W, h, P.noir, { z: 200 }); p.tete(s, t / 2 + 8, y + h / 2, t, { z: 290 }); p.txt(`rang-q${s.i}`, p.nom(s), t + 18, y + h * 0.5, p.t(15, 22), { c: s.me ? P.jaune : P.ivoire, ox: 0, max: p.W * 0.34, z: 291 }); for (let i = 0; i < w.but; i++) { const q = p.t(20, 32); p.obj(`${id}-p${i}`, `mini:${i < n ? 1 : 0}`, () => jeton(i < n), p.W - 12 - (w.but - 1 - i) * (q + 4) - q / 2, y + h / 2, q * 1.3, { z: 291 }); } };
    coin(lui, p.haut, "lui"); coin(moi, p.H - p.bas - h, "moi");
    for (let b = 0; b < 3; b++) { const a = r.cartes[b * 3], z = r.cartes[Math.min(r.cartes.length - 1, b * 3 + 2)]; if (!a || !z) continue; const on = k === b, x0 = a.x - p.t(20, 10), bw = p.t(a.w + 26, z.x + z.w - a.x + 20), y0 = a.y + dy - 4, bh = z.y + z.h - a.y + 8; p.box(`bande${b}`, x0, y0, bw, bh, on ? P.jaune : [P.cobalt, P.turquoise, P.corail][b]!, { a: on ? 0.95 : 0.3, z: 95 }); p.touche(x0 + bw / 2, y0 + bh / 2, bw, bh, { garde: b }, true); }
    r.cartes.forEach((c, i) => p.carte(`c${i}`, c.x, c.y + dy, c.w, c.h, { lignes: c.lignes, taille: c.taille }));
  },
  raconte(p, ev) {
    const a = ev.find((e) => e.k === "prise"), out = rates(p, ev); if (!a || a.t === undefined) return out; const vainqueurs = ev.filter((e) => e.k === "prise"), la = p.ou(`c${a.t}`), cle = p.pieces.find((x) => x.k === "img" && x.id === `c${a.t}`);
    for (const e of vainqueurs) out.push(...p.mine(e.s, "rire"), { b: "son", n: "coup" }, { b: "secoue", n: 5 }, { b: "eclat", ou: la, c: [P.jaune, P.corail, P.ivoire], n: 16, avec: true }, ...(cle?.k === "img" ? [{ b: "vole", de: la, a: p.chez(e.s), cle: cle.key, svg: p.art.get(cle.key)!, h: p.t(34, 60), tour: 1.5, ms: 420 } as Temps] : []), dit(p.chez(e.s), p.siege(e.s).me ? p.mots.prise : `${p.siege(e.s).short} +1`, { taille: p.t(17, 24) }));
    for (const e of ev.filter((x) => x.k === "trop-tard")) out.push(dit(p.chez(e.s), p.mots.tard, { fond: P.ocre, taille: p.t(14, 18) })); return out;
  },
};
const jeton = (on: boolean) => new Grille(7, 9).bloc(0, 0, 7, 9, on ? "j" : "g").cadre(0, 0, 7, 9, on ? "r" : "k").losange(3, 4, 1, on ? "r" : "k");
export { perle };
