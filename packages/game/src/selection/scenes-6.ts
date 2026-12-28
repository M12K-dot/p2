/** La crête, l'antre, le tableau : la finale, l'énigme et la revanche. */
import type { DernierView, GenieView, RevancheView } from "@p2/pedagogy/client";
import { type Beat, type Plan, type Scene, pose, seatOf } from "./plan";
import { brick, faceAt, heatSvg, magnet, maskSvg, pillar } from "./objets-2";
import { BIB, C, targetSvg } from "./piste";
import { board, lair, rim } from "./terrain-3";

// ───────── Dernier Ego ─────────
function crest(p: Plan) {
  const w = p.m.world as DernierView, fit = Math.min(p.m.seats.length, p.small ? 5 : 8), rank = p.m.seats.map((s) => s.i).sort((a, b) => w.players[b]!.crowns - w.players[a]!.crowns || a - b), me = p.m.me, keep = new Set(p.m.seats.length <= fit ? rank : [...(me === null ? [] : [me]), ...rank.filter((i) => i !== me)].slice(0, fit)), shown = p.m.seats.filter((s) => keep.has(s.i)), col = Math.min(p.W / shown.length, p.W * 0.25), h = Math.min(p.H * 0.37, col * 1.55), pw = Math.round(col * 0.72), top = (crowns: number) => p.H * 0.87 - crowns * p.H * 0.034, at = new Map(shown.map((s, k) => [s.i, { x: p.W / 2 + (k - (shown.length - 1) / 2) * col, y: top(w.players[s.i]!.crowns) }]));
  return { w, shown, col, h, pw, top, at };
}
export const dernierScene: Scene = {
  draw(p) {
    const { w, shown, h, pw, at } = crest(p), pick = p.m.pick as { allure?: number; brique?: number; sur?: number; voie?: number; cible?: number } | null, q = p.small ? 27 : 46;
    p.img("fond", `crete:${p.W}:${p.H}`, rim(p.W, p.H), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    w.order.forEach((x, k) => { const on = k === w.at; p.img(`manche${k}`, `manche:${x}:${k < w.at ? "faite" : on ? "ici" : "apres"}`, heatSvg(x, k < w.at ? "faite" : on ? "ici" : "apres"), p.W / 2 + (k - 2) * q * 1.3, q * 0.72, { h: on ? q * 1.22 : q, z: 200 }); });
    // ce que la manche demande de choisir, au milieu du ciel
    const y = p.H * 0.27, big = Math.min(p.H * 0.14, p.W * 0.13), gap = big * 1.32, prop = (k: number, n: number) => p.W / 2 + (k - (n - 1) / 2) * gap;
    if (w.heat === "sprint") for (let k = 0; k < 3; k++) { const on = pick?.allure === k + 1; p.tag(`allure${k}`, ">".repeat(k + 1), prop(k, 3) + (k - 1) * big * 0.25, y, big * 0.42, { bg: on ? C.citron : C.chaux, z: 210 }); p.hot(prop(k, 3) + (k - 1) * big * 0.25, y, gap, big, { allure: k + 1 }); }
    if (w.heat === "briques") for (let k = 0; k < w.bricks; k++) { const on = pick?.brique === k + 1; p.img(`brique${k}`, `brique:${k + 1}:${on}`, brick(k + 1, on), prop(k, w.bricks), y, { h: big * (on ? 0.92 : 0.78), z: 210 }); p.hot(prop(k, w.bricks), y, gap, big, { brique: k + 1 }); }
    if (w.heat === "tir") for (let k = 0; k < 3; k++) { const on = pick?.cible === k + 1; p.img(`cible${k}`, `cible:${on}`, targetSvg(on ? "visee" : "libre"), prop(k, 3) + (k - 1) * big * 0.3, y - k * p.H * 0.02, { h: big * (1.15 - k * 0.27), z: 210 }); p.hot(prop(k, 3) + (k - 1) * big * 0.3, y, gap, big, { cible: k + 1 }); }
    if (w.heat === "silence") w.topics.forEach((t, k) => { const on = pick?.voie === k, x = p.W * (k ? 0.72 : 0.28); p.tag(`voie${k}`, p.subject(t.subject), x, y, p.small ? 13 : 21, { bg: on ? C.citron : C.chaux, max: p.W * 0.4, z: 210 }); p.hot(x, y, p.W * 0.38, p.H * 0.13, { voie: k }); });
    else p.tag("matiere", p.subject(w.topics[0]!.subject), p.W / 2, w.heat === "duel" ? y : p.H * 0.385, p.small ? 11 : 16, { max: p.W * 0.6, z: 205 });
    for (const s of shown) {
      const a = at.get(s.i)!, pl = w.players[s.i]!, aim = pick?.sur === s.i, ph = Math.round(p.H - a.y); p.img(`pilier${s.i}`, `pilier:${pw}:${ph}:${s.me}`, pillar(pw, ph, s.me), a.x, a.y, { w: pw, oy: 0, z: 150 });
      p.body(s, a.x, a.y + 4, h * (s.me ? 1.07 : 1), { pose: s.me ? "pret" : "bras", bib: s.me ? BIB[0] : BIB[1], aura: aim ? 3 : s.me && pick ? 2 : Math.min(2, pl.won.length), glow: aim ? C.braise : C.citron, z: s.me ? 340 : 300 });
      p.name1(s, a.x, a.y + (p.small ? 13 : 20), p.small ? 10 : 14, { max: pw - 4 }); p.txt(`feu${s.i}`, String(pl.heat), a.x, a.y + (p.small ? 30 : 48), p.small ? 17 : 28, { c: C.citron, z: 470, max: pw });
      if (pl.crowns) for (let k = 0; k < Math.min(6, pl.crowns); k++) p.img(`c${s.i}-${k}`, `pointe`, spike, a.x + (k - (Math.min(6, pl.crowns) - 1) / 2) * h * 0.1, a.y - h * (s.me ? 0.95 : 0.89), { h: h * 0.13, oy: 1, z: 350 });
      if (w.rivals.includes(s.i)) p.hot(a.x, a.y - h * 0.45, pw, h, { sur: s.i });
    }
  },
  tell(p, ev) {
    const { w, at, h, top } = crest(p), out: Beat[] = [], late = (k: string) => (k === "manche" ? 2 : k === "couronne" || k === "personne" ? 1 : 0), over = (i: number) => ({ x: at.get(i)!.x, y: Math.max(p.H * 0.455, at.get(i)!.y - h * 1.02) }), head = (i: number) => { const a = at.get(i)!; return { x: a.x, y: a.y - h * 0.55 }; }, bib = (i: number) => (i === p.m.me ? BIB[0] : BIB[1]);
    for (const e of [...ev].sort((a, b) => late(a.k) - late(b.k) || Number(a.s === p.m.me) - Number(b.s === p.m.me))) {
      if (e.k === "manche") { out.push({ b: "sound", n: "gong" }, { b: "cry", t: p.m.words[`h-${e.x}`]!, bg: C.citron, c: C.nuit }); continue; }
      if (e.k === "personne") { out.push({ b: "pop", at: { x: p.W / 2, y: p.H * 0.4 }, t: "0", c: C.cendre }); continue; }
      if (e.s === undefined || !at.has(e.s)) continue; const s = seatOf(p.m, e.s), quick = !s.me, look = (o: object) => pose(s, { bib: bib(s.i), ...o });
      if (e.k === "court") out.push(look({ pose: "course", aura: e.n, glow: C.braise }), { b: "sound", n: "pas" }, { b: "pop", at: over(s.i), t: `+${e.n}`, c: bib(s.i), with: quick });
      if (e.k === "vise") out.push(look({ pose: "frappe" }), { b: "sound", n: "tir" }, { b: "ball", from: head(s.i), to: p.at(`cible${(e.n ?? 1) - 1}`), hot: true, size: h * 0.13, ms: 320, high: 20, with: quick }, { b: "pop", at: over(s.i), t: `+${e.n}`, c: bib(s.i), with: quick });
      if (e.k === "brique") out.push({ b: "sound", n: "impact" }, { b: "ball", from: p.at(`brique${(e.n ?? 1) - 1}`), to: head(s.i), size: h * 0.12, ms: 280, with: quick }, { b: "pop", at: over(s.i), t: `+${e.n}`, c: bib(s.i), with: quick });
      if (e.k === "se-genent") out.push({ b: "sound", n: "brise" }, { b: "move", id: `brique${(e.n ?? 1) - 1}`, to: { r: 24, y: p.H * 0.5, a: 0 }, ms: 260, with: true }, { b: "pop", at: over(s.i), t: "0", c: C.cendre, with: quick });
      if ((e.k === "prend" || e.k === "tenu") && at.has(e.o!)) out.push(look({ pose: "frappe", aura: e.k === "prend" ? 2 : 0, glow: C.braise }), { b: "ball", from: head(s.i), to: head(e.o!), hot: e.k === "prend", size: h * 0.12, ms: 280, with: quick }, { b: "ring", at: head(e.o!), c: e.k === "prend" ? C.braise : C.ciel, with: true }, { b: "pop", at: over(s.i), t: `+${e.n}`, c: bib(s.i), with: quick });
      if (e.k === "parfait") out.push({ b: "ring", at: head(s.i), c: C.chaux, size: h, with: true }, { b: "pop", at: over(s.i), t: `+${e.n}`, c: bib(s.i), with: quick });
      if (e.k === "pas-parfait") out.push({ b: "pop", at: over(s.i), t: "…", c: C.cendre, with: quick });
      if (e.k === "rate") out.push({ b: "sound", n: "rate" }, { b: "pop", at: over(s.i), t: "×", c: C.braise, with: quick });
      if (e.k === "couronne") { const y = top(w.players[s.i]!.crowns + (e.n ?? 1)); out.push({ b: "sound", n: "foule" }, look({ pose: "gagne", aura: 3 }), { b: "move", id: `pilier${s.i}`, to: { y }, ms: 420, with: true }, { b: "move", id: `j${s.i}`, to: { y: y + 4 }, ms: 420, with: quick }, { b: "ring", at: { x: at.get(s.i)!.x, y: y - h * 0.9 }, c: C.citron, with: true }); if (s.me) out.push({ b: "cry", t: e.n === 1 ? p.m.words.crown! : `${p.m.words.crown} ×${e.n}`, bg: C.citron, c: C.nuit }); }
    }
    return out;
  },
};
const spike = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M3 38 20 3 37 38Z" fill="${C.citron}"/><path d="M20 3 37 38H20Z" fill="${C.braise}"/></svg>`;

// ───────── Défi du Génie ─────────
function den(p: Plan) {
  const w = p.m.world as GenieView, R = Math.min(p.H * 0.4, p.W * 0.42), cx = p.W / 2, cy = p.H * 0.4, k = (R * 2) / 400, face = (i: number) => { const [x, y] = faceAt(i); return { x: cx + (x - 200) * k, y: cy + (y - 205) * k }; }, n = p.m.seats.length, room = p.small ? 7 : 11, me = p.m.me, shown = p.m.seats.length <= room ? p.m.seats : [...p.m.seats.filter((s) => s.i === me), ...p.m.seats.filter((s) => s.i !== me)].slice(0, room);
  // le joueur devant, les autres de chaque côté du masque
  const h = p.H * (p.small ? 0.36 : 0.38), rest = shown.filter((s) => s.i !== me), at = new Map<number, { x: number; y: number; h: number }>(); if (me !== null) at.set(me, { x: cx, y: p.H * 0.985, h }); rest.forEach((s, j) => { const side = j % 2 ? 1 : -1, d = Math.floor(j / 2); at.set(s.i, { x: cx + side * (p.W * 0.2 + d * Math.min(p.W * 0.13, h * 0.5)), y: p.H * (0.965 - (d % 2) * 0.03), h: h * 0.86 }); });
  return { w, R, cx, cy, face, at, n, shown };
}
export const genieScene: Scene = {
  draw(p) {
    const { w, R, cx, cy, face, at, shown, n } = den(p), pick = p.m.pick as { face?: number; question?: boolean } | null, key = w.faces.map((f) => `${f.shape[0]}${f.shape[1]}${f.open ? f.crack : "x"}`).join("");
    p.img("fond", `antre:${p.W}:${p.H}`, lair(p.W, p.H, cx, cy, R), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    p.img("masque", `obsidienne:${key}:${pick?.face ?? ""}:${!!pick?.question}`, maskSvg(w.faces, pick?.face ?? null, !!pick?.question), cx, cy, { h: R * 2.05, z: 150 });
    w.faces.forEach((f, i) => { const q = face(i); if (f.open) p.hot(q.x, q.y, R * 0.62, R * 0.5, { face: i }); }); if ((w.tries ?? 0) > 0) p.hot(cx, cy, R * 0.7, R * 0.6, { question: true });
    const lh = p.small ? 27 : 48; p.led("vie", String(w.hp), p.small ? 40 : 74, p.small ? 21 : 38, lh, { on: C.braise }); p.led("coup", String(w.blow), p.W - (p.small ? 30 : 60), p.small ? 21 : 38, lh, { on: C.citron }); p.txt("vie-mot", p.m.words.heart!, p.small ? 40 : 74, (p.small ? 21 : 38) + lh * 0.82, p.small ? 10 : 15, { max: p.W * 0.2 }); p.txt("coup-mot", p.m.words.blow!, p.W - (p.small ? 30 : 60), (p.small ? 21 : 38) + lh * 0.82, p.small ? 10 : 15, { max: p.W * 0.2 });
    p.tag("matiere", p.subject(w.subject), p.W * 0.02, p.H * 0.955, p.small ? 11 : 17, { ox: 0, max: p.W * 0.26, z: 480 });
    for (const s of shown) { const q = at.get(s.i)!; p.body(s, q.x, q.y, q.h, { pose: s.me && pick ? (pick.question ? "gagne" : "frappe") : s.me ? "pret" : "bras", bib: s.me ? BIB[0] : BIB[1], aura: s.me && pick?.question ? 4 : s.me && pick ? 1 : 0, glow: C.citron, flip: q.x > cx, z: s.me ? 380 : 300 }); if (n <= 5 && !s.me) p.name1(s, q.x, q.y + 4, p.small ? 9.5 : 13, { max: p.W * 0.18 }); }
  },
  tell(p, ev) {
    const { w, R, cx, cy, face, at } = den(p), out: Beat[] = [], faces = w.faces.map((f) => ({ ...f })); let told = 0; const chest = (i: number) => { const q = at.get(i) ?? { x: cx, y: p.H * 0.9, h: 0 }; return { x: q.x, y: q.y - q.h * 0.55 }; }, skin = (): Beat => ({ b: "skin", id: "masque", key: `obsidienne:${faces.map((f) => `${f.shape[0]}${f.shape[1]}${f.open ? f.crack : "x"}`).join("")}::false`, svg: maskSvg(faces, null, false) });
    for (const e of [...ev].sort((a, b) => Number(["perce", "referme", "silence", "brisee", "cicatrise"].includes(a.k)) - Number(["perce", "referme", "silence", "brisee", "cicatrise"].includes(b.k)))) {
      const s = seatOf(p.m, e.s), look = (o: object) => pose(s, { bib: s.me ? BIB[0] : BIB[1], flip: (at.get(s.i)?.x ?? 0) > cx, ...o }), from = out.length;
      if ((e.k === "fissure" || e.k === "ecaille" || e.k === "glisse") && e.t !== undefined) { const q = face(e.t), quick = !s.me; if (at.has(s.i)) out.push(look({ pose: "frappe" })); out.push({ b: "sound", n: "tir" }, { b: "ball", from: chest(s.i), to: q, size: R * 0.14, ms: quick ? 200 : 300, high: 16, hot: e.k === "fissure" }); if (e.k === "fissure") { faces[e.t]!.crack = e.n ?? 1; out.push({ b: "sound", n: "brise" }, skin(), { b: "ring", at: q, c: C.braise, with: true }); } else out.push({ b: "pop", at: q, t: e.k === "glisse" ? "×" : `−${e.n}`, c: e.k === "glisse" ? C.cendre : C.braise, with: quick }); }
      if (e.k === "perce") out.push(look({ pose: "gagne", aura: 4, glow: C.citron }), { b: "sound", n: "feu" }, { b: "ball", from: chest(s.i), to: { x: cx, y: cy }, hot: true, size: R * 0.3, ms: 360 }, { b: "flash", c: C.citron }, { b: "shake", n: 9 }, { b: "sound", n: "but" }, { b: "pop", at: { x: cx, y: cy }, t: `−${e.n}`, c: C.citron, size: p.small ? 34 : 56 });
      if (e.k === "referme") { if (e.t !== undefined) faces[e.t]!.crack = Math.max(0, faces[e.t]!.crack - 1); out.push(look({ pose: "genou" }), { b: "sound", n: "rate" }, skin(), { b: "ring", at: face(e.t ?? 0), c: C.ciel, with: true }, ...(s.me ? [{ b: "cry", t: p.m.words.sealed!, bg: C.nuit, c: C.braise } as Beat] : [{ b: "pop", at: chest(s.i), t: "×", c: C.braise } as Beat])); }
      if (e.k === "silence") out.push(look({ pose: "genou" }), { b: "pop", at: chest(s.i), t: "×", c: C.braise });
      if (e.k === "cicatrise" && e.t !== undefined) { faces[e.t]!.crack = Math.max(0, faces[e.t]!.crack - 1); out.push(skin(), { b: "ring", at: face(e.t), c: C.ciel }); }
      if (e.k === "brisee") out.push({ b: "sound", n: "brise" }, { b: "flash", c: C.chaux }, { b: "shake", n: 12 }, { b: "move", id: "masque", to: { r: 14, y: cy + p.H * 0.5, a: 0 }, ms: 620, ease: "Quad.easeIn" }, { b: "cry", t: p.m.words.shattered!, bg: C.citron, c: C.nuit });
      // à beaucoup, les coups des autres partent ensemble
      if (e.s !== undefined && !s.me && ++told > 5) for (let k = from; k < out.length; k++) out[k] = { ...out[k]!, with: true };
    }
    return out;
  },
};

// ───────── Revanche ─────────
function tableau(p: Plan) {
  const w = p.m.world as RevancheView, n = Math.max(1, w.notions.length), a = w.me ?? 0, b = w.rival ?? w.players[a]!.rival, r = Math.min(p.H * 0.17, p.W * 0.115), gap = Math.min(p.W * 0.13, (p.W * 0.58) / n), at = (k: number) => ({ x: p.W / 2 + (k - (n - 1) / 2) * gap, y: p.H * (n > 3 ? (k % 2 ? 0.62 : 0.32) : 0.44) }), h = p.H * 0.52;
  return { w, n, a, b, r, gap, at, h };
}
export const revancheScene: Scene = {
  draw(p) {
    const { w, a, b, r, gap, at, h, n } = tableau(p), A = p.m.seats[a]!, B = p.m.seats[b]!, pick = p.m.pick as { notion?: number; act?: string } | null, back = w.leg === 2;
    p.img("fond", `tableau:${p.W}:${p.H}:${back}`, board(p.W, p.H, back), 0, 0, { w: p.W, ox: 0, oy: 0, z: 0 });
    p.body(A, p.W * 0.115, p.H * 0.97, h, { pose: "pret", bib: BIB[0], aura: pick?.act === "force" ? 2 : pick ? 1 : 0, glow: C.braise, z: 350 }); p.body(B, p.W * 0.885, p.H * 0.97, h, { pose: "bras", bib: BIB[1], flip: true, z: 350 }); p.name1(A, p.W * 0.115, p.H * 0.97, p.small ? 10.5 : 15, { max: p.W * 0.2 }); p.name1(B, p.W * 0.885, p.H * 0.97, p.small ? 10.5 : 15, { max: p.W * 0.2 });
    const lh = p.small ? 28 : 50, sum = (i: number) => String(w.players[i]!.first + w.players[i]!.back); p.led("s0", sum(a), p.W * 0.115, p.H * 0.17, lh, { on: BIB[0] }); p.led("s1", sum(b), p.W * 0.885, p.H * 0.17, lh, { on: BIB[1] });
    const list = w.notions.length ? w.notions : []; list.forEach((x, k) => {
      const q = at(k), open = w.open.find((o) => o.at === k), on = pick?.notion === k, foe = w.theirs[k]?.state; p.img(`notion${k}`, `notion:${x.state}:${on}`, magnet(x.state, on), q.x, q.y, { h: r * (on ? 1.5 : 1.3), z: 220, a: open || x.state === "reprise" || w.leg === 1 ? 1 : 0.62 });
      // ce que l'autre en a fait, en petit, à côté
      if (foe && foe !== "neuve") p.img(`leur${k}`, `notion:${foe}:false`, magnet(foe, false), q.x + r * 0.55, q.y - r * 0.5, { h: r * 0.5, z: 230 });
      if (open?.double) p.tag(`double${k}`, "×2", q.x - r * 0.55, q.y - r * 0.5, p.small ? 9.5 : 14, { bg: C.nuit, fg: C.citron, z: 235 });
      p.tag(`sujet${k}`, p.subject(x.subject), q.x, q.y + r * 0.86, p.small ? 9.5 : 14, { max: n > 3 ? gap * 1.86 : gap - 3, bg: on ? C.citron : C.chaux, z: 240 }); if (open) p.hot(q.x, q.y, Math.max(gap, r * 1.2), r * 1.6, { notion: k, act: pick?.act ?? "place" });
    });
    if (!list.length) p.word("vs", "VS", p.W / 2, p.H * 0.45, p.small ? 54 : 110, { z: 200 });
  },
  tell(p, ev) {
    const { w, a, b, at, h, r } = tableau(p), out: Beat[] = [], chest = (i: number) => ({ x: p.W * (i === a ? 0.115 : 0.885), y: p.H * 0.97 - h * 0.55 }), where = (e: { x?: string; k: string }, mine: boolean) => { const pick = -1, k = (mine ? w.notions : w.theirs).findIndex((n) => n.subject === e.x && (w.leg === 1 ? n.state === "neuve" : n.state !== "reprise")); return k >= 0 ? k : Math.max(0, pick); };
    for (const e of ev) {
      if (e.s !== a && e.s !== b) { if (e.k === "retour") out.push({ b: "sound", n: "gong" }, { b: "cry", t: p.m.words.second!, bg: C.braise, c: C.nuit }); continue; }
      const s = seatOf(p.m, e.s), mine = s.i === a, k = where(e, mine), q = w.notions.length ? at(k) : { x: p.W / 2, y: p.H * 0.45 }, bib = BIB[mine ? 0 : 1], look = (o: object) => pose(s, { bib, flip: !mine, ...o });
      if (e.k === "place" || e.k === "force" || e.k === "reprend") { out.push(look({ pose: "frappe", aura: e.k === "place" ? 0 : 2, glow: C.braise }), { b: "sound", n: "tir" }, { b: "ball", from: chest(s.i), to: q, hot: e.k !== "place", size: r * 0.42, ms: 320, high: 26 }, { b: "sound", n: e.k === "reprend" ? "but" : "impact" }); if (mine && w.notions.length) out.push({ b: "skin", id: `notion${k}`, key: `notion:${e.k === "reprend" ? "reprise" : "reussie"}:false`, svg: magnet(e.k === "reprend" ? "reprise" : "reussie", false) }); out.push({ b: "ring", at: q, c: bib, with: true }, { b: "pop", at: { ...chest(s.i), y: p.H * 0.97 - h * 1.06 }, t: `+${e.n}`, c: bib, size: p.small ? 22 : 36 }); if (e.k === "reprend" && mine) out.push({ b: "cry", t: p.m.words.regained!, bg: C.citron, c: C.nuit }); }
      if (e.k === "manque" || e.k === "manque-encore") { out.push({ b: "sound", n: "rate" }); if (mine && w.notions.length) out.push({ b: "skin", id: `notion${k}`, key: `notion:${e.k === "manque" ? "ratee" : "perdue"}:false`, svg: magnet(e.k === "manque" ? "ratee" : "perdue", false) }); out.push({ b: "pop", at: { ...chest(s.i), y: p.H * 0.97 - h * 1.06 }, t: "×", c: C.braise }); }
      if (e.k === "sans-faute" && mine) out.push({ b: "pop", at: { x: p.W / 2, y: p.H * 0.5 }, t: p.m.words.clean!, c: C.citron, size: p.small ? 18 : 28 });
    }
    return out;
  },
};
