import { Color, Group, Mesh, MeshBasicMaterial, Vector3, type BufferGeometry, type Material } from "three";
import { LUMIERE } from "../academie-des-sceaux/trait";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, REFLETE } from "../trois-d/rendu";
import { disque } from "./lumieres";

const BLANC = new Color(1, 1, 1);
export const TEINTES = LUMIERE.map((c) => new Color(c));
/** Un sceau qui flotte : deux anneaux d'or gravé, son signe de lumière, et le disque qui se trace autour. Rayon 1. */
export class Sceau {
  readonly g = new Group(); private signe: Mesh; private anneau: Mesh; private cercle: Mesh; private feu: MeshBasicMaterial; private d: ReturnType<typeof disque>; private c = new Color(); k = 0;
  /** Éclat du signe : 0 éteint, 1 au repos, 3 en pleine charge. */ eclat = 1; private e = 1; /** Avancée du tracé, et force du disque. */ trace = 0; halo = 0; /** Verre sombre derrière le signe : il se lit sur n'importe quel fond. */ fond = 0.66; /** Vitesse de l'anneau. */ tour = 0.25; readonly vers = new Vector3(); taille = 0.2; private t = 0.2; /** Suit `vers` tout seul ; un récit peut le prendre en main. */ libre = true; vacille = 0;
  constructor(private outils: Pieces, mat: Material, k: number, temps: { value: number }, mobile = true) {
    const m = (n: string, x: Material) => { const q = new Mesh(outils.geo[n]!, x); q.layers.enable(REFLETE); if (mobile) q.layers.enable(MOBILE); return q; }; this.feu = new MeshBasicMaterial({ toneMapped: false }); this.signe = m(`glyphe-${k}`, this.feu); this.anneau = m("anneau", mat); this.cercle = m("cercle", mat); this.d = disque(this.c, temps); this.d.m.layers.enable(REFLETE); this.d.m.position.z = -0.03; this.g.add(this.anneau, this.cercle, this.signe, this.d.m); this.devient(k);
  }
  devient(k: number) { this.k = k; this.signe.geometry = this.outils.geo[`glyphe-${k}`]!; this.c.copy(TEINTES[k]!); }
  /** Un autre signe que les cinq sceaux : une technique, une loi, une épreuve. */
  montre(g: BufferGeometry, c: Color) { this.signe.geometry = g; this.c.copy(c); }
  /** Posé d'un coup. */
  place(v: Vector3, r: number) { this.g.position.copy(v); this.vers.copy(v); this.taille = this.t = r; this.g.scale.setScalar(r); }
  /** Sans anneau ni signe : le mode montre autre chose à sa place. */ set nu(v: boolean) { this.seul = false; for (const o of [this.signe, this.anneau, this.cercle, this.d.m]) o.visible = !v; }
  /** Le signe seul, détaché de son anneau. */ set seul(v: boolean) { this.signe.visible = true; for (const o of [this.anneau, this.cercle, this.d.m]) o.visible = !v; }
  get lueur() { return this.e; }
  avance(dt: number, t: number, b: number) {
    const q = 1 - Math.exp(-dt * 7); if (this.libre) { this.g.position.lerp(this.vers, q); this.t += (this.taille - this.t) * q; this.g.scale.setScalar(this.t); } this.e += (this.eclat - this.e) * (1 - Math.exp(-dt * 12)); const v = this.vacille ? Math.max(0, 1 - this.vacille * (0.5 + 0.5 * Math.sin(t * 61) * Math.sin(t * 37 + 1))) : 1;
    this.feu.color.copy(this.c).lerp(BLANC, Math.max(0, Math.min(0.5, (this.e - 2) * 0.12))).multiplyScalar(0.1 + this.e * 1.9 * v); this.anneau.rotation.z += dt * this.tour * b; this.cercle.rotation.z -= dt * this.tour * 0.55 * b; this.d.u.trace.value = this.trace; this.d.u.force.value = this.halo * v; this.d.u.fond.value = this.fond;
  }
  detruit() { this.feu.dispose(); this.d.detruit(); this.g.removeFromParent(); }
}
