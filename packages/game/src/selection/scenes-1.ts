/** Les scènes des trois premiers modes : la salle, le mur, le match. */
import type { CentView, PremiereView, TroisView } from "@p2/pedagogy/client";
import { reach, type Shot } from "@p2/pedagogy/client";
import { type Beat, type Plan, type Scene, type SceneEvent, pose, seatOf } from "./plan";
import { BIB, C, targetSvg } from "./piste";
import { field, room, wall } from "./terrain";

// ───────── Première Sélection ─────────
const ringOf = (p: Plan) => ({ cx: p.W / 2, cy: p.H * 0.6, rx: Math.min(p.W * 0.47, 460), ry: p.H * 0.31 });
function circle(p: Plan) {
  const w = p.m.world as PremiereView, c = ringOf(p), on = p.m.seats.filter((s) => w.players[s.i]!.in), n = on.length, me = Math.max(0, on.findIndex((s) => s.me)), size = Math.min(p.H * 0.36, (c.rx * 3.4) / Math.max(5, n), p.small ? 104 : 190), at = new Map<number, { x: number; y: number }>();
  // le joueur est toujours devant, au bord de la salle ; les autres font le cercle
  on.forEach((s, k) => { const a = Math.PI / 2 + ((k - me) / n) * 2 * Math.PI, j = n > 14 && k % 2 ? 0.6 : 0.82; at.set(s.i, { x: c.cx + Math.cos(a) * c.rx * j, y: c.cy + Math.sin(a) * c.ry * j + size * 0.16 }); });
  return { w, c, on, size, at };
}
export const premiereScene: Scene = {
  draw(p) {
    const { w, c, on, size, at } = circle(p), pick = p.m.pick as { on?: number; act?: string } | null;
    p.img("fond", `salle:${p.W}:${p.H}`, room(p.W, p.H, c), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    p.led("gong", w.left === null ? "?" : String(w.left), c.cx, c.cy - c.ry - 26, p.small ? 26 : 40, { on: w.left === 1 ? C.braise : C.citron });
    const tags = on.length <= 10;
    for (const s of on) {
      const q = at.get(s.i)!, pl = w.players[s.i]!, hold = w.balls.includes(s.i), aim = w.targets.includes(s.i), mine = pick?.on === s.i;
      p.body(s, q.x, q.y, size * (s.me ? 1.1 : 1), { pose: hold ? "balle" : s.me ? "garde" : s.i % 2 ? "pret" : "bras", bib: s.me ? BIB[0] : BIB[1], aura: mine ? 3 : hold ? 2 : 0, glow: mine ? C.citron : C.braise, flip: q.x > c.cx, a: pl.away && !mine ? 0.45 : 1 });
      if (hold) p.ball(`balle${s.i}`, q.x + (q.x > c.cx ? -1 : 1) * size * 0.04, q.y - size * 0.46, size * 0.24, { hot: true, z: 340 + Math.round(q.y / 10) });
      if (aim) { p.tag(`mat${s.i}`, p.subject(pl.subject), q.x, q.y + 9, p.small ? 10.5 : 14, { max: tags ? (p.small ? 84 : 150) : 60, bg: mine ? C.citron : C.chaux, z: 470 }); p.hot(q.x, q.y - size * 0.45, size * 0.7, size, { on: s.i }); }
      else if (tags || s.me) p.name1(s, q.x, q.y + 9, p.small ? 10.5 : 13, { max: p.small ? 70 : 120 });
    }
    // ceux qui sont sortis regardent depuis les gradins
    const out = p.m.seats.filter((s) => !w.players[s.i]!.in), bw = Math.min(p.small ? 26 : 40, (p.W * 0.9) / Math.max(1, out.length));
    out.forEach((s, k) => p.bust(s, (k % 2 ? p.W - 14 - bw / 2 - Math.floor(k / 2) * bw : 14 + bw / 2 + Math.floor(k / 2) * bw), p.small ? 48 : 70, bw * 0.96, { out: true, ring: C.nuit3 }));
  },
  tell(p, ev, next) {
    const { size } = circle(p), out: Beat[] = [], hand = (i: number) => { const q = p.at(`j${i}`); return { x: q.x, y: q.y - size * 0.46 }; }, nw = next.world as PremiereView;
    for (const e of ev) {
      const a = seatOf(p.m, e.s), b = seatOf(p.m, e.o);
      if (e.k === "passe" || e.k === "attrape" || e.k === "paree" || e.k === "rebond") {
        out.push({ b: "move", id: `balle${a.i}`, to: { a: 0 }, ms: 1, with: true }, { b: "sound", n: "tir" }, { b: "ball", from: hand(a.i), to: hand(b.i), hot: true, size: size * 0.24, ms: 380 });
        if (e.k === "paree" || e.k === "rebond") out.push({ b: "ring", at: hand(b.i), c: C.ciel, with: true }, { b: "sound", n: "impact" }, { b: "ball", from: hand(b.i), to: hand(a.i), hot: true, size: size * 0.24, ms: 320 }, { b: "move", id: `balle${a.i}`, to: { a: 1 }, ms: 1 });
        else out.push({ b: "ring", at: hand(b.i), c: C.braise, with: true }, { b: "sound", n: "feu" }, { ...pose(b, { pose: "balle", bib: b.me ? BIB[0] : BIB[1], aura: 2, glow: C.braise }) }, { b: "wait", ms: 160 });
      }
      if (e.k === "rate") out.push({ b: "sound", n: "rate" }, { b: "pop", at: hand(a.i), t: "×", c: C.braise });
      if (e.k === "loupe") out.push(pose(a, { pose: "genou", bib: a.me ? BIB[0] : BIB[1] }), { b: "pop", at: hand(a.i), t: "×", c: C.braise, with: !a.me });
      if (e.k === "provoque") out.push({ b: "pop", at: hand(a.i), t: `+${e.n}`, c: C.citron, with: true });
      if (e.k === "gong") out.push({ b: "sound", n: "gong" }, { b: "shake", n: 8 }, { b: "flash", c: C.braise }, { b: "wait", ms: 260 });
      if (e.k === "sorti") { const s = a; out.push(pose(s, { pose: "genou", bib: s.me ? BIB[0] : BIB[1] }), { b: "cry", t: `${s.me ? p.m.words.youOut : p.m.words.out}`, bg: C.nuit, c: C.braise }, { b: "move", id: `j${s.i}`, to: { x: p.W / 2, y: ringOf(p).cy - ringOf(p).ry + 6, a: 0, s: 0.3 }, ms: 520 }); }
      if (e.k === "salle") out.push({ b: "cry", t: `${p.m.words.room} ${e.n}`, bg: C.citron, c: C.nuit });
    }
    if (nw.players.some((x) => x.in) && ev.some((e) => e.k === "gong") && !ev.some((e) => e.k === "salle")) out.push({ b: "sound", n: "foule" });
    return out;
  },
};

// ───────── Sélection des 100 ─────────
const frameOf = (p: Plan) => { const s = Math.min(p.H * 0.74, p.W * (p.small ? 0.66 : 0.43)), x = p.small ? p.W - s - p.W * 0.05 : p.W * 0.26; return { x, y: p.H * 0.09, s }; };
export const centScene: Scene = {
  draw(p) {
    const w = p.m.world as CentView, b = frameOf(p), cell = b.s / 10, me = p.m.me === null ? null : p.m.seats[p.m.me]!, pick = p.m.pick as { at?: number; tir?: number } | null, aimed = new Set(pick?.at === undefined ? [] : reach(pick.at, (pick.tir ?? 0) as Shot, w.hot));
    p.img("fond", `mur:${p.W}:${p.H}`, wall(p.W, p.H, b), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    if (w.wall) [...w.wall].forEach((c, i) => {
      const x = b.x + (i % 10 + 0.5) * cell, y = b.y + (Math.floor(i / 10) + 0.5) * cell, kind = c === "0" ? null : aimed.has(i) ? "visee" : c === "2" ? "blindee" : "libre";
      if (kind) p.img(`c${i}`, `cible:${kind}`, targetSvg(kind), x, y, { h: cell * 0.94, z: 110 }); else if (aimed.has(i)) p.img(`c${i}`, "cible:tombee", targetSvg("tombee"), x, y, { h: cell * 0.8, z: 105 });
      if (p.m.can) p.items.push({ k: "hot", x, y, w: cell, h: cell, choice: { at: i } });
    });
    const foot = b.y + b.s * 1.05 + p.H * 0.1, h = p.H * (p.small ? 0.5 : 0.46), mx = p.small ? b.x * 0.42 : b.x * 0.62;
    if (me) { p.body(me, mx, Math.min(p.H - 6, foot + 10), h, { pose: w.hot ? "course" : "pret", aura: w.hot ? 3 : 0, glow: C.braise }); p.ball("ballon", mx + h * 0.32, Math.min(p.H - 14, foot + 2), h * 0.17, { hot: w.hot, z: 420 }); const d = w.players[me.i]!; p.led("compte", String(d.down).padStart(3, "0"), mx + (p.small ? 4 : 0), p.H * 0.13, p.small ? 32 : 54, { on: C.citron }); for (let k = 0; k < w.streak; k++) p.box(`serie${k}`, mx + (k - (w.streak - 1) / 2) * 16 - 6, p.H * 0.13 + (p.small ? 24 : 38), 12, 5, w.hot || k < w.run ? C.braise : C.nuit3, { z: 150 }); }
    if (!me) { // depuis les gradins : le tableau de tous les murs, posé sur l'échafaudage
      const list = [...p.m.seats].sort((x, y) => w.players[y.i]!.down - w.players[x.i]!.down).slice(0, 10), st = Math.min(b.s / list.length, p.small ? 34 : 58), w0 = b.s - st * 1.3;
      list.forEach((s, k) => { const y = b.y + (k + 0.5) * st, d = w.players[s.i]!; p.bust(s, b.x + st * 0.5, y, st * 0.84, { bib: BIB[1], ring: d.hot ? C.braise : C.chaux }); p.txt(`n${s.i}`, s.short, b.x + st * 1.15, y - st * 0.18, Math.max(10, st * 0.26), { ox: 0, max: w0 * 0.7 }); p.txt(`v${s.i}`, String(d.down), b.x + b.s, y - st * 0.18, Math.max(11, st * 0.3), { ox: 1, c: C.citron }); p.box(`f${s.i}`, b.x + st * 1.15, y + st * 0.12, w0, st * 0.16, C.terre3, { z: 140 }); p.box(`g${s.i}`, b.x + st * 1.15, y + st * 0.12, Math.max(1, (w0 * Math.min(100, d.down)) / 100), st * 0.16, d.level > 1 ? C.citron : C.ciel, { z: 141 }); });
      return;
    }
    // les autres murs : une barre par joueur, le premier en haut
    const rows = p.m.seats.filter((s) => !s.me).sort((x, y) => w.players[y.i]!.down - w.players[x.i]!.down).slice(0, p.small ? 5 : 9), lx = p.small ? 8 : b.x + b.s + p.W * 0.055, lw = p.small ? b.x - 26 : p.W - lx - 24, top = p.small ? p.H * 0.27 : p.H * 0.12, step = p.small ? 0 : Math.min(58, (p.H * 0.62) / Math.max(1, rows.length));
    if (!p.small) rows.forEach((s, k) => { const y = top + k * step, d = w.players[s.i]!; p.bust(s, lx + step * 0.42, y + step * 0.42, step * 0.84, { bib: BIB[1], ring: d.hot ? C.braise : C.chaux }); p.txt(`n${s.i}`, s.short, lx + step, y + step * 0.26, 13, { ox: 0, max: lw - step - 40 }); p.txt(`v${s.i}`, String(d.down), lx + lw, y + step * 0.26, 14, { ox: 1, c: C.citron }); p.box(`f${s.i}`, lx + step, y + step * 0.5, lw - step, 9, C.nuit3, { z: 140 }); p.box(`g${s.i}`, lx + step, y + step * 0.5, Math.max(1, ((lw - step) * Math.min(100, d.down)) / 100), 9, d.level > 1 ? C.citron : C.ciel, { z: 141 }); });
  },
  tell(p, ev, next) {
    const b = frameOf(p), cell = b.s / 10, me = p.m.me, out: Beat[] = [], mine = ev.filter((e) => e.s === me), shot = mine.find((e) => e.k === "tir" || e.k === "enflamme" || e.k === "tir-rate"), w = p.m.world as CentView, nw = next.world as CentView;
    if (shot?.k === "tir-rate" && me !== null) out.push(pose(p.m.seats[me]!, { pose: "genou" }), { b: "sound", n: "rate" }, { b: "pop", at: { x: p.at("ballon").x, y: p.at("ballon").y - p.H * 0.16 }, t: "×", c: C.braise, size: 30 }, { b: "wait", ms: 240 });
    else if (shot && me !== null) {
      const x = b.x + ((shot.t! % 10) + 0.5) * cell, y = b.y + (Math.floor(shot.t! / 10) + 0.5) * cell, s = p.m.seats[me]!, area = reach(shot.t!, Number(shot.x) as Shot, w.hot);
      out.push(pose(s, { pose: "frappe", aura: w.hot ? 3 : 0, glow: C.braise }), { b: "sound", n: "tir" }, { b: "move", id: "ballon", to: { a: 0 }, ms: 1 }, { b: "ball", from: p.at("ballon"), to: { x, y }, hot: w.hot, size: cell * 1.5, ms: 360, high: 60 });
      out.push({ b: "sound", n: "impact" }, { b: "ring", at: { x, y }, c: C.citron, size: cell * (Number(shot.x) + 2) * 2.4, with: true }, { b: "shake", n: 4 + Number(shot.x) * 3 });
      for (const i of area) if (w.wall?.[i] === "1") out.push({ b: "move", id: `c${i}`, to: { y: p.H + 20, r: (i * 53) % 200, a: 0.2 }, ms: 420, ease: "Quad.easeIn", with: true });
      out.push({ b: "pop", at: { x, y }, t: `+${shot.n}`, c: C.citron, size: 26 }, { b: "wait", ms: 200 });
    }
    if (mine.some((e) => e.k === "feu")) out.push({ b: "sound", n: "feu" }, { b: "cry", t: p.m.words.fire!, bg: C.braise, c: C.nuit });
    const lvl = mine.find((e) => e.k === "niveau"); if (lvl) out.push({ b: "sound", n: "victoire" }, { b: "cry", t: `${p.m.words.level} ${lvl.n}`, bg: C.citron, c: C.nuit });
    void nw; return out;
  },
};

// ───────── Match 3 contre 3 ─────────
/** Places sur le terrain : l'équipe qui attaque monte à mesure que l'action se construit. */
function pitch(p: Plan) {
  const w = p.m.world as TroisView, y0 = p.H * 0.33, atk = p.m.seats.filter((s) => s.team === w.side), def = p.m.seats.filter((s) => s.team !== w.side), up = Math.min(1, (w.chain.length - 1) / Math.max(1, w.need - 1)), size = p.H * (p.small ? 0.36 : 0.34), at = new Map<number, { x: number; y: number; k: number }>();
  const spread = (i: number, n: number) => (n === 1 ? 0 : (i / (n - 1)) * 2 - 1), depth = (t: number) => ({ y: y0 + (p.H - y0) * t, k: 0.62 + 0.5 * t });
  // chaque joueur garde son couloir, le porteur est le plus avancé
  atk.forEach((s, i) => { const t = (s.i === w.ball ? 0.7 : 0.84) - up * 0.26, d = depth(t); at.set(s.i, { x: p.W * (0.5 + spread(i, atk.length) * (0.32 + 0.06 * (1 - up))), y: d.y + (i % 2 ? 0 : p.H * 0.03), k: d.k }); });
  def.forEach((s, i) => { const d = depth(0.2 - (w.ready ? 0.07 : 0) + (i % 2 ? 0.05 : 0)); at.set(s.i, { x: p.W * (0.5 + spread(i, def.length) * (w.ready ? 0.17 : 0.24) + (def.length === 3 && i === 1 ? 0.09 : 0)), y: d.y, k: d.k }); });
  return { w, y0, size, at, atk, def };
}
export const troisScene: Scene = {
  draw(p) {
    const { w, y0, size, at, atk } = pitch(p), pick = p.m.pick as { pass?: number; mark?: number; shoot?: boolean; guard?: boolean; act?: string } | null;
    p.img("fond", `terrain:${p.W}:${p.H}:${w.side}`, field(p.W, p.H, y0, BIB[1 - w.side]!), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    p.led("score0", String(w.goals[0]), p.W * 0.5 - (p.small ? 100 : 170), p.small ? 24 : 40, p.small ? 30 : 52, { on: BIB[0] }); p.led("score1", String(w.goals[1]), p.W * 0.5 + (p.small ? 100 : 170), p.small ? 24 : 40, p.small ? 30 : 52, { on: BIB[1] });
    for (const s of p.m.seats) {
      const q = at.get(s.i)!, h = size * q.k, hold = s.i === w.ball, friend = p.m.me !== null && s.team === p.m.seats[p.m.me]!.team, sel = pick?.pass === s.i || pick?.mark === s.i || (s.me && (pick?.shoot || pick?.guard || !!pick?.act)), attacking = s.team === w.side;
      p.body(s, q.x, q.y, h, { pose: hold ? "pret" : attacking ? "course" : w.ready ? "garde" : "pret", bib: BIB[s.team as 0 | 1], aura: sel ? 2 : 0, glow: C.chaux, flip: q.x > p.W / 2 });
      if (hold) p.ball("ballon", q.x + h * 0.2 * (q.x > p.W / 2 ? -1 : 1), q.y - 4, h * 0.17, { hot: w.boost, z: 345 + Math.round(q.y / 10) });
      p.name1(s, q.x, q.y + 9, p.small ? 10.5 : 13, { max: p.small ? 74 : 130 });
      if (w.role === "porteur" && friend && !s.me) p.hot(q.x, q.y - h * 0.45, h * 0.6, h, { pass: s.i }); if (w.role === "defense" && attacking) p.hot(q.x, q.y - h * 0.45, h * 0.6, h, { mark: s.i });
      if (w.chain.includes(s.i)) p.box(`relais${s.i}`, q.x - 14, q.y + (p.small ? 19 : 22), 28, 4, BIB[w.side as 0 | 1], { z: 460 });
    }
    const gy = y0 * 0.72; if (w.role === "porteur" && w.ready) p.hot(p.W / 2, gy, p.W * 0.34, y0 * 0.7, { shoot: true }); if (w.role === "defense") p.hot(p.W / 2, gy, p.W * 0.34, y0 * 0.6, { guard: true });
    if (w.ready) p.tag("ouvert", p.m.words.open!, p.W / 2, gy, p.small ? 13 : 20, { bg: pick?.shoot || pick?.guard ? C.citron : C.chaux, z: 250 });
    void atk;
  },
  tell(p, ev) {
    const { at, size, y0, w } = pitch(p), out: Beat[] = [], foot = (i: number) => { const q = at.get(i) ?? { x: p.W / 2, y: p.H / 2, k: 1 }; return { x: q.x, y: q.y - size * q.k * 0.1 }; }, goal = { x: p.W / 2 + p.W * 0.07, y: y0 * 0.66 }, d = size * 0.16, from = w.ball, hide: Beat = { b: "move", id: "ballon", to: { a: 0 }, ms: 1 };
    const over = (i: number) => { const q = at.get(i) ?? { x: p.W / 2, y: p.H / 2, k: 1 }; return { x: q.x, y: q.y - size * q.k * 0.74 }; };
    const run = (s: ReturnType<typeof seatOf>, k: "frappe" | "plonge" | "gagne" | "genou"): Beat => pose(s, { pose: k, bib: BIB[s.team as 0 | 1], flip: (at.get(s.i)?.x ?? 0) > p.W / 2 });
    for (const e of ev as SceneEvent[]) {
      const a = seatOf(p.m, e.s), b = seatOf(p.m, e.o);
      if (e.k === "passe" || e.k === "passe-lancee" || e.k === "controle-rate") out.push(run(a, "frappe"), { b: "sound", n: "tir" }, hide, { b: "ball", from: foot(a.i), to: foot(b.i), size: d, high: 26, ms: 420 }, ...(e.k === "controle-rate" ? [{ b: "pop", at: foot(b.i), t: "…", c: C.braise } as Beat] : [{ b: "ring", at: foot(b.i), c: BIB[w.side as 0 | 1], with: true } as Beat, { b: "pop", at: foot(b.i), t: `${e.n}/${w.need}`, c: BIB[w.side as 0 | 1] } as Beat]));
      // celui qui rate se voit avant la suite : mauvais contrôle, passe ou tir manqué
      if ((e.k === "interception" || e.k === "controle-rate" || e.k === "recupere") && e.o !== undefined) out.push(run(b, "genou"), { b: "pop", at: over(b.i), t: "×", c: C.braise, with: true });
      if (e.k === "interception" || e.k === "recupere") out.push(...(e.k === "recupere" ? [run(a, "plonge"), { b: "move", id: `j${a.i}`, to: { x: foot(from).x + size * 0.2, y: foot(from).y }, ms: 280 } as Beat] : [run(seatOf(p.m, from), "frappe")]), hide, { b: "ball", from: foot(from), to: foot(a.i), size: d, high: 20, ms: 380 }, { b: "sound", n: "impact" }, { b: "ring", at: foot(a.i), c: BIB[a.team as 0 | 1], with: true }, { b: "cry", t: p.m.words.steal!, bg: BIB[a.team as 0 | 1], c: C.nuit });
      if (e.k === "loupe") out.push(run(a, "genou"), { b: "pop", at: over(a.i), t: "×", c: C.braise, with: !a.me });
      if (e.k === "passe-ratee") out.push(run(a, "genou"), { b: "sound", n: "rate" }, { b: "pop", at: over(a.i), t: "×", c: C.braise });
      if (e.k === "tir-ouvert") out.push({ b: "sound", n: "foule" });
      if (e.k === "but") out.push(run(a, "frappe"), { b: "sound", n: "tir" }, hide, { b: "ball", from: foot(a.i), to: goal, size: d, hot: true, high: 40, ms: 460 }, { b: "sound", n: "but" }, { b: "shake", n: 12 }, { b: "ring", at: goal, c: BIB[a.team as 0 | 1], size: p.W * 0.5, with: true }, { b: "flash", c: C.chaux }, run(a, "gagne"), { b: "cry", t: p.m.words.goal!, bg: BIB[a.team as 0 | 1], c: C.nuit });
      if (e.k === "arret") out.push(run(b, "frappe"), { b: "sound", n: "tir" }, hide, run(a, "plonge"), { b: "move", id: `j${a.i}`, to: { x: goal.x, y: y0 + 12 }, ms: 260, with: true }, { b: "ball", from: foot(b.i), to: goal, size: d, high: 40, ms: 420 }, { b: "sound", n: "impact" }, { b: "ring", at: goal, c: BIB[a.team as 0 | 1] }, { b: "cry", t: p.m.words.save!, bg: BIB[a.team as 0 | 1], c: C.nuit });
      if (e.k === "tir-rate") out.push(run(a, "genou"), { b: "sound", n: "rate" }, { b: "pop", at: over(a.i), t: "×", c: C.braise });
    }
    return out;
  },
};
