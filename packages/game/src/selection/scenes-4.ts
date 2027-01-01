/** Le tunnel, la cage, la lave : trois modes où l'on regarde quelqu'un dans les yeux. */
import type { DoubleView, PacteView, VolView } from "@p2/pedagogy/client";
import { type Beat, type Plan, type Scene, type SceneSeat, pose, seatOf } from "./plan";
import { MASK, brazier, stone, talentSvg } from "./objets";
import { BIB, C, ringSvg } from "./piste";
import { cage, lava, tunnel } from "./terrain-2";

// ───────── Vol de Talent ─────────
export const volScene: Scene = {
  draw(p) {
    const w = p.m.world as VolView, a = p.m.me ?? 0, b = w.foe ?? w.players[a]!.foe, A = p.m.seats[a]!, B = p.m.seats[b]!, pick = p.m.pick as { act?: string; tech?: string | null } | null, h = p.H * 0.66, y = p.H * 0.955, d = p.small ? 33 : 54, led = p.small ? 32 : 58;
    p.img("fond", `tunnel:${p.W}:${p.H}`, tunnel(p.W, p.H), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    p.body(A, p.W * 0.25, y, h, { pose: pick?.act === "garde" ? "garde" : pick?.act === "attaque" ? "course" : "pret", bib: BIB[0], aura: pick?.tech ? 2 : 0, glow: C.citron });
    p.body(B, p.W * 0.75, y, h, { pose: "pret", bib: BIB[1], flip: true });
    p.name1(A, p.W * 0.25, y + 6, p.small ? 11 : 16, { max: p.W * 0.3 }); p.name1(B, p.W * 0.75, y + 6, p.small ? 11 : 16, { max: p.W * 0.3 });
    p.led("s0", String(w.players[a]!.score), p.W / 2 - led * 0.72, p.small ? 24 : 42, led, { on: BIB[0] }); p.led("s1", String(w.players[b]!.score), p.W / 2 + led * 0.72, p.small ? 24 : 42, led, { on: BIB[1] });
    // les techniques en main, de chaque côté ; la sienne se touche pour s'en servir
    const bag = w.bag.length ? w.bag : [{ id: w.players[a]!.sign, used: false }], theirs = w.theirs.length ? w.theirs : [{ id: w.players[b]!.sign, used: false }], put = (list: typeof bag, k: 0 | 1) => list.slice(0, 6).forEach((t, i) => { const x = k ? p.W - d * 0.62 - (i % 3) * d * 1.04 : d * 0.62 + (i % 3) * d * 1.04, yy = d * 0.62 + Math.floor(i / 3) * d * 1.04, sel = !k && pick?.tech === t.id; p.img(`t${k}${t.id}`, `talent:${t.id}:${t.used}`, talentSvg(t.id, t.used), x, yy, { h: d * (sel ? 1.16 : 1), z: sel ? 480 : 470 }); if (!k && !t.used && w.bag.length) p.hot(x, yy, d, d, { act: pick?.act ?? "attaque", tech: t.id }); });
    put(bag, 0); put(theirs, 1);
    const others = p.m.seats.filter((s) => s.i !== a && s.i !== b).slice(0, p.small ? 6 : 12), q = p.small ? 21 : 34; others.forEach((s, k) => p.bust(s, p.W / 2 + (k - (others.length - 1) / 2) * q, p.H * 0.62, q * 0.94, { bib: C.cendre, ring: w.players[s.i]!.wins >= w.need ? C.citron : C.nuit3, z: 150 }));
  },
  tell(p, ev, next) {
    const w = p.m.world as VolView, a = p.m.me ?? 0, b = w.foe ?? w.players[a]!.foe, h = p.H * 0.66, out: Beat[] = [], show = (i?: number) => i === a || i === b, chest = (i: number) => ({ x: p.W * (i === a ? 0.25 : 0.75), y: p.H * 0.955 - h * 0.55 }), bib = (i: number) => BIB[i === a ? 0 : 1]!, look = (s: SceneSeat, o: object) => pose(s, { bib: bib(s.i), flip: s.i !== a, ...o }), badge = (i: number, t: string) => `t${i === a ? 0 : 1}${t}`; void next;
    for (const e of ev) {
      if (e.k === "match") { out.push({ b: "cry", t: `${p.m.words.match} ${e.n}`, bg: C.chaux, c: C.nuit }); continue; }
      if (!show(e.s)) continue; const s = seatOf(p.m, e.s), foe = s.i === a ? b : a;
      if (e.k === "technique" && p.has(badge(s.i, e.x!))) out.push({ b: "sound", n: "feu" }, { b: "move", id: badge(s.i, e.x!), to: { x: chest(s.i).x, y: chest(s.i).y, s: 1.9 }, ms: 280 }, { b: "ring", at: chest(s.i), c: bib(s.i), size: h, with: true }, { b: "move", id: badge(s.i, e.x!), to: { a: 0, s: 3 }, ms: 200 });
      if (e.k === "eteinte" && p.has(badge(s.i, e.x!))) out.push({ b: "sound", n: "brise" }, { b: "move", id: badge(s.i, e.x!), to: { r: 40, a: 0, y: p.H * 0.5 }, ms: 300 }, { b: "pop", at: chest(s.i), t: "…", c: C.chaux });
      if (e.k === "touche") out.push(look(s, { pose: "frappe" }), { b: "sound", n: "tir" }, { b: "ball", from: chest(s.i), to: chest(foe), hot: (e.n ?? 0) > 3, size: h * 0.13, high: 26, ms: 280 }, { b: "sound", n: "impact" }, { b: "ring", at: chest(foe), c: C.braise, with: true }, { b: "pop", at: chest(s.i), t: `+${e.n}`, c: bib(s.i), size: p.small ? 24 : 36 });
      if (e.k === "garde") out.push(look(s, { pose: "garde", aura: 2 }), { b: "pop", at: chest(s.i), t: `+${e.n}`, c: bib(s.i) });
      if (e.k === "bloque") out.push({ b: "sound", n: "impact" }, { b: "ring", at: chest(foe), c: C.ciel, with: true }, { b: "pop", at: chest(s.i), t: "0", c: C.chaux });
      if (e.k === "rate") out.push(look(s, { pose: "genou" }), { b: "sound", n: "rate" }, { b: "pop", at: chest(s.i), t: "×", c: C.braise });
      if (e.k === "gagne") out.push({ b: "sound", n: "foule" }, look(s, { pose: "gagne", aura: 3 }), look(p.m.seats[foe]!, { pose: "genou" }), { b: "wait", ms: 220 });
      if (e.k === "vole") { const id = `t${s.i === a ? 1 : 0}${e.x}`; if (p.has(id)) out.push({ b: "move", id, to: { x: p.W / 2, y: p.H * 0.4, s: 2.6, a: 1, r: 0 }, ms: 420, ease: "Back.easeOut" }, { b: "sound", n: "monte" }, { b: "move", id, to: { x: chest(s.i).x, y: chest(s.i).y, s: 1.2 }, ms: 320 }); out.push({ b: "cry", t: s.i === a ? p.m.words.taken! : p.m.words.lost!, bg: bib(s.i), c: C.nuit }); }
      if (e.k === "nul") out.push({ b: "cry", t: p.m.words.tie!, bg: C.chaux, c: C.nuit });
    }
    return out;
  },
};

// ───────── Double Élimination ─────────
function box(p: Plan) {
  const w = p.m.world as DoubleView, side = p.small ? p.W * 0.15 : p.W * 0.17, g = { w: p.W - side * 2 - p.W * 0.04, h: p.H * 0.44, x: 0, y: p.H * 0.1 }; g.w = Math.min(g.w, g.h * 2.7); g.x = (p.W - g.w) / 2;
  // sans match à jouer, on regarde le premier qui se joue
  const pairs = w.players.flatMap((x, i) => (x.foe !== null && x.losses < 2 && i < x.foe ? [[i, x.foe] as const] : [])), mine = p.m.me !== null && w.foe !== null ? ([p.m.me, w.foe] as const) : null, [a, b] = mine ?? pairs[0] ?? [p.m.me ?? w.high[0] ?? 0, w.high[0] === (p.m.me ?? 0) ? w.low[0] ?? 0 : w.high[0] ?? 0];
  const corner = (k: number) => ({ x: g.x + (g.w * (k + 0.5)) / 3, y: g.y + g.h * 0.42 }), low = (k: number) => ({ x: p.W * (0.3 + k * 0.2), y: p.H * 1.04 });
  return { w, g, side, a, b, corner, low, foot: g.y + g.h, me: { x: p.W * 0.34, y: p.H * 0.985, h: p.H * 0.45 }, live: !!mine || pairs.length > 0 };
}
export const doubleScene: Scene = {
  draw(p) {
    const { w, g, side, a, b, corner, foot, me, live } = box(p), A = p.m.seats[a]!, B = p.m.seats[b]!, pick = p.m.pick as { tir?: number; garde?: number; fort?: boolean } | null, led = p.small ? 26 : 46;
    p.img("fond", `cage:${p.W}:${p.H}`, cage(p.W, p.H, g), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    // les deux tableaux, de chaque côté : le haut à gauche, le bas à droite
    for (const [k, list, word, c] of [[0, w.high, p.m.words.high!, C.citron], [1, w.low, p.m.words.low!, C.braise]] as const) {
      const cx = k ? p.W - side / 2 : side / 2, q = Math.min(p.small ? 25 : 42, (p.H * 0.72) / Math.max(4, Math.ceil(list.length / (list.length > 6 ? 2 : 1)))), two = list.length > 6; p.tag(`tab${k}`, word, cx, p.small ? 14 : 24, p.small ? 9.5 : 14, { bg: c, max: side - 4, z: 300 });
      list.slice(0, 16).forEach((i, n) => { const s = p.m.seats[i]!; p.bust(s, cx + (two ? (n % 2 ? 1 : -1) * q * 0.52 : 0), (p.small ? 34 : 60) + q * (Math.floor(n / (two ? 2 : 1)) + 0.5), q * 0.92, { bib: s.me ? BIB[0] : C.cendre, ring: i === a || i === b ? c : s.me ? C.chaux : C.nuit3, z: 210 }); });
    }
    if (a !== b) {
      p.body(B, p.W / 2, foot + 5, g.h * 0.97, { pose: "garde", bib: BIB[1], z: 260 }); p.name1(B, p.W / 2, foot + (p.small ? 12 : 18), p.small ? 10 : 14, { max: g.w * 0.5 });
      p.body(A, me.x, me.y, me.h, { pose: pick?.tir !== undefined ? "course" : "pret", bib: BIB[0], aura: pick?.fort ? 3 : 0, glow: C.braise, z: 420 }); p.name1(A, me.x, me.y - 3, p.small ? 10.5 : 15, { max: p.W * 0.3 }); p.ball("ballon", me.x + me.h * 0.42, me.y - 9, me.h * 0.17, { hot: pick?.fort });
    } else p.body(A, p.W / 2, me.y, me.h, { pose: "bras", bib: BIB[0], z: 420 });
    if (live && a !== b) { const ga = w.players[a]!.goals, gb = w.players[b]!.goals; p.led("s0", String(ga), p.W * 0.66, p.H * 0.82, led, { on: BIB[0] }); p.led("s1", String(gb), p.W * 0.66 + led * 1.1, p.H * 0.82, led, { on: BIB[1] }); }
    if (w.rest) p.word("repos", p.m.words.rest!, p.W * 0.7, p.H * 0.69, p.small ? 24 : 44, { max: p.W * 0.42 });
    w.corners.forEach((c, k) => { const q = corner(k), on = pick?.tir === k; p.tag(`coin${k}`, p.subject(c.subject), q.x, g.y + (p.small ? 13 : 22), p.small ? 10.5 : 16, { max: g.w / 3 - 5, bg: on ? C.citron : C.chaux, z: 470 }); if (on) p.img("visee", `anneau:${C.citron}`, ringSvg(C.citron), q.x, q.y + g.h * 0.1, { h: g.h * 0.44, z: 250 }); if (w.foe !== null) p.hot(q.x, g.y + g.h / 2, g.w / 3, g.h, { tir: k, garde: pick?.garde ?? 1, fort: pick?.fort ?? false }); });
  },
  tell(p, ev) {
    const { w, g, a, b, corner, low, me } = box(p), out: Beat[] = [], show = (i?: number) => i === a || i === b, A = p.m.seats[a]!, B = p.m.seats[b]!, foot = { x: me.x + me.h * 0.42, y: me.y - 9 }, mid = { x: p.W / 2, y: g.y + g.h * 0.7 };
    for (const e of ev) {
      if (!show(e.s)) { if (e.k === "sorti" && p.m.me === e.s) out.push({ b: "cry", t: p.m.words.youOut!, bg: C.nuit, c: C.braise }); continue; }
      const mine = e.s === a, k = e.t ?? 1, saved = e.k === "arret" || e.k === "contre";
      // qui tire ? pour un arrêt, c'est l'autre
      const shooter = saved ? !mine : mine, to = shooter ? corner(k) : low(k), from = shooter ? foot : mid;
      // raté : le ballon reste au pied, rien ne part
      if (e.k === "a-cote") out.push(shooter ? pose(A, { pose: "genou", bib: BIB[0] }) : pose(B, { pose: "genou", bib: BIB[1], flip: true }), { b: "sound", n: "rate" }, { b: "pop", at: shooter ? { x: me.x, y: me.y - me.h * 0.6 } : { x: p.W * 0.7, y: p.H * 0.45 }, t: "×", c: C.braise, size: p.small ? 20 : 32 });
      if (e.k === "but" || e.k === "but-appuye" || saved) {
        const hot = e.k === "but-appuye";
        out.push(shooter ? pose(A, { pose: "frappe", bib: BIB[0], aura: hot ? 3 : 0, glow: C.braise }) : pose(B, { pose: "frappe", bib: BIB[1], flip: true }), { b: "sound", n: "tir" });
        if (saved) out.push(shooter ? pose(B, { pose: "plonge", bib: BIB[1], flip: k === 0 }) : pose(A, { pose: "plonge", bib: BIB[0], flip: k === 0 }), { b: "move", id: shooter ? `j${b}` : `j${a}`, to: { x: shooter ? to.x : p.W * (0.3 + k * 0.2) }, ms: 260, with: true });
        out.push({ b: "ball", from, to, hot, size: shooter ? me.h * 0.14 : me.h * 0.2, high: shooter ? 30 : 60, ms: 320 });
        if (saved) out.push({ b: "sound", n: "impact" }, { b: "ring", at: to, c: C.ciel, with: true }, { b: "pop", at: shooter ? to : { x: p.W * 0.7, y: p.H * 0.6 }, t: p.m.words.save!, c: C.ciel, size: p.small ? 22 : 34 });
        else out.push({ b: "sound", n: "but" }, { b: "ring", at: shooter ? to : { x: low(k).x, y: p.H * 0.92 }, c: BIB[shooter ? 0 : 1], size: g.w * 0.5, with: true }, { b: "pop", at: shooter ? to : { x: p.W * 0.7, y: p.H * 0.6 }, t: p.m.words.goal!, c: BIB[shooter ? 0 : 1], size: p.small ? 20 : 32 });
      }
      if (e.k === "gagne" || e.k === "au-souffle") out.push({ b: "sound", n: "foule" }, mine ? pose(A, { pose: "gagne", bib: BIB[0], aura: 3 }) : pose(B, { pose: "gagne", bib: BIB[1], aura: 3 }), { b: "cry", t: mine ? p.m.words.duel! : p.m.words.beaten!, bg: BIB[mine ? 0 : 1], c: C.nuit });
      if (e.k === "descend" && mine && a === p.m.me) out.push({ b: "pop", at: p.at("tab1"), t: "↓", c: C.braise, size: p.small ? 22 : 34 });
      if (e.k === "sorti" && mine && a === p.m.me) out.push({ b: "cry", t: p.m.words.youOut!, bg: C.nuit, c: C.braise });
    }
    if (ev.some((e) => e.k === "finale")) out.push({ b: "sound", n: "gong" }, { b: "cry", t: p.m.words.final!, bg: C.braise, c: C.nuit }); void w;
    return out;
  },
};

// ───────── Alliance Temporaire ─────────
function islands(p: Plan) {
  const w = p.m.world as PacteView, y0 = p.H * 0.2, me = p.m.me ?? 0, mate = w.players[me]!.ally, open = w.phase === "pacte", at = new Map<number, { x: number; y: number; h: number; flip: boolean }>(), rocks: { id: string; x: number; y: number; w: number; pot: number | null }[] = [], H1 = p.H * (p.small ? 0.42 : 0.46);
  const front = { x: p.W / 2, y: p.H * 0.955 }, rest = p.m.seats.filter((s) => s.i !== me && (open || s.i !== mate));
  if (open || mate === null) { at.set(me, { ...front, h: H1, flip: false }); rocks.push({ id: `r${me}`, x: front.x, y: front.y, w: H1 * 0.9, pot: null }); }
  else { const d = H1 * 0.62; at.set(me, { x: front.x - d, y: front.y, h: H1, flip: false }); at.set(mate, { x: front.x + d, y: front.y, h: H1, flip: true }); rocks.push({ id: `r${me}`, x: front.x, y: front.y, w: H1 * 2.1, pot: me }); }
  // derrière : des pierres seules pendant le pacte, des duos ensuite
  const groups: number[][] = []; if (open) for (const s of rest) groups.push([s.i]); else for (const s of rest) { const a = w.players[s.i]!.ally; if (a === null) groups.push([s.i]); else if (s.i < a) groups.push([s.i, a]); }
  const max = open ? (p.small ? 9 : 15) : p.small ? 6 : 10, shown = groups.slice(0, max), rows = shown.length > (open ? 6 : 3) ? 2 : 1;
  shown.forEach((g, k) => {
    const per = Math.ceil(shown.length / rows), row = Math.floor(k / per), inRow = Math.min(per, shown.length - row * per), n = k % per, gap = rows === 1 ? Math.min(p.W / inRow, p.W * 0.34) : p.W / inRow, x = p.W / 2 + (n - (inRow - 1) / 2) * gap, y = rows === 1 ? p.H * 0.52 : p.H * (row ? 0.6 : 0.42), h = Math.min(H1 * 0.72, (gap / (g.length > 1 ? 1.35 : 0.8)), p.H * (rows === 1 ? 0.34 : 0.24)), d = g.length > 1 ? h * 0.38 : 0;
    // devant le joueur, les pierres du milieu s'écartent
    const xx = rows === 1 && !open && inRow <= 2 ? p.W * (inRow === 1 ? 0.5 : n ? 0.82 : 0.18) : x;
    g.forEach((i, j) => at.set(i, { x: xx + (j ? d : -d), y, h, flip: j === 1 })); rocks.push({ id: `r${g[0]}`, x: xx, y, w: h * (g.length > 1 ? 1.5 : 0.85), pot: null });
  });
  return { w, y0, me, mate, open, at, rocks, front, H1 };
}
const flame = (n: number) => Math.min(4, Math.max(0, Math.round(n / 10)));
export const pacteScene: Scene = {
  draw(p) {
    const { w, y0, me, open, at, rocks, front, H1 } = islands(p), pick = p.m.pick as { avec?: number; act?: string } | null;
    p.img("fond", `lave:${p.W}:${p.H}`, lava(p.W, p.H, y0), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    for (const r of rocks) { const rw = Math.round(r.w), rh = Math.round(r.w * 0.3 + 12); p.img(r.id, `pierre:${rw}:${rh}`, stone(rw, rh), r.x, r.y + rh * 0.3, { w: rw, z: 100 + Math.round(r.y / 10) }); }
    for (const [i, q] of at) {
      const s = p.m.seats[i]!, pl = w.players[i]!, hand = open && w.hands.includes(i), sel = pick?.avec === i, front1 = q.h === H1;
      p.body(s, q.x, q.y, q.h, { pose: s.me && open ? (pick?.avec !== undefined ? "main" : "pret") : hand ? "main" : s.me && pick?.act === "ose" ? "frappe" : s.me && pick?.act === "trahir" ? "bras" : open ? "bras" : "pret", bib: s.me ? BIB[0] : front1 ? BIB[1] : C.cendre, flip: open ? q.x > p.W / 2 : q.flip, aura: sel ? 3 : s.me && pick?.act ? 2 : 0, glow: s.me && pick?.act === "trahir" ? C.braise : C.citron, z: 200 + Math.round(q.y * 0.4) });
      p.name1(s, q.x, q.y + (front1 ? 6 : 4), p.small ? (front1 ? 10.5 : 9.5) : front1 ? 15 : 12.5, { max: front1 ? p.W * 0.26 : Math.max(40, q.h * 0.8), bg: sel ? C.citron : undefined, z: 700 + Math.round(q.y / 10) });
      // les trahisons se voient de loin, sauf dans l'ombre
      if (pl.betrayals) { const m = q.h * 0.19; for (let k = 0; k < Math.min(3, pl.betrayals); k++) p.img(`masque${i}-${k}`, "masque", MASK, q.x + (q.flip ? -1 : 1) * q.h * 0.23, q.y - q.h * 0.8 + k * m * 0.95, { h: m, z: 640 }); }
      if (hand) p.hot(q.x, q.y - q.h * 0.45, q.h * 0.7, q.h, { avec: i });
    }
    if (!open) { const h = H1 * 0.56; p.img("pot", `pot:${flame(w.pot)}`, brazier(flame(w.pot)), front.x, front.y + 2, { h, oy: 1, z: 660 }); if (w.pot) p.led("mise", String(w.pot), front.x, front.y - h - (p.small ? 12 : 22), p.small ? 24 : 42, { z: 661 }); }
    p.led("feu", String(w.players[me]!.score), 0, p.small ? 20 : 36, p.small ? 27 : 48, { on: C.citron }); const l = p.items.at(-1) as { ox: number; x: number }; l.ox = 0; l.x = 8;
    if (w.phase !== "pacte") p.tag("matiere", p.subject(w.subject), p.W / 2, p.small ? 18 : 32, p.small ? 12 : 18, { max: p.W * 0.5, z: 470 });
  },
  tell(p, ev, next) {
    const { me, mate, at, front, H1 } = islands(p), out: Beat[] = [], chest = (i: number) => { const q = at.get(i); return q ? { x: q.x, y: q.y - q.h * 0.55 } : { x: p.W / 2, y: p.H * 0.3 }; }, near = (i?: number) => i === me || (mate !== null && i === mate), pot = { x: front.x, y: front.y - H1 * 0.4 }, look = (s: SceneSeat, o: object) => pose(s, { bib: s.me ? BIB[0] : BIB[1], flip: at.get(s.i)?.flip, ...o });
    for (const e of ev) {
      const s = seatOf(p.m, e.s), o = seatOf(p.m, e.o), mine = near(e.s) || near(e.o);
      if (e.k === "pacte" || e.k === "main" || e.k === "sort") {
        if (!at.has(s.i) || !at.has(o.i)) continue; const main = s.i === me || o.i === me, other = s.i === me ? o : s;
        out.push({ b: "ball", from: chest(s.i), to: chest(o.i), size: 12, high: 30, ms: main ? 340 : 240, with: !main }); if (main) out.push({ b: "sound", n: "impact" }, { b: "ring", at: chest(other.i), c: C.citron, with: true }, { b: "cry", t: e.k === "pacte" ? p.m.words.ally! : p.m.words.lot!, bg: C.citron, c: C.nuit });
      }
      if (!mine) { if (e.k === "trahit" && at.has(o.i)) out.push({ b: "pop", at: chest(o.i), t: "!", c: C.braise, with: true }); continue; }
      if (e.k === "remplit") out.push(look(s, { pose: "frappe" }), { b: "sound", n: "tir" }, { b: "ball", from: chest(s.i), to: pot, hot: (e.n ?? 0) > 10, size: H1 * 0.13, high: 40, ms: 300 }, { b: "pop", at: pot, t: `+${e.n}`, c: C.citron, size: p.small ? 22 : 34 });
      if (e.k === "vide" || e.k === "mains-vides") out.push(look(s, { pose: "genou" }), { b: "sound", n: "rate" }, { b: "pop", at: chest(s.i), t: "×", c: C.braise });
      if (e.k === "ensemble") out.push({ b: "sound", n: "feu" }, { b: "ring", at: pot, c: C.citron, size: H1 * 1.4, with: true }, { b: "cry", t: p.m.words.together!, bg: C.citron, c: C.nuit });
      if (e.k === "partage" || e.k === "seul-garde") out.push({ b: "sound", n: "monte" }, { b: "ball", from: pot, to: chest(s.i), size: H1 * 0.12, ms: 280 }, look(s, { pose: "gagne", aura: 2 }), { b: "pop", at: chest(s.i), t: `+${e.n}`, c: s.me ? BIB[0] : BIB[1] });
      if (e.k === "trahit") out.push({ b: "sound", n: "brise" }, look(s, { pose: "frappe", aura: 3, glow: C.braise }), { b: "ball", from: pot, to: chest(s.i), hot: true, size: H1 * 0.2, ms: 320 }, look(o, { pose: "genou" }), { b: "shake", n: 7 }, { b: "cry", t: s.me ? p.m.words.stolen! : p.m.words.betrayed!, bg: s.me ? C.citron : C.nuit, c: s.me ? C.nuit : C.braise });
      if (e.k === "demasque") out.push({ b: "sound", n: "foule" }, look(o, { pose: "genou" }), { b: "ball", from: pot, to: chest(s.i), size: H1 * 0.18, ms: 320 }, look(s, { pose: "gagne", aura: 3 }), { b: "cry", t: p.m.words.unmasked!, bg: s.me ? C.citron : C.nuit, c: s.me ? C.nuit : C.braise });
      if (e.k === "pot-perdu") out.push(look(s, { pose: "genou" }), { b: "sound", n: "rate" }, { b: "move", id: "pot", to: { a: 0 }, ms: 340 }, { b: "pop", at: chest(s.i), t: "×", c: C.braise });
      if (e.k === "plus-rapide" || e.k === "pot-brise") out.push({ b: "sound", n: "brise" }, { b: "move", id: "pot", to: { r: 80, a: 0 }, ms: 340 }, { b: "shake", n: 8 }, { b: "pop", at: chest(s.i), t: e.k === "pot-brise" ? "0" : `+${e.n}`, c: C.braise, size: p.small ? 24 : 36 });
      if (e.k === "seul" && s.i === me) out.push({ b: "pop", at: chest(me), t: "1", c: C.chaux });
    }
    void next; return out;
  },
};
