import type { ForetView } from "@p2/pedagogy/client";
import { Color, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { doux, droit, entre } from "../trois-d/anime";
import { faisceau } from "../trois-d/effets";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import { BRUIT } from "../trois-d/matiere";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Place } from "../trois-d/types";
import type { SceneModel, SoundName } from "../trois-epreuves/types";
import type { Candidat } from "./candidat";
import { Elan, Foule } from "./champ";
import { Halo, Luciole, courbe } from "./traits";
import type { DitEpreuves } from "./types";
import { CRAIE, GRENADE, OR, QA as Q, QB as Q2, SceneVal, SOLEIL, TERRE, TURQUOISE, VA as A, Y } from "./val";

const LIEU: PlanLieu = { nom: "foret", sol: "void main(){gl_FragColor=vec4(.5);}", cone: 0, poussiere: { boite: [[-5, 0, -8], [5, 5, 5]], c: 0xd8ffb0 }, ombre: [12, 50] }, CARTES: Carte[] = [[0xe8ffb0, 6, [4, 8, -6], 4, 3], [0x3fae8a, 1.1, [0, 7, 3], 20, 16], [0xffb45e, 1.2, [-5, 1, 3], 2, 2], [0x1f5a48, 0.8, [0, -4, 0], 30, 30]];
const VERT = new Color(0.55, 1, 0.45), FRUIT = new Color(1, 0.42, 0.05), FEUILLE = new Color(0.2, 0.5, 0.16);
const GESTES: Record<string, Posture> = {
  /** La luciole au creux de la main, à hauteur du visage. */
  couve: (o, { q }) => { o.suit = 0.5; o.tangue = 0.1; o.acc = 0.12; o.lacet = -0.2; o.coudes = 0.8; o.mg.set(-0.02, 0.34, 0.34); o.md.set(0.1, 0.33 + Math.sin(q * 3) * 0.01, 0.36); o.tete = [0.16, 0, 0]; o.pieds = [V(-0.13, 0.11, 0.18), V(0.15, 0.11, -0.16)]; },
  /** Un bras devant le visage, les appuis bas : la ronce ne passera pas. */
  pare: (o, { q }) => { const k = Math.exp(-q * 5); o.acc = 0.42; o.tangue = 0.32 - k * 0.3; o.coudes = 0.9; o.mg.set(0.04, 0.46, 0.34); o.md.set(0.3, 0.3, -0.16); o.pieds = [V(-0.18, 0.11, 0.26), V(0.19, 0.11, -0.26)]; },
};
/** Ce qu'on voit au fond d'une gueule : un boyau de feuilles noires, et la clarté de la clairière d'après. */
const FOND = /* glsl */ `varying vec2 v;uniform vec3 c;uniform float a;uniform float temps;${BRUIT}void main(){vec2 p=v*vec2(1.,1.1);float r=length(p*vec2(1.05,.95)+vec2(0.,.06)),n=fbm(v*2.2+vec2(0.,temps*.03),64.);float b=smoothstep(1.02,.86,r+(n-.5)*.24);if(b<.01)discard;float f=vn(vec2(atan(p.y,p.x)*3.4,r*6.-temps*(.15+a*.9)),64.);vec3 q=mix(vec3(.008,.03,.026),vec3(.03,.1,.06),f);float l=exp(-dot(p+vec2(0.,.22),p+vec2(0.,.22))*(5.5-a*2.6));q+=c*l*(.5+1.5*a)*(.75+.5*n);gl_FragColor=vec4(q,b);}`;
type Gueule = { fond: Mesh; u: { c: { value: Color }; a: { value: number }; temps: { value: number } }; a: number };

/**
 * Forêt de la Mort, en volume. Une clairière sous des troncs géants, et une gueule de racines par chemin. On lance sa
 * luciole d'un coup de doigt : juste, elle plonge dans le boyau et l'éclaire, l'équipe court derrière elle. Les épines
 * rouges comptent le danger, les baies les vivres.
 */
export class ForetScene extends SceneVal {
  protected override postures = GESTES; private gueules: Foule; private echelles: Foule; private griffes: Foule; private buissons: Foule; private baies: Foule; private ronces: Mesh[]; private panier: Mesh; private fonds: Gueule[] = []; private lucioles = new Map<number, Luciole>(); private elan = new Elan(14); private halo = new Halo(OR, true, true); private rais: Mesh[] = []; private vol = new Set<number>();
  constructor(r: Rendu, private packs: { foret: Pieces; fourres: Pieces; candidats: Pieces }, m: SceneModel, o: Options3D<SoundName, DitEpreuves>) {
    super(r, { lieu: packs.foret, candidats: packs.candidats }, m, o, { plan: LIEU, cartes: CARTES, fond: 0x1c4a40, env: 0.85, vent: [0.7, 0.5, 0.5], brume: { base: -0.4, dens: 0.05, pente: 0.28, froid: [0.07, 0.25, 0.22], chaud: [0.55, 0.72, 0.3], fond: 0.022, pres: [7, 20] }, grade: { exposition: 1.12, contraste: 1.18, saturation: 1.22, ombres: [-0.012, 0.012, 0.014], lumieres: [1.02, 1.01, 0.93], halo: 0.28, vignette: 0.34 }, contre: { d0: V(0.5, 0.75, -0.6), c0: [1.35, 1.75, 0.6], d1: V(-0.8, 0.3, 0.2), c1: [0.14, 0.6, 0.5], lisere: [0.34, 0.5, 0.22] }, face: { c: 0xfff0d2, f: 1.7 } });
    const u = this.ciel!.u; u.nuit!.value = 0.12; (u.teinte!.value as Color).setRGB(0.2, 0.5, 0.36); const G = packs.fourres.geo, f = (k: string, n: number, ombre = true) => { const x = new Foule(G[k]!, this.mat, n, ombre); this.s.add(x.mesh); return x; };
    this.gueules = f("gueule", 5); this.echelles = f("echelle", 3); this.griffes = f("griffe", 20, false); this.buissons = f("baies", 6); this.baies = f("baie", 12, false); this.ronces = [0, 1, 2, 3, 4].map(() => { const x = this.piece(G.ronce!, this.mat); x.visible = false; this.s.add(x); return x; }); this.panier = this.piece(G.panier!, this.mat); this.s.add(this.panier);
    const g = this.tient(new PlaneGeometry(2, 2)); for (let i = 0; i < 5; i++) { const uu = { c: { value: VERT.clone() }, a: { value: 0 }, temps: this.temps }, x = new Mesh(g, this.tient(new ShaderMaterial({ uniforms: uu, transparent: true, toneMapped: false, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: FOND }))); this.fonds.push({ fond: x, u: uu, a: 0 }); this.s.add(x); }
    for (const [x, z, a] of [[1.6, -1.6, 0.3], [-1.2, -5.0, 0.22], [3.6, 1.2, 0.16]] as const) { const q = faisceau(V(x + 4.2, 11, z - 5), V(x, 0, z), 0.5, 1.5, new Color(0.8, 1, 0.5), a, this.temps); this.rais.push(q); this.s.add(q); }
    this.s.add(this.elan.mesh, this.halo.mesh); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as ForetView; }
  private get k() { return this.w.mine ?? 0; }
  private place(i: number, v = V()) { const k = this.rang(i); return v.set(k * 0.88, 0.02, 1.75 + (k ? 0.1 : 0.3)); }
  /** Une gueule par chemin, en arc devant l'équipe. */
  private sortie(i: number, n = this.w.exits.length, v = V()) { const d = n > 3 ? 1.5 : 1.95, x = (i - (n - 1) / 2) * d; return v.set(x, -0.03, -3.9 + Math.abs(x) * 0.34); }
  private taille(n = this.w.exits.length) { return n > 3 ? 0.84 : 1.04; }
  private centre(i: number) { return this.sortie(i).add(V(0, 0.95, 0.2)); }
  private buisson(v = V()) { return v.set(1.5, -0.02, 0.15); }
  private raccourci(i: number) { const w = this.w; return w.map[w.exits[i]!]!.col - w.map[w.teams[this.k]!.at]!.col > 1; }
  protected pose() {
    const w = this.w, t = w.teams[this.k]!, n = w.exits.length, e = this.taille(); [this.gueules, this.echelles, this.griffes, this.buissons].forEach((x) => x.debut()); this.vol.clear();
    for (let i = 0; i < 5; i++) { const q = this.fonds[i]!, la = i < n; q.fond.visible = la; if (!la) continue; const p = this.sortie(i), c = w.map[w.exits[i]!]!, a = -p.x * 0.13; this.gueules.pose(p, a, e); if (this.raccourci(i)) this.echelles.pose(p.clone().add(V(-Math.sin(a) * 0.14, 0, 0.34)), a, 0.76); q.fond.position.copy(p).add(V(0, 0.98 * e, -0.14)); q.fond.rotation.y = a; q.fond.scale.set(0.86 * e, 1.08 * e, 1); q.u.c.value.copy(w.exits[i] === w.goal ? OR : VERT); q.a = 0; for (let d = 0; d < (c.danger ?? 0); d++) { const an = 2.35 - d * 0.52, x = 0.93 * Math.cos(an) * e, y = (-0.15 + 2.36 * Math.pow(Math.sin(an), 0.75)) * e; this.griffes.pose(p.clone().add(V(x, y, 0.2)), d * 1.3, 1.25); } if (c.food) this.buissons.pose(p.clone().add(V(0.86 * e * (p.x > 0.2 ? -1 : 1), 0, 0.5)), i, 0.62); }
    if (w.canPick) this.buissons.pose(this.buisson(), 0.4, 1.05); [this.gueules, this.echelles, this.griffes, this.buissons].forEach((x) => x.fin()); this.vivres(t.food); this.tour_(); for (const r of this.ronces) r.visible = false;
    if (this.fini) return; for (const s of this.trio) { const c = this.candidat(s, this.echarpe(this.k)); this.place(s.i, this.pos(s.i)); c.place(this.ou.get(s.i)!, Math.PI); c.sol = 0; c.passe("pret"); if (!this.lucioles.has(s.i)) { const l = new Luciole(s.me ? OR : this.rang(s.i) < 0 ? new Color(0.3, 1, 0.8) : new Color(1, 0.5, 0.55), s.me ? 1.25 : 0.9); this.lucioles.set(s.i, l); this.s.add(l.g); } }
  }
  private vivres(n: number) { const P = this.panier.position.set(-1.55, 0, 0.35), x = Math.min(12, n); this.baies.debut(); for (let i = 0; i < x; i++) { const r = i < 6 ? 0.15 : i < 10 ? 0.08 : 0, a = i * 1.047; this.baies.pose(A.set(P.x + Math.cos(a) * r, 0.3 + (i < 6 ? 0 : i < 10 ? 0.1 : 0.19), P.z + Math.sin(a) * r), a, 1.15); } this.baies.fin(); }
  /** La tour grandit entre les troncs à mesure qu'on avance. */
  private tour_() { const w = this.w, c = w.map[w.teams[this.k]!.at]!.col, C = w.map[w.goal]!.col, k = c / C; for (const x of this.lieu.groupe.children) if (x.name === "tour") { const fin = c >= C; x.position.set(fin ? 0 : 0.5, fin ? -0.2 : 1.2 - (1 - k) * 0.6, fin ? -6.6 : -13 - (1 - k) * 8); x.scale.setScalar(fin ? 1.0 : 1.15); x.updateMatrix(); } }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown): number | null { const p = pick as { to?: number; cueillir?: boolean } | null; if (p?.cueillir) return this.w.canPick ? this.w.exits.length : null; const i = this.w.exits.indexOf(p?.to ?? -1); return i < 0 ? null : i; }
  places(): Place[] { return [...this.w.exits.map((_, i) => this.placeDe(this.centre(i), 0.8)), ...(this.w.canPick ? [this.placeDe(this.buisson().add(V(0, 0.45, 0)), 0.5)] : [])]; }
  private but(a: number | null) { return a === null ? null : a < this.w.exits.length ? this.centre(a) : this.buisson().add(V(0, 0.5, 0)); }
  protected vueDe(): Camera {
    const L = this.large, q = Math.sin(this.t * 0.16), me = this.moi; if (this.ph === "fin" || this.fini) return this.vueFin(q); const a = this.accroche, n = this.w.exits.length;
    if ((this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) && me) return this.prep_(me, 0.22 + q * 0.1, 1.5 * me.g.scale.y, 1.85, 1.34, 0.64, 0.7);
    const k = this.viseur?.force ?? 0, c = V(0, L ? 1.05 : 1.15, -2.4), p = V(0.35 + q * 0.3, L ? 2.05 : 2.75, L ? 6.0 : 6.9), b = this.but(a); if (b && k) { c.lerp(b, 0.25 * k); p.lerp(b, 0.07 * k); } return { p, c, f: this.champ(L ? 3.6 : n > 3 ? 3.0 : 2.7, 2.0, L ? 9 : 9.8, 28, 64) };
  }
  private vueFin(q: number): Camera { const L = this.large; if (this.fini === "perdu") return { p: V(0.7 + q * 0.4, 1.5, -1.6), c: V(0, L ? 1.35 : 0.95, 1.9), f: this.champ(L ? 1.9 : 1.5, L ? 1.45 : 1.2, 3.5) }; return { p: V(0.5 + q * 0.6, 1.15, L ? 5.6 : 6.4), c: V(0, L ? 1.5 : 1.75, 1.2), f: this.champ(L ? 2.2 : 1.55, 1.6, L ? 4.3 : 5.0, 24, 64) }; }

  protected override enPrep(c: Candidat) { c.passe("couve"); }

  // ───── chaque image ─────
  private main_(c: Candidat, v = V()) { return c.mains[1].getWorldPosition(v).add(A.set(0, 0.1, 0)); }
  protected bouge(dt: number, t: number) {
    const ok = this.ph === "choix" && !this.joue_ && !this.fini, a = this.accroche, f = this.viseur?.force ?? 0, me = this.moi, b = this.o.reduced ? 0.3 : 1;
    this.fonds.forEach((q, i) => { const on = ok && a === i, v = this.joue_ ? q.a : on ? 0.45 + 0.4 * f : 0.1; q.u.a.value += (v - q.u.a.value) * (1 - Math.exp(-dt * 6)); });
    const but = ok ? this.but(a) : null; if (but && a! >= this.w.exits.length) this.halo.regle(this.buisson(V()).setY(0.04), 0.8 + 0.04 * Math.sin(t * 4), 0.9, t); else this.halo.mesh.visible = false;
    // l'arc de la luciole, pendant qu'on vise
    const de = me ? this.main_(me, V()) : null; if (but && de) this.elan.suit(lance(de, but, 0.9), this.viseur ? 0.35 + 0.65 * f : 0.9, t); else this.elan.mesh.visible = false; if (me && ok) me.passe(this.viseur && f > 0.3 ? "arme" : but ? "couve" : "pret");
    for (const c of this.gens.values()) { if (!this.joue_ && !this.fini) { const p = c === me ? a : this.choisi(this.m.picks.find((x) => x.seat === c.i)?.choice), v = this.but(p ?? null) ?? V(Math.sin(t * 0.4 + c.i * 2) * 2, 1.1, -3); c.vise.lerp(v, 1 - Math.exp(-dt * 5)); if (p !== null && p !== undefined && this.ph !== "question") c.face(v); } else if (this.fini === "gagne") c.vise.lerp(this.cam.position, 1 - Math.exp(-dt * 5)); } this.avanceGens(dt, t);
    for (const [i, l] of this.lucioles) { if (this.vol.has(i)) continue; const c = this.gens.get(i)!; const tient = c.posture === "couve" || c.posture === "arme", v = tient ? this.main_(c, V()) : c.g.position.clone().add(V(Math.sin(t * 1.3 + i * 2) * 0.42, 1.55 + Math.sin(t * 2.1 + i) * 0.16 * b, 0.1 + Math.cos(t * 1.1 + i) * 0.25)); l.regle(l.g.visible ? l.p.lerp(v, 1 - Math.exp(-dt * 7)).clone() : v, this.cam, t, 1, tient); }
    if (!this.o.reduced && this.rnd() < dt * 5 * this.r.r.eclats) this.jette({ p: V(this.rnd(-4, 4), this.rnd(0.3, 3), this.rnd(-5, 2.5)), v: V(this.rnd(-0.2, 0.2), this.rnd(0.02, 0.2), this.rnd(-0.2, 0.2)), vie: this.rnd(2, 4), taille: 0.03, c: VERT, sorte: 0, poids: -0.01, frein: 0.2 });
  }

  // ───── récit ─────
  protected async raconte(ev: Fait[], next: SceneModel) {
    this.joue_ = true; const n = next.world as ForetView, w = this.w, me = this.m.me, k = this.k, mien = ev.filter((e) => e.t === k || (e.s !== undefined && e.t === undefined && Math.floor(e.s / 3) === k)), fait = (x: string) => mien.find((e) => e.k === x), juste = me !== null && n.agents[me]!.right > w.agents[me]!.right, moi = this.moi, mon = this.choisi(this.m.pick);
    await this.retenue(ev, V(0, 2.2, 2)); const va = fait("marche"), cueille = fait("cueille"), but = va ? w.exits.indexOf(va.o!) : -1, guides = mien.filter((e) => e.k === "guide").map((e) => e.s!);
    // d'abord moi : ma luciole part si j'ai répondu juste, sinon elle s'éteint dans ma main
    if (moi && this.m.pick) { if (juste && mon !== null) { if (mon < w.exits.length) await this.envole(moi, mon, true, mon === but); else await this.ramasse(moi, cueille?.n ?? 0, !!cueille); } else if (!fait("tourne")) await this.eteint(moi, true); }
    if (fait("tourne")) await this.perdus();
    else if (va && but >= 0) {
      if (this.libre) { const v = this.vueChoix(); void this.va(v, 600); } await Promise.all(guides.filter((i) => i !== me).map(async (i, q) => { await this.an.attend(80 + q * 240); await this.envole(this.gens.get(i)!, but, false, true); })); await this.traverse(but, next); const att = fait("attaque"); if (att || fait("evite")) await this.ronce(!!att, att?.n ?? 0, n.teams[k]!.food);
      if (fait("tour")) { this.fini = "gagne"; this.o.sound("gong"); this.onde(V(0, 0.05, 1.4), OR, 8, 1); this.lumiere(V(0, 2, 0), 9, OR); for (const s of this.trio) this.gens.get(s.i)!.place(V(this.rang(s.i) * 0.86, 0.02, s.me ? 1.9 : 1.45), 0); // les trois lucioles quittent les mains et montent éclairer la tour
        const l = this.trio.map((s) => this.gens.get(s.i)!), d = new Map<number, Vector3>(); for (const c of l) { c.passe("couve"); } void this.va(this.vueFin(0), 1100); this.conduit(); await this.an.attend(900, true); for (const c of l) { d.set(c.i, this.main_(c, V())); this.vol.add(c.i); } await this.final_(this.vueFin(0), V(0, 0, 1.5), () => "offre", (q) => l.forEach((c, i) => { const x = this.lucioles.get(c.i)!, a = q * 9 + i * 2.1, e = doux(MathUtils.clamp(q * 1.15, 0, 1)), v = d.get(c.i)!.clone().lerp(V(0, 4.6, -2.5), e).add(V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.75 * Math.sin(e * 3.1))); x.regle(v, this.cam, this.t, 1 + e); c.vise.copy(v); this.jette({ p: v, v: V(0, -0.2, 0), vie: 0.7, taille: 0.05, c: x.c, sorte: 0 }); }), 3200, 1); for (const c of l) c.passe(c === this.moi ? "fier" : "rit"); }
    } else if (cueille && cueille.s !== me) { const c = this.gens.get(cueille.s!); if (c) await this.ramasse(c, cueille.n ?? 0, true, false); }
    if (fait("affame") || ev.some((e) => e.k === "nuit") && !n.teams[k]!.arrived) { this.conduit(); this.o.sound("corne"); void this.va(this.deFace(this.gens.get(me ?? 0) ?? [...this.gens.values()][0]!, 0.3, 4, 1.5, 1.2, 0.35), 900); await this.an.joue(900, (q) => { this.lieu.teinte.setScalar(1 - q * 0.55); this.ciel!.u.nuit!.value = 0.12 + q * 0.7; }, doux); await this.defaite(); }
  }
  private vueChoix(): Camera { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; }
  /** La luciole quitte la main, file en arc, et plonge dans le boyau qui s'allume. */
  private async envole(c: Candidat, i: number, moi: boolean, suivi: boolean) {
    const l = this.lucioles.get(c.i)!, p = this.centre(i), s = this.flanc(c, c.g.position); c.vise.copy(p); c.face(p); c.passe("couve"); if (moi) { this.conduit(); const d = p.clone().sub(c.g.position).setY(0).normalize(); void this.va({ p: V(c.g.position.x + d.x * 1.8 + s * 0.95, 1.5, c.g.position.z + d.z * 1.8), c: V(c.g.position.x, 1.28, c.g.position.z), f: this.champ(0.66, 0.8, 2.1) }, 360); await this.an.attend(520, true); } c.passe("arme"); await this.an.attend(moi ? 240 : 160, moi); c.passe("jette"); this.o.sound("souffle"); await this.an.attend(90);
    this.vol.add(c.i); const de = this.main_(c, V()), f = lance(de, p.clone().add(V(0, 0, -0.5)), moi ? 1.5 : 1.1); if (moi) { this.an.ralentit(0.45, 360); void this.va({ p: V(p.x * 0.55 + s * 0.9, 1.75, p.z + 3.9), c: p.clone(), f: this.champ(1.15, 1.25, 4) }, 760, doux); }
    await this.an.joue(moi ? 820 : 560, (u) => { l.regle(f(u, V()), this.cam, this.t, 1); if (this.rnd() < 0.6) this.jette({ p: l.p.clone(), v: V(this.rnd(-0.3, 0.3), this.rnd(-0.2, 0.2), this.rnd(-0.1, 0.4)), vie: 0.6, taille: 0.05, c: l.c, sorte: 0, frein: 1 }); }, entre);
    l.g.visible = false; const q = this.fonds[i]!; q.a = Math.max(q.a, suivi ? 1 : 0.6); this.o.sound("clochette"); this.eclats(p, moi ? 20 : 8, 2.6, l.c); this.lumiere(p, moi ? 8 : 4, l.c); if (moi) { this.frappe(p, 0.3); this.dis("eclaire", p.clone().add(V(0, 1.1, 0))); await this.an.attend(480, true); if (!suivi) { q.a = 0.25; l.regle(p, this.cam, this.t, 1); this.vol.delete(c.i); } } c.passe("pret");
  }
  /** Raté : elle clignote et se pose. Rien ne part. */
  private async eteint(c: Candidat, moi: boolean) { const l = this.lucioles.get(c.i)!; c.passe("couve"); if (moi) { this.conduit(); void this.va(this.deFace(c, 0.45 * this.flanc(c, c.g.position), 2.1, 0.62, 0.78), 420); } await this.an.attend(moi ? 420 : 200, moi); this.vol.add(c.i); void this.an.joue(700, (u) => l.regle(this.main_(c, V()).add(V(0, u * 0.1, 0)), this.cam, this.t, (Math.sin(u * 30) > 0 ? 1 : 0.35) * (1 - u * 0.7)), droit).then(() => this.vol.delete(c.i)); await this.moue(c, moi); }
  private async ramasse(c: Candidat, n: number, compte: boolean, moi = true) {
    const b = this.buisson(), z = b.clone().add(V(-0.72, 0, 0.42)); c.passe("marche"); if (moi) { this.conduit(); void this.va({ p: V(b.x - 1.0, 1.45, b.z + 2.7), c: V(b.x - 0.35, 0.75, b.z), f: this.champ(0.95, 1, 2.9) }, 500); } await c.va(z, 2.6); c.face(b); c.passe("terre"); this.o.sound("pas"); await this.an.attend(320); const m = compte ? Math.max(1, n) : 1; for (let i = 0; i < 3 + m; i++) this.eclats(b.clone().add(V(0, 0.5, 0.2)), 2, 1.5, FRUIT);
    c.passe("leve"); c.mine("joie"); this.o.sound("juste"); if (moi) { c.face(V(z.x - 0.5, 0, 5)); void this.va(this.deFace(c, 0.2, 2.1, 0.62, 0.8), 480); } if (compte) { const P = this.panier.position, w0 = this.w.teams[this.k]!.food; for (let i = 0; i < m; i++) { const d = b.clone().add(V(0, 0.6, 0.2)), f = lance(d, P.clone().add(V(0, 0.35, 0)), 1.1); void this.an.joue(620, (u) => { f(u, A); this.jette({ p: A.clone(), v: V(), vie: 0.1, taille: 0.17, c: FRUIT, sorte: 0 }); }, droit).then(() => { this.vivres(w0 - 0 + i + 1); this.o.sound("bois"); }); await this.an.attend(160); } this.dis("cueille", c.g.position.clone().add(V(0, 2.0, 0)), n); } await this.an.attend(moi ? 900 : 500, moi); c.passe("pret"); await c.va(this.place(c.i), 3.2); c.g.rotation.y = Math.PI; c.passe("pret");
  }
  /** Personne n'a trouvé : on tourne en rond, et un vivre y passe. */
  private async perdus() { this.conduit(); const m = this.moi; void this.va({ p: V(0.6, 2.0, -1.9), c: V(0, 1.0, 1.9), f: this.champ(this.large ? 2.2 : 1.5, 1.3, 4, 24, 64) }, 600); this.o.sound("rate"); for (const c of this.gens.values()) { c.passe("vacille"); c.mine("surprise"); } if (m) this.dis("rate", m.g.position.clone().add(V(0, 1.95, 0))); await this.an.attend(700, true); for (const c of this.gens.values()) c.face(V(Math.sin(c.i * 2.1) * 4, 0, 2 + Math.cos(c.i * 2.1) * 4)); await this.an.attend(450, true); for (const c of this.gens.values()) c.passe("rate"); this.mange(1, (this.m.world as ForetView).teams[this.k]!.food); await this.an.attend(750, true); }
  private mange(n: number, avant: number) { if (!n) return; this.vivres(Math.max(0, avant - n)); this.eclats(this.panier.position.clone().add(V(0, 0.45, 0)), 5 * n, 1.8, FRUIT); this.dis("vivres", this.panier.position.clone().add(V(0.2, 0.9, 0)), n); }
  /** L'équipe court dans le boyau ; un rideau de feuilles, et c'est la clairière d'après. */
  private async traverse(i: number, next: SceneModel) {
    const p = this.sortie(i), av = this.w.teams[this.k]!.food; this.conduit(); for (const c of this.gens.values()) { c.face(p); c.passe("elan"); } void this.va({ p: V(p.x * 0.4 + 0.5, 1.5, 4.2), c: V(p.x, 0.95, p.z), f: this.champ(1.35, 1.3, 4.6) }, 480); await this.an.attend(260, true); this.o.sound("pas"); const l = [...this.gens.values()].sort((a, b) => Math.abs(this.rang(a.i)) - Math.abs(this.rang(b.i)));
    const courses = l.map(async (c, q) => { await this.an.attend(q * 130); c.passe("court"); await c.va(p.clone().add(V((q - 1) * 0.16, 0, 0.1)), 7.2); c.montre(false); }); await Promise.all([...courses, this.va({ p: V(p.x * 0.85, 1.25, p.z + 2.4), c: V(p.x, 1.0, p.z - 1), f: this.champ(0.9, 1, 2.6) }, 900, entre)]);
    // le boyau file autour de nous
    this.o.sound("souffle"); for (let q = 0; q < 46 * this.r.r.eclats; q++) { const a = this.rnd(0, 6.28), R = this.rnd(0.3, 1.1); this.jette({ p: V(p.x + Math.cos(a) * R, 1 + Math.sin(a) * R, p.z + this.rnd(-0.4, 1.2)), v: V(Math.cos(a) * 0.6, Math.sin(a) * 0.6, this.rnd(2.5, 6)), vie: this.rnd(0.5, 0.9), taille: this.rnd(0.1, 0.26), c: q % 3 ? FEUILLE : VERT, sorte: 3, poids: 0, frein: 0.2 }); } this.frappe(V(p.x, 1, p.z), 1); void this.an.attend(270, true).then(() => this.voile(0.015, 0.06, 0.045, 1)); await this.va({ p: V(p.x, 1.05, p.z + 0.5), c: V(p.x, 1, p.z - 2) }, 340, entre); this.voile(0.015, 0.06, 0.045, 1);
    this.m = { ...next, pick: null, picks: [] }; this.pose(); this.mange(Math.min(1, av), av); for (const c of this.gens.values()) { c.montre(true); const d = this.place(c.i); c.place(V(d.x * 0.8, 0.02, d.z + 3.0), Math.PI); c.passe("court"); } for (const q of this.lucioles.values()) q.g.visible = false; if (this.libre) { this.cur.p.set(0.9, 1.35, -1.7); this.cur.c.set(0, 1.05, 2.6); this.cur.f = this.champ(this.large ? 1.9 : 1.35, 1.2, 4, 24, 64); this.coupe(); } this.voile(0.015, 0.06, 0.045, 0.85); void this.va({ p: V(0.5, 1.5, -1.9) }, 1100); await Promise.all([...this.gens.values()].map((c) => c.va(this.place(c.i), 5.4))); for (const c of this.gens.values()) { c.passe("recoit"); this.fumee(c.g.position, 2, TERRE, 0.5); } await this.an.attend(260, true); for (const c of this.gens.values()) { c.passe("pret"); c.mine("decide"); }
  }
  /** La ronce jaillit. Deux justes sur trois la font reculer ; sinon elle renverse le panier. */
  private async ronce(touche: boolean, n: number, reste: number) {
    const P = [V(-1.5, -0.1, 0.45), V(1.55, -0.1, 0.55), V(0.35, -0.1, 0.1), V(-0.55, -0.1, 0.2), V(0.95, -0.1, 0.3)], R = touche ? 5 : 3; this.o.sound("corne"); this.conduit(); void this.va({ p: V(1.5, 1.7, -3.1), c: V(0, 0.95, 1.1), f: this.champ(this.large ? 2.2 : 1.55, 1.3, 4.4, 24, 64) }, 500); for (let i = 0; i < R; i++) { const r = this.ronces[i]!, p = P[i]!; r.visible = true; r.position.copy(p); r.rotation.y = i * 0.5 - 0.5; r.scale.set(0.3, 0.01, 0.3); void this.an.attend(i * 70).then(() => this.an.joue(260, (u) => { r.scale.set(0.3 + u * 0.3, Math.max(0.01, u * 0.62), 0.3 + u * 0.3); }, doux)); this.fumee(p, 3, TERRE, 0.7); this.eclats(p.clone().add(V(0, 0.2, 0)), 5, 2.4, CRAIE); }
    for (const c of this.gens.values()) { c.face(V(0, 0, -3)); c.passe("pare"); c.mine("surprise"); } await this.an.attend(520, true); this.secoue(touche ? 0.55 : 0.3);
    if (touche) { this.o.sound("coup"); for (const c of this.gens.values()) c.passe("vacille"); this.lumiere(V(0, 1.2, 0.6), 7, GRENADE); this.voile(0.6, 0.08, 0.05, 0.25); this.panier.rotation.z = 0.5; this.mange(n, reste + n); await this.an.attend(950, true); this.panier.rotation.z = 0; }
    else { this.o.sound("parade"); this.an.ralentit(0.35, 320); this.lumiere(V(0, 1.3, 0.6), 10, OR); this.onde(V(0, 0.06, 1.5), OR, 9, 0.8); this.eclats(V(0, 1.2, 0.4), 26, 4, SOLEIL); for (const c of this.gens.values()) { c.passe("pare"); c.mine("decide"); } this.dis("evite", V(0, 2.3, 1.6)); await this.an.attend(780, true); }
    await this.an.joue(360, (u) => { for (const r of this.ronces) r.scale.set(0.6, Math.max(0.01, 0.62 * (1 - u)), 0.6); }, entre); for (const r of this.ronces) r.visible = false; for (const c of this.gens.values()) c.passe("pret"); if (!touche) for (const c of this.gens.values()) c.mine("joie"); await this.an.attend(350, true); void Q; void Q2; void Y; void TURQUOISE; void courbe; void MathUtils; void Vector3;
  }
  protected override async arrive() { const v = this.vueChoix(); this.o.sound("voile"); await this.plan({ p: V(-2.6, 5.4, -1.5), c: V(1.5, 1.6, -7), f: this.champ(2.4, 2.4, 7) }, { p: V(-1.5, 1.7, 0.2), c: V(0.6, 1.0, -4.5) }, 1700); for (const s of this.trio) this.gens.get(s.i)?.mine("decide"); await this.plan({ p: V(-1.8, 1.2, -0.3), c: V(-0.6, 1.12, 1.9), f: this.champ(0.8, 0.85, 2.5) }, { p: V(1.7, 1.35, -0.4), c: V(0.5, 1.15, 1.9) }, 1250); for (const s of this.trio) this.gens.get(s.i)?.mine(null); await this.va({ p: v.p, c: v.c, f: v.f }, 900); }
  protected override libere() { this.elan.detruit(); this.halo.detruit(); for (const l of this.lucioles.values()) l.detruit(); }
}
