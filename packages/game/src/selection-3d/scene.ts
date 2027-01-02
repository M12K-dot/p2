import { Color, Group, MathUtils, Mesh, ShaderMaterial, type BufferGeometry, type Material, type MeshStandardMaterial, type Object3D, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { doux, droit, entre, sort } from "../trois-d/anime";
import { monteLieu, reflets, type Lieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { MOBILE, type Rendu } from "../trois-d/rendu";
import { SceneVolume, V, lance, type Camera } from "../trois-d/scene";
import type { Options3D, Phase, Place } from "../trois-d/types";
import { Athlete } from "./athlete";
import { BRAISE, CHAUX, CIEL, CITRON, LAVE, auraMat, ciel, couloirs, lave } from "./cratere";
import { DECORS, type Decor, type NomLieu } from "./lieux";
import type { DitSelection } from "./types";

export type Packs = { lieu: Pieces; joueurs: Pieces; objets?: Pieces };
/** Un endroit où l'on peut jouer. */
export type Point = { p: Vector3; r?: number; vu?: boolean; source?: boolean; /** Sans anneau dans l'image. */ nu?: boolean; /** Un simple repère au repos : l'anneau ne s'ouvre que sous le doigt. */ doux?: boolean };
export type Vol = { ms: number; haut?: number; courbe?: number; c?: Color; feu?: number; /** Ralenti vers la fin : facteur, durée. */ lent?: [number, number]; suit?: (p: Vector3, k: number) => void; e?: (k: number) => number };
export const R = 0.148, TERRE = new Color(0.3, 0.12, 0.07), VERRE = [CITRON, CIEL] as const;

/**
 * La base des modes de La Sélection : un lieu, ses joueurs, le ballon, mon liseré, les points à viser, et la fin de
 * partie. Un mode n'écrit que sa mise en scène : où chacun se tient, où l'on joue, ce qu'on voit quand la manche tombe.
 */
export abstract class SceneCratere<W> extends SceneVolume<SceneModel, SoundName, DitSelection> {
  protected override sonAccroche: SoundName = "toucher";
  protected readonly D: Decor; protected lieu: Lieu; protected readonly mat: MeshStandardMaterial; protected readonly J: Record<string, BufferGeometry>; protected readonly O: Record<string, BufferGeometry>; protected readonly balle: Mesh; /** Flammes du ballon, 0 à 1. */ protected feu = 0;
  protected readonly coulee = { value: 1 }; protected readonly aura = { value: 0 }; protected auraVers = 0; protected readonly auraC = { value: CITRON.clone() }; private matAura: Material; private viseurs: { g: Group; vif: { value: number }; c: Color }[] = []; protected gens = new Map<number, Athlete>(); /** La manche se raconte : les joueurs ne flânent plus. */ protected enJeu = false; protected gagne: boolean | null = null; private braises = 0;
  constructor(r: Rendu, protected packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>, lieu: NomLieu) {
    super(r, m, o); const D = (this.D = DECORS[lieu]), env = this.tient(reflets(r.gl, D.fond, D.cartes)); this.s.environment = env.texture; this.s.environmentIntensity = 0.95; this.c.visage.value = 0.2; /* le Cratère est sombre : les peaux gardent leur brun chaud, même loin du projecteur */ if (D.ciel) this.s.add(ciel(this.temps)); else this.s.background = new Color(0.008, 0.005, 0.007);
    this.lieu = monteLieu(r, this.s, this.c, packs.lieu, this.temps, D.plan); const coule = this.tient(lave(this.temps, this.coulee)); for (const x of this.lieu.groupe.children) if (x.name === "lave") (x as Mesh).material = coule; this.J = packs.joueurs.geo; this.O = packs.objets?.geo ?? {};
    this.mat = this.matiere(); this.matAura = this.tient(auraMat(this.temps, this.aura, this.auraC)); this.balle = this.piece(this.J.ballon!, this.mat); this.balle.visible = false; this.s.add(this.balle);
    r.grade = { exposition: D.exposition, contraste: 1.1, saturation: D.saturation, ombres: [0.0, 0.004, 0.03], lumieres: [1.03, 1, 0.94], vignette: D.vignette, halo: 0.4, grain: 0.02 };
  }
  protected get w() { return this.m.world as W; }
  protected get moi(): Athlete | null { return this.m.me === null ? null : (this.gens.get(this.m.me) ?? null); }
  /** Le tourne d'un coup : il ne cherche plus à regarder ailleurs. */
  protected tourne(a: Athlete, cap: number) { a.place(a.g.position.clone(), cap); }
  /** La matière commune, passée dans une couleur : tout prend cette teinte. */
  protected teintee(r: number, g: number, b: number): MeshStandardMaterial { const m = this.matiere(), avant = m.onBeforeCompile; m.color.setRGB(r, g, b); m.onBeforeCompile = (s) => { avant.call(m, s); s.fragmentShader = s.fragmentShader.replace("diffuseColor.rgb=base;", "base*=diffuse;diffuseColor.rgb=base;"); }; const cle = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => `${cle()}-teinte`; return m; }
  /** À finir de construire : range la scène et pose la caméra d'un coup. */
  protected pret() { this.pose(); this.coupe(); }

  // ───── les joueurs ─────
  /** Le joueur du siège `i`, créé s'il n'existe pas encore. `loin` : visage fondu, pour les rôles de fond. */
  protected joueur(i: number, camp: 0 | 1, loin = false): Athlete {
    let a = this.gens.get(i); if (a && a.camp !== camp) { const p = a.g.position.clone(), q = a.g.rotation.y; this.oublie(i); a = undefined; const b = this.joueur(i, camp, loin); b.place(p, q); return b; }
    if (!a) { const s = this.m.seats[i]!; if (!s.me) { const n = this.r.r.niveau; loin ||= n === "legere" || (n === "moyenne" && this.gens.size > (this.m.seats.length > 4 ? 1 : 3)); } a = new Athlete(this.packs.joueurs, s.look, this.c, this.r.r.fin, i, camp, s.me && this.r.r.niveau !== "legere" ? this.matAura : undefined, loin); a.ombre(true); if (!s.me && this.r.r.niveau !== "haute") a.sobre(loin); if (s.me || !loin || this.r.r.niveau === "haute") a.mobile(); this.gens.set(i, a); this.s.add(a.g); } return a;
  }
  protected oublie(i: number) { const a = this.gens.get(i); if (!a) return; a.detruit(); this.s.remove(a.g); this.gens.delete(i); }
  /** Ne garde que ceux-là. */
  protected seuls(l: number[]) { for (const i of [...this.gens.keys()]) if (!l.includes(i)) this.oublie(i); }
  /** Ceux qu'on montre, dans l'ordre d'importance, sans dépasser ce que l'appareil porte. */
  protected choisis(l: (number | null | undefined)[], max = this.r.r.agents) { return [...new Set(l.filter((i): i is number => i !== null && i !== undefined && i >= 0))].slice(0, Math.min(max, this.r.r.agents)); }
  /** Chacun rejoint sa nouvelle place, en courant. */
  protected async rejoint(l: [Athlete | null | undefined, Vector3, Vector3?][], vite = 4.4) { await Promise.all(l.map(async ([a, p, vers]) => { if (!a) return; if (a.g.position.distanceTo(p) > 0.25) { a.passe("court"); await a.va(p, vite); } if (vers) a.face(vers); a.passe("debout"); })); }
  protected tete(a: Athlete, h = 1.95) { return a.g.position.clone().add(V(0, h, 0)); }

  // ───── où l'on joue ─────
  /** Pendant le choix, le terrain s'écarte du panneau : vers le haut au téléphone, vers la gauche sur un grand écran. */
  override cadre(bas: number, droite: number, panneau = 0, largeur = 1) { const c = this.ph === "choix", L = this.large; super.cadre(c ? Math.max(bas, L ? 0.12 : 0.27) : bas, c && L ? Math.max(droite, 0.08) : droite, panneau, largeur); }
  /** Les points à toucher, dans l'ordre où la page les nomme. */
  protected abstract points(): Point[];
  places(): Place[] { return this.points().map((q) => this.placeDe(q.p, q.r ?? 0.34, q.vu !== false && this.m.me !== null, q.source)); }
  private bougeViseurs(dt: number) {
    const l = this.points(), libre = this.ph === "choix" || this.ph === "question" || this.ph === "attente", on = libre && this.m.me !== null && !this.enJeu; while (this.viseurs.length < Math.min(l.length, 12)) { const g = new Group(), vif = { value: 0 }, c = CITRON.clone(); g.add(couloirs(this.temps, c, vif)); g.scale.setScalar(0.001); this.viseurs.push({ g, vif, c }); this.s.add(g); }
    this.viseurs.forEach((x, i) => { const q = l[i], la = !!q && on && q.vu !== false && !q.nu && (this.ph === "choix" || this.accroche === i), v = this.accroche === i ? 1 : 0, b = la ? (q.doux ? 0.42 + 0.7 * v : 1 + 0.12 * v) * ((q.r ?? 0.34) / 0.34) : 0.001, e = x.g.scale.x; x.vif.value += (v - x.vif.value) * (1 - Math.exp(-dt * 10)); x.g.scale.setScalar(e + (b - e) * (1 - Math.exp(-dt * 12))); x.g.visible = x.g.scale.x > 0.02; if (q) { x.g.position.copy(q.p); x.g.quaternion.copy(this.cam.quaternion); } });
  }

  // ───── caméra ─────
  /** Le cadre du mode pendant qu'on joue. */
  protected abstract vue(): Camera;
  protected vueDe(): Camera {
    if (this.ph !== "fin") return this.vue(); const a = this.moi?.g.position ?? V(), y = a.y, q = (this.moi?.g.rotation.y ?? 0) + Math.sin(this.t * 0.25) * 0.4, d = this.gagne ? 3.1 : 3.6; return { p: V(a.x + Math.sin(q) * d, y + (this.gagne ? 0.75 : 1.5), a.z + Math.cos(q) * d), c: V(a.x, y + (this.gagne ? 1.3 : 1), a.z), f: this.champ(0.78, 1.25, d) };
  }
  /** Autour d'un point : angle `q` (0 : devant, côté +z), distance, hauteur de l'œil et du regard. */
  protected autour(c: Vector3, q: number, d: number, y: number, vise = 1.1, l = 1, h = 1.1): Camera { return { p: V(c.x + Math.sin(q) * d, c.y + y, c.z + Math.cos(q) * d), c: V(c.x, c.y + vise, c.z), f: this.champ(l, h, d, 26, 64) }; }
  /** La caméra court avec lui : `dp` d'où elle le regarde, `dc` où elle vise, depuis ses pieds. */
  protected async filme(a: Athlete, dp: Vector3, dc: Vector3, f: number, ms: number, tant: () => boolean = () => true) { const p = a.g.position; await this.an.joue(ms, (x) => { if (!tant()) return; const k = Math.min(0.7, 0.1 + (x * ms) / 900), c = this.cur; c.p.lerp(V().copy(p).add(dp), k); c.c.lerp(V().copy(p).add(dc), k); c.f += (f - c.f) * k; }, droit); }
  /** Un portrait : la caméra glisse un peu, le visage tient l'image. */
  protected portrait(a: Athlete, ms: number, o: { q?: number; d?: number; y?: number; l?: number } = {}) { const q = a.g.rotation.y + (o.q ?? 0.35), d = o.d ?? 2.5, y = o.y ?? 0.95, A = this.autour(a.g.position, q, d + 0.25, y, 1.18, o.l ?? 0.72, 0.95), B = this.autour(a.g.position, q - 0.16, d, y - 0.12, 1.24, o.l ?? 0.72, 0.95); return this.plan(A, { p: B.p, c: B.c }, ms, sort); }

  // ───── chaque image ─────
  /** Ce qui vit dans le mode, en plus des joueurs. */
  protected anime(_dt: number, _t: number): void {}
  /** Mon ordre est plus dur : le liseré passe au rouge. */
  protected get chaud() { return false; }
  protected bouge(dt: number, t: number) {
    const D = this.D, vif = this.o.reduced ? 0.3 : 1, b = 0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1), c = this.c; this.coulee.value = 1 + 0.16 * b * vif; this.lieu.teinte.setRGB(D.teinte[0] + 0.1 * b, D.teinte[1], D.teinte[2]); c.lueur.value = 0.9 + 0.1 * b;
    // liserés : la lave derrière soi, le projecteur froid de l'autre côté, quel que soit le plan
    const d = V().copy(this.cur.c).sub(this.cur.p).setY(0).normalize(), g = V(d.z, 0, -d.x); c.r0d.value.copy(d).addScaledVector(g, 0.95).add(V(0, -0.12, 0)).normalize(); c.r0c.value.setRGB(...D.chaud).multiplyScalar(0.86 + 0.28 * b); c.r1d.value.copy(d).addScaledVector(g, -0.9).add(V(0, 0.75, 0)).normalize(); c.r1c.value.setRGB(...D.froid); c.amb.value.setRGB(...D.amb);
    const veut = this.viseur && !this.enJeu ? 0.15 + 0.6 * this.viseur.force : this.auraVers; this.aura.value += (veut - this.aura.value) * (1 - Math.exp(-dt * 5)); this.auraC.value.copy(this.chaud ? BRAISE : CITRON); const me = this.moi; if (me) { me.aura = this.aura.value > 0.03; if (this.aura.value > 0.3 && this.rnd() < dt * 20 * this.aura.value * vif) this.poudre(me.g.position, this.auraC.value); }
    const [r0, r1, y0] = D.braises; this.braises += dt * 9 * vif * this.r.r.eclats; while (this.braises > 1) { this.braises--; const a = this.rnd(0, 6.28), q = this.rnd(r0, r1); this.jette({ p: V(Math.cos(a) * q, y0, Math.sin(a) * q - 0.5), v: V(this.rnd(-0.5, 0.5), this.rnd(1.1, 2.6), this.rnd(-0.5, 0.5)), vie: this.rnd(1.8, 3.6), taille: this.rnd(0.03, 0.06), c: LAVE, sorte: 0, poids: -0.03 }); }
    if (this.feu > 0.01) { const p = this.balle.getWorldPosition(V()); if (this.rnd() < dt * 90) this.jette({ p: p.clone().add(V(this.rnd(-0.08, 0.08), this.rnd(-0.06, 0.1), this.rnd(-0.08, 0.08))), v: V(this.rnd(-0.4, 0.4), this.rnd(0.3, 1.2), this.rnd(-0.4, 0.4)), vie: this.rnd(0.16, 0.36), taille: 0.15 * this.feu * (this.pres(p) < 0.75 ? 0.5 : 1), c: this.rnd() > 0.4 ? LAVE : BRAISE, sorte: 5 }); this.eclat.color.copy(BRAISE); this.eclat.position.copy(p).add(V(0, 0.25, 0)); this.flash = Math.max(this.flash, this.borne(this.eclat.position, 6 * this.feu)); }
    this.anime(dt, t); const o = this.cam.position; for (const a of this.gens.values()) { a.avance(dt, t); const p = a.g.position; a.g.visible = !a.cache && (Math.hypot(p.x - o.x, p.z - o.z) > 1 || Math.abs(o.y - p.y - 1) > 1.3); } this.bougeViseurs(dt); if (this.flash < 1.2) this.visage();
  }
  /** De près et de face, une lueur douce vient de la caméra : un visage brun reste brun, même dos au projecteur. */
  private visage() {
    const o = this.cam.position, v = V(); let mieux = 0, qui: Athlete | null = null; for (const a of this.gens.values()) { if (!a.g.visible) continue; const p = a.g.position, l = Math.hypot(o.x - p.x, o.z - p.z), q = a.g.rotation.y, face = (Math.sin(q) * (o.x - p.x) + Math.cos(q) * (o.z - p.z)) / Math.max(l, 0.1), k = Math.max(0, face - 0.1) * Math.max(0, 1 - l / 6.5); if (k > mieux) { mieux = k; qui = a; } }
    if (!qui) return; const p = qui.g.position; v.copy(o).sub(p).setY(0).normalize(); this.eclat.color.setRGB(1, 0.86, 0.74); this.eclat.position.set(p.x + v.x * 1.3, p.y + 1.75, p.z + v.z * 1.3); this.eclat.intensity = Math.max(this.flash, 3 * Math.min(1, mieux * 2.2));
  }
  /** Braises qui naissent du sol autour de quelqu'un, jamais sur lui. */
  private poudre(p: Vector3, c: Color) { const a = this.rnd(0, 6.28), q = this.rnd(0.35, 0.6); this.jette({ p: V(p.x + Math.cos(a) * q, p.y + 0.03, p.z + Math.sin(a) * q), v: V(Math.cos(a) * 0.3, this.rnd(0.5, 1.3), Math.sin(a) * 0.3), vie: this.rnd(0.4, 0.8), taille: 0.03, c, sorte: 0 }); }
  protected override sol(x: number, z: number) { return this.D.sol(x, z); }
  protected override change(p: Phase) { const a = this.moi; if (!a || this.enJeu) return; if (p === "question") { this.auraVers = this.chaud ? 1 : 0.55; this.o.sound("compte"); this.elan(a); } else if (p === "choix") { this.auraVers = 0; this.repos(a); } }
  /** Je réponds : mon joueur retient son geste. */ protected elan(a: Athlete) { a.passe("vise"); }
  /** Je choisis. */ protected repos(a: Athlete) { a.passe("pret"); }

  // ───── le ballon ─────
  /** Dans les mains d'un joueur. */
  protected tenu(a: Athlete | null) { if (!a) return; const w = a.paume(V()); const q = a.g.rotation.y; this.balle.position.copy(w).add(V(Math.sin(q) * 0.05, 0.02, Math.cos(q) * 0.05)); this.balle.rotation.y = q; }
  /** D'un point à un autre, avec sa traîne. */
  protected async vole(a: Vector3, x: Vol, o: Object3D = this.balle) {
    const de = o.position.clone(), h = lance(de, a, x.haut ?? 0.5), cote = V(a.z - de.z, 0, de.x - a.x).normalize(), c = x.c ?? CITRON; let lent = false, n = 0;
    await this.an.joue(x.ms, (k) => { h(k, o.position); if (x.courbe) o.position.addScaledVector(cote, Math.sin(k * Math.PI) * x.courbe); o.rotation.x -= 0.4; o.rotation.y += 0.12; if (!x.feu && n++ % 2 === 0) this.jette({ p: o.position.clone(), v: V(), vie: 0.3, taille: 0.1, c, sorte: 5 }); if (x.lent && !lent && k > 0.62) { lent = true; this.an.ralentit(...x.lent); } x.suit?.(o.position, k); }, x.e ?? droit); o.position.copy(a);
  }
  /** Le choc d'un pied, d'une main, d'un mur. `k` : sa force. */
  /** La distance au corps le plus proche. */
  private pres(p: Vector3) { let d = 9; for (const a of this.gens.values()) if (a.g.visible) { const q = a.g.position; d = Math.min(d, Math.hypot(p.x - q.x, p.z - q.z, p.y - Math.max(q.y + 0.2, Math.min(q.y + 1.6, p.y)))); } return d; }
  /** Près d'un corps, un éclat se retient : on voit toujours le visage et le maillot. */
  private borne(p: Vector3, f: number) { const d = this.pres(p); return Math.min(f, Math.max(1.6, 9 * d * d)); }
  protected override lumiere(p: Vector3, f: number, c: Color) { const d = this.pres(p); super.lumiere(p, f * Math.min(1, 0.4 + Math.max(0, d - 0.5)), c); this.flash = this.borne(this.eclat.position, f); }
  protected override voile(r: number, g: number, b: number, a: number) { super.voile(r, g, b, Math.min(a, 0.2)); }
  protected choc(p: Vector3, k: number, c: Color, son: SoundName = "impact") { this.o.sound(son); this.lumiere(p, 12 + 26 * k, c); this.secoue(0.18 + 0.45 * k); this.frappe(p, 0.35 + 0.9 * k); this.eclats(p, 7 + 22 * k, 3 + 3.5 * k, c); this.onde(V(p.x, this.sol(p.x, p.z) + 0.03, p.z), c, 4 + 4 * k); }
  protected poussiere(p: Vector3, n = 4) { this.fumee(V(p.x, p.y + 0.05, p.z), n, TERRE, 0.7); }
  /** Raté : rien ne part, rien ne bouge en face. Le joueur perd l'équilibre, ou baisse la tête. */
  protected async rate(a: Athlete | null, o: { chute?: boolean; mot?: DitSelection; ms?: number } = {}) {
    this.o.sound("rate"); if (!a) return; if (a === this.moi) this.auraVers = 0; this.dis(o.mot ?? "rate", this.tete(a)); if (o.chute) { a.passe("glisse"); this.poussiere(a.g.position, 6); await this.an.attend(300); this.secoue(0.25); this.o.sound("impact"); await this.an.attend(o.ms ?? 700); } else { a.passe("tete"); this.poussiere(a.g.position, 3); await this.an.attend(o.ms ?? 760); }
  }
  /** Une prise d'élan de trois pas, puis la frappe ; rend la main quand le pied touche. */
  protected async shoote(a: Athlete, vers: Vector3, cale = 0.5) { const b = this.balle.position, d = V(b.x - vers.x, 0, b.z - vers.z).normalize(), g = V(d.z, 0, -d.x), pied = V(b.x, a.g.position.y, b.z).addScaledVector(d, 0.16).addScaledVector(g, -0.3 * cale * 2 * 0.5 - 0.15); a.passe("court"); this.o.sound("pas"); await a.va(pied, 5); a.face(vers, true); a.passe("frappe"); await this.an.attend(200); }

  // ───── récit ─────
  /** La manche, puis la fin s'il y en a une. */
  protected abstract recit(ev: SceneEvent[], next: SceneModel): Promise<void>;
  override play(faits: SceneEvent[], next: SceneModel) { return super.play(next.fin && !faits.some((e) => e.k === "fin") ? [...faits, { k: "fin" }] : faits, next); }
  protected async raconte(ev: SceneEvent[], next: SceneModel) { this.enJeu = true; this.conduit(); await this.recit(ev, next); if (ev.some((e) => e.k === "fin")) { this.m = next; await this.bilan(next.fin?.gagne ?? false, next); } }
  protected override apres(f: SceneEvent[]) { this.coupe(); this.enJeu = false; if (f.some((e) => e.k === "fin")) return; this.feu = 0; this.auraVers = 0; }
  /** Où l'on se tient pour la dernière image, et vers où l'on regarde. */
  protected podium(): { p: Vector3; cap: number } { return { p: V(0, 0, 0.6), cap: 0.1 }; }
  protected async bilan(gagne: boolean, _next: SceneModel) {
    const { p, cap } = this.podium(); this.gagne = gagne; this.feu = 0; this.balle.visible = false; const me = this.moi; this.o.sound("sifflet"); let k = 0; for (const a of this.gens.values()) if (a !== me) { a.g.rotation.z = 0; a.place(V(p.x + (k % 2 ? 1 : -1) * (1.5 + 0.7 * Math.floor(k / 2)), p.y, p.z - 1.3 - 0.35 * Math.floor(k / 2)), cap); a.vise.set(p.x, p.y + 1.5, p.z); a.passe(gagne ? "applaudit" : "bras"); k++; }
    if (me) { me.g.rotation.z = 0; me.gante = false; me.place(p.clone(), cap); me.vise.set(p.x + Math.sin(cap) * 7, p.y + 1.6, p.z + Math.cos(cap) * 7); me.passe(gagne ? "sacre" : "tete"); this.auraVers = gagne ? 1 : 0; this.dis(gagne ? "gagne" : "perdu", this.tete(me, 2.2)); } this.o.sound(gagne ? "victoire" : "defaite"); if (gagne) void this.confettis([CITRON, CIEL, BRAISE, CHAUX], p, 3.2);
    const A = this.autour(p, cap - 0.45, 4.2, 0.5, 1.5, 1.2, 1.4), B = this.autour(p, cap + 0.1, 4.3, 0.6, 1.5); await this.plan(A, { p: B.p, c: B.c }, 1700, doux); this.ph = "fin"; this.conduit(false);
  }
  /** Entrée : la caméra part de loin et vient se poser derrière l'épaule. Chaque lieu a son point de départ. */
  protected depart(): Partial<Camera> & { p: Vector3; c: Vector3 } { return { p: V(-13.5, 4.2, 13.5), c: V(-1, -0.6, 0) }; }
  protected relais(): Partial<Camera> { return { p: V(-4.4, 1.0, 7.6), c: V(0, 1.5, -3) }; }
  protected override async arrive() { const p0 = this.ph; this.ph = "choix"; const v = this.vueDe(), a = this.depart(); this.ph = p0; this.coupe(); this.cur = { p: a.p, c: a.c, f: a.f ?? (this.large ? 44 : 62) }; this.o.sound("feu"); await this.va(this.relais(), 1350, entre); this.o.sound("gong"); this.ouvre(); await this.va(v, 1250, sort); }
  /** Au milieu de l'entrée : ce qui s'allume. */
  protected ouvre(): void {}
  protected libere(): void {}
  protected override range() { this.lieu.detruit(); this.libere(); for (const a of this.gens.values()) a.detruit(); }
}

/** Un anneau posé au sol sous quelqu'un. */
export function rondSol(temps: { value: number }, c: Color, vif = { value: 0.4 }, r = 0.62): Mesh { const m = couloirs(temps, c, vif, r); (m.material as ShaderMaterial).depthTest = true; m.rotation.x = -Math.PI / 2; m.position.y = 0.025; return m; }
/** Tourne vers la caméra, sans pencher. */
export const faitFace = (o: Object3D, cam: Object3D) => { const p = cam.getWorldPosition(V()), w = o.getWorldPosition(V()); o.rotation.y = Math.atan2(p.x - w.x, p.z - w.z); };
export { MOBILE, lance, MathUtils };
