import { BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from "three";

export type Pieces = { geo: Record<string, BufferGeometry>; pivot: Record<string, [number, number, number]>; plus: Record<string, unknown> };
type Tete = { n: number; i: number; g: 0 | 1; l?: 1; at: number; min: [number, number, number]; t: number; pivot: [number, number, number] };

async function ouvre(b: ArrayBuffer): Promise<Uint8Array> {
  const u = new Uint8Array(b); if (u[0] !== 0x1f || u[1] !== 0x8b) return u; // le réseau l'a déjà ouvert
  if (typeof DecompressionStream !== "undefined") return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return (await import("three/examples/jsm/libs/fflate.module.js")).gunzipSync(u);
}
/** Lit un fichier de l'atelier (`../../atelier/paquet.ts`) : une géométrie par pièce, posée autour de son pivot. */
export async function lire(b: ArrayBuffer): Promise<Pieces> {
  const u = await ouvre(b), dv = new DataView(u.buffer, u.byteOffset), h = dv.getUint32(0, true), { pieces, ...plus } = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + h))) as { pieces: Record<string, Tete> }, base = 4 + h, out: Pieces = { geo: {}, pivot: {}, plus };
  for (const [nom, p] of Object.entries(pieces)) {
    const S = p.l ? 24 : 20, src = u.subarray(base + p.at), v = new Uint8Array(p.n * S); for (let k = 0; k < S; k++) { let a = 0; for (let i = 0; i < p.n; i++) { a = (a + src[k * p.n + i]!) & 255; v[i * S + k] = a; } }
    const s = src.subarray(p.n * S), idx = p.g ? new Uint32Array(p.i) : new Uint16Array(p.i), w = p.g ? 4 : 2; { let a = 0; for (let i = 0; i < p.i; i++) { let z = 0; for (let k = 0; k < w; k++) z |= s[k * p.i + i]! << (k * 8); a += (z >>> 1) ^ -(z & 1); idx[i] = a; } }
    const g = new BufferGeometry(), pos = new Float32Array(p.n * 3), nor = new Int8Array(p.n * 4), mat = new Uint8Array(p.n * 8), X = new Uint16Array(v.buffer), N = new Int16Array(v.buffer), H = S / 2;
    for (let i = 0; i < p.n; i++) {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = p.min[k]! + (X[i * H + k]! / 65535) * p.t;
      let x = N[i * H + 4]! / 32767, y = N[i * H + 5]! / 32767; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      const l = Math.hypot(x, y, z) || 1; nor[i * 4] = Math.round((x / l) * 127); nor[i * 4 + 1] = Math.round((y / l) * 127); nor[i * 4 + 2] = Math.round((z / l) * 127); nor[i * 4 + 3] = X[i * H + 3]!;
      for (let k = 0; k < 8; k++) mat[i * 8 + k] = v[i * S + 12 + k]!;
    }
    const nb = new InterleavedBuffer(nor, 4), mb = new InterleavedBuffer(mat, 8);
    g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute("motif", new InterleavedBufferAttribute(nb, 1, 3, false));
    g.setAttribute("teinte", new InterleavedBufferAttribute(mb, 4, 0, true)); g.setAttribute("matiere", new InterleavedBufferAttribute(mb, 4, 4, true)); if (p.l) { const l = new Uint8Array(p.n * 4); for (let i = 0; i < p.n; i++) for (let k = 0; k < 4; k++) l[i * 4 + k] = v[i * 24 + 20 + k]!; g.setAttribute("lumiere", new BufferAttribute(l, 4, true)); }
    g.setIndex(new BufferAttribute(idx, 1)); g.computeBoundingSphere();
    out.geo[nom] = g; out.pivot[nom] = p.pivot;
  }
  return out;
}
/** Réunit des pièces qui bougent ensemble : un seul appel de dessin. */
export function fusionne(gs: BufferGeometry[]): BufferGeometry {
  let n = 0, i = 0; for (const g of gs) { n += g.getAttribute("position").count; i += g.index!.count; }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), mat = new Uint8Array(n * 8), idx = new Uint32Array(i); let a = 0, b = 0;
  for (const g of gs) { const c = g.getAttribute("position").count; pos.set(g.getAttribute("position").array as Float32Array, a * 3); nor.set((g.getAttribute("normal") as InterleavedBufferAttribute).data.array as Int8Array, a * 4); mat.set((g.getAttribute("teinte") as InterleavedBufferAttribute).data.array as Uint8Array, a * 8); const q = g.index!.array; for (let k = 0; k < q.length; k++) idx[b + k] = q[k]! + a; a += c; b += q.length; }
  const g = new BufferGeometry(), nb = new InterleavedBuffer(nor, 4), mb = new InterleavedBuffer(mat, 8);
  g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute("motif", new InterleavedBufferAttribute(nb, 1, 3, false)); g.setAttribute("teinte", new InterleavedBufferAttribute(mb, 4, 0, true)); g.setAttribute("matiere", new InterleavedBufferAttribute(mb, 4, 4, true)); g.setIndex(new BufferAttribute(n > 65535 ? idx : Uint16Array.from(idx), 1)); g.computeBoundingSphere(); return g;
}
