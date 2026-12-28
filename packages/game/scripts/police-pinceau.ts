/**
 * Fabrique « P2 Pinceau », la police des titres des Trois Épreuves, à partir de coups de pinceau
 * décrits ici. Aucun fichier de police repris d'ailleurs : `npx tsx scripts/police-pinceau.ts`.
 */
import { writeFileSync } from "node:fs";
import { pinceau, type P } from "../src/trois-epreuves/encre";

/** Traits de chaque signe, hauteur 100, ligne de base à 0, vers le haut. Troisième élément : [épaisseur au départ, à l'arrivée]. */
type T = [string, number?, number?];
const F = (s: string): P[] => { const n = s.trim().split(/[\s,]+/).map(Number), o: P[] = []; for (let i = 0; i < n.length; i += 2) o.push([n[i]!, n[i + 1]!]); return o; };
const L: Record<string, T[]> = {
  A: [["34 103 22 60 2 -3", 0.8, 0.2], ["32 98 46 52 66 -2", 0.6, 0.75], ["12 33 34 36 58 34", 0.6, 0.3]],
  B: [["10 100 11 50 9 -2", 0.9, 0.7], ["8 94 38 98 48 80 38 58 14 53", 0.6, 0.3], ["14 54 46 56 58 32 44 6 8 2", 0.5, 0.35]],
  C: [["58 84 42 99 18 90 5 52 16 12 40 0 62 16", 0.9, 0.15]],
  D: [["11 100 12 50 10 0", 0.9, 0.7], ["4 94 36 98 60 76 62 40 44 8 8 1", 0.6, 0.35]],
  E: [["12 98 12 50 11 2", 0.9, 0.8], ["8 94 32 95 56 100", 0.8, 0.25], ["12 52 32 53 48 56", 0.7, 0.25], ["8 3 34 3 60 8", 0.8, 0.2]],
  F: [["12 98 13 50 10 -4", 0.9, 0.35], ["8 94 32 95 57 100", 0.8, 0.25], ["12 52 32 53 49 56", 0.7, 0.25]],
  G: [["58 86 42 99 18 90 5 52 16 12 40 1 58 12 58 42", 0.9, 0.7], ["36 42 50 43 70 46", 0.6, 0.3]],
  H: [["11 101 12 50 9 -3", 0.9, 0.4], ["57 101 57 50 58 -3", 0.8, 0.6], ["12 49 34 51 57 54", 0.6, 0.6]],
  I: [["11 101 12 50 10 -3", 0.95, 0.55]],
  J: [["40 100 41 50 36 12 18 -1 2 14", 0.9, 0.2]],
  K: [["11 101 12 50 10 -3", 0.9, 0.5], ["55 99 38 72 14 47", 0.5, 0.6], ["20 54 40 30 64 -2", 0.6, 0.75]],
  L: [["12 101 12 50 11 4", 0.9, 0.8], ["8 3 32 3 58 10", 0.8, 0.2]],
  M: [["12 98 8 50 4 -3", 0.8, 0.45], ["12 98 26 60 40 28", 0.7, 0.5], ["68 100 56 62 40 28", 0.7, 0.5], ["68 100 73 50 78 -3", 0.8, 0.65]],
  N: [["10 98 11 50 8 -3", 0.8, 0.4], ["10 98 34 50 60 1", 0.8, 0.7], ["60 102 60 50 60 1", 0.6, 0.6]],
  O: [["40 97 16 90 4 52 14 12 38 1 62 14 70 52 58 90 32 97", 0.8, 0.35]],
  P: [["11 100 12 50 9 -4", 0.9, 0.4], ["5 94 40 99 56 78 44 50 14 45", 0.6, 0.25]],
  Q: [["40 97 16 90 4 52 14 12 38 1 62 14 70 52 58 90 32 97", 0.8, 0.35], ["42 26 56 8 76 -10", 0.6, 0.3]],
  R: [["11 100 12 50 9 -3", 0.9, 0.5], ["5 94 40 99 54 78 42 53 14 49", 0.6, 0.4], ["28 50 44 26 66 -3", 0.6, 0.7]],
  S: [["54 86 38 99 16 92 10 72 30 54 52 38 52 14 32 0 4 14", 0.8, 0.2]],
  T: [["2 92 32 95 66 100", 0.8, 0.3], ["34 95 35 50 32 -4", 0.7, 0.4]],
  U: [["9 101 8 50 16 10 36 0 56 12 60 50 60 101", 0.9, 0.5]],
  V: [["3 101 18 50 33 -1", 0.9, 0.6], ["33 -1 48 50 66 104", 0.5, 0.2]],
  W: [["3 101 12 50 22 -1", 0.9, 0.6], ["22 -1 34 40 44 76", 0.5, 0.4], ["44 76 54 38 66 -1", 0.5, 0.6], ["66 -1 78 50 90 104", 0.5, 0.2]],
  X: [["4 100 32 50 64 -2", 0.8, 0.7], ["60 102 32 50 2 -3", 0.7, 0.25]],
  Y: [["3 101 16 74 32 50", 0.9, 0.5], ["64 104 48 74 32 50 28 22 26 -4", 0.6, 0.35]],
  Z: [["4 93 32 95 60 98", 0.8, 0.6], ["60 98 32 50 4 3", 0.6, 0.6], ["4 3 34 3 66 9", 0.7, 0.25]],
  "0": [["34 97 13 88 4 50 13 12 32 1 52 14 58 52 50 88 28 97", 0.8, 0.35]], "1": [["4 78 18 88 28 101 28 50 27 -2", 0.4, 0.6]], "2": [["6 80 20 98 42 94 48 72 30 38 5 4", 0.7, 0.6], ["5 4 30 3 56 9", 0.7, 0.25]],
  "3": [["8 92 30 99 46 82 38 60 20 54", 0.7, 0.4], ["20 54 46 52 52 26 36 3 4 10", 0.4, 0.25]], "4": [["36 101 20 60 4 32 34 32 62 36", 0.8, 0.3], ["42 66 42 30 41 -4", 0.8, 0.4]], "5": [["14 96 32 97 52 101", 0.8, 0.3], ["14 96 12 76 10 56 34 60 52 40 44 10 22 0 3 12", 0.7, 0.2]],
  "6": [["46 99 22 78 6 40 14 8 34 0 52 18 46 42 28 48 10 34", 0.6, 0.25]], "7": [["4 93 28 95 56 99 36 50 24 -4", 0.8, 0.4]], "8": [["48 82 32 98 12 86 16 64 42 42 50 18 32 1 10 14 14 40 42 62 50 84", 0.7, 0.4]], "9": [["50 78 36 98 12 90 6 68 20 52 42 58 50 80 46 40 28 -3", 0.7, 0.3]],
  "-": [["4 44 20 45 38 48", 0.8, 0.3]], "'": [["10 104 12 92 5 76", 0.9, 0.2]], ".": [["5 10 10 5 16 2", 0.9, 0.7]], ",": [["8 12 12 2 4 -16", 0.9, 0.2]], "!": [["10 103 12 66 11 32", 1, 0.3], ["6 9 11 5 17 2", 0.9, 0.7]], "?": [["4 82 20 100 42 90 42 66 24 50 22 30", 0.7, 0.4], ["17 9 22 5 28 2", 0.9, 0.7]], ":": [["6 68 11 64 17 61", 0.9, 0.7], ["6 12 11 8 17 5", 0.9, 0.7]],
};
const ACC: Record<string, T[]> = { "´": [["2 112 14 120 26 134", 0.3, 0.7]], "`": [["2 134 14 122 26 112", 0.8, 0.25]], "^": [["0 112 10 122 17 131", 0.4, 0.6], ["17 131 26 122 36 111", 0.6, 0.4]], "¨": [["0 124 5 120 10 117", 0.9, 0.7], ["22 124 27 120 32 117", 0.9, 0.7]], "¸": [["8 2 12 -12 2 -22", 0.7, 0.3]] };
const AVEC: Record<string, [string, string]> = { É: ["E", "´"], È: ["E", "`"], Ê: ["E", "^"], Ë: ["E", "¨"], À: ["A", "`"], Â: ["A", "^"], Î: ["I", "^"], Ï: ["I", "¨"], Ô: ["O", "^"], Û: ["U", "^"], Ù: ["U", "`"], Ü: ["U", "¨"], Ç: ["C", "¸"] };
const EPAIS = 17, U = 1000, K = 7;

const traits = (ts: T[], dx = 0): P[][] => ts.map(([s, a, b], i) => pinceau(F(s).map(([x, y]): P => [x + dx, y]), EPAIS, { a: a ?? 0.7, b: b ?? 0.3, seed: s.length + i * 7 }));
const large = (cs: P[][]) => Math.max(...cs.flat().map((p) => p[0]));
type Glyphe = { code: number; av: number; cs: P[][] };
const glyphes: Glyphe[] = [];
const ajoute = (ch: string, cs: P[][], k = 1) => { const min = Math.min(...cs.flat().map((p) => p[0])); const c2 = cs.map((c) => c.map(([x, y]): P => [(x - min + 5) * K * k, y * K * k])); glyphes.push({ code: ch.codePointAt(0)!, av: Math.round(large(c2) + 5 * K * k), cs: c2 }); };
const base = (ch: string): P[][] => { const a = AVEC[ch]; if (!a) return traits(L[ch]!); const b = traits(L[a[0]]!), w = large(b); return [...b, ...traits(ACC[a[1]]!, w / 2 - 14)]; };
for (const ch of [...Object.keys(L), ...Object.keys(AVEC)]) { ajoute(ch, base(ch)); const low = ch.toLowerCase(); if (low !== ch) ajoute(low, base(ch), 0.8); }
{ const o = base("O"), e = traits(L.E!, large(o) - 8); ajoute("Œ", [...o, ...e]); ajoute("œ", [...o, ...e], 0.8); }
for (const [a, b] of [["’", "'"], ["–", "-"]] as const) ajoute(a, traits(L[b]!));
glyphes.push({ code: 0x20, av: 26 * K, cs: [] }, { code: 0xa0, av: 26 * K, cs: [] }, { code: 0x202f, av: 14 * K, cs: [] });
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
const avMax = Math.max(...tous.map((g) => g.av)), all = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...boites.map((b) => b[k]!))), nom = "P2 Pinceau";
const head = new W().u32(0x10000).u32(0x10000).u32(0).u32(0x5f0f3cf5).u16(0b1011).u16(U).u32(0).u32(3_900_000_000).u32(0).u32(3_900_000_000); all.forEach((v) => head.i16(v)); head.u16(0).u16(8).i16(2).i16(1).i16(0);
const ASC = 960, DESC = -200, hhea = new W().u32(0x10000).i16(ASC).i16(DESC).i16(0).u16(avMax).i16(0).i16(0).i16(all[2]!).i16(1).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).u16(tous.length);
const hmtx = new W(); tous.forEach((g, i) => hmtx.u16(g.av).i16(boites[i]![0]!));
const maxp = new W().u32(0x10000).u16(tous.length).u16(maxP).u16(maxC).u16(0).u16(0).u16(1).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0);
const locaT = new W(); loca.forEach((x) => locaT.u32(x));
const noms = [[1, nom], [2, "Regular"], [3, "p2-pinceau-1"], [4, nom], [5, "Version 1.0"], [6, "P2Pinceau"]] as const, name = new W().u16(0).u16(noms.length).u16(6 + noms.length * 12), txt = new W();
for (const [id, s] of noms) { name.u16(3).u16(1).u16(0x409).u16(id).u16(s.length * 2).u16(txt.b.length); for (const ch of s) txt.u16(ch.charCodeAt(0)); } name.b.push(...txt.b);
const post = new W().u32(0x30000).u32(0).i16(-75).i16(50).u32(0).u32(0).u32(0).u32(0).u32(0);
const os2 = new W().u16(4).i16(450).u16(400).u16(5).u16(0); for (const v of [650, 600, 0, 75, 650, 600, 0, 350, 50, 258]) os2.i16(v); os2.i16(0); for (let i = 0; i < 10; i++) os2.u8(0); os2.u32(1).u32(0).u32(0).u32(0); for (const ch of "P2  ") os2.u8(ch.charCodeAt(0)); os2.u16(0x40).u16(0x20).u16(0x202f).i16(ASC).i16(DESC).i16(0).u16(ASC).u16(-DESC).u32(1).u32(0).i16(560).i16(700).u16(0).u16(0x20).u16(1);
const tables: [string, W][] = [["OS/2", os2], ["cmap", cmap], ["glyf", glyf], ["head", head], ["hhea", hhea], ["hmtx", hmtx], ["loca", locaT], ["maxp", maxp], ["name", name], ["post", post]];
const somme = (b: number[]) => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i]! * 2 ** 24 + (b[i + 1] ?? 0) * 65536 + (b[i + 2] ?? 0) * 256 + (b[i + 3] ?? 0)) % 2 ** 32)) % 2 ** 32; return s; };
const n = tables.length, p2 = 2 ** Math.floor(Math.log2(n)), dir = new W().u32(0x10000).u16(n).u16(p2 * 16).u16(Math.log2(p2)).u16((n - p2) * 16), data: number[] = []; let off = 12 + n * 16, headAt = 0;
for (const [tag, w] of tables) { const len = w.b.length, sum = somme(w.b); w.pad(); if (tag === "head") headAt = off; for (const ch of tag) dir.u8(ch.charCodeAt(0)); dir.u32(sum).u32(off).u32(len); data.push(...w.b); off += w.b.length; }
const out = [...dir.b, ...data], adj = (0xb1b0afba - somme(out) + 2 ** 32) % 2 ** 32; [24, 16, 8, 0].forEach((s, i) => { out[headAt + 8 + i] = Math.floor(adj / 2 ** s) % 256; });
const cible = new URL("../../../apps/web/src/components/univers/trois-epreuves/pinceau.ttf", import.meta.url); writeFileSync(cible, Buffer.from(out)); console.log(`${tous.length} signes, ${out.length} octets`);
