import { Color, type Vector3 } from "three";
import { doux, droit, entre, sort } from "../trois-d/anime";
import { V } from "../trois-d/scene";
import type { Fleau } from "./fleau";
import { ModeScene } from "./mode";
import { CENDRE, LILAS } from "./salle";

const FUMEE = new Color(0.25, 0.27, 0.27);
/** Ce que partagent les modes où l'équipe fait face à un ou plusieurs fléaux : les bougies qui tombent, l'assaut, l'apaisement, l'aube. */
export abstract class BeteScene<W extends { round: number; circle: number; circleMax: number }> extends ModeScene<W> {
  /** L'onde d'un choc court sur la peau du fléau. */
  protected choque(f: Fleau, p: Vector3, c: Color, k = 1) { f.peau.teinte.copy(c); f.peau.frappe.value.set(p.x, p.y, p.z, 0); void this.an.joue(900, (q) => { f.peau.frappe.value.w = q; }, droit); void k; }
  /** Les bougies du cercle s'éteignent une à une. */
  protected async souffle(n: number) { const avant = this.feuV.slice(0, this.nb).filter((v) => v > 0).length, apres = n <= 0 ? 0 : Math.max(1, Math.round((n / Math.max(1, this.w.circleMax)) * this.nb)); for (let i = avant - 1; i >= apres; i--) { this.feuV[i] = 0; this.fumee(this.bougie(i), 1, FUMEE, 0.35); this.o.sound("compte"); await this.an.attend(80, true); } }
  /** Il fonce sur l'équipe : tout le monde se protège, des bougies tombent, il repart. `place` : où il se tient d'habitude. */
  protected async fonce(f: Fleau, place: Vector3, e: number, reste: number, arret?: () => void) {
    f.rage = 1; f.enfle = e * 1.12; this.o.sound("alerte"); this.gainV = 0.72; await this.an.joue(430, (k) => f.pos.copy(place).add(V(0, 0.14 * k, -0.6 * k)), doux, true); this.o.sound("assaut"); const but = V(place.x * 0.35, place.y - 0.1, arret ? 1.5 : 2.5), de = place.clone().add(V(0, 0.14, -0.6)); await this.an.joue(300, (k) => f.pos.lerpVectors(de, but, k), (k) => k * k, true);
    if (arret) { arret(); f.rage = 0; f.vertige = 1; f.encaisse(3, 0.4); this.secoue(0.5); await this.an.joue(620, (k) => f.pos.lerpVectors(but, place, k), sort, true); await this.an.joue(500, (k) => { f.vertige = 1 - k; }, droit, true); f.vertige = 0; f.enfle = e; this.gainV = 1; return; }
    for (const a of this.eleves.values()) { a.passe("garde"); a.vent = 1; } this.secoue(0.6); this.voile(0.3, 0.05, 0.16, 0.3); const c = f.centre(V()); for (let i = 0; i < 16 * this.r.r.eclats; i++) { const q = this.rnd(-0.8, 0.8); this.jette({ p: c.clone().add(V(this.rnd(-0.5, 0.5), this.rnd(-0.6, 0.2), 0.5)), v: V(Math.sin(q) * 5, this.rnd(-1.6, -0.2), Math.cos(q) * 5.5), vie: this.rnd(0.5, 1), taille: this.rnd(0.4, 0.8), c: CENDRE, sorte: 2, frein: 1.1, grandit: 1.5, poids: 0 }); } await this.souffle(reste); await this.an.attend(240, true); f.rage = 0; f.enfle = e; this.gainV = 1; await this.an.joue(480, (k) => f.pos.lerpVectors(but, place, k), doux, true); for (const a of this.eleves.values()) a.passe(this.tenue[0]);
  }
  /** Ses yeux se ferment, il se défait en grains clairs. */
  protected async dissout(f: Fleau, C: Color, ms = 1100) { const c = f.centre(V()), y = f.pos.y; f.sommeil = 1; f.peau.vif.value = 1.3; this.o.sound("apaise"); this.lumiere(c, 13, C); let n = 0; await this.an.joue(ms, (q) => { f.peau.dissous.value = q; f.pos.y = y + q * 0.35; if (q * 46 > n) { n += 1.1 / this.r.r.eclats; const a = this.rnd(0, 6.28); this.jette({ p: c.clone().add(V(Math.cos(a) * this.rnd(0.1, 0.7), this.rnd(-0.8, 0.7), this.rnd(-0.2, 0.4))), v: V(this.rnd(-0.25, 0.25), this.rnd(0.5, 1.5), 0), vie: this.rnd(0.9, 1.7), taille: this.rnd(0.025, 0.05), c: C, sorte: 0, poids: -0.05, frein: 0.7 }); } }, droit, true); f.g.visible = false; f.pos.y = y; }
  /** Il se forme dans la brume. */
  protected async surgit(f: Fleau, ms = 900) { f.g.visible = true; f.sommeil = 0; f.peau.dissous.value = 1; this.o.sound("alerte"); const y = f.pos.y; await this.an.joue(ms, (k) => { f.peau.dissous.value = 1 - k; f.pos.y = y - 0.8 * (1 - k); }, doux, true); this.choque(f, f.centre(V()), LILAS); }
  /** Cercle rompu : le noir, et leurs yeux. Personne n'est touché. */
  protected async rompu(l: Fleau[]) { this.issue = "perdu"; for (let i = 0; i < this.nb; i++) this.feuV[i] = 0; this.mien.g.visible = false; this.o.sound("brise"); this.secoue(0.5); await this.an.attend(260, true); this.gainV = 0.16; for (const f of l) { f.rage = 0.5; f.vise.set(0, 1.5, 8); } for (const a of this.eleves.values()) a.passe("garde"); this.o.sound("defaite"); const c = this.cadres(); void this.va(this.voit(c.fin ?? c.choix), 1700); await this.an.attend(1300, true); for (const a of this.eleves.values()) a.passe("las"); await this.an.attend(500, true); this.ph = "fin"; }
  /** Le jour se lève avant la fin : ils s'en vont sans avoir été apaisés. */
  protected async jour(l: Fleau[]) { this.issue = "perdu"; this.o.sound("gong"); this.aubeV = 1; this.gainV = 1.1; this.mien.g.visible = false; for (const f of l) f.sommeil = 0.8; const c = this.cadres(); void this.va(this.voit(c.fin ?? c.choix), 1900); for (const a of this.eleves.values()) a.passe("las"); await this.an.attend(600, true); this.o.sound("defaite"); const p = l.map((f) => f.pos.clone()); await this.an.joue(1400, (k) => l.forEach((f, i) => { f.peau.dissous.value = Math.max(f.peau.dissous.value, k); f.pos.copy(p[i]!).add(V(0, 0.5 * k, -k)); }), entre, true); this.ph = "fin"; }
}
