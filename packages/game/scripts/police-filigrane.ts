/**
 * Fabrique « P2 Filigrane », la police des titres de L'Atelier d'Or, à partir des traits dessinés dans
 * `src/atelier-d-or/lettres.ts`. Aucun fichier de police repris d'ailleurs : `npx tsx scripts/police-filigrane.ts`.
 */
import { writeFileSync } from "node:fs";
import { ALPHABET, TRAIT, signe, type Pt } from "../src/atelier-d-or/lettres";

const U = 1000, K = 10;
type Glyphe = { code: number; av: number; cs: Pt[][] };
/** Le contour d'un fil rond : d'un côté, le bout arrondi, de l'autre côté, l'autre bout. */
function gaine(t: Pt[]): Pt[] {
  const r = TRAIT / 2, p = t.filter((q, i) => !i || Math.hypot(q[0] - t[i - 1]![0], q[1] - t[i - 1]![1]) > 0.01), n = p.length, dir = (i: number) => Math.atan2(p[i + 1]![1] - p[i]![1], p[i + 1]![0] - p[i]![0]);
  const rond = (c: Pt, from: number, to: number): Pt[] => { const k = Math.max(1, Math.ceil(Math.abs(to - from) / 0.45)); return Array.from({ length: k + 1 }, (_, i): Pt => { const g = from + ((to - from) * i) / k; return [c[0] + Math.cos(g) * r, c[1] + Math.sin(g) * r]; }); };
  const cote = (q: Pt[]): Pt[] => { const d = (i: number) => Math.atan2(q[i + 1]![1] - q[i]![1], q[i + 1]![0] - q[i]![0]), o: Pt[] = []; for (let i = 0; i < n; i++) { if (i === n - 1) { o.push(...rond(q[i]!, d(i - 1) + Math.PI / 2, d(i - 1) - Math.PI / 2)); break; } if (!i) { o.push(...rond(q[0]!, d(0) + Math.PI / 2, d(0) + Math.PI / 2)); continue; } let turn = d(i) - d(i - 1); while (turn > Math.PI) turn -= Math.PI * 2; while (turn < -Math.PI) turn += Math.PI * 2; if (turn < 0) o.push(...rond(q[i]!, d(i - 1) + Math.PI / 2, d(i - 1) + turn + Math.PI / 2)); else { const m = d(i - 1) + turn / 2 + Math.PI / 2, l = Math.min(r / Math.cos(turn / 2), r * 1.6); o.push([q[i]![0] + Math.cos(m) * l, q[i]![1] + Math.sin(m) * l]); } } return o; };
  void dir; if (n < 2) return rond(p[0]!, Math.PI * 2, 0).slice(1);
  return [...cote(p), ...cote([...p].reverse())];
}
const glyphes: Glyphe[] = ALPHABET.map((ch) => { const g = signe(ch); return { code: ch.codePointAt(0)!, av: Math.round(g.av * K), cs: g.traits.map((t) => gaine(t).map(([x, y]): Pt => [x * K, y * K])) }; });
glyphes.push({ code: 0x20, av: 21 * K, cs: [] }, { code: 0xa0, av: 21 * K, cs: [] }, { code: 0x202f, av: 11 * K, cs: [] });
glyphes.sort((a, b) => a.code - b.code);
const tous: Glyphe[] = [{ code: -1, av: 400, cs: [[[60, 0], [60, 600], [340, 600], [340, 0]]] }, ...glyphes];

// ───────── écriture TrueType ─────────
class W { b: number[] = []; u8(x: number) { this.b.push(x & 255); return this; } u16(x: number) { return this.u8(x >> 8).u8(x); } i16(x: number) { return this.u16(x < 0 ? x + 65536 : x); } u32(x: number) { return this.u16(Math.floor(x / 65536)).u16(x % 65536); } pad() { while (this.b.length % 4) this.b.push(0); return this; } }
const glyf = new W(), loca: number[] = []; let maxP = 0, maxC = 0; const boites: number[][] = [];
for (const g of tous) {
  loca.push(glyf.b.length); if (!g.cs.length) { boites.push([0, 0, 0, 0]); continue; }
  // le sens des contours est le même pour tous les traits : ils se superposent sans se trouer
  const cs = g.cs.map((c) => c.map(([x, y]) => [Math.round(x), Math.round(y)] as const).filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]!; return p[0] !== q[0] || p[1] !== q[1]; })), pts = cs.flat(), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  boites.push(box); maxP = Math.max(maxP, pts.length); maxC = Math.max(maxC, cs.length);
  glyf.i16(cs.length); box.forEach((v) => glyf.i16(v)); let n = -1; for (const c of cs) glyf.u16((n += c.length)); glyf.u16(0);
  pts.forEach((_, i) => glyf.u8(i === 0 ? 0x41 : 1)); let px = 0; for (const x of xs) { glyf.i16(x - px); px = x; } let py = 0; for (const y of ys) { glyf.i16(y - py); py = y; } glyf.pad();
}
loca.push(glyf.b.length);
const codes = tous.map((g, i) => [g.code, i] as const).filter(([c]) => c >= 0), segs = [...codes.map(([c, i]) => [c, c, i - c]), [0xffff, 0xffff, 1]] as number[][], sc = segs.length, pw = 2 ** Math.floor(Math.log2(sc));
const cmap = new W().u16(0).u16(1).u16(3).u16(1).u32(12), sub = new W().u16(4).u16(16 + sc * 8).u16(0).u16(sc * 2).u16(pw * 2).u16(Math.log2(pw)).u16((sc - pw) * 2);
segs.forEach((s) => sub.u16(s[1]!)); sub.u16(0); segs.forEach((s) => sub.u16(s[0]!)); segs.forEach((s) => sub.u16((s[2]! + 65536) % 65536)); segs.forEach(() => sub.u16(0)); cmap.b.push(...sub.b);
const avMax = Math.max(...tous.map((g) => g.av)), all = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...boites.map((b) => b[k]!))), nom = "P2 Filigrane";
const head = new W().u32(0x10000).u32(0x10000).u32(0).u32(0x5f0f3cf5).u16(0b1011).u16(U).u32(0).u32(3_900_000_000).u32(0).u32(3_900_000_000); all.forEach((v) => head.i16(v)); head.u16(0).u16(8).i16(2).i16(1).i16(0);
const ASC = 960, DESC = -200, hhea = new W().u32(0x10000).i16(ASC).i16(DESC).i16(0).u16(avMax).i16(0).i16(0).i16(all[2]!).i16(1).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).u16(tous.length);
const hmtx = new W(); tous.forEach((g, i) => hmtx.u16(g.av).i16(boites[i]![0]!));
const maxp = new W().u32(0x10000).u16(tous.length).u16(maxP).u16(maxC).u16(0).u16(0).u16(1).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0);
const locaT = new W(); loca.forEach((x) => locaT.u32(x));
const noms = [[1, nom], [2, "Regular"], [3, "p2-filigrane-1"], [4, nom], [5, "Version 1.0"], [6, "P2Filigrane"]] as const, name = new W().u16(0).u16(noms.length).u16(6 + noms.length * 12), txt = new W();
for (const [id, s] of noms) { name.u16(3).u16(1).u16(0x409).u16(id).u16(s.length * 2).u16(txt.b.length); for (const ch of s) txt.u16(ch.charCodeAt(0)); } name.b.push(...txt.b);
const post = new W().u32(0x30000).u32(0).i16(-75).i16(50).u32(0).u32(0).u32(0).u32(0).u32(0);
const os2 = new W().u16(4).i16(450).u16(400).u16(5).u16(0); for (const v of [650, 600, 0, 75, 650, 600, 0, 350, 50, 258]) os2.i16(v); os2.i16(0); for (let i = 0; i < 10; i++) os2.u8(0); os2.u32(1).u32(0).u32(0).u32(0); for (const ch of "P2  ") os2.u8(ch.charCodeAt(0)); os2.u16(0x40).u16(0x20).u16(0x202f).i16(ASC).i16(DESC).i16(0).u16(ASC).u16(-DESC).u32(1).u32(0).i16(560).i16(700).u16(0).u16(0x20).u16(1);
const tables: [string, W][] = [["OS/2", os2], ["cmap", cmap], ["glyf", glyf], ["head", head], ["hhea", hhea], ["hmtx", hmtx], ["loca", locaT], ["maxp", maxp], ["name", name], ["post", post]];
const somme = (b: number[]) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i]! * 2 ** 24 + (b[i + 1] ?? 0) * 65536 + (b[i + 2] ?? 0) * 256 + (b[i + 3] ?? 0)) % 2 ** 32)) % 2 ** 32; return s; };
const n = tables.length, p2 = 2 ** Math.floor(Math.log2(n)), dir = new W().u32(0x10000).u16(n).u16(p2 * 16).u16(Math.log2(p2)).u16((n - p2) * 16), data: number[] = []; let off = 12 + n * 16, headAt = 0;
for (const [tag, w] of tables) { const len = w.b.length, sum = somme(w.b); w.pad(); if (tag === "head") headAt = off; for (const ch of tag) dir.u8(ch.charCodeAt(0)); dir.u32(sum).u32(off).u32(len); data.push(...w.b); off += w.b.length; }
const out = [...dir.b, ...data], adj = (0xb1b0afba - somme(out) + 2 ** 32) % 2 ** 32; [24, 16, 8, 0].forEach((s, i) => { out[headAt + 8 + i] = Math.floor(adj / 2 ** s) % 256; });
const cible = new URL("../../../apps/web/src/components/univers/atelier-d-or/filigrane.ttf", import.meta.url); writeFileSync(cible, Buffer.from(out)); console.log(`${tous.length} signes, ${out.length} octets`);
