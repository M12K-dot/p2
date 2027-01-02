/** Le trône, le puits, l'œil : trois modes où l'on monte. */
import type { EveilView, PuitsView, RoiView } from "@p2/pedagogy/client";
import { type Beat, type Plan, type Scene, type SceneSeat, pose, seatOf } from "./plan";
import { ashes, breath, crownSvg, gate, talentSvg } from "./objets";
import { BIB, C } from "./piste";
import { eye, shaft, throne } from "./terrain-2";

// ───────── Roi contre Tous ─────────
function court(p: Plan) {
  const w = p.m.world as RoiView, t = { x: p.W * (p.small ? 0.74 : 0.72), y: p.H * 0.6, w: Math.min(p.W * 0.27, 220) }, kh = p.H * 0.42, fh = p.H * (p.small ? 0.36 : 0.42), at = new Map<number, { x: number; y: number; h: number }>();
  at.set(w.king, { x: t.x, y: t.y + 3, h: kh });
  const front = w.queue.slice(0, w.front), gap = Math.min(p.W * 0.155, fh * 0.62); front.forEach((i, k) => at.set(i, { x: t.x - t.w * 0.5 - p.W * (p.small ? 0.1 : 0.12) - k * gap, y: p.H * 0.955, h: fh * (1 - k * 0.04) }));
  // le reste de la file attend au fond ; le joueur y est toujours visible
  const room = p.small ? 6 : 9, tail = w.queue.slice(w.front), mine = tail.indexOf(p.m.me ?? -1), shown = mine >= room ? [...tail.slice(0, room - 1), p.m.me!] : tail.slice(0, room);
  return { w, t, kh, fh, front, tail, shown, at };
}
const kingBib = (s: SceneSeat) => (s.me ? BIB[0] : C.chaux);
export const roiScene: Scene = {
  draw(p) {
    const { w, t, kh, fh, front, tail, shown, at } = court(p), pick = p.m.pick as { act?: string; terrain?: number } | null, K = p.m.seats[w.king]!, k = at.get(w.king)!;
    p.img("fond", `trone:${p.W}:${p.H}`, throne(p.W, p.H, t), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    p.body(K, k.x, k.y, kh, { pose: "assis", bib: kingBib(K), aura: K.me && pick?.act ? (pick.act === "defi" ? 3 : 2) : 0, glow: C.citron, z: 300 });
    p.img("couronne", `couronne:${w.shards}:${w.max}`, crownSvg(w.shards, w.max), k.x, k.y - kh * 0.84, { h: kh * 0.2, oy: 1, z: 380 });
    p.name1(K, t.x, t.y + (p.small ? 13 : 20), p.small ? 10.5 : 15, { max: t.w + 30 });
    front.forEach((i, n) => {
      const s = p.m.seats[i]!, q = at.get(i)!, e = w.players[i]!.elan, go = s.me && pick?.act === "assaut";
      p.body(s, q.x, q.y, q.h, { pose: go ? "course" : s.me && pick?.act === "elan" ? "garde" : n === 0 ? "pret" : "bras", bib: s.me ? BIB[0] : BIB[1], aura: e + (go ? 1 : 0), glow: C.braise, z: 420 - n });
      p.name1(s, q.x, q.y + 5, p.small ? 9.5 : 13, { max: p.small ? 58 : 110 });
    });
    const b = p.small ? 25 : 42, y = p.H * 0.955 - fh - b * 0.55; shown.forEach((i, n) => { const s = p.m.seats[i]!, x = (at.get(front[0]!)?.x ?? p.W / 2) - n * b * 1.08; p.bust(s, Math.max(b * 0.6, x), y, b, { bib: s.me ? BIB[0] : BIB[1], ring: s.me ? C.citron : w.players[i]!.elan ? C.braise : C.chaux, z: 240 - n }); });
    if (tail.length > shown.length) p.tag("suite", `+${tail.length - shown.length}`, Math.max(20, (at.get(front[0]!)?.x ?? p.W / 2) - shown.length * b * 1.08), y, p.small ? 10 : 14, { z: 240 });
    p.tag("terrain", p.subject(w.subject), t.x, p.H * 0.955, p.small ? 11 : 16, { max: p.W * 0.4, z: 430 });
    // au roi de choisir où l'on se bat ensuite
    if (w.offers.length && w.role === "roi") { const h = p.small ? 24 : 34, x = p.W * 0.03, tw = Math.min(p.W * 0.44, 210); w.offers.forEach((o, i) => { const on = pick?.terrain === i, yy = p.H * 0.035 + (h + 5) * (i + 0.5); p.box(`porte${i}`, x, yy - h / 2, tw, h, on ? C.citron : C.nuit3, { z: 460 }); p.box(`porte${i}-bord`, x, yy - h / 2, 6, h, on ? C.nuit : C.braise, { z: 461 }); p.txt(`porte${i}-mot`, p.subject(o.subject), x + 14, yy, p.small ? 11 : 16, { ox: 0, c: on ? C.nuit : C.chaux, max: tw - 20, z: 462 }); p.hot(x + tw / 2, yy, tw, h, { act: pick?.act ?? "garde", terrain: i }); }); }
  },
  tell(p, ev) {
    const { w, kh, t, at } = court(p), out: Beat[] = [], head = (i: number) => { const q = at.get(i); return q ? { x: q.x, y: q.y - q.h * 0.55 } : p.has(`b${i}`) ? p.at(`b${i}`) : { x: 20, y: p.H * 0.5 }; }, king = head(w.king), top = { x: king.x, y: t.y - kh * 0.92 };
    let shards = w.shards;
    for (const e of ev) {
      const a = seatOf(p.m, e.s), main = a.me;
      if (e.k === "assaut-rate") out.push(pose(a, { pose: "genou", bib: a.me ? BIB[0] : BIB[1] }), { b: "pop", at: head(a.i), t: "×", c: C.braise, with: !main });
      if (e.k === "assaut") out.push(pose(a, { pose: "frappe", bib: a.me ? BIB[0] : BIB[1], aura: (e.n ?? 1) - 1, glow: C.braise }), { b: "sound", n: "tir" }, { b: "ball", from: head(a.i), to: king, hot: (e.n ?? 1) > 1, size: kh * 0.13, high: p.H * 0.12, ms: 340 }, { b: "ring", at: king, c: C.braise, with: true });
      if (e.k === "tient" || e.k === "defie") out.push({ b: "sound", n: "impact" }, { b: "ring", at: king, c: e.k === "defie" ? C.citron : C.ciel, size: kh * 1.1, with: true }, { b: "pop", at: king, t: `${e.n}`, c: e.k === "defie" ? C.citron : C.ciel });
      if (e.k === "vacille") out.push({ b: "sound", n: "rate" }, { b: "move", id: `j${w.king}`, to: { r: 7 }, ms: 110 }, { b: "move", id: `j${w.king}`, to: { r: 0 }, ms: 130 });
      if (e.k === "eclat" || e.k === "recolle") { shards = e.t ?? shards; out.push({ b: "sound", n: e.k === "eclat" ? "brise" : "monte" }, { b: "skin", id: "couronne", key: `couronne:${shards}:${w.max}`, svg: crownSvg(shards, w.max) }, { b: "ring", at: top, c: e.k === "eclat" ? C.braise : C.citron, with: true }, ...(e.k === "eclat" ? [{ b: "shake", n: 6 } as Beat] : []), { b: "pop", at: top, t: e.k === "eclat" ? `−${e.n}` : "+1", c: e.k === "eclat" ? C.braise : C.citron, size: p.small ? 24 : 36 }); }
      if (e.k === "elan") out.push({ b: "pop", at: head(a.i), t: "↑", c: C.citron, with: true });
      if (e.k === "sacre") { const old = seatOf(p.m, e.o); out.push({ b: "sound", n: "foule" }, pose(old, { pose: "genou", bib: kingBib(old) }), { b: "move", id: `j${old.i}`, to: { x: -p.W * 0.1, y: p.H * 1.05 }, ms: 520, with: true }, { b: "move", id: `j${a.i}`, to: { x: t.x, y: t.y + 3 }, ms: 520 }, pose(a, { pose: "assis", bib: kingBib(a), aura: 3, glow: C.citron }), { b: "skin", id: "couronne", key: `couronne:${w.max}:${w.max}`, svg: crownSvg(w.max, w.max) }, { b: "cry", t: a.me ? p.m.words.crowned! : p.m.words.newKing!, bg: C.citron, c: C.nuit }); }
    }
    return out;
  },
};

// ───────── Zone des Repêchés ─────────
function well(p: Plan) {
  const w = p.m.world as PuitsView, x0 = p.W * (p.small ? 0.04 : 0.08), x1 = p.W - x0, yb = p.H * 0.97, yt = p.H * 0.27, step = (yb - yt) / (w.height + 0.6), y = (k: number) => yb - k * step, size = Math.min(p.H * 0.27, step * 3.1), fit = Math.max(4, Math.floor((x1 - x0 - 24) / (size * 0.46)));
  const inside = p.m.seats.filter((s) => !w.players[s.i]!.exit && !w.players[s.i]!.out), mine = w.players[p.m.me ?? 0]!.at;
  // si le puits est plein, on montre le joueur et ceux qui grimpent à sa hauteur
  const shown = (inside.length <= fit ? inside : [...inside].sort((a, b) => Number(b.me) - Number(a.me) || Math.abs(w.players[a.i]!.at - mine) - Math.abs(w.players[b.i]!.at - mine)).slice(0, fit)).sort((a, b) => a.i - b.i), col = (x1 - x0 - 24) / Math.max(1, shown.length);
  return { w, x0, x1, y, step, size, shown, at: new Map(shown.map((s, k) => [s.i, { x: x0 + 12 + (k + 0.5) * col, y: y(w.players[s.i]!.at) }])) };
}
const climb = (s: SceneSeat, o: { aura?: number; glow?: string; pose?: "grimpe" | "pret" | "main" | "gagne" | "genou" } = {}) => ({ bib: s.me ? BIB[0] : BIB[1], flip: s.i % 2 === 1, pose: "grimpe" as const, shadow: false, ...o });
export const puitsScene: Scene = {
  draw(p) {
    const { w, x0, x1, y, size, step, shown, at } = well(p), pick = p.m.pick as { act?: string; corde?: number } | null;
    p.img("fond", `puits:${p.W}:${p.H}:${w.height}`, shaft(p.W, p.H, { x0, x1, y, height: w.height }), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    if (w.loose > 0 && w.loose < w.height) { const n = 9, s = (x1 - x0) / n; for (let k = 0; k < n; k++) p.box(`eboulis${k}`, x0 + k * s + 4, y(w.loose) + (k % 2 ? 0 : 5), s * 0.62, 5, C.braise, { z: 110 }); }
    // les sorties : celles qui sont prises gardent le portrait de qui est passé
    const out = p.m.seats.filter((s) => w.players[s.i]!.exit).sort((a, b) => w.players[a.i]!.exit - w.players[b.i]!.exit), top = y(w.height), gh = Math.min(top * 0.72, (p.W * 0.9) / w.places), gw = gh * 0.81 + 6;
    for (let k = 0; k < w.places; k++) { const x = p.W / 2 + (k - (w.places - 1) / 2) * gw, s = out[k]; p.img(`porte${k}`, `porte:${!!s}`, gate(!!s), x, top - 4, { h: gh, oy: 1, z: 120 }); if (s) p.bust(s, x, top - gh * 0.42, gh * 0.68, { bib: s.me ? BIB[0] : BIB[1], ring: s.me ? C.citron : C.chaux, z: 130 }); }
    for (const s of shown) {
      const q = at.get(s.i)!, pl = w.players[s.i]!, rope = w.ropes.includes(s.i), sel = pick?.corde === s.i;
      p.body(s, q.x, q.y + 2, size * (s.me ? 1.12 : 1), { ...climb(s, { pose: s.me && pick?.corde !== undefined ? "main" : pl.at === 0 ? "pret" : "grimpe" }), aura: sel ? 3 : s.me && pick?.act ? (pick.act === "bondir" ? 3 : 1) : 0, glow: sel ? C.ciel : C.citron, z: s.me ? 330 : 300 });
      p.name1(s, q.x, q.y + 7, p.small ? 9 : 12.5, { max: Math.max(30, (x1 - x0 - 24) / shown.length - 3), bg: sel ? C.ciel : rope ? C.chaux : undefined });
      if (rope) p.hot(q.x, q.y - size * 0.45, size * 0.6, size, { corde: s.i });
    }
    p.img("cendre", `cendre:${p.W}:${p.H}`, ashes(p.W, p.H), 0, y(w.ash) + (w.ash ? -step * 0.1 : step * 0.5), { w: p.W, ox: 0, oy: 0, z: 350, a: 0.93 });
  },
  tell(p, ev) {
    const { w, y, step, size, at } = well(p), out: Beat[] = [], late: Beat[] = [], pos = new Map([...at].map(([i]) => [i, w.players[i]!.at])), up = (i: number, n: number) => { const k = Math.max(0, Math.min(w.height, (pos.get(i) ?? 0) + n)); pos.set(i, k); return y(k) + 2; }, mid = (i: number) => { const q = at.get(i)!; return { x: q.x, y: y(pos.get(i)!) - size * 0.5 }; }, last = (b: Beat, main: boolean): Beat => ({ ...b, with: !main });
    // les noms s'effacent pendant que tout le monde bouge
    for (const i of at.keys()) for (const id of [`nom${i}`, `nom${i}-fond`]) out.push({ b: "move", id, to: { a: 0 }, ms: 80, with: true });
    out.push({ b: "sound", n: "pas" });
    for (const e of [...ev].sort((a, b) => Number(a.s === p.m.me || a.o === p.m.me) - Number(b.s === p.m.me || b.o === p.m.me) || 0)) {
      if (e.s !== undefined && !at.has(e.s)) continue; const s = seatOf(p.m, e.s), o = seatOf(p.m, e.o), main = s.me || o.me;
      if (e.k === "grimpe" || e.k === "bond") out.push(last({ b: "move", id: `j${s.i}`, to: { y: up(s.i, e.n ?? 1) }, ms: e.k === "bond" ? 420 : 300, ease: e.k === "bond" ? "Back.easeOut" : undefined }, main));
      if (e.k === "rate" || e.k === "corde-ratee") out.push({ b: "pop", at: mid(s.i), t: "×", c: C.braise, with: !main });
      if ((e.k === "corde" || e.k === "cordee") && at.has(o.i)) { out.push({ b: "ball", from: mid(s.i), to: mid(o.i), size: size * 0.16, high: 20, ms: 240, with: !main }); out.push(last({ b: "move", id: `j${o.i}`, to: { y: up(o.i, 1) }, ms: 320 }, main && e.k === "corde")); if (e.k === "cordee") out.push(last({ b: "move", id: `j${s.i}`, to: { y: up(s.i, 1) }, ms: 320 }, main)); }
      if (e.k === "sort") { const x = p.at(`porte${w.places - w.left + 0}`); late.push({ b: "sound", n: "foule" }, pose(s, climb(s, { pose: "gagne", aura: 3 })), { b: "move", id: `j${s.i}`, to: { x: x.x, y: y(w.height) - 4, s: 0.7 }, ms: 420, with: !s.me }); if (s.me) late.push({ b: "cry", t: p.m.words.escaped!, bg: C.citron, c: C.nuit }); }
      if (e.k === "plein" && s.me) late.push({ b: "pop", at: mid(s.i), t: p.m.words.full!, c: C.braise });
      if (e.k === "repeche") late.push({ b: "sound", n: "feu" }, pose(s, climb(s, { pose: "main", aura: 2, glow: C.ciel })), { b: "move", id: `j${s.i}`, to: { y: y(Math.min(w.height - 1, w.ash + 2)) + 2 }, ms: 420, with: !s.me }); if (e.k === "repeche" && s.me) late.push({ b: "cry", t: p.m.words.caught!, bg: C.ciel, c: C.nuit });
      if (e.k === "englouti") late.push({ b: "sound", n: "defaite" }, { b: "move", id: `j${s.i}`, to: { y: p.H * 1.25, a: 0 }, ms: 520, with: !s.me }); if (e.k === "englouti" && s.me) late.push({ b: "cry", t: p.m.words.youOut!, bg: C.nuit, c: C.braise });
    }
    const ash = ev.find((e) => e.k === "cendre"); if (ash) out.push({ b: "wait", ms: 340 }, { b: "sound", n: "feu" }, { b: "move", id: "cendre", to: { y: y(ash.n!) - step * 0.1 }, ms: 460 });
    return [...out, ...late];
  },
};

// ───────── Test d'Éveil ─────────
function iris(p: Plan) {
  const w = p.m.world as EveilView, cx = p.W / 2, cy = p.H * 0.44, rx = Math.max(p.W * 0.56, p.H * 0.6), ry = p.H * 0.555, at = (k: number) => Math.max(0.05, 1 - ((k + 0.5) / (w.top + 0.5)) * 0.93), h = p.H * (p.small ? 0.36 : 0.42);
  // on tourne en montant : chaque palier rapproche du soleil
  const spot = (k: number, turn = 0) => { const a = Math.PI * (0.5 + 0.07 * Math.sin(k * 1.9) + turn); return { x: cx + Math.cos(a) * rx * at(k), y: cy + Math.sin(a) * ry * at(k) }; };
  return { w, cx, cy, rx, ry, at, spot, h };
}
const shrink = (k: number, top: number) => 1 - (k / top) * 0.34;
export const eveilScene: Scene = {
  draw(p) {
    const { w, cx, cy, rx, ry, at, spot, h } = iris(p), pick = p.m.pick as { act?: string; voie?: number } | null, m = w.mine;
    p.img("fond", `oeil:${p.W}:${p.H}:${w.top}:${w.goal}:${w.bare}`, eye(p.W, p.H, { cx, cy, rx, ry, top: w.top, goal: w.goal, bare: w.bare, at }), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    if (m && m.anchor > 0) { const q = spot(m.at); p.img("ancre", "talent:ancre:false", talentSvg("ancre"), q.x, q.y + 4, { h: p.small ? 26 : 46, z: 150 }); }
    // les autres montent aussi, chacun de son côté
    const rest = p.m.seats.filter((s) => !s.me).slice(0, p.small ? 7 : 13), b = p.small ? 25 : 42; rest.forEach((s, k) => { const e = w.players[s.i]!, side = k % 2 ? 1 : -1, q = spot(e.at, side * (0.2 + 0.09 * Math.floor(k / 2))); p.bust(s, Math.min(p.W - b * 0.6, Math.max(b * 0.6, q.x)), Math.min(p.H - b * 0.6, q.y), b, { bib: BIB[1], ring: e.awake ? C.citron : C.chaux, out: e.hearts <= 0, z: 200 + k }); if (p.m.me === null) p.tag(`best${s.i}`, String(e.best), Math.min(p.W - b * 0.6, Math.max(b * 0.6, q.x)), Math.min(p.H - b * 0.6, q.y) + b * 0.55, p.small ? 10 : 14, { z: 220 + k }); });
    const me = p.m.me === null ? null : p.m.seats[p.m.me]!;
    if (me && m) {
      const q = spot(m.at), hh = h * shrink(m.at, w.top); p.body(me, q.x, q.y + 4, hh, { pose: m.hearts <= 0 ? "genou" : pick?.act === "monter" ? "course" : pick?.act === "ancrer" ? "garde" : pick?.act === "souffler" ? "bras" : "pret", aura: m.awake ? 4 : Math.min(3, m.run + (pick?.act === "monter" ? 1 : 0)), glow: m.awake ? C.citron : C.braise, flip: pick?.voie === 0, z: 330 });
      for (let k = 0; k < w.hearts; k++) p.img(`souffle${k}`, `souffle:${k < m.hearts}`, breath(k < m.hearts), (p.small ? 20 : 34) + k * (p.small ? 25 : 42), p.H - (p.small ? 20 : 34), { h: p.small ? 23 : 38, z: 470 });
      p.led("palier", String(m.at), p.W - (p.small ? 24 : 44), p.H - (p.small ? 22 : 38), p.small ? 30 : 54, { on: m.awake ? C.citron : C.chaux }); const l = p.items.at(-1) as { ox: number; w: number; x: number }; l.ox = 1; l.x = p.W - 10;
      if (m.hearts > 0 && m.at < w.top) m.ways.forEach((o, k) => { const on = pick?.act === "monter" && pick.voie === k, x = p.W * (k ? 0.79 : 0.21), y = p.H * (p.small ? 0.075 : 0.07); p.tag(`voie${k}`, p.subject(o.subject), x, y, p.small ? 12.5 : 19, { max: p.W * 0.4, bg: on ? C.citron : C.chaux, z: 470 }); p.hot(x, y, p.W * 0.4, p.H * 0.16, { act: "monter", voie: k }); });
    }
  },
  tell(p, ev) {
    const { w, spot, h } = iris(p), out: Beat[] = [], me = p.m.me; let k = w.mine?.at ?? 0;
    for (const e of ev) {
      if (e.s !== me || me === null) { if (e.k === "sommet" || e.k === "eveil") out.push({ b: "ring", at: p.has(`b${e.s}`) ? p.at(`b${e.s}`) : spot(3), c: C.citron, with: true }); continue; }
      const s = p.m.seats[me]!, id = `j${me}`, base = shrink(w.mine!.at, w.top), go = (to: number, ms: number, ease?: string): Beat => { k = to; const q = spot(to); return { b: "move", id, to: { x: q.x, y: q.y + 4, s: shrink(to, w.top) / base }, ms, ease }; }, chest = () => { const q = spot(k); return { x: q.x, y: q.y - h * 0.4 * shrink(k, w.top) }; };
      if (e.k === "monte") out.push({ b: "sound", n: "monte" }, pose(s, { pose: "course", aura: 2, glow: C.braise }), go(e.n!, 460), { b: "ring", at: chest(), c: C.citron, with: true });
      if (e.k === "envol") out.push({ b: "sound", n: "foule" }, pose(s, { pose: "gagne", aura: 4, glow: C.citron }), { b: "flash", c: C.citron }, go(e.n!, 620, "Back.easeOut"), { b: "cry", t: p.m.words.flight!, bg: C.citron, c: C.nuit });
      if (e.k === "ancre") out.push({ b: "sound", n: "impact" }, { b: "shake", n: 4 }, { b: "ring", at: spot(k), c: C.ciel, size: p.W * 0.4, with: true }, { b: "pop", at: chest(), t: p.m.words.anchored!, c: C.ciel, size: p.small ? 18 : 28 });
      if (e.k === "souffle") out.push({ b: "sound", n: "pas" }, { b: "ring", at: chest(), c: C.ciel, size: h, with: true }, { b: "pop", at: p.at(`souffle${(e.n ?? 1) - 1}`), t: "+1", c: C.ciel });
      if (e.k === "eveil") out.push({ b: "sound", n: "feu" }, pose(s, { pose: "gagne", aura: 4, glow: C.citron }), { b: "ring", at: chest(), c: C.citron, size: p.W, with: true }, { b: "cry", t: p.m.words.awake!, bg: C.nuit, c: C.citron });
      if (e.k === "sommet") out.push({ b: "flash", c: C.chaux }, { b: "cry", t: p.m.words.summit!, bg: C.citron, c: C.nuit });
      if (e.k === "ancre-tient") out.push({ b: "sound", n: "impact" }, pose(s, { pose: "garde", aura: 1, glow: C.ciel }), { b: "ring", at: spot(k), c: C.ciel, size: p.W * 0.4, with: true }, { b: "move", id: "ancre", to: { a: 0, y: p.H * 0.98 }, ms: 420 }, { b: "pop", at: chest(), t: "×", c: C.ciel, size: p.small ? 20 : 30 });
      if (e.k === "tremble" || e.k === "indice") out.push({ b: "sound", n: "rate" }, pose(s, { pose: "genou" }), { b: "shake", n: 6 }, ...(p.has(`souffle${w.mine!.hearts - 1}`) ? [{ b: "move", id: `souffle${w.mine!.hearts - 1}`, to: { a: 0.15, s: 1.6 }, ms: 260, with: true } as Beat] : []), { b: "pop", at: chest(), t: e.k === "indice" ? p.m.words.hint! : "×", c: C.braise, size: p.small ? 20 : 30 });
      if (e.k === "limite") out.push({ b: "cry", t: `${p.m.words.limit} ${e.n}`, bg: C.nuit, c: C.braise });
    }
    return out;
  },
};
