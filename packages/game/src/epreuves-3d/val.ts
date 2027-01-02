import { Color, InstancedMesh, MathUtils, Matrix4, PlaneGeometry, Quaternion, ShaderMaterial, SpotLight, Vector3, type Mesh, type MeshStandardMaterial, type Object3D } from "three";
import { doux, droit } from "../trois-d/anime";
import { monteLieu, reflets, type Carte, type Lieu, type PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, REFLETE, type Etalonnage, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, lance, type Camera } from "../trois-d/scene";
import type { Posture } from "../trois-d/personnage";
import type { Fait, Options3D } from "../trois-d/types";
import type { SceneModel, SceneSeat, SoundName } from "../trois-epreuves/types";
import { ASTRE, Brume, Ciel, Mer } from "./brume";
import { Candidat, ECHARPES_3D, equipe } from "./candidat";
import type { DitEpreuves } from "./types";

export const OR = new Color(1, 0.66, 0.24), TERRE = new Color(0.5, 0.45, 0.36), BRUME = new Color(0.72, 0.78, 0.74), CRAIE = new Color(0.95, 0.88, 0.7), BRAISE = new Color(1, 0.3, 0.1), KAKI = new Color(1, 0.4, 0.05), LIN = new Color(0.92, 0.86, 0.68), TURQUOISE = new Color(0.08, 0.72, 0.65), SOLEIL = new Color(0.95, 0.7, 0.05), GRENADE = new Color(0.8, 0.13, 0.2), Y = V(0, 1, 0);
export const FETE = [TURQUOISE, SOLEIL, GRENADE, LIN];
/** Ce qui change d'un lieu à l'autre : sa carte de lumière, son ciel, sa brume, son étalonnage. */
export type Decor = {
  plan: PlanLieu; cartes: Carte[]; /** Couleur de fond des reflets, et force de l'ambiance. */ fond: number; env: number; /** Ciel du val, ou aucun (intérieur). */ ciel?: boolean; /** Hauteurs des nappes de brume. */ mer?: number[];
  grade?: Partial<Etalonnage>; brume?: { froid?: [number, number, number]; chaud?: [number, number, number]; base?: number; dens?: number; pente?: number; fond?: number; pres?: [number, number] };
  /** Contre-jour : deux directions, deux couleurs, et le liseré. */ contre?: { d0?: Vector3; c0?: [number, number, number]; d1?: Vector3; c1?: [number, number, number]; lisere?: [number, number, number] };
  /** Lumière douce qui accompagne la caméra : elle éclaire les visages sans éteindre le contre-jour. */ face?: { c?: number; f: number }; /** Repère de ce qui se colle au décor : mètres que voit la carte d'ombre. */ vent?: [number, number, number];
};
type Prive = { mobiles: Map<Object3D, Matrix4>; pvAvant: Matrix4 };
const PV = new Matrix4(), INV = new Matrix4(), TA = new Vector3(), TS = new Vector3(), TY = new Vector3(0, 1, 0), TQ = new Quaternion(), /** Candidats à l'écran, au plus. */ GENS = 16;

/**
 * La base des douze modes des Trois Épreuves : le val, ses candidats, leurs mines, et les plans qu'on reprend d'un mode à
 * l'autre (le visage, le saut, le doute, la fête). Un mode n'ajoute que son lieu, son geste et ses faits.
 */
export abstract class SceneVal extends SceneVolume<SceneModel, SoundName, DitEpreuves> {
  protected readonly brume = new Brume(); protected readonly ciel: Ciel | null; protected readonly mer: Mer | null; protected readonly lieu: Lieu; protected readonly mat: MeshStandardMaterial; protected override sonAccroche: SoundName = "pose";
  protected gens = new Map<number, Candidat>(); protected ou = new Map<number, Vector3>(); protected joue_ = false; protected fini: "gagne" | "perdu" | null = null; protected vent = V(3.4, 1, 1.5); private face: SpotLight; private faceF: number; private faceK = 1; /** Le personnage gardé net : le flou reste au décor. */ protected net: Candidat | null = null;
  constructor(r: Rendu, protected readonly base: { lieu: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>, readonly deco: Decor) {
    super(r, m, o); const petit = r.r.niveau === "legere", b = deco.brume ?? {}, u = this.brume.u; if (b.froid) u.bFroid.value.setRGB(...b.froid); if (b.chaud) u.bChaud.value.setRGB(...b.chaud); u.bBase.value = b.base ?? u.bBase.value; u.bDens.value = b.dens ?? u.bDens.value; u.bPente.value = b.pente ?? u.bPente.value; u.bFond.value = b.fond ?? u.bFond.value; if (b.pres) u.bPres.value.set(...b.pres);
    const env = this.tient(reflets(r.gl, deco.fond, deco.cartes, 0.04)); this.s.environment = env.texture; this.s.environmentIntensity = deco.env;
    this.lieu = monteLieu(r, this.s, this.c, base.lieu, this.temps, deco.plan); const vus = new Set<unknown>(); this.lieu.groupe.traverse((x) => { const q = x as Mesh; if (q.isMesh && q.name) { if (!deco.plan.trace) q.layers.disable(REFLETE); if (!vus.has(q.material)) { vus.add(q.material); this.brume.pose(q.material); } } });
    this.ciel = deco.ciel === false ? null : new Ciel(r.gl, petit, this.brume); if (this.ciel) this.s.add(this.ciel.mesh); const h = deco.mer ?? []; this.mer = h.length ? new Mer(this.c.detail, this.brume, this.temps, petit ? h.slice(-1).map((y) => y - 0.3) : h) : null; if (this.mer) this.s.add(...this.mer.l); this.mat = this.brume.pose(this.matiere());
    const k = deco.contre ?? {}; this.c.r0d.value.copy(k.d0 ?? ASTRE.clone().add(V(-0.35, 0.4, 0))).normalize(); this.c.r0c.value.setRGB(...(k.c0 ?? [2.3, 1.35, 0.6])); this.c.r1d.value.copy(k.d1 ?? V(0.7, 0.45, 0.6)).normalize(); this.c.r1c.value.setRGB(...(k.c1 ?? [0.3, 0.5, 0.62])); this.c.lisere.value.setRGB(...(k.lisere ?? [0.55, 0.42, 0.24]));
    this.faceF = deco.face?.f ?? 1.35; this.face = new SpotLight(deco.face?.c ?? 0xffe9d2, this.faceF, 0, 0.62, 1, 0); this.face.layers.enableAll(); this.s.add(this.face, this.face.target);
    r.grade = { exposition: 0.95, contraste: 1.17, saturation: 1.2, ombres: [-0.02, 0.004, 0.022], lumieres: [1.03, 1, 0.95], vignette: 0.24, halo: 0.26, grain: 0.014, ...deco.grade }; if (deco.vent) this.vent.set(...deco.vent);
    this.o = { ...o, onImage: (p) => { this.avantImage(); o.onImage(p); } };
  }
  /** Juste avant le rendu, caméra posée : la lumière du visage suit l'objectif, et le personnage gardé net perd son flou. */
  private avantImage() {
    if (this.ph === "question" && !this.joue_ && !this.fini && this.moi) this.enPrep(this.moi);
    this.poseLesPieds(); const c = this.cam; c.updateMatrixWorld(); const e = c.matrixWorld.elements; this.face.position.copy(c.position); this.face.position.x += e[0]! * 1.1 + e[4]! * 0.9; this.face.position.y += e[1]! * 1.1 + e[5]! * 0.9; this.face.position.z += e[2]! * 1.1 + e[6]! * 0.9; this.face.target.position.copy(this.cur.c); this.face.intensity = this.faceF * this.faceK * (this.ciel ? MathUtils.clamp(0.62 - e[10]! * -0.45, 0.2, 1) : 1);
    if (!this.net || !this.r.r.vitesse) return; const r = this.r as unknown as Prive; PV.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); INV.copy(r.pvAvant).invert().multiply(PV); this.net.g.updateMatrixWorld(true); this.net.g.traverse((x) => { if (x.layers.isEnabled(MOBILE)) r.mobiles.set(x, new Matrix4().multiplyMatrices(INV, x.matrixWorld)); });
  }
  /** Pendant la question, à chaque image : la posture de préparation du mode. */ protected enPrep(_c: Candidat): void {}
  protected visages(k: number) { this.faceK = k; }

  // ───── les candidats ─────
  /** Les postures propres à un mode. */ protected postures: Record<string, Posture> = {};
  protected get moi() { return this.m.me === null ? undefined : this.gens.get(this.m.me); }
  /** Crée un candidat la première fois qu'on le voit. Dans une équipe, aucun ne ressemble à un autre. */
  protected candidat(s: SceneSeat, couleur: string): Candidat {
    let c = this.gens.get(s.i); if (c) return c; const d = Math.floor(s.i / 3) * 3, trio = this.m.seats.filter((x) => x.i >= d && x.i < d + 3).sort((a, b) => a.i - b.i), t = equipe(trio.map((x) => x.look), trio.findIndex((x) => x.me))[trio.findIndex((x) => x.i === s.i)] ?? { look: s.look, corps: 0 };
    c = new Candidat(this.base.candidats, t.look, couleur, this.c, this.r.r.fin, this.brume, s.i, this.postures, t.corps); c.ombre(s.me || this.r.r.niveau !== "legere"); if (s.me) c.g.traverse((x) => x.layers.enable(MOBILE)); c.dans(this.s); c.g.rotation.y = Math.PI; this.gens.set(s.i, c); return c;
  }
  protected echarpe(equipe: number) { return ECHARPES_3D[equipe % ECHARPES_3D.length]!; }
  protected pos(i: number) { const v = this.ou.get(i) ?? V(); this.ou.set(i, v); return v; }
  protected avanceGens(dt: number, t: number) { if (!this.libre && !this.viseur) { const v = this.vueDe(); if (this.cur.c.clone().sub(this.cur.p).normalize().dot(VA.subVectors(v.c, v.p).normalize()) < 0.3) this.coupe(); } for (const c of this.gens.values()) { c.vent.copy(this.vent); c.avance(dt, t); } }
  /** Les pieds de tous, à plat au sol, et la tache sombre qui les pose : sans elle, on flotte. En qualité légère elle remplace aussi l'ombre des équipiers. */
  private pas: { chair: InstancedMesh; paille: InstancedMesh; cuisses: InstancedMesh; tibias: InstancedMesh; taches: InstancedMesh } | null = null;
  private poseLesPieds() {
    const x = (this.pas ??= this.pas3()), petit = this.r.r.niveau === "legere"; let n = 0, k = 0, j = 0;
    for (const c of this.gens.values()) {
      TA.copy(this.cam.position).sub(c.g.position); c.degage(Math.hypot(TA.x, TA.z) < (c === this.moi ? 0.55 : 0.85) && TA.y > -0.2 && TA.y < 1.9 * c.g.scale.y);
      if (!c.g.visible || n > 2 * GENS - 2) continue; c.g.updateWorldMatrix(true, true); const seul = c === this.moi; c.membres.forEach((l, q) => { l.visible = seul; if (!seul) (q < 2 ? x.cuisses : x.tibias).setMatrixAt(j + (q % 2), l.matrixWorld); }); if (!seul) j += 2; if (petit) c.traines[1]!.mesh.visible = seul;
      for (const s of [0, 1] as const) { const h = c.pied(s, PV); x.chair.setMatrixAt(n, PV); x.paille.setMatrixAt(n, PV); x.chair.setColorAt(n++, c.peau); const e = PV.elements, u = 1 - h * 2.2; if (u > 0) { const a = Math.atan2(e[8]!, e[10]!), q = 0.9 + h; INV.compose(TA.set(e[12]! + Math.sin(a) * 0.05, e[13]! - 0.1 * c.g.scale.y, e[14]! + Math.cos(a) * 0.05), TQ.setFromAxisAngle(TY, a), TS.set(0.5 * q, u, 0.68 * q)); x.taches.setMatrixAt(k++, INV); } }
      if (c.g.position.y - c.sol < 0.6 && c.sol > -1.5) { const b = petit && c !== this.moi ? 0.8 : 0.55; INV.compose(TA.set(c.g.position.x, c.sol + 0.02, c.g.position.z), TQ.identity(), TS.set(1.15, b, 1)); x.taches.setMatrixAt(k++, INV); }
    }
    for (const [m, q] of [[x.chair, n], [x.paille, n], [x.cuisses, j], [x.tibias, j], [x.taches, k]] as const) { m.count = q; m.visible = q > 0; m.instanceMatrix.needsUpdate = true; } if (x.chair.instanceColor) x.chair.instanceColor.needsUpdate = true;
  }
  private pas3() {
    const G = this.base.candidats.geo, f = (k: string) => { const x = new InstancedMesh(G[k]!, this.mat, GENS * 2); x.frustumCulled = false; x.receiveShadow = true; x.castShadow = this.r.r.niveau !== "legere"; this.s.add(x); return x; }, g = this.tient(new PlaneGeometry(1, 1)); g.rotateX(-Math.PI / 2);
    const m = this.tient(new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: "varying vec2 v;varying float a;void main(){v=uv*2.-1.;a=length(instanceMatrix[1].xyz);mat4 q=instanceMatrix;q[1]/=max(a,.001);gl_Position=projectionMatrix*modelViewMatrix*q*vec4(position,1.);}", fragmentShader: "varying vec2 v;varying float a;void main(){float d=1.-smoothstep(.3,1.,length(v));gl_FragColor=vec4(.05,.025,.03,d*a*.85);}" })), t = new InstancedMesh(g, m, GENS * 3); t.frustumCulled = false; this.s.add(t);
    return { chair: f("pied"), paille: f("sandale"), cuisses: f("cuisse"), tibias: f("tibia"), taches: t };
  }
  /** Le côté d'où filmer : celui où aucun équipier ne passe devant. */
  protected flanc(c: Candidat, p: Vector3) { let g = 0, d = 0; for (const x of this.gens.values()) { if (x === c || !x.g.visible || Math.abs(x.g.position.z - p.z) > 3.4) continue; if (x.g.position.x > p.x) d++; else g++; } return d > g ? -1 : 1; }

  // ───── les plans qu'on reprend ─────
  /** De face, de près : `ang` tourne autour de lui, `d` recule. */
  protected deFace(c: Candidat, ang = 0.45, d = 2.3, l = 0.62, h = 0.72, bas = 0.16): Camera { const a = c.g.rotation.y + ang, x = c.g.position, e = 1.34 * c.g.scale.y; return { p: V(x.x + Math.sin(a) * d, x.y + e, x.z + Math.cos(a) * d), c: V(x.x, x.y + e - bas, x.z), f: this.champ(l, h, d, 20, 62) }; }
  /** Un bond : appui, vol, réception. Rend la main au contact. `vrille` : saut périlleux, le personnage reste net. */
  protected async saut(c: Candidat, v: Vector3, ms: number, haut: number, vrille: boolean, suit?: (k: number, p: Vector3) => void) {
    const de = c.g.position.clone(), f = lance(de, v, haut * 2), p = V(); c.face(v); c.passe(vrille ? "vrille" : "vole"); this.o.sound("souffle"); this.fumee(de, 2, TERRE, 0.5); if (vrille) this.net = c;
    await this.an.joue(ms, (k) => { f(k, p); const r = vrille ? doux(MathUtils.clamp((k - 0.08) / 0.78, 0, 1)) * Math.PI * 2 : 0; c.g.rotation.x = r; p.y += 0.92 * (1 - Math.cos(r)); const s = -0.92 * Math.sin(r), a = c.g.rotation.y; p.x += Math.sin(a) * s; p.z += Math.cos(a) * s; c.g.position.copy(p); c.sol = Math.min(de.y, v.y) - 2; if (vrille && k > 0.8) c.passe("vole"); suit?.(k, p); }, droit); this.net = null; c.g.rotation.x = 0; c.g.position.copy(v); c.sol = v.y; c.passe("recoit"); this.ou.get(c.i)?.copy(v);
  }
  protected retombe(v: Vector3, moi: boolean) { this.o.sound("coup"); this.fumee(v.clone().add(V(0, 0.05, 0.1)), moi ? 9 : 4, TERRE, 0.8); this.eclats(v.clone().add(V(0, 0.08, 0)), moi ? 12 : 5, moi ? 3 : 2, CRAIE); this.onde(v.clone().add(V(0, 0.07, 0)), OR, moi ? 5.2 : 3, 0.6); if (moi) this.secoue(0.34); }
  /** Raté, vu de face : la surprise, puis la moue. Rien ne part, rien ne se perd ici. */
  protected async moue(c: Candidat, moi: boolean, apres = "pret") { c.passe("vacille"); this.o.sound("rate"); if (moi) { this.conduit(); this.dis("rate", c.g.position.clone().add(V(0, 1.95, 0))); void this.va(this.deFace(c, 0.5 * this.flanc(c, c.g.position)), 420); } await this.an.attend(moi ? 760 : 420, moi); c.passe("rate"); await this.an.attend(moi ? 720 : 260, moi); c.passe(apres); }
  /** La préparation : la caméra se pose devant lui, au ras de `haut`, et regarde à `vers`. `cote` : de combien elle se décale, `d` : à quelle distance. Tout dans le repère du candidat. */
  protected prep_(c: Candidat, cote: number, haut: number, d: number, vers: number, l: number, h: number): Camera { const a = c.g.rotation.y, x = c.g.position, s = Math.sin(a), k = Math.cos(a); /* une longue question ne laisse qu'un bandeau : on y garde le visage entier */ const e = MathUtils.clamp((this.basV - 0.6) / 0.2, 0, 1); return { p: V(x.x + s * d + k * cote, x.y + haut, x.z + k * d - s * cote), c: V(x.x, x.y + MathUtils.lerp(vers, 1.5, e) * c.g.scale.y, x.z), f: this.champ(l, h, Math.hypot(d, cote), 20, 66) * (1 + 0.3 * e) }; }
  /** Une fin propre au mode : chacun sa posture, et `suit` à chaque image (`k` de 0 à 1). */
  protected async final_(v: Camera, centre: Vector3, pose: (c: Candidat) => string, suit: (k: number) => void = () => {}, ms = 2600, confettis = 3) { this.conduit(); for (const c of this.gens.values()) if (c.g.visible && c.i < 90 && c.posture !== "souffle" && c.posture !== "triste") { c.passe(pose(c)); c.mine("joie"); } this.o.sound("victoire"); void this.va({ p: v.p, c: v.c, f: v.f }, 1400); if (confettis) void this.confettis(FETE, centre, confettis); await this.an.joue(ms, suit, droit); }
  /** La fête, de face, sous les confettis. `v` : le cadre où l'on finit. */
  protected async fete(v: Camera, centre: Vector3, ms = 2100) { this.conduit(); for (const c of this.gens.values()) if (c.g.visible && c.posture !== "souffle" && c.posture !== "triste") c.passe("joie"); this.o.sound("victoire"); void this.va({ p: v.p, c: v.c, f: v.f }, 1400); void this.confettis(FETE, centre, 3); await this.an.attend(ms, true); for (const c of this.gens.values()) if (c.posture === "joie") c.passe("poing"); }
  protected async defaite(ms = 1500) { this.fini = "perdu"; this.o.sound("defaite"); for (const c of this.gens.values()) if (c.posture !== "souffle" && c.i < 90) c.passe("triste"); this.libre = false; await this.an.attend(ms, true); }
  /** La réponse n'a pas été envoyée à temps : un mot, et la partie continue. */
  protected async retenue(ev: Fait[], v: Vector3) { if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", v); await this.an.attend(700, true); } }
  protected override apres(_f: Fait[]) { this.joue_ = false; this.net = null; for (const c of this.gens.values()) { c.g.rotation.x = 0; c.mine(null); } }
  protected override range() { this.lieu.detruit(); this.ciel?.detruit(); this.mer?.detruit(); this.libere(); if (this.pas) for (const x of Object.values(this.pas)) x.dispose(); for (const c of this.gens.values()) c.detruit(); }
  /** Le maître de l'épreuve : plus grand, cheveux de cendre, écharpe grenade. */
  protected maitre(i = 99): Candidat { const c = new Candidat(this.base.candidats, { hair: 3, hairColor: 1, skin: 1, eyes: 1, mark: 0, outfit: 0 }, "#b3303f", this.c, this.r.r.fin, this.brume, i, this.postures, 3); c.ombre(this.r.r.niveau !== "legere"); c.g.scale.setScalar(1.14); c.dans(this.s); this.gens.set(i, c); return c; }
  /** Mon équipe, ses sièges. */ protected get trio() { const d = Math.floor((this.m.me ?? 0) / 3) * 3; return this.m.seats.filter((x) => x.i >= d && x.i < d + 3).sort((a, b) => a.i - b.i); }
  /** Sa place dans la photo de groupe : moi au milieu, -1 et 1 de chaque côté. */ protected rang(i: number) { return this.m.me === null ? (i % 3) - 1 : ((i - this.m.me + 31) % 3) - 1; }
  /** Ce qu'un mode a créé lui-même. */
  protected libere(): void {}
}
export const QA = new Quaternion(), QB = new Quaternion(), VA = V(), VB = V();
