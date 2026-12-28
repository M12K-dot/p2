/** Guichets, table et ruelle : la banque, les allumettes, le marché noir. */
import type { comptoir } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { PROJET, allumette, billet, caisse, lanterne } from "./objets";
import { dit, ici, nombre, pluie, qui, rates, reussites, type SceneEvent, type Scene, type Temps } from "./planche";

const SOMMES = [20, 40, 60] as const, TAUX = [10, 25, 40] as const;
type BanquePick = { taux: number; plafond: number } | { prepare: number } | { compte: number } | { banque: number | null; somme: number } | null;
export const banque: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.BanqueView, k = p.m.pick as BanquePick, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.bourse ?? 0), { eteint: () => false }), z = p.t(12, 16), sol = S - p.t(74, 124), projet = w.phase === "projet";
    p.fond("banque", (W, H) => L.banqueSalle(W, H, sol));
    // les guichets : un banquier, son ardoise
    const sans = projet && !w.banquier, guichets = w.offres.length ? w.offres : w.joueurs.flatMap((j, seat) => (j.banquier ? [{ seat, taux: 0, plafond: 0, ouverte: false }] : [])), l = guichets.slice(0, sans ? 4 : 5), nb = l.length + (sans ? 1 : 0), pas = p.W / Math.max(2, nb), haut = p.t(40, 54), gh = sol - haut, lw = Math.min(pas - 10, p.t(168, 250));
    l.forEach((o, i) => {
      const s = p.siege(o.seat), cx = pas * (i + 0.5) + (nb < 2 ? pas * 0.5 : 0), on = !!k && "banque" in k && k.banque === o.seat, moi = s.me, bh = gh * 0.5, prix = moi && k && "taux" in k && !projet ? { t: TAUX[k.taux]!, s: SOMMES[k.plafond]! } : projet && o.ouverte ? { t: o.taux, s: SOMMES[o.plafond]! } : null;
      p.box(`g${i}`, cx - lw / 2, haut, lw, gh, on ? E.vermillon : E.encre, { z: 100 }); p.box(`gi${i}`, cx - lw / 2 + 4, haut + 4, lw - 8, bh, E.lilas, { z: 101 }); p.buste(s, cx, haut + 4 + bh, bh * 0.98, { id: `bq${o.seat}`, z: 102 }); p.box(`gb${i}`, cx - lw / 2 - 3, haut + bh + 2, lw + 6, 7, E.or, { z: 105 }); p.box(`gt${i}`, cx - lw / 2 - 3, haut - 3, lw + 6, 6, E.or, { z: 105 });
      p.box(`ar${i}`, cx - lw / 2 + 4, haut + bh + 8, lw - 8, gh - bh - 12, on ? "#b3240f" : E.nuit, { z: 104 }); const ay = haut + bh + 8, ah = gh - bh - 12;
      if (prix) { p.grave(`at${i}`, `${prix.t}%`, cx, ay + ah * 0.34, Math.min(ah * 0.44, p.t(28, 44)), { c: E.or, filet: E.nuit, max: lw - 20 }); p.txt(`as${i}`, `${p.mots.jusqua} ${prix.s}`, cx, ay + ah * 0.78, z, { c: E.clair, max: lw - 14 }); } else p.txt(`at${i}`, projet ? p.mots.ferme : moi ? p.mots.tonguichet : "?", cx, ay + ah / 2, z, { c: E.mauve, max: lw - 14 });
      if (sans) p.touche(cx, haut + gh / 2, lw, gh, { banque: o.seat, somme: k && "somme" in k ? Math.min(k.somme, o.plafond) : o.plafond });
    });
    if (sans) { const cx = pas * (nb - 0.5) + (nb < 2 ? pas * 0.5 : 0), on = !!k && "banque" in k && k.banque === null; p.box("sans", cx - lw / 2, haut, lw, gh, on ? E.vermillon : E.clair, { z: 100 }); p.txt("sans-t", p.mots.seul, cx, haut + gh * 0.24, z, { c: on ? E.clair : E.encre, max: lw - 10 }); p.grave("sans-n", `+${w.seul}`, cx, haut + gh * 0.56, p.t(26, 44), { c: on ? E.clair : E.vert, filet: on ? E.vermillon : E.clair, max: lw - 16 }); p.touche(cx, haut + gh / 2, lw, gh, { banque: null, somme: k && "somme" in k ? k.somme : 0 }); }
    // au comptoir : trois sujets, ou mon projet
    const dossier = projet ? w.banquier : !w.banquier, y = sol + p.t(38, 64), cw = Math.min(p.W / 3 - 8, p.t(120, 210)), ch = p.t(56, 92);
    if (dossier) w.sujets.forEach((x, i) => { const on = !!k && (("prepare" in k && k.prepare === i) || ("compte" in k && k.compte === i)), cx = p.W / 2 + (i - 1) * (cw + 8); p.img(`d${i}`, `dossier:${on ? 1 : 0}:${p.petit ? 0 : 1}`, () => L.carton(cw, ch, on ? E.vermillon : E.saumon, E.encre, on ? E.clair : E.brique), cx, y, { h: ch, z: 150 }); p.txt(`dt${i}`, p.matiere(x.subject), cx, y - ch * 0.08, z * 1.08, { c: on ? E.clair : E.encre, max: cw - 12 }); p.touche(cx, y, cw, ch, projet ? { compte: i } : { prepare: i }); });
    else { p.img("projet", "projet", PROJET, p.W / 2 - p.t(74, 130), y, { h: ch, z: 150 }); const x = projet && k && "banque" in k ? w.offres.find((o) => o.seat === k.banque) : null, somme = k && "somme" in k ? SOMMES[k.somme] ?? 0 : 0, base = w.rendement + (w.prepare ? w.bonus : 0); p.txt("pj-t", projet ? (w.prepare ? p.mots.prepare : p.mots.projet) : p.mots.tonguichet, p.W / 2 - p.t(18, 40), y - ch * 0.28, z, { ox: 0, max: p.W / 2 }); p.grave("pj-n", projet ? (x ? `+${base}% −${x.taux}%` : `+${base}%`) : `+${w.guichet}`, p.W / 2 - p.t(18, 40), y + ch * 0.16, p.t(20, 32), { ox: 0, c: E.vert, max: p.W * 0.48 }); if (x && somme) p.txt("pj-s", `${somme}`, p.W / 2 - p.t(18, 40), y + ch * 0.5, z, { ox: 0, c: E.brique }); }
    p.jetons("bourse", w.bourse, 8, p.t(18, 26), p.t(19, 30), { ox: 0, c: E.or, filet: E.nuit }); p.txt("tour", `${p.mots.tour} ${w.tour}/${w.tours}`, p.W - 8, p.t(18, 26), z, { c: E.clair, ox: 1 });
  },
  raconte(p, ev) {
    const gui = (i: number | undefined) => (p.a(`bq${i}`) ? { x: p.ou(`bq${i}`).x, y: p.ou(`bq${i}`).y - 20 } : p.chez(i));
    return [...rates(p, ev), ...reussites(p, ev, ["affiche", "projet-pret", "comptes-justes"], (e, moi): Temps[] => (e.k === "affiche" ? [{ b: "son", n: "tampon" }, dit(gui(e.s), `${e.n} %`, { fond: E.encre, c: E.or, taille: p.t(15, 20), avec: !moi })] : [dit(p.chez(e.s), ici(p, e.s, e.k === "projet-pret" ? p.mots.prepare : p.mots.comptes), { fond: E.violet, taille: p.t(12, 15), avec: !moi })]), 5), { b: "attend", ms: 260 },
      ...reussites(p, ev, ["seul", "projet"], (e, moi): Temps[] => [{ b: "son", n: "pluie" }, ...(e.k === "projet" ? [pluie(gui(e.o), p.chez(e.s), 3, !moi)] : []), dit(p.chez(e.s), ici(p, e.s, `+${nombre(e.n ?? 0)}`), { taille: p.t(12, 17), avec: !moi })], 5), { b: "attend", ms: 260 },
      ...reussites(p, ev, ["interet"], (e, moi): Temps[] => [pluie(p.chez(e.o), gui(e.s), 2, true), dit(gui(e.s), qui(p, e.s, `+${nombre(e.n ?? 0)}`), { fond: E.encre, c: E.or, taille: p.t(12, 17), avec: !moi })], 3)];
  },
};

/** Les allumettes d'une rangée : les prises laissent leur ombre, à droite. */
export const allumettes: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.AllumettesView, k = p.m.pick as { rang: number; prend: number } | null, S = p.H - p.rangee((s) => nombre(w.joueurs[s.i]?.lanternes ?? 0), { h: p.t(54, 78) }), z = p.t(12, 16), sol = S * 0.5, face = w.face === null ? null : p.siege(w.face);
    p.fond("nuit", (W, H) => L.nuitDesAllumettes(W, H, sol));
    // les deux lanternes, une par joueur
    const lh = p.t(58, 96); w.lanternes.forEach((n, i) => { const x = i ? p.W - p.t(26, 46) : p.t(26, 46), y = p.t(38, 62); p.img(`l${i}`, `lanterne:${n > 0 ? 1 : 0}`, () => lanterne(n > 0), x, y, { h: lh, z: 120 }); p.grave(`ln${i}`, String(n), x + (i ? -1 : 1) * p.t(32, 54), y, p.t(24, 38), { c: E.or, filet: E.nuit }); p.txt(`lt${i}`, i ? (face ? face.short : p.mots.maison) : p.mots.toi, x + (i ? 1 : -1) * p.t(18, 30), y + lh * 0.66, z, { c: i ? E.lilas : E.or, ox: i ? 1 : 0, max: p.W * 0.3 }); });
    const table = (id: string, t: { rangs: number[]; mise: number[] } | null, gx: number, gy: number, gw: number, gh: number, jeu: boolean) => {
      if (!t) return; const rh = gh / t.rangs.length, plus = Math.max(...t.mise), pas = Math.min(gw / plus, rh * 0.36), h = Math.min(rh * 0.92, pas * 4.4);
      t.mise.forEach((m, r) => { const g = gx + gw / 2 - ((m - 1) * pas) / 2, y = gy + rh * (r + 0.5), reste = t.rangs[r]!; for (let i = 0; i < m; i++) { const pris = i >= reste, vise = jeu && !pris && k?.rang === r && i >= reste - k.prend; p.img(`${id}${r}-${i}`, `allumette:${pris ? 1 : 0}:${vise ? 1 : 0}`, () => allumette({ prise: pris, vise }), g + i * pas, vise ? y - h * 0.09 : y, { h, z: jeu ? 140 : 110, a: pris ? 0.7 : 1 }); } if (jeu) for (let n = Math.min(3, reste); n >= 1; n--) p.touche(g + (reste - n) * pas, y, pas, rh, { rang: r, prend: n }, true); });
    };
    p.txt("autre-t", p.mots.pendant, p.W / 2, p.t(14, 20), z * 0.92, { c: E.mauve }); table("a", w.autre, p.W * 0.28, p.t(22, 32), p.W * 0.44, sol - p.t(30, 46), false);
    p.mot("mienne-t", p.mots.atoi, p.W / 2, sol + p.t(8, 14), z, { fond: E.or, z: 210 }); table("m", w.mienne, p.W * 0.04, sol + p.t(20, 34), p.W * 0.92, S - sol - p.t(26, 44), p.m.can || !!w.mienne);
  },
  raconte(p, ev, apres) {
    const w = p.m.world as comptoir.AllumettesView, me = p.m.me, mien = (e: SceneEvent) => (e.s === undefined ? me !== null && w.face === null : e.s === me || (w.face !== null && e.s === w.face)), v = apres.world as comptoir.AllumettesView, l = ev.filter(mien);
    // chacun joue sur sa table : la mienne au premier plan, celle de l'autre au fond
    const retire = (e: SceneEvent): Temps[] => {
      const moi = e.s === me, t = moi ? w.mienne : w.autre, id = moi ? "m" : "a", n = e.n ?? 1; if (!t) return []; const rangs = (moi ? v.autre : v.mienne)?.rangs ?? [], neuve = l.some((x) => x.k === "lanterne" && x.s === e.s), r = neuve ? t.rangs.findIndex((x) => x > 0) : Math.max(0, t.rangs.findIndex((x, i) => x !== rangs[i])), reste = t.rangs[r] ?? n, ids = Array.from({ length: n }, (_, i) => `${id}${r}-${reste - 1 - i}`).filter((x) => p.a(x));
      return [{ b: "son", n: "bois" }, ...ids.map((x): Temps => ({ b: "bouge", id: x, vers: { y: p.ou(x).y - p.H * 0.14, a: 0, r: 30 }, ms: 380, avec: true })), dit({ x: p.W / 2, y: p.ou(ids[0] ?? "mienne-t").y }, qui(p, e.s ?? 0, `−${n}`).replace(p.siege(e.s ?? 0).short, e.s === undefined ? p.mots.maison : p.siege(e.s).short), { fond: moi ? E.vert : E.violet, taille: p.t(14, 19) }), { b: "attend", ms: 320 }];
    };
    const prises = l.filter((e) => e.k === "retire").sort((a, b) => Number(b.s === me) - Number(a.s === me)), maison = (e: SceneEvent): Temps[] => (e.s === undefined ? retire(e).map((t) => (t.b === "dit" ? { ...t, t: `${p.mots.maison} −${e.n}` } : t)) : retire(e));
    return [...rates(p, l), ...prises.flatMap(maison), ...l.filter((e) => e.k === "lanterne").flatMap((e): Temps[] => { const i = e.s === me ? 0 : 1, c = p.ou(`l${i}`); return [{ b: "son", n: "allume" }, { b: "change", id: `l${i}`, cle: "lanterne:1", svg: lanterne(true) }, { b: "rosace", ou: c, c: E.or, r: p.t(60, 100), avec: true }, dit({ x: c.x, y: c.y + 50 }, p.mots.lanterne, { fond: E.encre, c: E.or })]; })];
  },
};

const LETTRES = "ABCDEF";
type NoirPick = { verifie: number } | { donne: number; prend: number } | { achete: number } | null;
export const noir: Scene = {
  dessine(p) {
    const w = p.m.world as comptoir.NoirView, k = p.m.pick as NoirPick, S = p.H - p.rangee((s) => { const j = w.joueurs[s.i]; return `${j?.achats ?? 0}/${w.achatsMax}`; }, { h: p.t(54, 80) }), z = p.t(11, 15), sol = S * 0.42, pas = p.W / 6, h = Math.min(pas * 0.92, sol * 0.6), plein = w.achats.length >= w.achatsMax;
    p.fond("ruelle", (W, H) => L.ruelle(W, H, sol));
    [...LETTRES].forEach((x, i) => { const cx = pas * (i + 0.5), pris = w.achats.includes(i), on = !!k && "achete" in k && k.achete === i; p.img(`c${i}`, `caisse:${x}:${pris ? 1 : 0}:${on ? 1 : 0}`, () => caisse({ marque: x, c: on ? E.vermillon : pris ? E.or : undefined, ombre: on ? "#8f1a10" : pris ? E.cuivre : undefined }), cx, sol + p.t(8, 12), { h, oy: 1, z: 120 }); if (pris) p.mot(`cp${i}`, p.mots.achetee, cx, sol + p.t(8, 12) - h - z * 0.3, z * 0.9, { fond: E.vert, c: E.clair, max: pas }); if (w.valeurs) p.jetons(`cv${i}`, w.valeurs[i]!, cx, sol - h - z * (pris ? 1.9 : 0.4), p.t(14, 24), { c: E.or, filet: E.nuit }); if (!pris && !plein) p.touche(cx, sol - h / 2, pas, h + 20, { achete: i }); });
    // mes billets d'un côté, la table de l'autre
    const y0 = sol + p.t(22, 32), bh = S - y0 - 4, g = p.W * 0.44, mw = g - 12, mh = Math.min((bh - z * 1.4) / Math.max(1, w.billets.length), mw * 0.55), tw = p.W - g - 10;
    p.box("mes-f", 4, y0, g - 6, bh, E.encre, { z: 105 }); p.txt("mes-t", p.mots.mesbillets, 10, y0 + z * 0.8, z, { c: E.or, ox: 0, max: g - 16 }); p.box("tab-f", g + 2, y0, tw + 4, bh, "#6e3413", { z: 105 }); p.txt("tab-t", p.mots.table, g + 8, y0 + z * 0.8, z, { c: E.clair, ox: 0 });
    w.billets.forEach((x, i) => { const cy = y0 + z * 1.5 + mh * (i + 0.5), on = !!k && (("verifie" in k && k.verifie === i) || ("donne" in k && k.donne === i)), ih = mh * 0.84, iw = (ih * 116) / 64; if (on) p.box(`bo${i}`, 6, cy - mh * 0.48, g - 10, mh * 0.96, E.vermillon, { z: 106 }); p.img(`b${i}`, `billet:${x.a}${x.b}:1:${x.su}`, () => billet(LETTRES[x.a]!, LETTRES[x.b]!, { sens: true, su: x.su }), 8 + iw / 2, cy, { h: ih, z: 130 }); const tx = 12 + iw; p.txt(`bm${i}`, p.matiere(x.subject), tx, cy - z * 0.7, z, { c: E.clair, ox: 0, max: g - tx - 6 }); p.txt(`bs${i}`, x.su === null ? "?" : x.su ? p.mots.vrai : p.mots.faux, tx, cy + z * 0.7, z, { c: x.su === null ? E.lilas : x.su ? E.menthe : E.saumon, ox: 0, max: g - tx - 6 }); if (x.su === null) p.touche(g / 2, cy, g - 8, mh, { verifie: i }); });
    const cols = p.t(3, 3), l = w.table.slice(-6), rg = Math.max(1, Math.ceil(l.length / cols)), cw = tw / cols, rh = (bh - z * 1.4) / rg, dec = w.table.length - l.length, donne = k && "donne" in k ? k.donne : Math.max(0, w.billets.findIndex((x) => x.su !== null));
    l.forEach((x, i) => { const cx = g + 4 + cw * ((i % cols) + 0.5), cy = y0 + z * 1.4 + rh * (Math.floor(i / cols) + 0.5), on = !!k && "prend" in k && k.prend === i + dec, ih = Math.min((cw * 0.92 * 64) / 116, rh * 0.62); if (on) p.box(`to${i}`, cx - cw / 2 + 1, cy - rh * 0.48, cw - 2, rh * 0.96, E.vermillon, { z: 106 }); p.img(`t-${i}`, `billet:${x.x}${x.y}:0`, () => billet(LETTRES[x.x]!, LETTRES[x.y]!, { sens: false }), cx, cy - z * 0.45, { h: ih, z: 130 }); p.txt(`tn${i}`, p.matiere(x.subject), cx, cy + ih / 2 + z * 0.12, z * 0.9, { c: E.clair, max: cw - 4 }); if (w.billets.length) p.touche(cx, cy, cw, rh, { donne, prend: i + dec }); });
  },
  raconte(p, ev, apres) {
    const v = apres.world as comptoir.NoirView;
    return [...rates(p, ev), ...ev.filter((e) => e.k === "billet-vrai" || e.k === "billet-faux").flatMap((e): Temps[] => { const w = p.m.world as comptoir.NoirView, i = w.billets.findIndex((x) => x.a === e.t && x.b === e.o && x.su === null), bon = e.k === "billet-vrai"; if (i < 0) return []; return [{ b: "son", n: bon ? "tampon" : "papier" }, { b: "change", id: `b${i}`, cle: `billet:${e.t}${e.o}:1:${bon}`, svg: billet(LETTRES[e.t ?? 0]!, LETTRES[e.o ?? 0]!, { sens: true, su: bon }) }, dit(p.ou(`b${i}`), bon ? p.mots.vrai : p.mots.faux, { fond: bon ? E.vert : E.vermillon, taille: p.t(18, 24) }), { b: "attend", ms: 260 }]; }),
      ...ev.filter((e) => e.k === "echange").flatMap((e): Temps[] => [{ b: "son", n: "papier" }, { b: "vole", de: p.ou("tab-t"), a: p.ou("b0"), cle: `billet:${e.t}${e.n}:1:null`, svg: billet(LETTRES[e.t ?? 0]!, LETTRES[e.n ?? 0]!, { sens: true, su: null }), h: p.t(34, 56), ms: 520 }]),
      ...reussites(p, ev, ["achete", "verifie", "troque"], (e, moi): Temps[] => { if (e.k === "achete") return [{ b: "son", n: "jeton" }, ...(moi ? [{ b: "rosace", ou: p.ou(`c${e.t}`), c: E.or, avec: true } as Temps] : []), dit(moi ? p.ou(`c${e.t}`) : p.chez(e.s), ici(p, e.s, moi ? p.mots.achetee : `: ${p.mots.achetee.toLowerCase()}`), { taille: p.t(12, 16), avec: !moi })]; return moi ? [] : [dit(p.chez(e.s), "✓", { fond: E.violet, taille: p.t(12, 15), avec: true })]; }, 5), { b: "attend", ms: 200 }, ...(v.valeurs ? [{ b: "son", n: "cloche" } as Temps, { b: "voile", t: p.mots.aube } as Temps] : [])];
  },
};
