/** Le Passe aveugle, Le Coach, La Rotation. */
import { six } from "@p2/pedagogy/client";
import { E } from "./encre";
import * as L from "./lieux";
import { action, anglePlace, feuille, mur, roue, signe } from "./objets";
import { attend, ballon, dit, plus, qui, rates, reussites, son, teinte, type Lieu, type Scene, type Temps } from "./planche";

export const aveugle: Scene = {
  dessine(p) {
    const w = p.m.world as six.AveugleView, k = p.m.pick as { signes?: six.Signe[]; frappe?: number } | null, { W, H } = p, z = p.t(11, 15), moi = p.moi ?? p.m.seats[0]!, autre = w.autre === null ? null : p.siege(w.autre), pts = (i: number) => w.paires[Math.floor(i / 2)]?.points ?? 0, lire = w.phase === "signes";
    const S = H - p.ruban((s) => `${pts(s.i)}/${w.paires[Math.floor(s.i / 2)]?.but ?? w.but}`, { qui: w.paires.map((x) => p.siege(x.sieges.includes(moi.i) ? moi.i : x.sieges[0])) }), jh = Math.min(S * 0.6, W * 0.34), m = W * 0.5; p.fond("deux-cotes", (a, b) => L.deuxCotes(a, b, m));
    if (lire) {
      const sg = k?.signes ?? [], n = w.permis.length, cols = Math.min(n, p.t(7, 10)) || 1, rangs = Math.ceil(n / cols), c = Math.min((W - 8) / cols, p.t(52, 78)), ph = c * 1.16, y0 = S - rangs * ph; p.img("feuille", "feuille", feuille(false), W * 0.09 + 10, S * 0.2, { h: S * 0.34, z: 120, r: -5 }); p.joueur(moi, W * 0.34, y0 - 2, Math.min(jh, y0 * 0.84), { pose: "montre", camp: 0 }); if (autre) p.joueur(autre, W * 0.84, y0 - 2, Math.min(jh, y0 * 0.84), { pose: "attend", dos: true, camp: 0 });
      p.mot("g", p.mots.lis, W * 0.02, z * 1.1, z, { ox: 0, fond: E.encre, c: E.jaune }); p.mot("d", p.mots.dos, W - 6, z * 1.1, z, { ox: 1, fond: E.encre, c: E.jaune }); sg.forEach((x, i) => p.img(`v${i}`, `signe:${x}`, () => signe(x), W * 0.6 + i * p.t(46, 90), y0 * 0.42, { h: p.t(64, 120), z: 340, r: i ? 6 : -4 }));
      w.permis.forEach((x, i) => { const on = sg.includes(x), cx = W / 2 + ((i % cols) - (Math.min(cols, n - Math.floor(i / cols) * cols) - 1) / 2) * c, cy = y0 + ph * (Math.floor(i / cols) + 0.5), max = p.m.pick && sg.length >= 2 ? sg.slice(1) : sg; p.box(`b${i}`, cx - c / 2 + 2, cy - ph / 2 + 2, c - 4, ph - 4, on ? E.jaune : E.encre, { z: 350 }); p.img(`s${i}`, `signe:${x}`, () => signe(x), cx, cy, { h: ph * 0.86, z: 351 }); p.touche(cx, cy, c, ph, { signes: on ? sg.filter((y) => y !== x) : [...max, x] }, true); });
      return;
    }
    p.joueur(moi, W * 0.2, S * 0.99, jh, { pose: k?.frappe === undefined ? "pret" : "frappe", camp: 0 }); p.img("feuille", "feuille:cachee", feuille(true), W * 0.1, S * 0.16, { h: S * 0.24, z: 120, r: -5 }); if (autre) { p.tete(autre, W * 0.06, S * 0.42, p.t(30, 52), { id: "guide", z: 330 }); }
    const sg = w.recus, x0 = W * 0.27; if (sg?.length) sg.forEach((x, i) => p.img(`v${i}`, `signe:${x}`, () => signe(x), x0 + i * p.t(56, 104), S * 0.22, { h: p.t(70, 128), z: 340, r: i ? 5 : -5 })); else p.mot("muet", p.mots.muet, W * 0.26, S * 0.34, z, { fond: E.gris, max: W * 0.44 });
    const r = w.devant?.reponses ?? [], rx = W * 0.77, rw = W * 0.42, rh = (S - 8) / Math.max(1, r.length); r.forEach((t, i) => { const y = 4 + rh * (i + 0.5), on = k?.frappe === i; p.box(`r${i}-o`, rx - rw / 2 + 4, y - rh / 2 + 7, rw, rh - 9, E.encre, { z: 200 }); p.box(`r${i}`, rx - rw / 2, y - rh / 2 + 3, rw, rh - 9, on ? E.jaune : "#ffffff", { z: 201 }); p.box(`r${i}-b`, rx - rw / 2, y - rh / 2 + 3, 7, rh - 9, E.magenta, { z: 202 }); p.txt(`r${i}-t`, t, rx + 3, y - 1, p.t(13, 19), { max: rw - 20, z: 203 }); p.touche(rx, y, rw, rh, { frappe: i }, true); });
  },
  raconte(p, ev, apres) {
    const w = p.m.world as six.AveugleView, k = p.m.pick as { signes?: string[]; frappe?: number } | null, mien = w.mienne, moi = p.moi?.i;
    if (w.phase === "signes") return [...rates(p, ev), ...reussites(p, ev, ["signe"], (e, m): Temps[] => (m ? [son("carte"), { b: "bouge", id: "v0", vers: { s: 1.25, y: p.ou("v0").y - 8 }, ms: 200 }, ...(p.a("v1") ? [{ b: "bouge", id: "v1", vers: { s: 1.25 }, ms: 160 } as Temps] : []), dit({ x: p.W * 0.84, y: p.H * 0.2 }, p.mots.montre), attend(380)] : e.o === moi ? [son("carte"), dit({ x: p.W * 0.84, y: p.H * 0.32 }, p.mots.signes, { fond: E.encre, c: "#ffffff" }), attend(240)] : []), 6)];
    const h = (apres.world as six.AveugleView).hier.find((x) => x.par === moi), out: Temps[] = []; void k;
    if (h && h.donne !== null && p.a(`r${h.donne}-t`)) { const c = { x: p.W * 0.76, y: p.ou(`r${h.donne}-t`).y }, ok = h.donne === h.bon, e = ev.find((x) => x.k === "touche" && x.s === moi); out.push(son("frappe"), ballon({ x: p.W * 0.28, y: p.H * 0.34 }, c, { ms: 320, haut: 30 }), ...(ok ? [son("ace") as Temps, { b: "eclate", ou: c, c: E.vert, r: 80, avec: true } as Temps, dit(c, `${p.mots.touche} ${plus(e?.n)}`, { fond: E.vert, c: "#ffffff", taille: p.t(17, 24) })] : [son("rate") as Temps, dit(c, p.mots.acote, { fond: E.rouge, c: "#ffffff", taille: p.t(17, 24) }), attend(300), { b: "bouge", id: `r${h.bon}`, vers: { w: p.W * 0.44 }, ms: 160 } as Temps, dit({ x: c.x, y: p.ou(`r${h.bon}-t`).y }, p.mots.etaitca, { fond: E.vert, c: "#ffffff" })]), attend(420)); }
    return [...out, ...ev.filter((e) => ["touche", "a-cote"].includes(e.k) && e.s !== moi).slice(0, 5).map((e): Temps => dit(p.a(`t${e.s}`) || Math.floor((e.s ?? 0) / 2) !== mien ? p.chez(e.s) : { x: p.W * 0.1, y: p.H * 0.4 }, e.k === "touche" ? `${qui(p, e.s)} ${plus(e.n)}` : `${qui(p, e.s)}${p.mots.deux}${p.mots.acote}`, { ...teinte(p, e.s), taille: p.t(11, 15), avec: true })), attend(300)];
  },
};

const COULOIR = ["gauche", "milieu", "droite"] as const, OUVERTURE = ["ouvert", "entrouvert", "ferme"] as const;
export const coach: Scene = {
  dessine(p) {
    const w = p.m.world as six.CoachView, k = p.m.pick as { couloir?: number; confiance?: number } | null, { W, H } = p, z = p.t(11, 15), guide = w.role === "coach", mes = p.siens(p.nous), S = H - p.ruban((s) => (w.coachs.includes(s.i) ? p.mots.coach : String(w.joueurs[s.i]?.bien ?? 0)), { vise: guide ? k?.confiance ?? null : null, choix: guide ? (s) => (s.team === p.nous && !s.me ? { couloir: k?.couloir ?? 0, confiance: s.i } : undefined) : undefined });
    const cx = W * p.t(0.02, 0.03), x = W * 0.24, tw = W - x - p.t(12, 24), y = p.t(14, 20), th = S - y * 2 + 2; p.fond("tableau", (a, b) => L.tableau(a, b, x, tw, y, th)); const coachMoi = p.siege(w.coachs[p.nous]!); p.joueur(coachMoi, cx + W * 0.1, S * 0.99, Math.min(S * 0.6, W * 0.32), { pose: "montre", camp: 0 }); p.mot("coach", `${p.mots.coach}${p.mots.deux}${p.nom(coachMoi)}`, 6, z * 1.1, z, { ox: 0, fond: E.encre, c: E.jaune, max: x + 6, z: 340 });
    const lw = tw / 3; w.couloirs.forEach((s, i) => {
      const mx = x + lw * (i + 0.5), on = k?.couloir === i; if (on) p.box(`on${i}`, x + lw * i + 3, y + 3, lw - 6, th - 6, E.jaune, { z: 105 }); const c = on ? E.encre : "#ffffff"; p.txt(`c-t${i}`, p.sujet(s), mx, y + z * 1.2, z * 1.08, { c, max: lw - 12, z: 120 }); p.txt(`c-m${i}`, p.matiere(s.subject), mx, y + z * 2.6, z * 0.92, { c: on ? E.prune : E.ciel, max: lw - 12, z: 120 });
      const hier = w.hier?.mur[(1 - p.nous) as 0 | 1]?.[i], my = y + th * 0.5; if (guide) { const nt = w.notes.flatMap((n) => (n.a === i ? [n.k === "pas" ? p.mots.pasouvert : p.mots.plusque.replace("{b}", p.mots[COULOIR[n.b]!])] : [])); nt.forEach((t, q) => p.mot(`n${i}-${q}`, t, mx, my + (q - (nt.length - 1) / 2) * z * 2.2, z * 1.02, { fond: t === p.mots.pasouvert ? E.rouge : E.vert, max: lw - 8, z: 130 })); if (!nt.length) p.gros(`q${i}`, "?", mx, my, p.t(34, 60), { c: on ? E.encre : E.ciel, sous: null, z: 130 }); }
      else if (hier !== undefined) { p.img(`h${i}`, `mur:${hier}`, () => mur(hier), mx, my - z * 0.4, { w: lw * 0.84, z: 130, a: 0.9 }); p.txt(`h-t${i}`, `${p.mots.avant}${p.mots.deux}${p.mots[OUVERTURE[hier]!]}`, mx, my + lw * 0.3, z * 0.9, { c, max: lw - 10, z: 131 }); } else p.gros(`q${i}`, "?", mx, my, p.t(34, 60), { c: on ? E.encre : E.ciel, sous: null, z: 130 });
      const conseil = p.m.picks.find((q) => q.seat === w.coachs[p.nous])?.choice as { couloir?: number } | undefined; if (conseil?.couloir === i) p.mot(`k${i}`, p.mots.conseil, mx, y + th - z * 3.4, z, { fond: E.magenta, max: lw - 8, z: 135 });
      p.txt(`v${i}`, `${w.vaut[2]} … ${w.vaut[0]}`, mx, y + th - z * 1.3, z, { c, max: lw - 10, z: 121 }); p.touche(mx, y + th / 2, lw, th, guide ? { couloir: i, confiance: k?.confiance ?? mes.find((q) => !q.me)?.i ?? 0 } : { couloir: i }, true);
    });
  },
  raconte(p, ev) {
    const but = (t: number | undefined): Lieu => ({ x: p.ou(`c-t${t ?? 0}`).x, y: p.H * 0.44 }), w = p.m.world as six.CoachView, c = ev.find((e) => ["bon-conseil", "conseil"].includes(e.k) && e.s === w.coachs[p.nous]);
    return [...(c ? [son("sifflet") as Temps, dit(but(c.t), p.mots.conseil, { fond: E.magenta, c: "#ffffff" }), attend(260)] : []), ...rates(p, ev), ...reussites(p, ev, ["confiance", "ouvert", "entrouvert", "ferme", "mur"], (e): Temps[] => {
      const t = teinte(p, e.s), b = but(e.t); return [son("frappe"), ballon(p.chez(e.s), b, { ms: 340, haut: 30, file: e.k === "confiance" ? E.rouge : E.jaune }), ...(e.k === "mur" ? [son("contre") as Temps, dit(b, p.mots.mur, { fond: E.gris, c: "#ffffff" })] : [son(e.k === "confiance" ? "foule" : "rebond") as Temps, { b: "eclate", ou: b, c: t.fond, r: e.k === "confiance" ? 100 : 56, avec: true } as Temps, dit(b, `${p.mots[e.k as "ouvert"]} ${plus(e.n)}`, { ...t, taille: p.t(15, 21) })]), attend(190)];
    }, 5), ...ev.filter((e) => e.k === "bon-conseil" && p.siege(e.s).me).map((e) => dit(but(e.t), p.mots.bonconseil, { fond: E.vert, c: "#ffffff" })), attend(160)];
  },
};

const GESTES = ["frappe", "bloc", "relance", "appui"] as const, MOT = { frappe: "g4", bloc: "bloc", relance: "relance", appui: "appui" } as const;
export const ronde: Scene = {
  dessine(p) {
    const w = p.m.world as six.RondeView, k = p.m.pick as { geste: string } | null, { W, H } = p, z = p.t(11, 15), l = w.mienne === null ? [] : w.filet ? (["frappe", "bloc"] as const) : (["relance", "appui"] as const), b = p.boutons(l.length ? l.map((g, i) => ({ titre: `${p.mots[MOT[g]]} ${g === "bloc" ? "−" : "+"}${w.force[g]}`, sous: w.places[w.mienne!] ? p.sujet(w.places[w.mienne!]!) : undefined, choix: { geste: g }, on: k?.geste === g, c: i ? E.prune : E.mer })) : [{ titre: w.filet ? p.mots.filet : p.mots.arriere }]), S = H - b;
    const r = Math.min(S * 0.45, W * 0.3), cx = Math.max(r * 1.24, W * 0.34), cy = S * 0.53, r2 = Math.min(r * 0.52, W * 0.15), cx2 = W - r2 * 1.35, cy2 = S * 0.3; p.fond("cercle", (a, c) => L.cercle(a, c, cx, cy, r));
    p.img("roue", `roue:${w.mienne}`, () => roue(w.mienne, E.cyan, E.mer), cx, cy, { h: r * 2, z: 110 }); p.img("roue2", "roue:eux", () => roue(null, E.magenta, E.prune), cx2, cy2, { h: r2 * 2, z: 110 }); p.txt("enjeu-t", p.mots.enjeu, cx, cy - r * 0.16, z * 0.95, { c: "#ffffff", max: r * 0.66, z: 125 }); p.gros("enjeu", String(w.enjeu), cx, cy + r * 0.1, r * 0.3, { c: E.jaune, sous: null, z: 126 });
    for (let q = 0; q < 6; q++) { const a = anglePlace(q), x = cx + Math.cos(a) * r * 0.72, y = cy + Math.sin(a) * r * 0.72; // les places de côté s'écartent du moyeu, sinon leur étiquette s'y colle
      const cote = Math.abs(Math.cos(a)) > 0.3 ? Math.sign(Math.cos(a)) : 0; if (w.places[q]) p.mot(`l${q}`, p.sujet(w.places[q]!), x + cote * r * 0.11, y + r * 0.2, z * 0.9, { fond: w.mienne === q ? E.jaune : E.encre, c: w.mienne === q ? E.encre : "#ffffff", max: r * (cote ? 0.68 : 0.78), z: 340 });
      const ici = p.siens(p.nous).filter((s) => w.place[s.i] === q).sort((a, b) => Number(b.me) - Number(a.me)); if (ici[0]) p.tete(ici[0], x, y - r * 0.06, r * 0.42, { z: 320 }); for (const s of ici.slice(1)) p.situe(s.i, { x, y }); }
    for (const s of p.m.seats.filter((q) => q.team !== p.nous)) { const a = anglePlace(w.place[s.i]!), x = cx2 + Math.cos(a) * r2 * 0.7, y = cy2 + Math.sin(a) * r2 * 0.7; if (p.a(`t${s.i}`)) continue; if (p.m.seats.some((o) => o.i < s.i && o.team === s.team && w.place[o.i] === w.place[s.i])) p.situe(s.i, { x, y }); else p.tete(s, x, y, r2 * 0.46, { z: 320 }); }
    p.mot("eux", p.mots.eux, cx2, cy2 + r2 + z * 1.2, z, { fond: E.prune }); if (w.mienne !== null) { const g = (k?.geste ?? (w.filet ? "frappe" : "relance")) as (typeof GESTES)[number], h = Math.min(S * 0.3, W * 0.22); p.img("geste", `action:${g}`, action(g), cx2, S - h * 0.56, { h, z: 130 }); }
  },
  raconte(p, ev) {
    const centre = p.ou("roue"), autre = p.ou("roue2"), out: Temps[] = [...rates(p, ev)];
    out.push(...reussites(p, ev, ["frappe", "relance", "appui", "bloc", "appui-seul"], (e, moi): Temps[] => { const t = teinte(p, e.s), eux = p.camp(p.siege(e.s).team) === 1, g = e.k === "appui-seul" ? p.mots.seul : `${p.mots[MOT[e.k as "bloc"]]} ${e.k === "bloc" ? "−" : "+"}${e.n}`; return [son(e.k === "bloc" ? "contre" : e.k === "frappe" ? "frappe" : "passe"), ...p.prend(e.s, { mine: "rire" }), ...(e.k === "frappe" ? [ballon(p.chez(e.s), eux ? centre : autre, { ms: 280, haut: 20, avec: !moi })] : []), dit(p.chez(e.s), g, { ...t, taille: p.t(12, 17) }), attend(moi ? 220 : 110)]; }, 6));
    const f = ev.find((e) => e.k === "poussee"), pt = ev.find((e) => e.k === "point"), nous = p.nous; if (f) out.push(dit(centre, String(nous ? f.o : f.n), { taille: p.t(24, 36) }), dit(autre, String(nous ? f.n : f.o), { fond: E.prune, c: "#ffffff", taille: p.t(24, 36) }), attend(420));
    if (ev.some((e) => e.k === "egalite")) out.push(son("semelle"), dit(centre, `${p.mots.egalite}${p.mots.deux}${p.mots.enjeu} ${ev.find((e) => e.k === "egalite")!.n}`, { fond: E.vert, c: "#ffffff" }), attend(420));
    if (pt) { const mien = p.camp(pt.t ?? 0) === 0; out.push(son("tourne"), { b: "affiche", t: `${mien ? p.mots.ontourne : p.mots.eux} ${plus(pt.n)}`, c: mien ? E.encre : E.prune }, { b: "bouge", id: mien ? "roue" : "roue2", vers: { r: 60 }, ms: 420, ease: "Back.easeInOut" }); }
    return out;
  },
};
