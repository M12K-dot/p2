/** Les scènes des trois modes suivants : le court des duos, le face-à-face, l'échelle. */
import type { ClassementView, DeuxView, EgosView } from "@p2/pedagogy/client";
import { face } from "./athlete";
import { type Beat, type Plan, type Scene, type SceneSeat, pose, seatOf } from "./plan";
import { BIB, C, fill, lanes, put, svg, word } from "./piste";
import { court, split, summit } from "./terrain";

// ───────── Duel 2 contre 2 ─────────
/** Le duel qu'on regarde : le mien s'il y en a un, sinon le premier. La mienne est toujours à gauche. */
function sides(p: Plan) {
  const w = p.m.world as DeuxView, me = p.m.me, mine = me === null ? 0 : Math.max(0, w.squads.findIndex((q) => q.includes(me))), left = me !== null && w.squads[mine]?.includes(me) ? mine : mine & ~1, right = left ^ 1, y0 = p.H * 0.34, at = new Map<number, { x: number; y: number; flip: boolean }>(), n = Math.max(w.squads[left]?.length ?? 1, w.squads[right]?.length ?? 1), size = Math.min(p.H * 0.44, (p.W * 0.46) / (n * 0.62));
  for (const [k, q] of [[0, w.squads[left] ?? []], [1, w.squads[right] ?? []]] as const) q.forEach((i, j) => { const back = j % 2, u = (j + 0.6) / (q.length + 0.2), x = p.W * (0.03 + 0.42 * u); at.set(i, { x: k ? p.W - x : x, y: p.H * (back ? 0.7 : 0.84), flip: k === 1 }); });
  return { w, left, right, y0, size, at };
}
export const deuxScene: Scene = {
  draw(p) {
    const { w, left, right, y0, size, at } = sides(p), pick = p.m.pick as { act?: string; recrue?: number } | null, choose = w.phase === "recrue" && w.offers.length > 0;
    p.img("fond", `court:${p.W}:${p.H}`, court(p.W, p.H, y0, BIB[0], BIB[1]), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    const ty = p.small ? 26 : 46, lh = p.small ? 32 : 58; p.led("s0", String(w.score[left] ?? 0), p.W / 2 - lh * 1.5, ty, lh, { on: BIB[0] }); p.led("s1", String(w.score[right] ?? 0), p.W / 2 + lh * 1.5, ty, lh, { on: BIB[1] });
    if (w.phase === "duel") p.tag("matiere", p.subject(w.subject), p.W / 2, ty + lh * 0.95, p.small ? 12 : 17, { max: p.W * 0.5 }); else p.word("recrue", p.m.words.recruit!, p.W / 2, ty + lh * 1.05, p.small ? 22 : 40, { colors: [C.citron, C.nuit, C.citron], max: p.W * 0.62 });
    for (const [i, q] of at) {
      const s = p.m.seats[i]!, offered = w.offers.includes(i), sel = pick?.recrue === i, st = w.players[i]!;
      p.body(s, q.x, q.y, size * (choose && offered ? 1.12 : 1), { pose: choose ? (offered ? "bras" : "pret") : s.me && pick?.act === "soutien" ? "garde" : s.me && pick?.act === "attaque" ? "course" : "pret", bib: BIB[q.flip ? 1 : 0], flip: q.flip, aura: sel ? 3 : choose && offered ? 1 : s.me && pick?.act ? 2 : 0, glow: C.citron, a: choose && q.flip && !offered ? 0.4 : 1 });
      p.name1(s, q.x, q.y + 9, p.small ? 10.5 : 14, { max: p.small ? 72 : 130 });
      if (offered && st.points >= 0) p.tag(`pts${i}`, `${st.points} pts`, q.x, q.y + (p.small ? 25 : 34), p.small ? 10.5 : 14, { bg: sel ? C.citron : C.nuit, fg: sel ? C.nuit : C.citron, z: 465 });
      if (offered) p.hot(q.x, q.y - size * 0.45, size * 0.62, size, { recrue: i });
    }
    // les autres : l'autre duel, et ceux qui s'échauffent
    const rest = p.m.seats.filter((s) => !at.has(s.i)), b = p.small ? 24 : 40; rest.forEach((s, k) => { const bench = w.bench.includes(s.i), side = k % 2, x = side ? p.W - 8 - b * (0.5 + Math.floor(k / 2)) : 8 + b * (0.5 + Math.floor(k / 2)); p.bust(s, x, ty - 2, b * 0.94, { bib: bench ? C.cendre : BIB[side as 0 | 1], ring: s.me ? C.citron : bench ? C.nuit3 : C.chaux, out: bench && !s.me }); });
  },
  tell(p, ev) {
    const { size, at, left, w } = sides(p), out: Beat[] = [], hand = (i: number) => { const q = at.get(i) ?? { x: p.W / 2, y: p.H * 0.3 }; return { x: q.x, y: q.y - size * 0.4 }; }, bib = (i: number) => BIB[at.get(i)?.flip ? 1 : 0]!, d = size * 0.18;
    const goal = (i: number) => ({ x: at.get(i)?.flip ? p.W * 0.06 : p.W * 0.94, y: p.H * 0.5 });
    for (const e of ev) {
      const a = seatOf(p.m, e.s), b = seatOf(p.m, e.o), here = at.has(a.i);
      if (e.k === "duo" && here) out.push(pose(b, { pose: "frappe", bib: bib(b.i), flip: at.get(b.i)?.flip }, `j${b.i}`), { b: "sound", n: "tir" }, { b: "ball", from: hand(b.i), to: hand(a.i), size: d, high: 30, ms: 260 }, pose(a, { pose: "frappe", bib: bib(a.i), flip: at.get(a.i)?.flip, aura: 2, glow: C.braise }), { b: "ball", from: hand(a.i), to: goal(a.i), size: d, hot: true, high: 40, ms: 320 }, { b: "sound", n: "impact" }, { b: "ring", at: goal(a.i), c: bib(a.i), with: true }, { b: "pop", at: goal(a.i), t: `+${e.n}`, c: bib(a.i), size: 24 });
      if (e.k === "attaque" && here) out.push(pose(a, { pose: "frappe", bib: bib(a.i), flip: at.get(a.i)?.flip }), { b: "sound", n: "tir" }, { b: "ball", from: hand(a.i), to: goal(a.i), size: d, high: 40, ms: 340 }, { b: "pop", at: goal(a.i), t: `+${e.n}`, c: bib(a.i) });
      if (e.k === "soutien" && here) out.push({ b: "pop", at: hand(a.i), t: "+1", c: bib(a.i), with: true });
      if (e.k === "loupe") out.push(...(here ? [pose(a, { pose: "genou", bib: bib(a.i), flip: at.get(a.i)?.flip })] : []), { b: "pop", at: here ? hand(a.i) : p.at(`b${a.i}`), t: "×", c: C.braise, with: !a.me });
      if (e.k === "perdu" && here) out.push(pose(a, { pose: "genou", bib: bib(a.i), flip: at.get(a.i)?.flip }), { b: "sound", n: "rate" }, { b: "pop", at: hand(a.i), t: "×", c: C.braise, with: true });
      if (e.k === "echauffe" && a.me) out.push({ b: "pop", at: p.at(`b${a.i}`), t: "+", c: C.citron });
      if (e.k === "duel-gagne" && (e.t === left || e.t === (left ^ 1))) out.push({ b: "sound", n: "foule" }, { b: "cry", t: p.m.words.duel!, bg: BIB[e.t === left ? 0 : 1], c: C.nuit });
      if (e.k === "recrute" && at.has(b.i)) out.push({ b: "sound", n: "sifflet" }, { b: "move", id: `j${b.i}`, to: { x: p.W / 2, y: p.H * 0.8, s: 1.25 }, ms: 420 }, { b: "ring", at: { x: p.W / 2, y: p.H * 0.6 }, c: C.citron, size: p.W * 0.6, with: true }, { b: "cry", t: p.m.words.hired!, bg: C.citron, c: C.nuit });
      if (e.k === "finale") out.push({ b: "sound", n: "foule" }, { b: "cry", t: p.m.words.final!, bg: C.braise, c: C.nuit });
    }
    void w; return out;
  },
};

// ───────── Duel des Égos ─────────
export const egosScene: Scene = {
  draw(p) {
    const w = p.m.world as EgosView, a = w.me ?? 0, b = w.players[a]!.rival, A = p.m.seats[a]!, B = p.m.seats[b]!, size = Math.min(p.H * 0.92, p.W * 0.52);
    p.img("fond", `fendu:${p.W}:${p.H}`, split(p.W, p.H), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    const one = (s: SceneSeat, k: 0 | 1) => { const e = w.players[s.i]!, r = Math.max(0, e.ego / w.max), x = k ? p.W * 0.76 : p.W * 0.24; p.img(`f${s.i}`, `face:${Object.values(s.look).join("")}:${k}:${Math.round(r * 7)}`, face(s.look, { bib: BIB[k], ego: r, flip: k === 1 }), x, p.H, { h: size, oy: 1, z: 200 }); p.led(`e${s.i}`, String(e.ego), k ? p.W - 10 : 10, p.small ? 22 : 42, p.small ? 28 : 60, { on: BIB[k] }); const it = p.items.at(-1) as { ox: number }; it.ox = k; p.name1(s, k ? p.W - 12 : 12, p.small ? 52 : 90, p.small ? 12 : 17, { max: p.W * 0.3 }); const t = p.items.slice(-2) as { x: number; w?: number }[], width = t[0]!.w ?? 0, left = k ? p.W - 12 - width : 12; t[0]!.x = left; t[1]!.x = left + width / 2; };
    one(A, 0); one(B, 1);
    // ce qu'il m'impose : la carte, au milieu, avec sa mise
    if (w.trap) { const y = p.H * (p.small ? 0.15 : 0.14), h = p.small ? 13 : 20, cw = Math.min(p.W * 0.42, 260); p.box("carte", p.W / 2 - cw / 2, y - h * 1.9, cw, h * 3.9, C.chaux, { z: 420 }); p.box("carte-haut", p.W / 2 - cw / 2, y - h * 1.9, cw, 6, w.trap.forte ? C.braise : C.nuit, { z: 421 }); p.txt("impose", p.subject(w.trap.subject), p.W / 2, y - h * 0.45, h * 1.15, { c: C.nuit, max: cw - 14, z: 422 }); for (let k = 0; k < 3; k++) p.box(`mise${k}`, p.W / 2 + (k - 1) * h * 1.3 - h * 0.45, y + h * 0.75, h * 0.9, h * 0.6, k < w.trap.stake ? C.braise : "#d9d5ca", { z: 422 }); }
    else p.word("vs", "VS", p.W / 2, p.H * 0.5, p.small ? 54 : 110, { z: 420 });
    // les autres duels de la classe
    const others = p.m.seats.filter((s) => s.i !== a && s.i !== b).slice(0, p.small ? 6 : 14), q = p.small ? 22 : 34; others.forEach((s, k) => p.bust(s, p.W / 2 + (k - (others.length - 1) / 2) * q, q * 0.62, q * 0.92, { bib: BIB[(s.i % 2) as 0 | 1], out: w.players[s.i]!.ego === 0 }));
  },
  tell(p, ev) {
    const w = p.m.world as EgosView, a = w.me ?? 0, b = w.players[a]!.rival, out: Beat[] = [], spot = (i: number) => ({ x: i === a ? p.W * 0.24 : p.W * 0.76, y: p.H * 0.52 }), show = (i: number | undefined) => i === a || i === b, col = (i: number) => BIB[i === a ? 0 : 1];
    for (const e of ev) {
      if (!show(e.s) || (e.o !== undefined && !show(e.o))) continue; const s = e.s!, o = e.o ?? s;
      if (e.k === "forte") out.push({ b: "pop", at: { x: spot(s).x, y: p.H * 0.3 }, t: p.subject(e.x!), c: col(s), size: p.small ? 15 : 24, with: true });
      if (e.k === "touche") out.push({ b: "sound", n: "impact" }, { b: "ball", from: spot(s), to: spot(o), hot: (e.t ?? 1) > 1, size: 30 + (e.t ?? 1) * 10, high: 10, ms: 280 }, { b: "move", id: `f${o}`, to: { x: spot(o).x + (o === a ? -16 : 16), r: o === a ? -5 : 5 }, ms: 90, with: true }, { b: "shake", n: 4 * (e.t ?? 1) }, { b: "ring", at: spot(o), c: C.braise, size: p.W * 0.4, with: true }, { b: "pop", at: spot(o), t: `−${e.n}`, c: C.braise, size: p.small ? 28 : 44 }, { b: "move", id: `f${o}`, to: { x: spot(o).x, r: 0 }, ms: 160 });
      if (e.k === "rate") out.push({ b: "sound", n: "rate" }, { b: "pop", at: spot(s), t: "×", c: C.cendre, size: p.small ? 22 : 34, with: true });
      if (e.k === "tient") out.push({ b: "sound", n: "foule" }, { b: "ring", at: spot(s), c: col(s), size: p.W * 0.5, with: true }, { b: "move", id: `f${s}`, to: { s: 1.06 }, ms: 160 }, { b: "pop", at: spot(o), t: `−${e.n}`, c: C.chaux, size: p.small ? 22 : 34 }, { b: "move", id: `f${s}`, to: { s: 1 }, ms: 160 });
      if (e.k === "percee") out.push({ b: "sound", n: "brise" }, { b: "cry", t: p.m.words.pierced!, bg: col(s), c: C.nuit });
      if (e.k === "brise") out.push({ b: "sound", n: "brise" }, { b: "flash", c: C.chaux }, { b: "move", id: `f${o}`, to: { y: p.H * 1.7, r: o === a ? -30 : 30 }, ms: 520, ease: "Quad.easeIn" }, { b: "cry", t: p.m.words.broken!, bg: col(s), c: C.nuit });
    }
    return out;
  },
};

// ───────── Classement des Égos ─────────
/** L'escalier : une marche par place. Sur un petit écran, une fenêtre autour du joueur. */
function stairs(p: Plan) {
  const w = p.m.world as ClassementView, n = w.order.length, fit = Math.min(n, p.small ? 7 : Math.max(8, Math.floor(p.W / 78))), mine = w.mine ?? 0, from = Math.max(0, Math.min(n - fit, mine - Math.ceil(fit * 0.62))), sw = p.W / fit, low = p.H * (p.small ? 0.77 : 0.82), high = p.H * (p.small ? 0.43 : 0.46);
  // la première place est tout en haut à droite
  const at = (place: number) => { const k = fit - 1 - (place - from); return { x: (k + 0.5) * sw, y: low - ((low - high) * k) / Math.max(1, fit - 1) }; };
  return { w, n, fit, from, sw, at, h: Math.min(p.H * 0.4, sw * 1.9) };
}
const numK = (w: number, n: number) => Math.min((w * 0.62) / n, w * 0.0062, 0.62);
const stepArt = (place: number, w: number, h: number, on: boolean, me: boolean) => { const num = word(String(place + 1), on ? [C.nuit] : [C.chaux], { w: 24 }), k = numK(w, num.w); return svg(w, h, fill(`M0 0H${w}V${h}H0Z`, on ? C.citron : me ? C.nuit3 : C.terre) + fill(`M0 0H${w}V7H0Z`, C.chaux) + fill(`M${w - 3} 7H${w}V${h}H${w - 3}Z`, C.nuit, 0.35) + lanes(`M0 13H${w}`, [on ? C.nuit : C.terre2], 2) + put((w - num.w * k) / 2, 22, num.body, { s: k })); };
export const classementScene: Scene = {
  draw(p) {
    const { w, fit, from, sw, at, h } = stairs(p), pick = p.m.pick as { defi?: number; garde?: boolean } | null, sh = Math.ceil(p.H * 0.62);
    p.img("fond", `sommet:${p.W}:${p.H}`, summit(p.W, p.H), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    for (let place = from; place < from + fit; place++) {
      const q = at(place), i = w.order[place]!, s = p.m.seats[i]!, open = w.mine !== null && w.reach.includes(w.mine - place), sel = pick?.defi !== undefined && w.mine !== null && w.mine - pick.defi === place, hold = !!pick?.garde && s.me, tw = Math.ceil(sw);
      p.img(`marche${place}`, `marche:${place}:${tw}:${sh}:${place < w.cut}:${s.me}`, stepArt(place, tw, sh, place < w.cut, s.me), q.x, q.y, { w: tw, oy: 0, z: 120 + (from + fit - place) });
      p.body(s, q.x, q.y + 3, h * (s.me ? 1.12 : 1), { pose: hold ? "garde" : s.me ? (pick?.defi ? "course" : "pret") : place === 0 ? "bras" : "pret", n: place + 1, bib: s.me ? BIB[0] : BIB[1], aura: sel ? 3 : hold ? 2 : Math.min(2, w.press[i]!), glow: sel ? C.braise : BIB[0], z: 300 + (fit - (place - from)) });
      if (open) { p.tag(`th${place}`, p.subject(w.places[place]!.subject), q.x, Math.min(p.H - (p.small ? 9 : 12), q.y + 22 + numK(tw, 60) * 100 + (p.small ? 13 : 20)), p.small ? 9.5 : 12.5, { max: tw - 4, bg: sel ? C.braise : C.chaux, z: 470 }); p.hot(q.x, q.y - h * 0.2, sw, h * 1.5, { defi: w.mine! - place }); }
      else if (s.me) p.hot(q.x, q.y - h * 0.2, sw, h * 1.5, { garde: true });
      p.name1(s, q.x, q.y - h * 0.99 - (p.small ? 7 : 11), p.small ? 9.5 : 12.5, { max: tw - 3 });
    }
  },
  tell(p, ev) {
    const { w, h, from, fit, at } = stairs(p), out: Beat[] = [], seen = (i: number) => { const k = w.order.indexOf(i); return k >= from && k < from + fit; }, head = (i: number) => { const q = p.at(`j${i}`); return { x: q.x, y: q.y - h * 0.6 }; };
    for (const e of [...ev].sort((x, y) => Number(x.s === p.m.me || x.o === p.m.me) - Number(y.s === p.m.me || y.o === p.m.me))) {
      if (e.s === undefined || !seen(e.s)) continue; const s = seatOf(p.m, e.s), o = seatOf(p.m, e.o), main = s.me || o.me;
      if (e.k === "depasse" && seen(o.i)) { const A = p.at(`j${s.i}`), B = p.at(`j${o.i}`); out.push({ b: "sound", n: "monte" }, pose(s, { pose: "course", n: w.order.indexOf(s.i) + 1, bib: s.me ? BIB[0] : BIB[1], aura: main ? 2 : 0, glow: C.braise }), { b: "move", id: `j${s.i}`, to: { x: B.x, y: B.y }, ms: main ? 460 : 240, with: true }, { b: "move", id: `j${o.i}`, to: { x: A.x, y: A.y }, ms: main ? 460 : 240 }); if (main) out.push({ b: "ring", at: { x: B.x, y: B.y - h * 0.5 }, c: s.me ? C.citron : C.braise, size: p.W * 0.4, with: true }, { b: "cry", t: s.me ? `${p.m.words.rank} ${e.n}` : p.m.words.passed!, bg: s.me ? C.citron : C.nuit, c: s.me ? C.nuit : C.braise }); }
      if (e.k === "repousse" || e.k === "devance") out.push({ b: "sound", n: "impact" }, { b: "ring", at: head(o.i), c: C.ciel, with: true }, { b: "pop", at: head(s.i), t: "↑", c: C.citron, with: !main });
      if (e.k === "defi-rate" || e.k === "loupe") out.push(pose(s, { pose: "genou", n: w.order.indexOf(s.i) + 1, bib: s.me ? BIB[0] : BIB[1] }), { b: "pop", at: head(s.i), t: "×", c: C.braise, with: !main });
      if (e.k === "tient" && s.me) out.push({ b: "sound", n: "foule" }, { b: "cry", t: p.m.words.holds!, bg: C.citron, c: C.nuit });
    }
    void at; return out;
  },
};
