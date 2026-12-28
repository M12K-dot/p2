/** La tribune, la salle des contrats, la ligne droite : trois modes où l'on joue avec tout un groupe. */
import type { CinqView, ContratView, LigueView } from "@p2/pedagogy/client";
import { framed } from "./athlete";
import { type Beat, type Plan, type Scene, type SceneSeat, pose, seatOf } from "./plan";
import { CLUBS, banner, crest, plinth, recruitLook, token } from "./objets-2";
import { BALL as balls, BIB, C } from "./piste";
import { hall, straight, three, tribune } from "./terrain-3";

// ───────── Ligue des Académies ─────────
function squads(p: Plan) {
  const w = p.m.world as LigueView, mine = w.club ?? 0, other = w.rival ?? (mine ^ 1), h = p.H * (p.small ? 0.46 : 0.5), max = p.small ? 2 : 3, at = new Map<number, { x: number; y: number; flip: boolean }>();
  const line = (c: number, k: 0 | 1) => { const all = [...w.members[c]!].sort((a, b) => Number(b === p.m.me) - Number(a === p.m.me)).slice(0, max); all.forEach((i, j) => { const x = p.W * 0.145 + j * h * 0.52; at.set(i, { x: k ? p.W - x : x, y: p.H * (j % 2 ? 0.9 : 0.96), flip: k === 1 }); }); };
  if (w.phase === "match") { line(mine, 0); line(other, 1); }
  return { w, mine, other, h, at };
}
export const ligueScene: Scene = {
  draw(p) {
    const { w, mine, other, h, at } = squads(p), pick = p.m.pick as { academie?: number; act?: string } | null;
    p.img("fond", `tribune:${p.W}:${p.H}`, tribune(p.W, p.H), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    if (w.phase === "choix") {
      const bh = Math.min(p.H * 0.6, p.W * 0.36), bw = bh * 0.615;
      CLUBS.forEach((c, k) => { const x = p.W / 2 + (k - 1.5) * Math.min(p.W * 0.24, bw * 1.35), on = pick?.academie === k; p.img(`ban${k}`, `ban:${k}:${on}`, banner(k, on), x, p.H * 0.03, { h: bh * (on ? 1.07 : 1), oy: 0, z: 120 }); p.tag(`nom-club${k}`, p.m.words[c.id]!, x, p.H * 0.03 + bh * 1.1, p.small ? 11 : 17, { bg: on ? C.citron : C.chaux, max: p.W * 0.235, z: 160 }); p.txt(`maison${k}`, p.subject(w.house[k]!.subject), x, p.H * 0.03 + bh * 1.1 + (p.small ? 17 : 26), p.small ? 9.5 : 14, { max: p.W * 0.23, z: 160 }); p.hot(x, p.H * 0.03 + bh / 2, bw, bh, { academie: k }); });
      const line = [...p.m.seats].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, p.small ? 8 : 12), gap = (p.W * 0.94) / line.length, fh = Math.min(p.H * 0.31, gap * 2.3); line.forEach((s, k) => { const j = k === 0 ? 0 : k % 2 ? (k + 1) / 2 : -k / 2; p.body(s, p.W / 2 + (j - (line.length % 2 ? 0 : 0.5)) * gap, p.H * (s.me ? 0.98 : 0.95), fh * (s.me ? 1.16 : 1), { pose: s.me ? "pret" : "bras", bib: pick?.academie !== undefined && s.me ? CLUBS[pick.academie]!.c : C.cendre, z: s.me ? 340 : 300 }); }); return;
    }
    // la table, en haut : quatre blasons dans l'ordre
    const q = p.small ? 25 : 42; w.table.forEach((c, k) => { const x = p.W / 2 + (k - 1.5) * q * 1.75; p.img(`cr${c}`, `blason:${c}`, crest(c), x - q * 0.36, q * 0.72, { h: q * (c === mine ? 1.16 : 1), z: 200 }); p.txt(`pt${c}`, String(w.clubs[c]!.points), x + q * 0.42, q * 0.7, q * 0.62, { c: c === mine ? C.citron : C.chaux, z: 201 }); });
    for (const [c, k] of [[mine, 0], [other, 1]] as const) {
      const bh = p.H * 0.44, x = k ? p.W * 0.9 : p.W * 0.1; p.img(`ban${c}`, `ban:${c}:${k === 0}`, banner(c, k === 0), x, p.H * 0.04, { h: Math.min(bh, p.W * 0.27), oy: 0, z: 110 });
    }
    // deux bras de fer : son attaque contre la garde d'en face
    const mw = p.W * 0.34, bx = p.W / 2 - mw / 2, bh = p.small ? 13 : 22, bar = (id: string, y: number, a: number, g: number, ca: string, cg: string, flip: boolean) => { const T = Math.max(3, a + g), wa = (mw * a) / T, wg = (mw * g) / T; p.box(`${id}-fond`, bx, y, mw, bh, C.nuit, { z: 205 }); if (a > 0) p.box(`${id}-a`, flip ? bx + mw - wa : bx, y, wa, bh, ca, { z: 206 }); if (g > 0) p.box(`${id}-g`, flip ? bx : bx + mw - wg, y, wg, bh, cg, { z: 206 }); };
    const A = w.clubs[mine]!, B = w.clubs[other]!, y1 = p.H * (p.small ? 0.25 : 0.22), y2 = y1 + bh + (p.small ? 19 : 30), lab = p.small ? 9.5 : 14;
    p.txt("t1", p.m.words.push!, p.W / 2, y1 - lab * 0.85, lab, { z: 207, max: mw }); bar("b1", y1, A.atk, B.grd * 0.75, CLUBS[mine]!.c, C.nuit3, false); p.txt("t2", p.m.words.hold2!, p.W / 2, y2 - lab * 0.85, lab, { z: 207, max: mw }); bar("b2", y2, B.atk, A.grd * 0.75, CLUBS[other]!.c, C.nuit3, true);
    for (const [i, a] of at) { const s = p.m.seats[i]!, c = a.flip ? other : mine; p.body(s, a.x, a.y, h * (s.me ? 1.06 : 1), { pose: s.me && pick?.act === "but" ? "course" : s.me && pick?.act === "garde" ? "garde" : s.me && pick?.act === "style" ? "gagne" : "pret", bib: CLUBS[c]!.c, flip: a.flip, aura: s.me && pick?.act === "style" ? 2 : 0, glow: CLUBS[c]!.c, z: s.me ? 380 : 300 + Math.round(a.y / 10) }); p.name1(s, a.x, a.y + 6, p.small ? 10 : 14, { max: p.small ? 62 : 120 }); }
  },
  tell(p, ev) {
    const { w, mine, other, h, at } = squads(p), out: Beat[] = [], over = (i: number) => { const a = at.get(i)!; return { x: a.x, y: a.y - h * 1.04 }; }, chest = (i: number) => { const a = at.get(i)!; return { x: a.x, y: a.y - h * 0.5 }; }, bib = (i: number) => CLUBS[at.get(i)?.flip ? other : mine]!.c;
    if (w.phase === "choix") { const me = ev.find((e) => e.s === p.m.me), k = CLUBS.findIndex((c) => c.id === me?.x); if (k >= 0) out.push({ b: "sound", n: "foule" }, { b: "ring", at: p.at(`ban${k}`), c: CLUBS[k]!.c, size: p.W * 0.7, with: true }, { b: "move", id: `ban${k}`, to: { s: 1.2 }, ms: 260 }, { b: "cry", t: p.m.words[CLUBS[k]!.id]!, bg: CLUBS[k]!.c, c: C.nuit }); return out; }
    for (const e of [...ev].sort((a, b) => Number(a.s === undefined) - Number(b.s === undefined) || Number(a.s === p.m.me) - Number(b.s === p.m.me))) {
      if (e.s !== undefined && at.has(e.s)) {
        const s = seatOf(p.m, e.s), quick = !s.me, look = (o: object) => pose(s, { bib: bib(s.i), flip: at.get(s.i)!.flip, ...o }), to = { x: p.W / 2 + (at.get(s.i)!.flip ? -1 : 1) * p.W * 0.12, y: p.H * 0.3 };
        if (e.k === "frappe" || e.k === "style") out.push(look({ pose: "frappe", aura: e.k === "style" ? 3 : 0, glow: bib(s.i) }), { b: "sound", n: "tir" }, { b: "ball", from: chest(s.i), to, hot: e.k === "style", size: h * 0.13, high: 30, ms: quick ? 220 : 320, with: quick }, { b: "pop", at: over(s.i), t: `+${Math.round((e.n ?? 0) / 10)}`, c: bib(s.i), with: quick });
        if (e.k === "verrou") out.push(look({ pose: "garde", aura: 2, glow: C.ciel }), { b: "sound", n: "impact" }, { b: "pop", at: over(s.i), t: `+${Math.round((e.n ?? 0) / 10)}`, c: C.ciel, with: quick });
        if (e.k === "rate") out.push(look({ pose: "genou" }), { b: "pop", at: over(s.i), t: "×", c: C.braise, with: quick });
      }
      if ((e.k === "victoire" || e.k === "nul") && (e.t === mine || e.x?.split("/").includes(CLUBS[mine]!.id))) { const win = e.x?.split("/")[0] === CLUBS[mine]!.id; out.push({ b: "sound", n: e.k === "nul" ? "gong" : "foule" }, { b: "cry", t: `${e.k === "nul" ? p.m.words.tie : win ? p.m.words.won : p.m.words.defeat} ${win || e.k === "nul" ? `${e.n}-${e.x!.split("/")[2]}` : `${e.x!.split("/")[2]}-${e.n}`}`, bg: e.k === "nul" ? C.chaux : win ? CLUBS[mine]!.c : CLUBS[other]!.c, c: C.nuit }); }
    }
    return out;
  },
};

// ───────── Contrat des Académies ─────────
function shop(p: Plan) {
  const w = p.m.world as ContratView, y = p.H * 0.6, lot = (k: number) => ({ x: p.W * (k ? 0.7 : 0.3), y: y - p.H * 0.02 }), b = Math.min(p.small ? 46 : 84, p.H * 0.17), club = (i: number) => { const k = w.table.indexOf(i); return { x: (p.W * (k + 0.5)) / Math.max(1, w.table.length), y: p.H * 0.82 }; };
  const free = w.team.map((r, k) => ({ r, k })).filter((x) => !x.r.used), step = Math.min(p.W * 0.2, (p.W * 0.72) / Math.max(1, free.length)), mine = (j: number) => ({ x: p.W * 0.25 + (j + 0.5) * step, y: p.H * 0.955 }), rs = Math.min(p.W * 0.15, (p.W * 0.66) / Math.max(1, w.theirs.length)), foe = (j: number) => ({ x: p.W * 0.3 + (j + 0.5) * rs, y: p.H * 0.47 });
  return { w, y, lot, b, club, free, step, mine, rs, foe };
}
const recruit = (p: Plan, id: string, r: { id: number; force: number | null }, x: number, y: number, h: number, o: { pose?: "bras" | "pret" | "course" | "frappe"; bib: string; aura?: number; a?: number; z?: number; flip?: boolean }) => { const { a, z, ...look } = o, full = { n: r.force ?? "?", glow: C.citron, ...look }; p.img(id, `recrue:${r.id}:${JSON.stringify(full)}`, framed(recruitLook(r.id), full), x, y, { h: h * (236 / 196), oy: 204 / 236, a, z: z ?? 300 }); };
export const contratScene: Scene = {
  draw(p) {
    const { w, y, lot, b, club, free, mine, rs, foe } = shop(p), pick = p.m.pick as { lot?: number; mise?: number; joue?: number } | null, me = p.m.me ?? w.table[0]!;
    p.img("fond", `salle-contrats:${p.W}:${p.H}`, hall(p.W, p.H, y), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    if (w.phase === "vente") {
      w.lots.forEach((r, k) => { const q = lot(k), on = pick?.lot === k, h = p.H * 0.43, ph = p.H * 0.13; p.img(`socle${k}`, `socle:${r.force}:${on}`, plinth(r.force === null ? "?" : String(r.force), on), q.x, y + p.H * 0.065, { h: ph, oy: 1, z: 200 }); recruit(p, `lot${k}`, r, q.x, y + p.H * 0.065 - ph + 4, h, { pose: on ? "frappe" : "bras", bib: on ? C.citron : C.chaux, aura: on ? 2 : 0, z: 260 }); p.tag(`mat${k}`, p.subject(r.subject), q.x, y + p.H * 0.09, p.small ? 11 : 17, { max: p.W * 0.36, bg: on ? C.citron : C.chaux, z: 300 }); p.hot(q.x, y - h * 0.4, p.W * 0.34, h * 1.2, { lot: k, mise: Math.min(w.purse, pick?.mise ?? 1) }); });
      for (const i of w.table) { const s = p.m.seats[i]!, q = club(i), c = w.clubs[i]!; p.bust(s, q.x - b * 0.42, q.y, b, { bib: s.me ? BIB[0] : BIB[1], ring: s.me ? C.citron : C.chaux }); p.img(`jeton${i}`, "jeton", token, q.x + b * 0.44, q.y - b * 0.16, { h: b * 0.42, z: 210 }); p.txt(`bourse${i}`, String(c.purse), q.x + b * 0.44, q.y + b * 0.3, b * 0.36, { z: 210, max: b * 0.7 }); p.name1(s, q.x - b * 0.1, p.H - (p.small ? 9 : 15), p.small ? 9.5 : 14, { max: p.W * 0.23 }); }
      return;
    }
    // la saison : leurs recrues au fond, les miennes devant
    const f = w.foe ?? w.table.find((i) => i !== me) ?? me, F = p.m.seats[f]!, M = p.m.seats[me]!; p.bust(F, p.W * 0.12, p.H * 0.3, p.H * 0.27, { bib: BIB[1] }); p.name1(F, p.W * 0.12, p.H * 0.46, p.small ? 10 : 15, { max: p.W * 0.21 }); p.bust(M, p.W * 0.12, p.H * 0.76, p.H * 0.29, { bib: BIB[0], ring: C.citron }); p.name1(M, p.W * 0.12, p.H * 0.935, p.small ? 10.5 : 15, { max: p.W * 0.21 });
    const lh = p.small ? 26 : 46; p.led("s1", String(w.clubs[f]!.points), p.W * 0.12, p.H * 0.09, lh, { on: BIB[1] }); p.led("s0", String(w.clubs[me]!.points), p.W * 0.12, p.H * 0.555, lh, { on: BIB[0] });
    w.theirs.forEach((r, j) => { const q = foe(j); recruit(p, `eux${r.id}`, r, q.x, q.y, Math.min(p.H * 0.32, rs * 1.75), { bib: BIB[1], flip: true, z: 220 }); p.txt(`leur${r.id}`, p.subject(r.subject), q.x, q.y + (p.small ? 8 : 13), p.small ? 8.5 : 12.5, { max: rs - 3, z: 230 }); });
    free.forEach(({ r, k }, j) => { const q = mine(j), on = pick?.joue === k, h = Math.min(p.H * 0.36, p.W * 0.27); recruit(p, `nous${r.id}`, r, q.x, q.y - (on ? p.H * 0.03 : 0) - (p.small ? 12 : 20), h, { pose: on ? "frappe" : "pret", bib: BIB[0], aura: on ? 2 : 0, z: on ? 360 : 330 }); p.tag(`mien${r.id}`, p.subject(r.subject), q.x, q.y + 2, p.small ? 9.5 : 14, { max: Math.min(p.W * 0.2, (p.W * 0.74) / free.length) - 3, bg: on ? C.citron : C.chaux, z: 400 }); p.hot(q.x, q.y - h * 0.5, Math.min(p.W * 0.18, h * 0.7), h, { joue: k }); });
  },
  tell(p, ev) {
    const { w, lot, club, y } = shop(p), out: Beat[] = [], me = p.m.me ?? w.table[0]!, here = (i?: number) => i !== undefined && w.table.includes(i);
    if (w.phase === "vente") {
      out.push({ b: "sound", n: "compte" });
      for (const e of ev) {
        if (e.k === "saison") out.push({ b: "sound", n: "gong" }, { b: "cry", t: p.m.words.season!, bg: C.braise, c: C.nuit });
        if (e.k === "invendue" && me < 4) out.push({ b: "move", id: `lot${e.t}`, to: { a: 0.25 }, ms: 160, with: true });
        if (!here(e.s)) continue; const s = seatOf(p.m, e.s), q = club(s.i), L = { x: lot(e.t ?? 0).x, y: y - p.H * 0.2 };
        if (e.k === "offre") out.push({ b: "ball", from: q, to: L, size: 16, high: 24, ms: s.me ? 260 : 170, hot: true }, { b: "pop", at: { x: q.x, y: p.H * 0.912 }, t: String(e.n), size: p.small ? 13 : 20, c: C.citron, with: true });
        if (e.k === "offre-ratee") out.push({ b: "pop", at: { x: q.x, y: p.H * 0.912 }, t: "×", size: p.small ? 13 : 20, c: C.braise, with: !s.me });
        if (e.k === "signe") out.push({ b: "sound", n: "impact" }, { b: "ring", at: L, c: C.citron, size: p.H * 0.5, with: true }, { b: "move", id: `lot${e.t}`, to: { x: q.x, y: q.y, s: 0.32, a: 0.2 }, ms: 460 }, ...(s.me ? [{ b: "cry", t: p.m.words.signed!, bg: C.citron, c: C.nuit } as Beat] : [{ b: "pop", at: { x: q.x, y: p.H * 0.912 }, size: p.small ? 13 : 20, t: "✓", c: C.ciel } as Beat]));
      }
      return out;
    }
    const f = w.foe ?? me, spot = (k: 0 | 1) => ({ x: p.W * (k ? 0.68 : 0.42), y: p.H * 0.66 });
    for (const e of ev) {
      const k = e.s === me ? 0 : e.s === f ? 1 : null; if (k === null || (e.o !== undefined && e.o !== me && e.o !== f)) continue;
      if (e.k === "aligne" || e.k === "flotte") {
        const used = (k === 0 ? w.team : w.theirs).find((r) => !r.used && r.force === e.n && r.subject === e.x), id = `${k ? "eux" : "nous"}${used?.id}`;
        if (e.k === "aligne") { if (used && p.has(id)) out.push({ b: "move", id, to: spot(k), ms: 340 }); out.push({ b: "sound", n: "impact" }, { b: "pop", at: { x: spot(k).x, y: spot(k).y - p.H * 0.32 }, t: String(e.n), c: BIB[k], size: p.small ? 26 : 40 }); }
        // raté : la recrue ne sort pas du rang
        else { const q = used && p.has(id) ? p.at(id) : spot(k); out.push({ b: "sound", n: "rate" }, { b: "pop", at: { x: q.x, y: q.y - p.H * 0.2 }, t: "×", c: C.braise }); }
      }
      if (e.k === "bat") out.push({ b: "sound", n: "foule" }, { b: "ring", at: { x: spot(k).x, y: spot(k).y - p.H * 0.15 }, c: BIB[k], size: p.W * 0.5, with: true }, { b: "cry", t: k === 0 ? p.m.words.won! : p.m.words.defeat!, bg: BIB[k], c: C.nuit });
      if (e.k === "nul") out.push({ b: "cry", t: p.m.words.tie!, bg: C.chaux, c: C.nuit });
    }
    return out;
  },
};

// ───────── Match des 5 Meilleurs ─────────
function track(p: Plan) {
  const w = p.m.world as CinqView, n = p.m.seats.length, fit = Math.min(n, p.small ? 10 : 14), order = w.order, me = p.m.me ?? 0, near = order.length <= fit ? null : new Set([...order.slice(0, fit - 1), me]), shown = p.m.seats.filter((s) => !near || near.has(s.i)).slice(0, fit), y0 = p.H * 0.15, y1 = p.H * 0.97, row = (y1 - y0) / shown.length, x0 = p.W * 0.13, x1 = p.W * 0.93, most = 3 * w.rounds, size = Math.min(row * 2.1, p.H * 0.3), at = new Map(shown.map((s, k) => [s.i, { x: x0 + ((x1 - x0 - 14) * w.players[s.i]!.heat) / most, y: y0 + (k + 0.9) * row }]));
  return { w, shown, y0, y1, row, x0, x1, most, size, at };
}
function duel(p: Plan) {
  const w = p.m.world as CinqView, y0 = p.H * 0.4, y1 = p.H * 0.68, lane = (k: number, t: number) => p.W / 2 + (k - 1) * p.W * (0.2 + 0.1 * t), top = w.elite.slice(0, 8), room = p.small ? 7 : 11, me = p.m.me ?? -1, low = w.rest.length <= room ? w.rest : [...new Set([...(w.rest.includes(me) ? [me] : []), ...w.rest])].slice(0, room), at = new Map<number, { x: number; y: number }>();
  const spread = (list: number[], y: number) => list.forEach((i, k) => at.set(i, { x: p.W / 2 + (k - (list.length - 1) / 2) * Math.min(p.W * 0.18, (p.W * 0.92) / list.length), y })); spread(top, y0 - 2); spread(low, p.H * 0.975);
  return { w, y0, y1, lane, top, low, at, h: p.H * 0.27, hidden: w.rest.length - low.length };
}
const side = (s: SceneSeat, top: boolean | null) => ({ bib: s.me ? BIB[0] : top ? C.braise : BIB[1] });
export const cinqScene: Scene = {
  draw(p) {
    const w = p.m.world as CinqView;
    if (w.phase === "course") {
      const { shown, y0, y1, row, x1, size, at } = track(p), pick = p.m.pick as { allure?: number } | null, inn = new Set(w.order.slice(0, w.cut));
      p.img("fond", `droite:${p.W}:${p.H}:${shown.length}`, straight(p.W, p.H, { y0, y1, n: shown.length, x1 }), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
      p.tag("matiere", p.subject(w.topics[0]!.subject), 5, p.H * 0.075, p.small ? 13 : 20, { ox: 0, max: p.W * 0.4 });
      shown.forEach((s, k) => { const q = at.get(s.i)!, top = inn.has(s.i) && w.players[s.i]!.heat > 0; p.body(s, q.x, q.y, size * (s.me ? 1.12 : 1), { pose: s.me && !pick ? "pret" : "course", ...side(s, false), aura: s.me && pick?.allure ? pick.allure : 0, glow: C.braise, z: 300 + k }); p.tag(`nom${s.i}`, s.me ? p.m.words.you! : s.short, 5, q.y - row * 0.32, Math.min(p.small ? 9.5 : 14, row * 0.42), { ox: 0, max: p.W * 0.16, bg: s.me ? C.citron : top ? C.braise : C.chaux, z: 420 }); });
      return;
    }
    const { y0, y1, lane, top, low, at, h, hidden } = duel(p), pick = p.m.pick as { couloir?: number } | null, my = (y0 + y1) / 2;
    p.img("fond", `trois:${p.W}:${p.H}`, three(p.W, p.H, y0, y1), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    w.topics.forEach((t, k) => { const on = pick?.couloir === k, last = w.last[k], y = my + (last === 0 ? 1 : last === 1 ? -1 : 0) * (y1 - y0) * 0.15; p.ball(`ballon${k}`, lane(k, 0.5), y, p.H * 0.075, { hot: on, z: 250 }); p.tag(`couloir${k}`, p.subject(t.subject), lane(k, 0.9), y1 - (p.small ? 11 : 18), p.small ? 10.5 : 16, { max: p.W * 0.28, bg: on ? C.citron : C.chaux, z: 470 }); p.hot(lane(k, 0.5), my, p.W * 0.25, y1 - y0, { couloir: k }); });
    for (const [i, q] of at) { const s = p.m.seats[i]!, elite = top.includes(i), aim = s.me ? pick?.couloir : (p.m.picks.find((x) => x.seat === i)?.choice as { couloir?: number } | undefined)?.couloir, small = low.length > 6 && !elite; p.body(s, q.x, q.y, h * (s.me ? 1.1 : small ? 0.88 : 1), { pose: s.me && aim !== undefined ? "course" : elite ? "bras" : "pret", ...side(s, elite), aura: s.me && aim !== undefined ? 2 : 0, glow: C.citron, z: (elite ? 200 : 380) + (s.me ? 20 : 0) }); p.name1(s, q.x, q.y + (elite ? 5 : -2), p.small ? 9 : 13, { max: p.small ? 48 : 96, z: elite ? 230 : 440 }); if (aim !== undefined && !s.me) p.img(`vise${i}`, `ballon`, balls, lane(aim, elite ? 0.12 : 0.8) + ((i % 5) - 2) * p.W * 0.022, elite ? y0 + 9 : y1 - (p.small ? 27 : 44), { h: p.small ? 9 : 14, z: 260 }); }
    if (hidden) p.tag("suite", `+${hidden}`, p.W - 18, p.H * 0.72, p.small ? 10 : 14);
    const lh = p.small ? 28 : 50; p.led("s0", String(w.score[0]), p.W * 0.07, p.H * 0.5, lh, { on: C.braise }); p.led("s1", String(w.score[1]), p.W * 0.93, p.H * 0.5, lh, { on: BIB[1] });
  },
  tell(p, ev) {
    const w = p.m.world as CinqView, out: Beat[] = [];
    if (w.phase === "course") {
      const { at, x0, x1, most, size } = track(p); out.push({ b: "sound", n: "pas" });
      for (const e of [...ev].sort((a, b) => Number(a.s === p.m.me) - Number(b.s === p.m.me))) {
        if (e.s === undefined || !at.has(e.s)) continue; const s = seatOf(p.m, e.s), q = at.get(s.i)!, x = x0 + ((x1 - x0 - 14) * (w.players[s.i]!.heat + (e.n ?? 0))) / most;
        if (e.k === "court") out.push(pose(s, { pose: "course", ...side(s, false), aura: s.me ? e.n : 0, glow: C.braise }), { b: "move", id: `j${s.i}`, to: { x }, ms: 260 + (e.n ?? 1) * 120, with: !s.me });
        if (e.k === "trebuche") out.push(pose(s, { pose: "genou", ...side(s, false) }), { b: "pop", at: { x: q.x + size * 0.3, y: q.y - size * 0.55 }, t: "×", c: C.braise, with: !s.me, size: 14 });
      }
      const n = ev.find((e) => e.k === "coup-d-envoi"); if (n) { const mine = ev.some((e) => e.k === "elite" && e.s === p.m.me); out.push({ b: "sound", n: "gong" }, { b: "cry", t: mine ? p.m.words.elite! : p.m.words.others!, bg: mine ? C.braise : BIB[1], c: C.nuit }); }
      return out;
    }
    const { y0, y1, lane, at, h } = duel(p), my = (y0 + y1) / 2;
    for (const e of ev) {
      if (e.k === "pousse" && at.has(e.s!)) { const s = seatOf(p.m, e.s), q = at.get(s.i)!; out.push(pose(s, { pose: "frappe", ...side(s, w.elite.includes(s.i)), flip: lane(e.t!, 0.5) < q.x }), { b: "ball", from: { x: q.x, y: q.y - h * 0.4 }, to: { x: lane(e.t!, 0.5), y: my }, size: 14, ms: 280, high: 10, with: true }); }
      if (e.k === "cale" && e.s === p.m.me) out.push(pose(seatOf(p.m, e.s), { pose: "genou", ...side(seatOf(p.m, e.s), w.elite.includes(e.s!)) }), { b: "sound", n: "rate" }, { b: "pop", at: { x: at.get(e.s!)!.x, y: at.get(e.s!)!.y - h }, t: "×", c: C.braise });
      if (e.k === "couloir-elite" || e.k === "couloir-reste") { const up = e.k === "couloir-reste", to = up ? y0 : y1; out.push({ b: "sound", n: "impact" }, { b: "move", id: `ballon${e.t}`, to: { y: to, s: 1.5 }, ms: 260 }, { b: "ring", at: { x: lane(e.t!, up ? 0 : 1), y: to }, c: up ? BIB[1] : C.braise, with: true }, { b: "pop", at: { x: lane(e.t!, up ? 0 : 1), y: to }, t: "+1", c: up ? BIB[1] : C.braise }); }
      if (e.k === "rafle-elite" || e.k === "rafle-reste") out.push({ b: "sound", n: "foule" }, { b: "cry", t: p.m.words.sweep!, bg: e.k === "rafle-elite" ? C.braise : BIB[1], c: C.nuit });
    }
    return out;
  },
};
