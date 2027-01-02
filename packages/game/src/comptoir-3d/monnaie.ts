import { InstancedMesh, Matrix4, Quaternion, Vector3, type Material, type Scene } from "three";
import type { Pieces } from "../trois-d/lire";

/** Rayon d'une pièce de cuivre, de laiton, d'or. */
export const RAYON = [0.066, 0.078, 0.092] as const, EP = 0.25;
type Piece = { k: 0 | 1 | 2; p: Vector3; q: Quaternion; /** Rangée : où elle va, d'où, avancée. */ but?: Vector3; de?: Vector3; t?: number; /** Libre : sa vitesse, sa rotation. */ v?: Vector3; w?: Vector3; vie?: number; e: number };
const M = new Matrix4(), S = new Vector3(), DROIT = new Quaternion(), Q = new Quaternion();
/**
 * Toutes les pièces de monnaie d'une scène, en trois appels de dessin. Les unes sont rangées (un tas, un plateau) et
 * glissent d'une place à l'autre ; les autres jaillissent, retombent, tintent et restent où elles sont.
 */
export class Monnaie {
  private m: InstancedMesh[]; private rangs: Map<string, Piece> = new Map(); private libres: Piece[] = [];
  constructor(s: Scene, p: Pieces, mat: Material, private max: number, private sol: (x: number, z: number) => number, private tinte: (force: number) => void = () => {}) { this.m = [0, 1, 2].map((k) => { const x = new InstancedMesh(p.geo[`piece-${k}`]!, mat, max); x.count = 0; x.frustumCulled = false; x.castShadow = max > 50; x.receiveShadow = true; /* en image légère, les pièces n'ont que leur reflet */ s.add(x); return x; }); }
  /** Range les pièces : chaque nom garde la sienne, qui glisse à sa nouvelle place. `net` : sans mouvement. */
  range(l: { cle: string; k: 0 | 1 | 2; p: Vector3 }[], net = false) {
    const vus = new Set(l.map((x) => x.cle)); for (const c of [...this.rangs.keys()]) if (!vus.has(c)) this.rangs.delete(c);
    for (const x of l) { const a = this.rangs.get(x.cle); if (!a || net) { const e = a?.e ?? (net ? 1 : 0.01); this.rangs.set(x.cle, { k: x.k, p: x.p.clone(), q: new Quaternion(), e }); continue; } const but = a.but ?? a.p; if (but.distanceToSquared(x.p) < 1e-8) continue; a.de = a.p.clone(); a.but = x.p.clone(); a.t = 0; }
  }
  /** Une pièce rangée, tenue par le doigt : elle y reste tant qu'on l'appelle à chaque image. */
  tiens(cle: string, p: Vector3, k: number) { const a = this.rangs.get(cle); if (!a) return; a.p.lerp(p, k); a.de = a.p.clone(); a.t = 0; }
  place(cle: string) { return this.rangs.get(cle)?.p ?? null; }
  /** Une gerbe de pièces, depuis `o`. */
  jaillit(o: Vector3, n: number, r: (a?: number, b?: number) => number, x: { f?: number; large?: number; z?: number; vers?: Vector3; or?: number } = {}) { const f = x.f ?? 1; for (let i = 0; i < n && this.libres.length < this.max * 1.6; i++) { const k = (r() < (x.or ?? 0.6) ? 2 : r() < 0.6 ? 1 : 0) as 0 | 1 | 2, v = new Vector3(r(-1, 1) * (x.large ?? 0.9), r(2.6, 4.4) * f, (x.z ?? 0.1) + r(-0.3, 0.4)); if (x.vers) v.add(x.vers); this.libres.push({ k, p: o.clone().add(new Vector3(r(-0.16, 0.16), r(0, 0.1), r(-0.08, 0.08))), q: new Quaternion().setFromAxisAngle(new Vector3(r(-1, 1), r(-1, 1), r(-1, 1)).normalize(), r(0, 6)), v, w: new Vector3(r(-15, 15), r(-6, 6), r(-15, 15)), vie: r(2.6, 4), e: 1 }); } }
  /** Ce qui traîne s'efface en douceur. */
  efface() { for (const x of this.libres) x.vie = Math.min(x.vie!, 0.35); }
  /** Une pièce montrée pour cette image seulement : celle qu'on fait sauter dans sa main. */
  montre(k: 0 | 1 | 2, p: Vector3, r: number) { this.breves.push({ k, p: p.clone(), q: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0.3).normalize(), r), e: 0.72 }); } private breves: Piece[] = [];
  get enLair() { return this.libres.some((x) => x.v); }
  avance(dt: number) {
    for (const a of this.rangs.values()) { a.e += (1 - a.e) * (1 - Math.exp(-dt * 12)); if (a.but && a.de) { a.t = Math.min(1, a.t! + dt * 3.6); const u = a.t, e = u * u * (3 - 2 * u), d = a.de.distanceTo(a.but); a.p.lerpVectors(a.de, a.but, e); a.p.y += Math.sin(u * 3.1416) * Math.min(0.3, d * 0.5); a.q.copy(DROIT); if (d > 0.1) a.q.setFromAxisAngle(S.set(0, 0, 1), -u * 6.283); if (u >= 1) { a.p.copy(a.but); a.q.copy(DROIT); if (d > 0.12) this.tinte(0.6); a.but = a.de = undefined; } } }
    this.libres = this.libres.filter((a) => { a.vie! -= dt; if (a.v) { a.v.y -= 9.8 * dt; a.p.addScaledVector(a.v, dt); const w = a.w!.length(); if (w > 0.05) a.q.premultiply(Q.setFromAxisAngle(S.copy(a.w!).divideScalar(w), w * dt)); const y = this.sol(a.p.x, a.p.z) + 0.012; if (a.p.y < y && a.v.y < 0 && a.p.y > y - 0.25) { a.p.y = y; if (a.v.y < -1.1) { this.tinte(Math.min(1, -a.v.y * 0.2)); a.v.y *= -0.36; a.v.x *= 0.6; a.v.z *= 0.6; a.w!.multiplyScalar(0.55); } else { a.v = undefined; a.q.copy(DROIT); } } } if (a.vie! < 0.35) a.e = Math.max(0.01, a.vie! / 0.35); return a.vie! > 0; });
    const n = [0, 0, 0]; for (const a of [...this.rangs.values(), ...this.libres, ...this.breves]) { const i = n[a.k]!; if (i >= this.max) continue; M.compose(a.p, a.q, S.setScalar(RAYON[a.k] * a.e)); this.m[a.k]!.setMatrixAt(i, M); n[a.k] = i + 1; } this.m.forEach((x, k) => { x.count = n[k]!; x.visible = n[k]! > 0; x.instanceMatrix.needsUpdate = true; }); this.breves = [];
  }
  detruit() { for (const x of this.m) x.dispose(); }
}
