import type { EcritView } from "@p2/pedagogy/client";
import { Color, Group, MathUtils, Mesh, Vector3 } from "three";
import { doux, entre, sort } from "../trois-d/anime";
import { faisceau } from "../trois-d/effets";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";
import type { Candidat } from "./candidat";
import { Foule } from "./champ";
import { Halo, Trait, courbe } from "./traits";
import type { DitEpreuves } from "./types";
import { CRAIE, FETE, GRENADE, KAKI, OR, QA, QB, SOLEIL, SceneVal, TURQUOISE, VA as A, Y } from "./val";

/** Nattes tressées en cercles, un anneau de triangles, et la terre battue autour. */
const SOL = /* glsl */ `void main(){vec2 p=(fract(vUv+.5)-.5)*16.;float r=length(p),a=atan(p.y,p.x);vec3 t=mix(vec3(.5,.36,.23),vec3(.6,.45,.29),fbm(p*.7,64.));float d=8.;
if(r<4.6){float an=floor(r*3.6),s=fract(r*3.6),f=vn(vec2(a*an*2.2,r*14.),512.);t=mix(vec3(.72,.55,.31),vec3(.58,.41,.22),.5+.5*sin(a*an*6.+an*2.))*(.82+.3*f)*mix(.72,1.,smoothstep(0.,.16,s)*smoothstep(1.,.84,s));}
if(r>3.55&&r<4.25){float q=abs(fract(a*36./6.28318)-.5)*2.,h=(r-3.55)/.7;t=q<h?vec3(.06,.42,.44):vec3(.9,.84,.7);t*=.85+.2*vn(p*9.,256.);}
if(abs(r-3.52)<.05||abs(r-4.28)<.05)t=vec3(.55,.12,.16);gl_FragColor=vec4(pow(clamp(t,0.,1.),vec3(1.)),.9);}`;
const LIEU: PlanLieu = { nom: "salle", sol: SOL, pasSol: 16, cone: 0, poussiere: { boite: [[-3, 0.2, -3], [3, 6, 3]], c: 0xffe2b0 }, ombre: [5, 16] }, CARTES: Carte[] = [[0xffe0b0, 7, [0.5, 8, 0.5], 3, 3], [0xffb56a, 1.6, [-5, 3, -4], 2, 2], [0xffb56a, 1.6, [5, 3, -4], 2, 2], [0xa9c6d8, 0.5, [0, 3, 8], 14, 6], [0x8a6038, 0.6, [0, -3, 0], 14, 14]];
/** Assis en tailleur sur un coussin, devant une table basse. */
const TAILLEUR: [Vector3, Vector3] = [V(0.15, 0.1, 0.24), V(-0.15, 0.1, 0.28)];
const ASSIS: Record<string, Posture> = {
  assis: (o, { r }) => { o.acc = 1.6; o.tangue = 0.06 + r * 0.02; o.coudes = 0.5; o.mg.set(-0.23, 0.14, 0.26); o.md.set(0.23, 0.14, 0.26); o.pieds = [TAILLEUR[0].clone(), TAILLEUR[1].clone()]; },
  ecrit: (o, { q }) => { o.acc = 1.6; o.tangue = 0.22; o.tete = [0.16, 0, 0.05]; o.coudes = 0.6; o.mg.set(-0.2, 0.17, 0.32); o.md.set(0.09 + Math.sin(q * 6) * 0.05, 0.22 + Math.abs(Math.sin(q * 12)) * 0.01, 0.4); o.pieds = [TAILLEUR[0].clone(), TAILLEUR[1].clone()]; },
  /** Le pinceau levé, prêt à écrire dans l'air. */
  peint: (o, { q }) => { const k = Math.min(1, q / 0.3); o.acc = 1.6; o.tangue = -0.04; o.lacet = 0.35 - k * 0.6; o.tete = [-0.25 * k, 0, 0]; o.coudes = 0.8; o.mg.set(-0.24, 0.14, 0.24); o.md.set(0.26 - k * 0.05, 0.3 + k * 0.62, 0.22 + Math.sin(k * 3.14) * 0.2); o.pieds = [TAILLEUR[0].clone(), TAILLEUR[1].clone()]; },
  tache: (o, { q }) => { const k = Math.exp(-q * 2.4); o.acc = 1.6; o.tangue = -0.12 * k + 0.05; o.coudes = 1; o.mg.set(-0.34, 0.42 * k + 0.16, 0.24); o.md.set(0.34, 0.5 * k + 0.16, 0.24); o.tete = [0.12, Math.sin(q * 12) * 0.16 * k, 0]; o.pieds = [TAILLEUR[0].clone(), TAILLEUR[1].clone()]; },
  /** Penché vers son voisin, une main en paravent. */
  murmure: (o) => { o.acc = 1.6; o.suit = 0.9; o.tangue = 0.12; o.tete = [0, 0, 0.12]; o.coudes = 0.7; o.mg.set(-0.16, 0.52, 0.22); o.md.set(0.2, 0.14, 0.26); o.pieds = [TAILLEUR[0].clone(), TAILLEUR[1].clone()]; },
  leve: (o, { q }) => { o.acc = 1.6; o.coudes = 0.4; o.mg.set(-0.23, 0.14, 0.26); o.md.set(0.23, 0.9 + Math.sin(q * 6) * 0.012, 0.1); o.tete = [-0.12, 0, 0]; o.pieds = [TAILLEUR[0].clone(), TAILLEUR[1].clone()]; },
  veille: (o) => { o.coudes = 0.9; o.tangue = -0.04; o.mg.set(-0.1, 0.06, -0.2); o.md.set(0.1, 0.06, -0.2); },
};
type Feuille = { x: number; y: number; /** 0 au repos ; monte quand on la range. */ haut: number; tour: number; e: number; /** Part de l'encre posée. */ encre: number; par: number | null };
/**
 * Examen Écrit, en volume. Dans le ventre d'une ruche géante, neuf feuilles pendent au-dessus de trois tables. On frotte
 * une feuille pour l'écrire : bien répondu, l'encre saute du pinceau jusqu'à elle ; un raté ne fait qu'une tache sur sa table.
 */
export class ExamenScene extends SceneVal {
  protected override postures = ASSIS; private feuilles: Feuille[] = []; private copies: Foule; private perles: Foule; private sceaux: Foule; private lignes: Mesh[] = []; private tables: Foule; private pinceaux: Mesh[] = []; private guide: Mesh; private trait = new Trait(new Color(2.2, 1.2, 0.35)); private trait2 = new Trait(new Color(0.3, 1.6, 1.5)); private halo = new Halo(OR, false); private rouleau: Mesh; private plaques: Foule; private disques = [new Group(), new Group()]; private nkolo: Candidat | null = null; private ronde = 0; private descend = 0; private cheveu = V();
  constructor(r: Rendu, packs: { salle: Pieces; objets: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>) {
    super(r, { lieu: packs.salle, candidats: packs.candidats }, m, o, { plan: LIEU, cartes: CARTES, fond: 0x3a2a1c, env: 0.75, ciel: false, vent: [0.35, 0.1, 0.25], brume: { dens: 0, fond: 0.012, froid: [0.42, 0.3, 0.19], chaud: [0.9, 0.62, 0.36], pres: [9, 24] }, grade: { exposition: 1.02, contraste: 1.14, saturation: 1.16, ombres: [0.0, -0.002, 0.012], halo: 0.2, vignette: 0.3 }, contre: { d0: V(0.15, 1, -0.3), c0: [1.2, 0.95, 0.65], d1: V(-0.8, 0.25, -0.4), c1: [0.9, 0.48, 0.2], lisere: [0.5, 0.36, 0.2] }, face: { c: 0xffe4c4, f: 1.5 } });
    const G = packs.objets.geo, f = (k: string, n: number, ombre = true) => { const x = new Foule(G[k]!, this.mat, n, ombre); this.s.add(x.mesh); return x; }, piece = (k: string, mobile = true) => { const x = this.piece(G[k]!, this.mat, { mobile, reflet: false }); this.s.add(x); return x; };
    this.copies = f("copie", 9); this.perles = f("perle", 27, false); this.sceaux = f("sceau", 9, false); this.tables = f("table", 3); for (let i = 0; i < 9; i++) { const x = piece("lignes", false); x.castShadow = false; this.lignes.push(x); } for (let i = 0; i < 3; i++) this.pinceaux.push(piece("pinceau")); this.guide = piece("pinceau"); this.guide.castShadow = false; this.rouleau = piece("grand-rouleau"); this.plaques = f("disque", 2);
    this.s.add(this.trait.mesh, this.trait2.mesh, this.halo.mesh, faisceau(V(2.0, 8.2, 2.7), V(-0.15, 0, -0.7), 1.1, 2.3, new Color(1, 0.84, 0.56), 0.15, this.temps));
    for (let i = 0; i < 9; i++) this.feuilles.push({ x: ((i % 3) - 1) * 0.94, y: 3.46 - Math.floor(i / 3) * 0.94, haut: 0, tour: 0, e: 1, encre: 0, par: null }); if (r.r.niveau !== "legere") { this.nkolo = this.maitre(); this.nkolo.passe("veille"); this.nkolo.place(V(2.1, 0, -0.65), 0); }
    this.pose(); this.coupe();
  }
  private get w() { return this.m.world as EcritView; }
  private get k() { return this.w.mine ?? 0; }
  private siege(i: number, v = V()) { return v.set(((i % 3) - 1) * 1.15, 0.14, 0.5); }
  private centre(i: number, v = V()) { const q = this.feuilles[i]!; return v.set(q.x, q.y - 0.4 + q.haut, -1.55); }

  protected pose() {
    const w = this.w, t = w.teams[this.k]!; this.feuilles.forEach((q, i) => { const d = t.done[i] ?? null; q.par = d; q.encre = d === null ? 0 : 1; q.haut = w.phase === "feuille" ? 0 : 3.4; q.tour = 0; q.e = 1; });
    for (const s of this.trio) { const c = this.candidat(s, this.echarpe(this.k)); this.siege(s.i, this.pos(s.i)); if (this.fini) continue; c.g.position.copy(this.ou.get(s.i)!); c.sol = 0; c.face(V(c.g.position.x * 0.7, 0, 9), true); c.passe("assis"); }
    this.tables.debut(); for (const s of this.trio) this.tables.pose(V(((s.i % 3) - 1) * 1.15, 0, 1.12)); this.tables.fin(); this.descend = w.phase === "feuille" ? 0 : 1;
  }
  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown): number | null { const p = pick as { q?: number; souffle?: number; accepte?: boolean; dixieme?: boolean } | null; if (!p) return null; if (typeof p.q === "number") return p.q; if (typeof p.souffle === "number") { const l = this.autres.findIndex((s) => s.i === p.souffle); return l < 0 ? null : 9 + l; } if (typeof p.accepte === "boolean") return p.accepte ? 0 : 1; return p.dixieme ? 0 : null; }
  private get autres() { return this.trio.filter((s) => s.i !== this.m.me); }
  places(): Place[] {
    const w = this.w; if (w.phase === "vote") return [-1, 1].map((s) => this.placeDe(V(s * 0.78, 2.15, -0.9), 0.5)); if (w.phase === "dixieme") return [this.placeDe(V(0, 2.4, -0.9), 0.75)];
    return [...this.feuilles.map((_, i) => this.placeDe(this.centre(i), 0.4, w.teams[this.k]!.done[i] === null)), ...this.autres.map((s) => this.placeDe(this.siege(s.i).add(V(0, 0.72, 0.2)), 0.32))];
  }
  // ───── caméra ─────
  protected vueDe(): Camera {
    const L = this.large, q = Math.sin(this.t * 0.17), w = this.w, me = this.moi;
    if (this.ph === "fin" || this.fini) return this.vueFin(q);
    if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && me) { const x = me.g.position; return { p: V(x.x + 0.85 + q * 0.2, 1.42, x.z + 2.35), c: V(x.x, 0.96, x.z), f: this.champ(0.66, 0.95, 2.4) }; }
    const k = this.viseur?.force ?? 0, a = this.accroche, v = a !== null && w.phase === "feuille" && a < 9 ? this.centre(a, A) : null, haut = w.phase === "feuille" ? 1.95 : 1.85, c = V(0, L ? 1.58 : haut, -0.9), p = V(q * 0.35, L ? 2.15 : 2.35, L ? 5.6 : 7.1); if (v && k) { c.lerp(v, 0.16 * k); p.lerp(v, 0.06 * k); } return { p, c, f: this.champ(L ? 2.9 : 1.8, 1.95, L ? 6.5 : 7.6, 28, 62) };
  }
  private vueFin(q: number): Camera { const L = this.large; return { p: V((L ? 0.5 : 0.1) + q * 0.4, 1.5, L ? 4.6 : 5.7), c: V(L ? 0 : -0.1, L ? 1.25 : 1.35, 0.1), f: this.champ(L ? 2.1 : 1.4, 1.35, L ? 4.2 : 5.0, 20, 66) }; }
  protected override change(p: Phase) { const me = this.moi; if (!me || this.fini) return; if (p === "choix") me.passe("assis"); }
  protected override enPrep(c: Candidat) { c.passe("ecrit"); }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const w = this.w, b = this.o.reduced ? 0.25 : 1, vise = this.ph === "choix" && w.phase === "feuille" ? this.accroche : null, force = this.viseur?.force ?? 0;
    this.copies.debut(); this.perles.debut(); this.sceaux.debut(); this.feuilles.forEach((q, i) => {
      if (q.haut > 3.3) { this.lignes[i]!.visible = false; return; } const on = vise === i && q.par === null, a = Math.sin(t * 1.1 + i * 1.9) * 0.035 * b, e = q.e * (on ? 1.07 : 1); QA.setFromAxisAngle(A.set(1, 0, 0), a); QB.setFromAxisAngle(Y, q.tour); QA.premultiply(QB); const p = A.set(q.x, q.y + q.haut, -1.56 + (on ? 0.14 : 0)).clone(); this.copies.pose(p, 0, e, QA);
      const l = this.lignes[i]!, k = Math.max(q.encre, on ? force : 0); l.visible = k > 0.02; l.scale.set(Math.max(0.01, k) * e, e, e); l.position.copy(A.set(-0.22 * (1 - k), 0, 0.006).applyQuaternion(QA).add(p)); l.quaternion.copy(QA);
      const v = w.sheet[i]!.value; if (v !== null && q.par === null) for (let n = 0; n < v; n++) this.perles.pose(A.set(q.x + (n - (v - 1) / 2) * 0.13, q.y + q.haut - 0.93, -1.5), 0, 1); if (q.par !== null) this.sceaux.pose(A.set(0.2, -0.68, 0.05).applyQuaternion(QA).add(p), 0, 1, QA, w.agents && q.par === this.m.me ? OR : TURQUOISE);
    }); this.copies.fin(); this.perles.fin(); this.sceaux.fin();
    // le pinceau suit le doigt sur la feuille
    const ec = vise !== null && vise < 9 && this.viseur && this.feuilles[vise]!.par === null; this.guide.visible = !!ec; if (ec) { const c = this.centre(vise!, A), u = force; this.guide.position.set(c.x - 0.2 + ((u * 4) % 1) * 0.42, c.y + 0.24 - Math.floor(u * 3.99) * 0.15 + 0.2, -1.33); this.guide.rotation.set(-0.5, 0, -0.4 + Math.sin(t * 22) * 0.06); }
    const h = this.ph === "choix" && vise !== null ? (vise < 9 ? this.centre(vise, A).clone() : this.siege(this.autres[vise - 9]?.i ?? 0).add(V(0, 0.95, -0.35))) : null; if (h) { h.z -= 0.06; this.halo.regle(h, 0.85, 0.55, t); this.halo.mesh.lookAt(this.cam.position); } else this.halo.mesh.visible = false;
    // vote et dixième question : le rouleau descend, deux disques se présentent
    this.descend = MathUtils.clamp(this.descend, 0, 1); const d = this.descend; this.rouleau.visible = d > 0.01; this.rouleau.position.set(0, 5.6 - (w.phase === "dixieme" ? 3.2 : 2.25) * doux(d) + Math.sin(t * 1.3) * 0.03 * b, -0.95); this.rouleau.rotation.set(Math.sin(t * 0.9) * 0.05 * b, Math.sin(t * 0.7) * 0.08 * b, 0); const dix = w.phase === "dixieme" && this.ph === "choix"; this.rouleau.scale.setScalar(dix ? 1.12 + 0.1 * force + Math.sin(t * 3) * 0.015 : 1);
    this.disques.forEach((x, i) => { const on = w.phase === "vote" && !this.fini; x.visible = on; if (!on) return; const v = this.ph === "choix" || this.ph === "question" || this.ph === "attente" ? this.accroche === i : false; x.position.set((i ? 1 : -1) * 0.78, 2.15 + Math.sin(t * 1.2 + i * 2) * 0.03 * b, -0.9); x.scale.setScalar(x.scale.x + ((v ? 1.18 + force * 0.1 : 0.95) - x.scale.x) * (1 - Math.exp(-dt * 10))); x.rotation.y = v ? Math.sin(t * 2) * 0.16 : 0; }); this.plaques.debut(); this.disques.forEach((x, i) => { if (x.visible) this.plaques.pose(x.position, 0, x.scale.x, x.quaternion, i ? GRENADE : TURQUOISE); }); this.plaques.fin();
    this.avanceGens(dt, t); this.regards(dt, t);
  }
  private regards(dt: number, t: number) {
    const me = this.moi, v = this.accroche; for (const s of this.trio) { const c = this.gens.get(s.i); if (!c || this.joue_ || this.fini) continue; const but = c === me && v !== null && this.ph === "choix" && this.w.phase === "feuille" && v < 9 ? this.centre(v, V()).setZ(1.6) : V(c.g.position.x * 0.6 + Math.sin(t * 0.5 + s.i * 2) * 0.6, 1.25 + Math.sin(t * 0.33 + s.i) * 0.2, 5); c.vise.lerp(but, 1 - Math.exp(-dt * 5)); }
    for (let i = 0; i < 3; i++) { const s = this.trio[i], c = s && this.gens.get(s.i), p = this.pinceaux[i]!; p.visible = !!c && (c.posture === "ecrit" || c.posture === "peint"); if (p.visible) { c!.mains[1].getWorldPosition(p.position); c!.mains[1].getWorldQuaternion(p.quaternion); } if (s?.me) p.layers.enable(MOBILE); }
    const n = this.nkolo; if (n && !this.fini) { this.ronde -= dt; if (!n.enRoute && this.ronde < 0) { this.ronde = 2.6; void n.va(V(n.g.position.x > 0 ? -2.05 : 2.05, 0, -0.65), 0.75).then(() => n.face(V(0, 0, 4))); n.passe("marche"); } if (!n.enRoute) n.passe("veille"); n.vise.set(0, 1.1, 2); }
  }

  // ───── récit ─────
  protected async raconte(ev: Fait[], next: SceneModel) {
    this.joue_ = true; const me = this.m.me, n = next.world as EcritView, k = this.k, la = (e: Fait) => e.s !== undefined && Math.floor(e.s / 3) === k; await this.retenue(ev, V(0, 2.3, 0.6));
    const suite = async (e: Fait) => { const c = this.gens.get(e.s!)!, moi = e.s === me; switch (e.k) { case "juste": await this.ecrire(c, e.t!, moi, e.n ?? 1); break; case "souffle": await this.souffler(c, e, moi || e.o === me); break; case "doublon": case "tache": await this.tacher(c, moi); break; case "surpris": await this.surpris(c, moi); break; case "dix-juste": await this.signe(c, moi); break; } };
    for (const e of ev.filter((x) => la(x) && x.s === me)) await suite(e); const reste = ev.filter((x) => la(x) && x.s !== me); if (reste.length) { if (this.libre) { const v = this.cadreLarge(); void this.va(v, 650); } await Promise.all(reste.map(async (e, i) => { await this.an.attend(120 + i * 380); await suite(e); })); }
    if (ev.some((e) => e.k === "dixieme")) { this.conduit(); void this.va(this.cadreLarge(), 600); this.o.sound("gong"); await this.an.joue(700, (q) => this.feuilles.forEach((f, i) => { f.haut = 3.5 * entre(MathUtils.clamp(q * 1.6 - i * 0.06, 0, 1)); }), doux); this.o.sound("corne"); await this.an.joue(700, (q) => { this.descend = q; }, doux); this.onde(V(0, 0.05, 0.4), OR, 7, 0.8); await this.an.attend(300, true); }
    const vote = ev.find((e) => (e.k === "accepte" || e.k === "refuse") && e.t === k); if (vote) await this.verdict(vote.k === "accepte");
    const fin = ev.find((e) => (e.k === "double" || e.k === "moitie") && e.t === k); if (fin) { this.dis(fin.k === "double" ? "double" : "moitie", V(0, 2.9, -0.8), fin.n); if (fin.k === "double") { this.o.sound("sceau"); this.lumiere(V(0, 2.4, -0.6), 9, OR); this.eclats(V(0, 2.4, -0.7), 30, 4.5, OR); } else { this.o.sound("fele"); this.fumee(V(0, 2.4, -0.7), 8, CRAIE, 1); } await this.an.attend(900, true); }
    if (fin || (vote?.k === "refuse" && n.phase !== "dixieme")) { const g = n.teams[k]!.points >= n.bar; this.fini = g ? "gagne" : "perdu"; if (!g) { await this.defaite(); return; } for (const s of this.trio) { const c = this.gens.get(s.i)!; c.g.position.set(this.rang(s.i) * (this.large ? 0.95 : 0.78), 0.02, s.me ? 1.95 : 1.6); } this.tables.debut().fin(); for (const c of this.gens.values()) c.passe("salut"); this.conduit(); void this.va({ ...this.vueFin(0) }, 1100); await this.an.attend(1000, true); let n0 = 0; const R = this.rnd; await this.final_(this.vueFin(0), V(0, 0, 1.4), () => "offre", (q) => { if (q > 0.16 && n0 < 46) { n0 += 3; for (const c of this.gens.values()) if (c.i < 90) this.jette({ p: c.g.position.clone().add(V(R(-0.25, 0.25), 1.75, 0.3)), v: V(R(-1.4, 1.4), R(2.2, 4.4), R(-0.3, 1)), vie: R(2, 3), taille: R(0.13, 0.19), c: CRAIE, sorte: 3, poids: 0.3, frein: 1.1 }); } }, 2500, 1); for (const c of this.gens.values()) if (c.i < 90) c.passe("rit"); }
  }
  private cadreLarge(): Camera { const L = this.large; return { p: V(0.4, 2.1, L ? 5.4 : 6.9), c: V(0, 1.95, -0.9), f: this.champ(L ? 2.7 : 1.8, 1.95, L ? 6.3 : 7.4, 28, 62) }; }
  /** L'encre saute du pinceau à la feuille : quatre lignes se posent, le sceau tombe. */
  private async ecrire(c: Candidat, i: number, moi: boolean, pts: number, demi = false) {
    const q = this.feuilles[i]!, but = this.centre(i), de = c.g.position; c.vise.copy(but); c.passe("peint"); if (moi) { this.conduit(); void this.va({ p: V(de.x + 0.7, 1.35, de.z + 2.1), c: V(de.x, 1.15, de.z), f: this.champ(0.66, 0.9, 2.2) }, 320); } await this.an.attend(moi ? 430 : 260, moi); const a = c.mains[1].getWorldPosition(V()), f = courbe(a, but.clone().setZ(-1.42), 0.45, de.x > but.x ? 0.3 : -0.3, moi ? 1.5 : 0), T = moi ? this.trait : this.trait2; this.o.sound("souffle");
    if (moi) { if (this.nkolo) { void this.nkolo.va(V(q.x > -0.3 ? -2.15 : 2.15, 0, -0.65), 4); this.nkolo.passe("marche"); this.ronde = 4; } void this.va({ p: V(q.x + 0.55, q.y + 0.1, 1.15), c: V(q.x, q.y - 0.42, -1.5), f: this.champ(0.72, 0.85, 2.7) }, 620, doux); } await this.an.joue(moi ? 560 : 420, (u) => T.suit(f, Math.max(0, u - 0.45), u, moi ? 0.2 : 0.12, this.cam, this.t), entre); if (moi) { this.an.ralentit(0.3, 380); this.secoue(0.16); } this.eclats(but, moi ? 16 : 6, moi ? 3.4 : 2, OR);
    void this.an.joue(260, (u) => T.suit(f, 0.55 + u * 0.45, 1, 0.2, this.cam, this.t, 1 - u)).then(() => T.cache()); await this.an.joue(moi ? 420 : 260, (u) => { q.encre = u; }, doux); this.o.sound("sceau"); q.par = c.i; q.e = 1.14; this.lumiere(but.clone().setZ(-1.2), moi ? 8 : 4, OR); if (moi) { this.frappe(but, 0.35); this.dis(demi ? "moitie-sauvee" : "points", but.clone().add(V(0, 0.62, 0)), pts); } void this.an.joue(320, (u) => { q.e = 1.14 - 0.14 * u; q.tour = Math.sin(u * 9) * 0.25 * (1 - u); }, sort);
    const R = this.rnd; for (let n = 0; n < (moi ? 10 : 4); n++) this.jette({ p: but.clone().add(V(R(-0.3, 0.3), R(-0.3, 0.3), 0.1)), v: V(R(-0.8, 0.8), R(0.2, 1.6), R(0.4, 1.4)), vie: R(0.8, 1.5), taille: R(0.05, 0.09), c: FETE[n % 4]!, sorte: 3, poids: 0.2, frein: 0.9 }); await this.an.attend(moi ? 420 : 120, moi);
    if (moi) { c.passe("assis"); c.mine("joie"); c.vise.set(de.x + 0.6, 1.3, 4); void this.va({ p: V(de.x + 0.6, 1.35, de.z + 2.1), c: V(de.x, 1.12, de.z), f: this.champ(0.62, 0.85, 2.15) }, 620, doux); await this.an.attend(1150, true); } else { c.passe("assis"); c.mine("joie"); await this.an.attend(300); }
  }
  /** Un souffle sauve la moitié : la lumière va de l'un à l'autre, puis l'autre écrit. */
  private async souffler(c: Candidat, e: Fait, moi: boolean) { const d = this.gens.get(e.o ?? c.i); if (!d) return; const a = c.g.position.clone().add(V(0, 0.98, 0.15)), b = d.g.position.clone().add(V(0, 0.98, 0.15)); c.vise.copy(b); c.passe("murmure"); if (moi) { this.conduit(); void this.va({ p: V((a.x + b.x) / 2, 1.5, 3.9), c: V((a.x + b.x) / 2, 1.15, 0.5), f: this.champ(1.15, 1, 3.4) }, 400); } await this.an.attend(450, moi); this.o.sound("clochette"); const f = courbe(a, b, 0.28); await this.an.joue(420, (u) => this.trait2.suit(f, Math.max(0, u - 0.5), u, 0.1, this.cam, this.t), entre); this.trait2.cache(); d.mine("surprise"); await this.ecrire(d, e.t!, e.o === this.m.me, e.n ?? 1, true); c.passe("assis"); c.mine("joie"); }
  /** Raté : le pinceau goutte sur sa propre table. La feuille reste blanche. */
  private async tacher(c: Candidat, moi: boolean) { const p = c.g.position; c.passe("ecrit"); if (moi) { this.conduit(); void this.va({ p: V(p.x + 0.75, 1.4, p.z + 2.1), c: V(p.x, 1.05, p.z), f: this.champ(0.62, 0.85, 2.2) }, 360); } await this.an.attend(moi ? 420 : 250, moi); c.passe("tache"); this.o.sound("tache"); const t = V(p.x + 0.08, 0.46, 1.1); this.eclats(t, moi ? 9 : 4, 1.3, new Color(0.02, 0.05, 0.07), 1); if (moi) this.dis("rate", p.clone().add(V(0, 1.55, 0))); await this.an.attend(moi ? 850 : 400, moi); c.passe("assis"); c.mine("peine"); await this.an.attend(moi ? 750 : 200, moi); }
  /** Le maître a tout vu : il tourne la tête, le candidat prend l'air innocent. */
  private async surpris(c: Candidat, moi: boolean) { const n = this.nkolo, p = c.g.position; c.passe("murmure"); if (n) { void n.va(V(p.x + 0.5, 0, -0.6), 3.2); n.vise.copy(p).add(V(0, 0.9, 0)); } if (moi) { this.conduit(); void this.va({ p: V(p.x - 0.7, 1.55, p.z + 2.5), c: V(p.x + 0.12, 1.3, p.z - 0.4), f: this.champ(0.85, 1, 2.9) }, 420); } await this.an.attend(moi ? 650 : 300, moi); this.o.sound("rate"); if (n) { n.passe("montre"); n.mine("decide"); } c.passe("assis"); c.mine("clos"); if (moi) this.dis("surpris", p.clone().add(V(0, 1.6, 0))); await this.an.attend(moi ? 1000 : 300, moi); c.mine("peine"); await this.an.attend(moi ? 350 : 0, moi); }
  /** La dixième, juste : une main levée, un trait vers le grand rouleau. */
  private async signe(c: Candidat, moi: boolean) { const but = V(0, 2.4, -0.8); c.vise.copy(but); c.passe("peint"); if (moi) { this.conduit(); void this.va({ p: V(c.g.position.x * 0.5 + 0.6, 1.7, 3.7), c: V(c.g.position.x * 0.4, 1.75, -0.2), f: this.champ(1.1, 1.3, 3.8) }, 420); } await this.an.attend(moi ? 430 : 250, moi); const f = courbe(c.mains[1].getWorldPosition(V()), but, 0.3, c.g.position.x * 0.4, 1), T = moi ? this.trait : this.trait2; this.o.sound("souffle"); await this.an.joue(520, (u) => T.suit(f, Math.max(0, u - 0.5), u, 0.18, this.cam, this.t), entre); T.cache(); this.o.sound("juste"); this.eclats(but, 14, 3, OR); this.lumiere(but, 7, OR); if (moi) { this.dis("juste", but.clone().add(V(0, 0.5, 0))); this.an.ralentit(0.4, 300); } c.passe("leve"); c.mine("joie"); await this.an.attend(moi ? 700 : 200, moi); }
  private async verdict(oui: boolean) { this.conduit(); void this.va({ p: V(0, 2.2, 4.4), c: V(0, 2.2, -0.9), f: this.champ(1.35, 1.5, 5.2) }, 500); await this.an.attend(450, true); const x = this.disques[oui ? 0 : 1]!, y = this.disques[oui ? 1 : 0]!; this.o.sound("gong"); this.eclats(x.position.clone(), 18, 3.4, oui ? TURQUOISE : GRENADE); this.lumiere(x.position.clone(), 6, OR); this.dis(oui ? "accepte" : "refuse", V(0, 2.95, -0.8)); await this.an.joue(520, (u) => { x.scale.setScalar(1.2 + Math.sin(u * 3.14) * 0.25); y.position.y -= u * 0.5; y.scale.setScalar(Math.max(0.01, 1 - u)); }, doux); for (const s of this.trio) this.gens.get(s.i)?.mine(oui ? "decide" : "joie"); if (!oui) await this.an.joue(500, (u) => { this.descend = 1 - u; }, doux); await this.an.attend(450, true); }
  protected override async arrive() {
    const v = (() => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })(); this.o.sound("gong"); await this.plan({ p: V(0.4, 5.6, -0.4), c: V(0, 0.4, 0.3), f: this.champ(1.7, 2, 5) }, { p: V(-0.5, 3.6, 2.6), c: V(0, 1.2, 0) }, 1400); for (const s of this.trio) this.gens.get(s.i)?.mine("decide"); await this.plan({ p: V(-1.75, 1.2, 2.5), c: V(-1.0, 1.12, 0.5), f: this.champ(0.72, 0.8, 2.1) }, { p: V(1.75, 1.3, 2.5), c: V(1.0, 1.12, 0.5) }, 1400); for (const s of this.trio) this.gens.get(s.i)?.mine(null); await this.va({ p: v.p, c: v.c, f: v.f }, 900);
  }
  protected override libere() { this.trait.detruit(); this.trait2.detruit(); this.halo.detruit(); void this.cheveu; void KAKI; void SOLEIL; }
}
