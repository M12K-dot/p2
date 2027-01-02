/** Termine les mailles (usure, ombres de contact) et les range dans un fichier compact, lu par `../src/trois-d/lire.ts`. */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import type { Maille, V3 } from "./maille";

const TMP = "/tmp/atelier", EXE = `${TMP}/cuisson`;
/** Compile la cuisson une fois. */
export function cuiseur(): string { mkdirSync(TMP, { recursive: true }); if (!existsSync(EXE)) execFileSync("gcc", ["-O3", "-march=native", "-ffast-math", "-w", fileURLToPath(new URL("./cuisson.c", import.meta.url)), "-o", EXE, "-lm", "-lpthread"]); return EXE; }
export type Piece = { m: Maille; /** Lumière cuite par sommet, pour un décor qui ne bouge pas. */ lum?: Float32Array; /** Point autour duquel la pièce tourne. */ pivot?: V3; /** Autres pièces qui lui font de l'ombre ; toutes par défaut. */ avec?: string[] };
export type Jeu = Record<string, Piece>;

/** Arêtes saillantes : là où la peinture s'use. */
function usure(m: Maille) {
  const n = m.pos.length / 3, s = new Float32Array(n), w = new Float32Array(n), cle = new Map<string, number>(), rep = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(m.pos[i * 3]! * 2e3)},${Math.round(m.pos[i * 3 + 1]! * 2e3)},${Math.round(m.pos[i * 3 + 2]! * 2e3)}`, j = cle.get(k); if (j === undefined) { cle.set(k, i); rep[i] = i; } else rep[i] = j; }
  for (let t = 0; t < m.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = m.idx[t + k]!, b = m.idx[t + ((k + 1) % 3)]!; for (const [x, y] of [[a, b], [b, a]] as const) { const d = [m.pos[y * 3]! - m.pos[x * 3]!, m.pos[y * 3 + 1]! - m.pos[x * 3 + 1]!, m.pos[y * 3 + 2]! - m.pos[x * 3 + 2]!], l = Math.hypot(...d); if (l < 1e-6) continue; const c = -((m.nor[x * 3]! - m.nor[y * 3]!) * d[0]! + (m.nor[x * 3 + 1]! - m.nor[y * 3 + 1]!) * d[1]! + (m.nor[x * 3 + 2]! - m.nor[y * 3 + 2]!) * d[2]!) / (l * l); const r = rep[x]!; s[r]! += Math.max(-30, Math.min(60, -c * -1)); w[r]!++; } }
  for (let i = 0; i < n; i++) { const r = rep[i]!, k = w[r] ? s[r]! / w[r]! : 0; m.mat[i * 4 + 3] = m.mat[i * 4 + 3]! * Math.max(0, Math.min(1, (k - 24) / 18)); }
}
/** Ombre de contact de chaque sommet, toutes pièces en place. `sol` ajoute un plancher à cette hauteur. */
export function ombres(j: Jeu, portee = 0.9, sol: number | null = null, rayons = 196) {
  for (const [nom, p] of Object.entries(j)) {
    const autres = (p.avec ?? Object.keys(j)).filter((x) => x !== nom).map((x) => j[x]!.m), tris: number[] = []; for (const m of [p.m, ...autres]) for (const i of m.idx) tris.push(m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!);
    if (sol !== null) tris.push(-20, sol, -20, -20, sol, 20, 20, sol, 20, -20, sol, -20, 20, sol, 20, 20, sol, -20);
    const o = cuit({ mode: 0, tris, mats: tris.length / 9, points: p.m.pos, normales: p.m.nor, rayons, portee });
    for (let i = 0; i < o.length; i++) p.m.col[i * 4 + 3] = o[i]!;
  }
}
export type Lampe = { p: V3; d: V3; c: V3; co: number; ci: number; /** Vraie lampe du jeu : seul son rebond est cuit. */ seul?: boolean };
/** Appelle la cuisson. Mode 0 : occlusion. Mode 1 : lumière. */
export function cuit(o: { mode: 0 | 1; tris: number[]; mats: number | number[]; points: ArrayLike<number>; normales: ArrayLike<number>; rayons: number; portee?: number; matieres?: { al: V3; em: V3 }[]; lampes?: Lampe[] }): Float32Array {
  const nt = o.tris.length / 9, np = o.points.length / 3, ms = o.matieres ?? [], ls = o.lampes ?? [], b = Buffer.alloc(28 + nt * 40 + np * 24 + ms.length * 24 + ls.length * 48); let at = 0;
  const i32 = (x: number) => { at = b.writeInt32LE(x, at); }, f32 = (x: number) => { at = b.writeFloatLE(x, at); };
  for (const x of [o.mode, nt, np, o.rayons, ms.length, ls.length]) i32(x); f32(o.portee ?? 1);
  for (let t = 0; t < nt; t++) { for (let k = 0; k < 9; k++) f32(o.tris[t * 9 + k]!); i32(Array.isArray(o.mats) ? o.mats[t]! : 0); }
  for (let i = 0; i < np * 3; i++) f32(o.points[i]!); for (let i = 0; i < np * 3; i++) f32(o.normales[i]!);
  for (const m of ms) for (const x of [...m.al, ...m.em]) f32(x); for (const l of ls) for (const x of [...l.p, ...l.d, ...l.c, l.co, l.ci, l.seul ? 1 : 0]) f32(x);
  cuiseur(); const e = `${TMP}/in-${process.pid}.bin`, s = `${TMP}/out-${process.pid}.bin`; writeFileSync(e, b); execFileSync(EXE, [e, s]); const r = readFileSync(s); return new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength));
}

/** Lumière cuite la plus forte que le fichier sait écrire. */
export const LUM = 16;
/** 20 octets par sommet, 24 avec la lumière cuite : position 16 bits et motif, normale octaédrique, couleur et ombre, matière. */
export function range(j: Jeu, fichier: string, plus: object = {}): string {
  const tete: Record<string, unknown> = {}, bouts: Buffer[] = []; let at = 0, tri = 0, som = 0;
  for (const [nom, { m, lum, pivot = [0, 0, 0] }] of Object.entries(j)) {
    const S = lum ? 24 : 20;
    usure(m); const n0 = m.pos.length / 3, min: V3 = [1e9, 1e9, 1e9], max: V3 = [-1e9, -1e9, -1e9]; for (let i = 0; i < n0; i++) for (let k = 0; k < 3; k++) { const x = m.pos[i * 3 + k]! - pivot[k]!; min[k] = Math.min(min[k]!, x); max[k] = Math.max(max[k]!, x); }
    const t = Math.max(...max.map((x, i) => x - min[i]!), 1e-6), v = Buffer.alloc(n0 * S), num = new Int32Array(n0), vu = new Map<string, number>(); let n = 0;
    const u8 = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)));
    for (let i = 0; i < n0; i++) {
      const q = n * S; for (let k = 0; k < 3; k++) v.writeUInt16LE(Math.round(((m.pos[i * 3 + k]! - pivot[k]! - min[k]!) / t) * 65535), q + k * 2); v.writeUInt16LE(m.mot[i]!, q + 6);
      let [x, y, z] = [m.nor[i * 3]!, m.nor[i * 3 + 1]!, m.nor[i * 3 + 2]!]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; z /= l; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      v.writeInt16LE(Math.round(x * 32767), q + 8); v.writeInt16LE(Math.round(y * 32767), q + 10); for (let k = 0; k < 4; k++) { v[q + 12 + k] = u8(m.col[i * 4 + k]!); v[q + 16 + k] = u8(m.mat[i * 4 + k]!); }
      if (lum) { const [a, b, c] = [lum[i * 3]!, lum[i * 3 + 1]!, lum[i * 3 + 2]!].map((e) => Math.sqrt(Math.max(0, e) / LUM)) as V3, k = Math.max(a, b, c, 1 / 255), M = Math.min(1, Math.ceil(k * 255) / 255); v[q + 20] = u8(a / M); v[q + 21] = u8(b / M); v[q + 22] = u8(c / M); v[q + 23] = u8(M); }
      const cle = v.toString("latin1", q, q + S), d = vu.get(cle); if (d === undefined) { vu.set(cle, n); num[i] = n++; } else num[i] = d;
    }
    const gros = n > 65535, I: number[] = []; for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [num[m.idx[i]!]!, num[m.idx[i + 1]!]!, num[m.idx[i + 2]!]!]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
    // sommets rangés dans l'ordre d'emploi : meilleur pour la puce graphique et pour la compression
    const ordre = new Int32Array(n).fill(-1); let o = 0; const vb = Buffer.alloc(n * S); for (let i = 0; i < I.length; i++) { const a = I[i]!; if (ordre[a]! < 0) { v.copy(vb, o * S, a * S, a * S + S); ordre[a] = o++; } I[i] = ordre[a]!; }
    const ib = Buffer.alloc(I.length * (gros ? 4 : 2)); I.forEach((x, i) => (gros ? ib.writeUInt32LE(x, i * 4) : ib.writeUInt16LE(x, i * 2)));
    // colonnes : chaque octet avec ses semblables, en écarts ; gzip y gagne beaucoup
    const cols = Buffer.alloc(o * S); for (let k = 0; k < S; k++) { let p = 0; for (let i = 0; i < o; i++) { const x = vb[i * S + k]!; cols[k * o + i] = (x - p) & 255; p = x; } }
    const isz = gros ? 4 : 2, ic = Buffer.alloc(ib.length); { let p = 0; const M = gros ? 0xffffffff : 0xffff; I.forEach((x, i) => { const d = x - p, z = ((d << 1) ^ (d >> 31)) >>> 0; p = x; for (let k = 0; k < isz; k++) ic[k * I.length + i] = ((z & M) >>> (k * 8)) & 255; }); }
    tete[nom] = { n: o, i: I.length, g: gros ? 1 : 0, ...(lum ? { l: 1 } : {}), at, min, t, pivot }; bouts.push(cols, ic); at += cols.length + ic.length; tri += I.length / 3; som += o;
  }
  const h = Buffer.from(JSON.stringify({ pieces: tete, ...plus })), l = Buffer.alloc(4); l.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([l, h, ...bouts]), { level: 9 }); writeFileSync(fichier, z);
  return `${fichier.split("/").at(-1)} : ${Object.keys(j).length} pièces, ${som} sommets, ${tri} triangles, ${(z.length / 1024).toFixed(0)} Ko`;
}
