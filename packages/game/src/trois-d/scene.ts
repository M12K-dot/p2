import { calage } from "./cale";
import { Color, MathUtils, Mesh, PerspectiveCamera, PointLight, Quaternion, Scene, Vector3, type BufferGeometry, type Material, type Object3D, type WebGLRenderTarget } from "three";
import { Anime, doux } from "./anime";
import { Particules, Taches, type Grain } from "./effets";
import { commun, matiere, type Commun } from "./matiere";
import { MOBILE, REFLETE, type Rendu } from "./rendu";
import type { Annonce, Fait, Options3D, Phase, Place, Visee } from "./types";

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
/** Tirages qui se répètent à l'identique : une scène rejouée donne la même image. */
export const tirage = (s: number) => (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + ((s % 10007) / 10007) * (b - a); };
/** Place, point regardé, angle de vue. */
export type Camera = { p: Vector3; c: Vector3; f: number };
/** Ce qu'une scène lit toujours dans le modèle de sa page ; chaque univers y ajoute le sien. */
export type Modele = { world: unknown; me: number | null; can: boolean; pick: unknown };
export type Debris = { o: Object3D; v: Vector3; w: Vector3; /** Rayon, pour le rebond. */ r: number; vie: number; garde: boolean; pose: boolean; /** Hauteur du sol sous lui. */ sol?: number };
const Q = new Quaternion();

/**
 * La base de toutes les scènes en volume : caméra vivante, tremblement, éclairs, particules, débris, ralenti,
 * file d'attente des récits. Un univers n'écrit que son monde : `pose` (ranger), `vueDe` (cadrer), `bouge`
 * (animer) et `raconte` (jouer les faits du serveur).
 *
 * Deux règles tiennent ici pour tout le monde : la scène ne décide de rien, et un récit qui échoue ne bloque
 * jamais la partie.
 */
export abstract class SceneVolume<M extends Modele = Modele, Son extends string = string, Dit extends string = string> {
  readonly s = new Scene(); readonly cam = new PerspectiveCamera(50, 1, 0.08, 60); readonly an: Anime;
  protected readonly c: Commun; protected readonly temps = { value: 0 }; protected t = 0; protected W = 1; protected H = 1; protected ph: Phase = "attente"; protected mort = false;
  protected readonly part: Particules; protected readonly taches: Taches; protected debris: Debris[] = []; /** Lumière brève d'un choc : une seule pour toute la scène. */ protected readonly eclat = new PointLight(0xffb060, 0, 9, 1.8); protected flash = 0; protected trauma = 0; protected flou = 1;
  /** Où est la caméra. `libre` : un récit la conduit, sinon elle suit `vueDe`. */ protected cur: Camera = { p: V(0, 2.6, 8), c: V(0, 1.7, 0), f: 45 }; protected libre = false; private nette = true; private bas = 0; private droite = 0; protected basV = 0; protected droiteV = 0;
  /** Ce que les commandes du choix cachent, et de quoi la caméra se cale pour les éviter : montée (part de la hauteur) et recul. */ protected panneau = 0; private largeur = 1; private monte = 0; private recul = 1; private monteV = 0; private reculV = 1;
  protected viseur: Visee | null = null; protected accroche: number | null = null; private file: Promise<void> = Promise.resolve(); private vu = ""; private mats: Material[] = []; private textures: { dispose(): void }[] = []; private geos: BufferGeometry[] = []; protected readonly rnd = tirage(7);
  constructor(readonly r: Rendu, protected m: M, protected o: Options3D<Son, Dit>) {
    this.an = new Anime(o.reduced); this.c = commun(r.gl, r.r.niveau === "legere" ? 256 : 512); this.s.background = new Color(0x07050a);
    this.part = new Particules(r.r.niveau === "haute" ? 420 : r.r.niveau === "moyenne" ? 260 : 110); this.taches = new Taches(r.r.niveau === "legere" ? 8 : 22); this.eclat.layers.enableAll(); this.s.add(this.part.mesh, this.eclat);
  }

  // ───── ce qu'un univers écrit ─────
  /** Range la scène d'après l'état de la partie, sans rien animer. Appelée aussi quand l'écran change de forme. */
  protected abstract pose(): void;
  /** Le cadre voulu en ce moment, d'après la phase, le geste et la forme de l'écran. */
  protected abstract vueDe(): Camera;
  /** À chaque image, avant le rendu. `t` et `dt` suivent le ralenti. */
  protected abstract bouge(dt: number, t: number): void;
  /** Joue les faits de la manche. Un raté ne lance rien et n'enlève rien. */
  protected abstract raconte(faits: Fait[], next: M): Promise<void>;
  /** Les points à toucher, à l'écran, dans l'ordre où la page les nomme. */
  abstract places(): Place[];
  /** Le point que désigne le choix de l'élève. */
  protected choisi(pick: unknown): number | null { const at = (pick as { at?: number } | null)?.at; return typeof at === "number" ? at : null; }
  /** Mouvement d'entrée, pendant le décompte. */
  protected async arrive(): Promise<void> {}
  /** Libère ce que l'univers a créé lui-même. */
  protected range(): void {}
  /** Bruit quand le viseur s'accroche à un point. */
  protected sonAccroche: Son | null = null;

  // ───── ce que la page demande ─────
  set(m: M) { const k = JSON.stringify(m); if (k === this.vu) return; this.vu = k; this.file = this.file.then(() => { this.m = m; this.pose(); if (!this.viseur) this.accroche = this.choisi(m.pick); }); }
  phase(p: Phase) { if (p === this.ph) return; const avant = this.ph; this.ph = p; this.change(p, avant); }
  protected change(_p: Phase, _avant: Phase): void {}
  cadre(bas: number, droite: number, panneau = 0, largeur = 1) { this.bas = bas; this.droite = droite; this.panneau = MathUtils.clamp(panneau, 0, 0.45); this.largeur = largeur; }
  resize(w: number, h: number) { const avant = this.large; this.W = w; this.H = h; this.r.cadre(w, h); this.cam.aspect = w / h; if (this.large !== avant) { this.pose(); this.coupe(); } }
  vise(v: Visee | null): number | null {
    if (!v) { this.viseur = null; this.accroche = this.choisi(this.m.pick); return null; }
    this.viseur = v; let best: number | null = null, bd = Math.max(54, Math.min(this.W, this.H) * 0.13); this.places().forEach((p, i) => { if (!p.vu || p.source) return; const d = Math.hypot(p.x - v.x, p.y - v.y) - p.r * 0.4; if (d < bd) { bd = d; best = i; } });
    if (best !== this.accroche && best !== null && this.sonAccroche) this.o.sound(this.sonAccroche); this.accroche = best; return best;
  }
  play(faits: Fait[], next: M): Promise<void> {
    this.vu = ""; this.file = this.file.then(async () => { this.ph = "recit"; this.viseur = null; try { await this.raconte(faits, next); } finally { this.m = next; this.libre = false; this.an.ralentit(1, 1); this.apres(faits); if ((this.ph as Phase) !== "fin" && !faits.some((e) => e.k === "fin")) { this.accroche = null; this.ph = "attente"; this.pose(); } } }).catch((e) => { console.error(e); this.m = next; }); return this.file;
  }
  /** Juste après un récit, avant de ranger. */
  protected apres(_faits: Fait[]): void {}
  async entree() { if (this.o.reduced) return; this.ph = "entree"; this.libre = true; await this.arrive(); this.libre = false; if (this.ph === "entree") this.ph = "choix"; }
  get prete() { return this.file; }
  avance(reel: number) {
    if (this.mort) return; reel = Math.max(0, Math.min(reel, 0.1)); const dt = this.an.avance(reel); this.t += dt; this.temps.value = this.t; this.flash *= Math.exp(-dt * 11); this.eclat.intensity = this.flash;
    this.bouge(dt, this.t); this.bougeDebris(dt); this.part.avance(dt); this.taches.avance(dt); this.r.choc *= Math.exp(-reel * 6); this.r.voileA *= Math.exp(-reel * 5); this.bougeCamera(reel); const l = this.places(); this.cale(l); this.o.onImage(l); this.r.image(this.s, this.cam, this.t, reel);
  }
  detruit() { this.mort = true; this.an.finit(); this.range(); this.part.detruit(); this.taches.detruit(); for (const m of this.mats) m.dispose(); for (const g of this.geos) g.dispose(); for (const t of this.textures) t.dispose(); this.c.detail.value?.dispose(); this.r.detruit(); }
  /** Confie une matière, une géométrie ou une texture à la scène : elle sera libérée avec elle. */
  protected tient<T extends Material | BufferGeometry | WebGLRenderTarget>(x: T): T { if ((x as Material).isMaterial) this.mats.push(x as Material); else if ((x as BufferGeometry).isBufferGeometry) this.geos.push(x as BufferGeometry); else this.textures.push(x as WebGLRenderTarget); return x; }
  protected matiere(o: Partial<Parameters<typeof matiere>[1]> = {}) { return this.tient(matiere(this.c, { fin: this.r.r.fin, ...o })); }
  /** Une pièce de l'atelier prête à l'emploi : ombre, reflet, flou de mouvement si elle bouge. */
  protected piece(g: BufferGeometry, m: Material, o: { mobile?: boolean; ombre?: boolean; reflet?: boolean } = {}): Mesh { const x = new Mesh(g, m); x.castShadow = o.ombre !== false; x.receiveShadow = true; if (o.reflet !== false) x.layers.enable(REFLETE); if (o.mobile !== false) x.layers.enable(MOBILE); return x; }

  // ───── caméra ─────
  /** Écran plus large que haut : ordinateur, tablette couchée. */
  protected get large() { return this.W / this.H > 0.9; }
  /** Angle qui montre au moins `l` mètres de chaque côté et `h` mètres en haut et en bas, à la distance `d`. */
  protected champ(l: number, h: number, d: number, min = 24, max = 64) { return MathUtils.clamp((Math.atan(Math.max(h / d, l / d / (this.W / this.H))) * 360) / Math.PI, min, max); }
  /** Coupe franche : la caméra saute, sans traînée. */
  protected coupe() { this.nette = true; }
  /** Conduit la caméra vers un cadre, pendant un récit. */
  protected va(v: Partial<Camera>, ms: number, e: (t: number) => number = doux): Promise<void> { if (!this.libre) return this.an.attend(ms, true); const a = { p: this.cur.p.clone(), c: this.cur.c.clone(), f: this.cur.f }; return this.an.joue(ms, (k) => { if (v.p) this.cur.p.lerpVectors(a.p, v.p, k); if (v.c) this.cur.c.lerpVectors(a.c, v.c, k); if (v.f) this.cur.f = MathUtils.lerp(a.f, v.f, k); }, e, true); }
  /** Un plan posé d'un coup, puis un lent mouvement. */
  protected async plan(de: Camera, a: Partial<Camera>, ms: number, e: (t: number) => number = doux) { if (this.libre) { this.cur.p.copy(de.p); this.cur.c.copy(de.c); this.cur.f = de.f; this.coupe(); } await this.va(a, ms, e); }
  /** Laisse un récit conduire la caméra (jamais si l'élève a réduit les animations). */
  protected conduit(v = true) { this.libre = v && !this.o.reduced; }
  private bougeCamera(dt: number) {
    const v = this.libre ? null : this.vueDe(), k = this.nette || this.o.reduced ? 1 : 1 - Math.exp(-dt * (this.viseur ? 7 : 4.2)); if (v) { this.cur.p.lerp(v.p, k); this.cur.c.lerp(v.c, k); this.cur.f += (v.f - this.cur.f) * k; }
    const kb = this.o.reduced ? 1 : 1 - Math.exp(-dt * 6); this.basV += (this.bas - this.basV) * kb; this.droiteV += (this.droite - this.droiteV) * kb; this.trauma = Math.max(0, this.trauma - dt * 1.5); const kc = this.nette || this.o.reduced ? 1 : 1 - Math.exp(-dt * 5); this.monteV += (this.monte - this.monteV) * kc; this.reculV += (this.recul - this.reculV) * kc;
    const t = this.t, b = this.o.reduced ? 0 : 1, s = this.trauma ** 2 * b, c = this.cam; c.position.copy(this.cur.p); c.position.x += Math.sin(t * 0.7) * 0.022 * b + Math.sin(t * 47) * 0.1 * s; c.position.y += Math.sin(t * 0.93 + 1) * 0.016 * b + Math.sin(t * 53 + 2) * 0.1 * s; c.lookAt(this.cur.c); c.rotateZ((Math.sin(t * 0.5) * 0.0035 + Math.sin(t * 41) * 0.035 * s) * b); c.fov = this.reculV > 1.001 ? (Math.atan(Math.tan((this.cur.f * Math.PI) / 360) * this.reculV) * 360) / Math.PI : this.cur.f;
    c.setViewOffset(this.W, this.H, Math.round((this.droiteV / 2) * this.W), Math.round((this.basV / 2 + this.monteV) * this.H), this.W, this.H); c.updateProjectionMatrix(); if (this.nette) { this.r.coupe(); this.nette = false; }
  }
  /**
   * Aucun point à toucher sous les commandes : pendant le choix, la caméra monte du strict nécessaire, et recule si
   * le haut manque alors de place. Rien ne bouge quand la scène laisse déjà la place, ni pendant un geste.
   */
  private cale(l: Place[]) {
    if (this.ph !== "choix" || this.libre || !this.panneau) { this.monte = 0; this.recul = 1; return; } if (this.viseur) return;
    const c = calage(l, this.W, this.H, this.panneau, this.largeur, { monte: this.monteV + this.basV / 2, recul: this.reculV }); if (c && (Math.abs(c.monte - this.monte) > 0.006 || Math.abs(c.recul - this.recul) > 0.01)) { this.monte = c.monte; this.recul = c.recul; }
  }
  protected ecran(v: Vector3) { const q = v.clone().project(this.cam); return { x: (q.x * 0.5 + 0.5) * this.W, y: (-q.y * 0.5 + 0.5) * this.H, z: q.z }; }
  /** Un point du monde, large de `r` mètres, tel que la page le pose à l'écran. */
  protected placeDe(v: Vector3, r: number, vu = true, source = false): Place { const s = this.ecran(v), d = v.distanceTo(this.cam.position); return { x: s.x, y: s.y, r: (r / d / Math.tan((this.cam.fov * Math.PI) / 360)) * (this.H / 2), vu: vu && s.z < 1, ...(source ? { source } : {}) }; }
  /** Le point du sol (hauteur `y`) sous un pixel. */
  protected auSol(x: number, y: number, haut = 0): Vector3 | null { const d = V((x / this.W) * 2 - 1, -(y / this.H) * 2 + 1, 0.5).unproject(this.cam).sub(this.cam.position).normalize(), k = (haut - this.cam.position.y) / d.y; return k > 0 && k < 60 ? d.multiplyScalar(k).add(this.cam.position) : null; }
  /** Le point sous un pixel, à la distance `d` de la caméra. */
  protected aDistance(x: number, y: number, d: number): Vector3 { const q = V((x / this.W) * 2 - 1, -(y / this.H) * 2 + 1, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return q.multiplyScalar(d).add(this.cam.position); }

  // ───── effets ─────
  /** Étincelles (`sorte` 0) ou gouttes (`sorte` 1). */
  protected eclats(p: Vector3, n: number, f: number, c: Color, sorte: 0 | 1 = 0) { const R = this.rnd, k = Math.ceil(n * this.r.r.eclats); for (let i = 0; i < k; i++) { const v = V(R(-1, 1), R(-0.5, 1.1), R(0, 1.3)).normalize().multiplyScalar(f * R(0.35, 1)); this.part.jette({ p: p.clone(), v, vie: sorte ? R(0.5, 1) : R(0.25, 0.7), taille: sorte ? R(0.03, 0.1) : R(0.035, 0.075), c, sorte, poids: sorte ? 0.9 : 0.75, frein: sorte ? 0.5 : 1.6, rebond: !sorte }); } }
  protected fumee(p: Vector3, n: number, c: Color, k = 1) { const R = this.rnd; for (let i = 0; i < Math.ceil(n * this.r.r.eclats); i++) this.part.jette({ p: p.clone().add(V(R(-0.2, 0.2), R(-0.1, 0.2), R(-0.1, 0.25))), v: V(R(-0.7, 0.7), R(0.1, 0.9), R(-0.2, 0.7)).multiplyScalar(k), vie: R(0.8, 1.8), taille: R(0.35, 0.8) * k, c, sorte: 2, frein: 1.8, grandit: 1.4, poids: -0.04 }); }
  /** Une lampe brève et une tache de lumière. */
  protected lumiere(p: Vector3, f: number, c: Color) { this.eclat.color.copy(c); this.eclat.position.copy(p).add(V(0, 0.1, 0.5)); this.flash = f; this.part.jette({ p: p.clone().add(V(0, 0, 0.06)), v: V(), vie: 0.16, taille: f * 0.022, c, sorte: 5, grandit: 0.6 }); }
  /** Anneau qui s'ouvre au sol. */
  protected onde(p: Vector3, c: Color, grandit = 5, vie = 0.55) { this.part.jette({ p: p.clone(), v: V(), vie, taille: 0.3, c, sorte: 4, grandit }); }
  protected jette(g: Grain) { this.part.jette(g); }
  /** Pluie de papiers pendant `s` secondes ; n'attend pas. */
  protected async confettis(c: Color[], centre: Vector3, s = 3) { const R = this.rnd, n = s * 16 * this.r.r.eclats; for (let i = 0; i < n && !this.mort; i++) { for (let k = 0; k < 3; k++) this.part.jette({ p: V(centre.x + R(-3, 3), centre.y + R(4.6, 6), centre.z + R(-2.5, 2.5)), v: V(R(-0.5, 0.5), R(-0.8, 0), R(-0.4, 0.4)), vie: R(3, 4.5), taille: R(0.06, 0.12), c: c[(i + k) % c.length]!, sorte: 3, poids: 0.12, frein: 0.9 }); await this.an.attend(60); } }
  protected secoue(k: number) { if (!this.o.reduced) this.trauma = Math.min(1, this.trauma + k); }
  /** Zoom bref vers un point : le flou file vers les bords. */
  protected frappe(p: Vector3, k: number) { if (this.o.reduced) return; const e = this.ecran(p); this.r.centre.set(e.x / this.W, 1 - e.y / this.H); this.r.choc = k; }
  /** Voile de couleur sur toute l'image ; très léger si les animations sont réduites. */
  protected voile(r: number, g: number, b: number, a: number) { this.r.voile.setRGB(r, g, b); this.r.voileA = this.o.reduced ? Math.min(0.14, a * 0.3) : a; }
  /** Fait écrire un mot par la page, au-dessus d'un point du monde. */
  protected dis(sorte: Dit, v: Vector3, n?: number, qui?: number) { const e = this.ecran(v); this.o.annonce({ sorte, n, qui, x: e.x, y: e.y } as Annonce<Dit>); }

  // ───── objets qui tombent ─────
  /** Détache une pièce de ce qui la porte, sans qu'elle bouge à l'écran. */
  protected detache(o: Object3D) { o.updateWorldMatrix(true, false); const w = o.getWorldPosition(V()), q = o.getWorldQuaternion(new Quaternion()), e = o.getWorldScale(V()); this.s.add(o); o.position.copy(w); o.quaternion.copy(q); o.scale.copy(e); }
  /** Livre un objet à la pesanteur. `garde` : il reste au sol ; sinon il rétrécit et disparaît. */
  protected lache(o: Object3D, v: Vector3, w: Vector3, x: { r?: number; vie?: number; garde?: boolean; sol?: number } = {}) { o.userData.e = o.scale.x; this.debris.push({ o, v, w, r: x.r ?? 0.1, vie: x.garde ? 1e9 : (x.vie ?? 2.4), garde: !!x.garde, pose: false, sol: x.sol }); }
  /** Petites pièces projetées. */
  protected volent(p: Vector3, n: number, g: BufferGeometry[], m: Material) { const R = this.rnd; for (let i = 0; i < Math.ceil(n * this.r.r.eclats); i++) { const o = this.piece(g[i % g.length]!, m); o.scale.setScalar(R(0.8, 1.5)); o.position.copy(p); this.s.add(o); this.lache(o, V(R(-2.6, 2.6), R(1.5, 5), R(0.6, 3.6)), V(R(-14, 14), R(-14, 14), R(-14, 14)), { r: 0.04, vie: R(1.8, 3) }); } }
  /** Hauteur du sol sous un point : une estrade, une marche. */
  protected sol(_x: number, _z: number): number { return 0; }
  /** Un débris lourd vient de taper le sol. */
  protected tombe(_d: Debris): void {}
  private bougeDebris(dt: number) {
    for (const d of [...this.debris]) {
      if (d.pose) continue; d.vie -= dt; d.v.y -= 9.8 * dt; d.o.position.addScaledVector(d.v, dt); const w = d.w.length(); if (w > 0.01) d.o.quaternion.premultiply(Q.setFromAxisAngle(d.w.clone().divideScalar(w), w * dt));
      const sol = d.sol ?? this.sol(d.o.position.x, d.o.position.z); if (d.o.position.y < sol + d.r) { d.o.position.y = sol + d.r; if (d.v.y < -0.9) { if (d.garde && d.v.y < -2) this.tombe(d); d.v.y *= -0.34; d.v.x *= 0.62; d.v.z *= 0.62; d.w.multiplyScalar(0.55); } else { d.v.set(d.v.x * 0.8, 0, d.v.z * 0.8); d.w.multiplyScalar(0.8); if (d.v.lengthSq() < 0.01) d.pose = true; } }
      if (d.vie < 0.4 && !d.garde) d.o.scale.setScalar(Math.max(0.01, d.vie / 0.4) * (d.o.userData.e as number)); if (d.vie <= 0 && !d.garde) { this.s.remove(d.o); this.debris.splice(this.debris.indexOf(d), 1); }
    }
  }
}
/** Courbe d'un objet lancé : de `a` à `b`, en passant `haut` mètres au-dessus du milieu. */
export const lance = (a: Vector3, b: Vector3, haut: number) => { const m = a.clone().lerp(b, 0.5).add(V(0, haut, 0)); return (k: number, v: Vector3) => { const u = 1 - k; return v.set(u * u * a.x + 2 * u * k * m.x + k * k * b.x, u * u * a.y + 2 * u * k * m.y + k * k * b.y, u * u * a.z + 2 * u * k * m.z + k * k * b.z); }; };
