import type { royaume } from "@p2/pedagogy/client";
import { Euler, Group, MathUtils, Mesh, PointLight, Quaternion, Vector3 } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { Ressort, doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Place, Visee } from "../trois-d/types";
import { CourScene, T } from "./base";
import { Cartes, type CarteVue } from "./cartes";
import { BERGES, REFLETS_DEHORS, REMPARTS } from "./remparts";
import type { DitRoyaume } from "./types";

type Vue = royaume.CacheeView; type Loi = royaume.Loi; type Mine = "calme" | "oui" | "non" | "oh" | "pense";
const MAIN = 5, ARCHE_X = 0.8, RX = 1.42, SEUIL = V(0, 1.15, 0.42), FACE = V(0, 3.28, 0.12), PENCHE = new Quaternion().setFromEuler(new Euler(-0.34, 0, 0));
/** Six places par râtelier, de haut en bas ; les plus récentes sont gardées. */
const casier = (ok: boolean, k: number) => V((ok ? -RX : RX) + ((k % 2) - 0.5) * 0.45, 1.745 + (2 - Math.floor(k / 2)) * 0.585, 0.19);
const lit = (t: number): royaume.Carte => ({ c: Math.floor(t / 100), f: Math.floor(t / 10) % 10, n: t % 10 });
const memeCarte = (a: royaume.Carte | null, b: royaume.Carte | null) => !!a && !!b && a.c === b.c && a.f === b.f && a.n === b.n;
/** Places sur la berge, du pont vers le bord : mon camp à gauche, l'autre à droite. */
const RANG: [number, number][] = [[1.18, 2.02], [1.84, 1.82], [2.42, 2.12], [3.0, 1.85]];

/**
 * La Règle cachée, en volume. La porte du château a un visage : elle regarde la carte qu'on lui lance, réfléchit, puis
 * l'avale dans la lumière ou la recrache. Chaque carte va se ranger sur son râtelier. Ratée, la carte revient dans la main.
 */
export class CacheeScene extends CourScene {
  private cartes: Cartes; private main: CarteVue[] = []; private rangees: CarteVue[] = []; private gonds: [Group, Group]; private ouvre = 0; private ouvreV = 0; private herse: Mesh; private leve = 0; private leveV = 0; private nappe: Mesh; private dedans = new PointLight(0xffd070, 0, 6, 1.6);
  private face = new Group(); private yeux = new Group(); private pupilles: Mesh; private paupieres: Mesh; private sourcils: [Mesh, Mesh]; private bouches: Record<string, Mesh> = {}; private anneau: Mesh; private va1 = new Ressort(0, 60, 2.2); private mine: Mine = "calme"; private ferme = 0; private voit = V(0, 0, 5); private regard: Vector3 | null = null;
  private tuiles: Record<string, Mesh> = {}; private sceau: Mesh; private prise: number | null = null; private joue_ = false; private libreLoi = false; private gagne = false; private perdu = false; private loiV = 0; private vus: number[] = [];
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_DEHORS, 0x9fd4f2, 0.55); this.installe(packs.lieu, REMPARTS); this.assemble(packs.fete, BERGES); r.grade = { ...r.grade, exposition: 0.66, ombres: [0, 0.01, 0.04], lumieres: [1.02, 1, 0.96], vignette: 0.2, halo: 0.24 }; this.c.lisere.value.setRGB(0.8, 0.92, 1).multiplyScalar(0.3); this.c.r0c.value.setRGB(0.3, 0.45, 0.6); this.c.r1c.value.setRGB(0.5, 0.42, 0.26);
    const G = packs.jeu.geo, fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => this.piece(G[k]!, this.mat, { reflet: false, ...q });
    this.cartes = new Cartes(G, this.mat, this.s, 40, fin); this.gonds = [-1, 1].map((s) => { const g = new Group(); g.position.set(s * ARCHE_X, 0, -0.16); g.add(P(s < 0 ? "battant-g" : "battant-d")); this.s.add(g); return g; }) as [Group, Group]; this.herse = P("herse", { ombre: false }); this.herse.position.z = -0.42; this.nappe = P("nappe", { ombre: false, mobile: false }); this.nappe.visible = false; this.dedans.position.set(0, 1.3, -0.5); this.dedans.layers.enableAll(); this.s.add(this.herse, this.nappe, this.dedans);
    const par = P("parapet", { mobile: false }); par.position.set(0, 0, 3.72); this.s.add(par);
    const f = this.face; f.position.copy(FACE); f.add(P("face", { ombre: fin })); this.pupilles = P("pupilles", { ombre: false }); this.yeux.add(P("blancs", { ombre: false }), this.pupilles); this.paupieres = P("paupieres", { ombre: false }); this.paupieres.position.y = 0.085; f.add(this.yeux, this.paupieres); this.sourcils = [P("sourcil-g", { ombre: false }), P("sourcil-d", { ombre: false })]; this.sourcils.forEach((x, k) => { x.position.set((k ? 1 : -1) * 0.14, 0.235, 0.19); f.add(x); }); for (const k of ["calme", "oui", "non", "oh"]) { const b = P(`bouche-${k}`, { ombre: false }); b.position.set(0, -0.165, 0.245); b.visible = k === "calme"; this.bouches[k] = b; f.add(b); } this.anneau = P("anneau", { ombre: fin }); this.anneau.position.set(0, -0.3, 0.2); f.add(this.anneau); this.s.add(f);
    for (const k of Object.keys(G)) if (k.startsWith("trait-")) { const x = P(k); x.visible = false; this.tuiles[k] = x; this.s.add(x); } this.sceau = P("sceau"); this.sceau.visible = false; this.s.add(this.sceau); this.pose(); this.coupe();
  }
  private get w() { return this.m.world as Vue; }
  private get choix() { return (this.m.pick ?? {}) as { carte?: number; dire?: Loi }; }
  private get tenue() { return this.prise ?? (typeof this.choix.carte === "number" && this.choix.carte < this.w.main.length ? this.choix.carte : null); }
  /** Place d'une carte dans la main, en éventail sur le parapet. */
  private lieuMain(k: number) { const u = k - (MAIN - 1) / 2; return { p: V(u * 0.435, 0.56 - Math.abs(u) * 0.016, 3.72 + Math.abs(u) * 0.01), r: -u * 0.035 }; }

  protected pose() {
    const w = this.w, me = this.m.me; for (const c of this.main) this.cartes.ote(c); this.main = w.main.map((x, k) => { const c = this.cartes.pose(x), l = this.lieuMain(k); c.o.position.copy(l.p); c.o.quaternion.copy(PENCHE); c.o.rotateZ(l.r); return c; });
    for (const c of this.rangees) this.cartes.ote(c); this.rangees = []; for (const ok of [true, false]) w.vus.filter((v) => v.ok === ok).slice(-6).forEach((v, k) => { const c = this.cartes.pose(v); c.o.position.copy(casier(ok, k)); c.o.rotation.set(-0.06, 0, ((k * 37) % 5) * 0.012 - 0.024); c.o.scale.setScalar(0.96); c.o.userData = { ok, k }; this.rangees.push(c); });
    const nous = me === null ? 0 : this.m.seats[me]!.team, par = this.large ? 3 : 2, max = Math.min(this.r.r.agents, this.large ? 6 : 4), l: [number, number][] = []; if (me !== null) l.push([me, -1]); for (const s of this.m.seats.filter((x) => x.team === nous && x.i !== me).slice(0, par - 1)) l.push([s.i, -1]); for (const s of this.m.seats.filter((x) => x.team !== nous).slice(0, par)) l.push([s.i, 1]); this.vus = l.slice(0, max + 1).map((x) => x[0]); const n: Record<number, number> = {};
    for (const [i, c] of l) { if (!this.vus.includes(i)) continue; const k = (n[c] = (n[c] ?? -1) + 1), [x, z] = RANG[k]!, a = this.enfant(i), cap = -c * (0.52 - k * 0.06); if (!a.enRoute && !(this.gagne || this.perdu)) a.place(V(c * x, 0, z), cap); a.passe(i === me ? "droit" : k % 2 ? "mains" : "droit"); a.humeur = "calme"; } for (const [i, a] of this.gens) a.g.visible = this.vus.includes(i);
    if (w.loi && this.m.can === false && (this.gagne || this.perdu)) this.leveV = 1;
  }
  /** Les tuiles d'une loi, côte à côte devant la porte. */
  private loi(l: Loi | null | undefined) { const k = l ? [l.c === null ? null : `trait-c${l.c}`, l.f === null ? null : `trait-f${l.f}`, l.n === null ? null : `trait-n${l.n}`].filter((x): x is string => !!x) : []; return k.map((x) => this.tuiles[x]!); }
  private visage(m: Mine) { this.mine = m; const b = m === "pense" ? "calme" : m; for (const [k, x] of Object.entries(this.bouches)) x.visible = k === b; }

  // ───── ce que la page demande ─────
  /** La porte est un point pour chaque carte : celui de la carte qu'on tient est le seul ouvert. */
  protected override choisi(pick: unknown) { const c = (pick as { carte?: number } | null)?.carte; return typeof c === "number" ? MAIN + c : null; }
  override vise(v: Visee | null) { if (!v) { this.prise = null; return super.vise(null); } if (this.prise === null) { let b = Math.max(70, this.W * 0.2); this.main.forEach((_, k) => { const s = this.ecran(this.lieuMain(k).p), d = Math.hypot(s.x - v.x0, s.y - v.y0); if (d < b) { b = d; this.prise = k; } }); this.prise ??= typeof this.choix.carte === "number" ? this.choix.carte : null; if (this.prise !== null) this.o.sound("carte"); } return super.vise(v); }
  /** Dans l'ordre de la page : cinq cartes, la porte vue par chacune, puis les noms de la berge. */
  places(): Place[] {
    const t = this.tenue, l = Array.from({ length: MAIN }, (_, k) => (k < this.main.length ? this.placeDe(this.main[k]!.o.position, 0.24, true, true) : { x: 0, y: 0, r: 1, vu: false, source: true })); for (let k = 0; k < MAIN; k++) l.push(this.placeDe(V(0, 1.35, 0), 0.62, k === t));
    for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible ? this.placeDe(a.g.position.clone().add(V(0, -0.02, 0.1)), 0.1, true, true) : { x: 0, y: 0, r: 1, vu: false, source: true }); } return l;
  }

  // ───── caméra : face à la porte, un peu au-dessus de la foule ─────
  protected vueDe(): Camera {
    const L = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.5; return this.gagne ? (L ? { p: V(q - 0.2, 1.75, 6.9), c: V(-0.35, 1.72, 1), f: this.champ(2.6, 1.8, 5.2) } : { p: V(q * 0.6, 1.35, 6.4), c: V(0, 1.72, 0.5), f: this.champ(1.38, 2.05, 5.6) }) : { p: V(q, 2.7, 8.4), c: V(0, L ? 1.9 : 2.1, 0), f: this.champ(1.95, 2.5, 8.4) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(0.2, 2.5, 7.4), c: V(0.1, 2.05, 0), f: this.champ(2, 2.3, 7.4) } : { p: V(0.1, 2.3, 6.9), c: V(0, 2.86, 0), f: 66 };
    return L ? { p: V(-0.3, 2.85 - k * 0.1, 9.1 - k * 0.4), c: V(-0.3, 1.86, 0), f: this.champ(3, 3.25, 9.1, 24, 56) } : { p: V(0, 2.9 - k * 0.1, 8.9 - k * 0.4), c: V(0, 1.34, 0), f: this.champ(2.08, 3, 8.9, 30, 64) };
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), L = this.lieu, v = this.viseur; L.lampe.intensity = L.plan.force * this.gain; this.ouvre += (this.ouvreV - this.ouvre) * e(this.ouvreV > this.ouvre ? 11 : 8); this.gonds.forEach((g, k) => { g.rotation.y = (k ? -1 : 1) * this.ouvre * 1.55; }); this.leve += (this.leveV - this.leve) * e(3.4); this.herse.position.y = this.leve * 2.35; this.dedans.intensity = this.ouvre * 5; this.nappe.visible = this.ouvre > 0.25;
    // le visage : il suit la carte tenue, plisse les yeux quand il réfléchit
    const p = this.tenue, cible = this.regard ?? (p !== null && this.main[p] ? this.main[p]!.o.position : V(Math.sin(t * 0.37) * 2.2, 0.8, 5)); this.voit.lerp(cible, e(7)); const dx = MathUtils.clamp((this.voit.x - FACE.x) * 0.05, -0.04, 0.04), dy = MathUtils.clamp((this.voit.y - FACE.y) * 0.022, -0.05, 0.03); this.pupilles.position.set(dx, dy, 0); const cl = (t * 0.27) % 1 < 0.035 ? 1 : 0, f = this.mine === "pense" ? 0.5 : this.mine === "non" ? 0.42 : this.mine === "oui" ? 0.16 : this.mine === "oh" ? 0 : 0.2; this.ferme += (Math.max(cl, f) - this.ferme) * e(cl ? 34 : 12); this.paupieres.rotation.x = -0.55 + this.ferme * 1.75; this.paupieres.position.y = 0.088;
    const s = this.mine === "non" ? -0.42 : this.mine === "pense" ? 0.18 : 0.06, h = this.mine === "oh" ? 0.07 : this.mine === "non" ? -0.035 : this.mine === "oui" ? 0.04 : 0; this.sourcils.forEach((x, k) => { const c = k ? 1 : -1, leve = this.mine === "pense" && k ? 0.06 : 0; x.rotation.z += (c * s * -1 - x.rotation.z) * e(12); x.position.y += (0.235 + h + leve - x.position.y) * e(12); }); this.face.rotation.z = b * (this.mine === "pense" ? Math.sin(t * 2.2) * 0.07 : Math.sin(t * 0.8) * 0.014); this.face.rotation.y += (MathUtils.clamp(this.voit.x * 0.08, -0.2, 0.2) - this.face.rotation.y) * e(5); this.anneau.rotation.x = this.va1.avance(dt); this.anneau.rotation.z = b * Math.sin(t * 1.3) * 0.05;
    // la carte qu'on tient monte, suit le doigt, et se tend vers la porte
    if (!this.joue_) this.main.forEach((c, k) => { const l = this.lieuMain(k), ici = k === p && !this.choix.dire; let q = l.p, r = l.r, z = e(13), ech = this.choix.dire ? 0.86 : 1, pn = 0; if (ici) { q = l.p.clone().add(V(0, 0.14 + b * Math.sin(t * 2.6) * 0.012, 0.08)); ech = 1.13; if (v) { const u = this.aDistance(v.x0 + (v.x - v.x0) * 0.5, v.y0 + (v.y - v.y0) * 0.5, 5.1 + v.force * 0.5); q = l.p.clone().lerp(u, 0.75); z = e(24); pn = -v.force * 0.35; r = (v.x0 - v.x) * 0.0012; } else if (this.ph === "question" || this.ph === "attente") { q = V(0, 1.42 + b * Math.sin(t * 1.7) * 0.035, 1.25); ech = 1.5; r = b * Math.sin(t * 1.1) * 0.05; z = e(6); } } else if (this.ph === "question" && !this.choix.dire) q = l.p.clone().add(V(0, -0.5, 0.3)); c.o.position.lerp(q, z); const a = new Quaternion().setFromEuler(new Euler((ici && !v && this.ph !== "choix" ? -0.08 : -0.34) + pn, 0, r)); c.o.quaternion.slerp(a, z); c.o.scale.setScalar(c.o.scale.x + (ech - c.o.scale.x) * z); });
    if (!this.libreLoi) { const l = this.ph === "fin" ? this.w.loi : this.choix.dire, v2 = this.loi(l); for (const x of Object.values(this.tuiles)) if (!v2.includes(x)) { x.visible = false; x.scale.setScalar(0.4); } this.loiV += ((v2.length ? 1 : 0) - this.loiV) * e(8); const fin = this.ph === "fin"; v2.forEach((x, k) => { x.visible = true; const q = fin && this.gagne && this.moi ? V((k - (v2.length - 1) / 2) * 0.44, 0.8, 1.2) : fin ? V((k - (v2.length - 1) / 2) * 0.56, 2.28, 0.5) : V((k - (v2.length - 1) / 2) * 0.62, 1.42 + b * Math.sin(t * 1.8 + k) * 0.03, 1.1); x.position.lerp(q, e(9)); x.scale.setScalar(x.scale.x + ((fin ? (this.gagne ? 0.82 : 1) : 1.2) - x.scale.x) * e(9)); x.rotation.set(-0.06, b * Math.sin(t * 1.3 + k * 1.4) * 0.14, 0); }); }
    this.cartes.avance(); const but = this.regard ?? (v && p !== null ? this.main[p]!.o.position : FACE); for (const [i, a] of this.gens) a.vise.lerp(this.ph === "fin" ? V(a.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.4, 8) : i === this.m.me || this.regard ? but : V(Math.sin(t * 0.33 + i * 2) * 0.9, 1.4, 1 + Math.sin(t * 0.21 + i) * 2), e(6)); this.bougeGens(dt, t); this.bougeFete(dt, t);
  }

  // ───── récit ─────
  protected override async arrive() {
    const L = this.large; this.tous("droit", "calme"); this.visage("calme"); await this.plan({ p: V(0.35, 3.5, 3.2), c: V(0, 3.3, 0), f: L ? 34 : 46 }, { p: V(-0.15, 3.35, 3.9), c: V(0, 3.1, 0) }, 1000, droit); this.visage("oh"); this.va1.v += 5; this.o.sound("bois"); this.tous("salut", "calme"); await this.va(this.vueDe(), 1500, doux); this.visage("calme");
  }
  protected override apres() { this.joue_ = false; this.regard = null; this.libreLoi = false; this.ouvreV = this.gagne || this.perdu ? 1 : 0; if (this.mine !== "calme" && (this.ph as string) !== "fin") this.visage("calme"); }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const me = this.m.me, w1 = next.world as Vue, mien = ev.find((e) => e.s === me && (e.k === "porte" || e.k.startsWith("loi-"))), rate = ev.find((e) => e.k === "rate" && e.s === me);
    if (mien?.k === "porte") await this.maCarte(mien); else if (mien) await this.uneLoi(mien, w1, true); else if (rate) await this.monRate(); if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2, 1)); await this.an.attend(900, true); }
    for (const e of ev) if (e.k === "rate" && e.s !== me) { const a = this.gens.get(e.s!); if (a?.g.visible) { a.passe("oups"); a.humeur = "moue"; } }
    const eux = ev.filter((e) => e.k === "porte" && e.s !== me), autres = ev.filter((e) => e.k === "presente" && e.s !== me); if (eux.length) await this.leursCartes(eux); if (autres.length) await this.enFace(autres);
    // à beaucoup, les lois fausses des autres ne se montrent pas toutes : la dernière suffit, le carnet garde la liste ; et la bonne ne se scelle qu'une fois
    const leurs = [...ev.filter((e) => e.k === "loi-fausse" && e !== mien).slice(-1), ...(mien?.k === "loi-dite" ? [] : ev.filter((e) => e.k === "loi-dite").slice(0, 1))]; for (const e of ev) if (leurs.includes(e)) await this.uneLoi(e, w1, false); if (ev.some((e) => e.k === "loi-revelee")) await this.revele(ev, w1);
  }
  private depart(i: number | undefined) { const a = i === undefined ? undefined : this.gens.get(i); return a?.g.visible ? a.g.position.clone().add(V(0, 1.1, 0.3)) : V(this.m.seats[i ?? 0]?.team === this.m.seats[this.m.me ?? 0]?.team ? -2.6 : 2.6, 1.2, 2.4); }
  /** Un objet file d'un point à l'autre en tournant. */
  private file_(o: { position: Vector3; quaternion: Quaternion; rotateY(a: number): unknown; rotateX(a: number): unknown }, a: Vector3, z: Vector3, haut: number, ms: number, tours: number, e = droit, axe: "x" | "y" = "y") { const f = lance(a, z, haut), q = o.quaternion.clone(), but = new Quaternion(); return this.an.joue(ms, (k) => { f(k, o.position); o.quaternion.slerpQuaternions(q, but, k); if (axe === "y") o.rotateY(k * tours * Math.PI * 2); else o.rotateX(k * tours * Math.PI * 2); }, e); }
  /** Où ira la prochaine carte d'un côté ; quand il est plein, la rangée du bas avance. */
  private place(ok: boolean) { const l = this.rangees.filter((c) => c.o.userData.ok === ok); if (l.length < 6) return casier(ok, l.length); const v = l[0]!; this.rangees.splice(this.rangees.indexOf(v), 1); void this.an.joue(260, (k) => v.o.scale.setScalar(0.96 * (1 - k)), entre).then(() => this.cartes.ote(v)); l.slice(1).forEach((c, k) => { const a = c.o.position.clone(), z = casier(ok, k); c.o.userData.k = k; void this.an.joue(420, (q) => c.o.position.lerpVectors(a, z, q), doux); }); return casier(ok, 5); }
  /** La carte part de la main, la porte réfléchit, puis l'avale ou la recrache. */
  private async maCarte(e: Fait) {
    const x = lit(e.t!), ok = !!e.n, k = this.tenue !== null && memeCarte(this.main[this.tenue]?.x ?? null, x) ? this.tenue : Math.max(0, this.main.findIndex((c) => memeCarte(c.x, x))), L = this.large, c = this.main[k] ?? this.cartes.pose(x), a = this.moi, o = c.o; this.joue_ = true; this.regard = o.position; this.conduit(); a?.passe("ordonne"); if (a) a.humeur = "calme"; this.o.sound("saut");
    void this.va(L ? { p: V(0.7, 2.1, 6), c: V(0, 2, 0), f: 46 } : { p: V(0.35, 2.2, 6.7), c: V(0.02, 1.98, 0), f: this.champ(2.02, 2.4, 6.7, 30, 66) }, 560); const s0 = o.scale.x; void this.an.joue(520, (q) => o.scale.setScalar(MathUtils.lerp(s0, 1.25, q)), droit); await this.file_(o, o.position.clone(), SEUIL.clone().add(V(0, 0.25, 0.5)), 0.5, 520, 2, sort);
    this.visage("pense"); this.o.sound("bois"); this.va1.v += 3; await this.an.joue(620, (q) => { o.position.set(Math.sin(q * 9) * 0.02, SEUIL.y + 0.25 + Math.sin(q * Math.PI) * 0.1, SEUIL.z + 0.5); o.rotation.set(-0.05, Math.sin(q * Math.PI * 2) * 0.35, 0); }, droit); await this.verdict([c], [ok], true); if (a) { a.passe(ok ? a.fete : "droit"); a.humeur = ok ? "joie" : "oh"; } await this.an.attend(ok ? 620 : 560, true);
  }
  /** Ce que la porte décide d'un petit lot : elle avale, puis recrache. */
  private async verdict(l: CarteVue[], ok: boolean[], seul: boolean) {
    const oui = l.filter((_, k) => ok[k]), non = l.filter((_, k) => !ok[k]), range = (c: CarteVue, b: boolean) => { const z = this.place(b); c.o.userData = { ok: b }; this.rangees.push(c); this.main = this.main.filter((y) => y !== c); return z; };
    if (oui.length) { this.visage("oui"); this.ouvreV = 1; this.o.sound("porte"); this.va1.v += 6; if (seul) { this.dis("passe", V(0, 2.72, 0.6)); this.secoue(0.2); this.foule?.acclame(1.5); } await this.an.attend(seul ? 300 : 200); await Promise.all(oui.map(async (c, i) => { await this.an.attend(i * 90); await this.file_(c.o, c.o.position.clone(), V((i - (oui.length - 1) / 2) * 0.2, 1.1, -1.5), 0.1, 300, 1, entre); this.lumiere(V(0, 1.3, 0), seul ? 4 : 2, T.or); this.eclats(V(0, 1.3, 0.1), seul ? 22 : 7, 2.6, T.or); })); if (seul) { this.o.sound("juste"); this.onde(V(0, 0.1, 0.9), T.or, 3, 0.6); await this.an.attend(160); }
      await Promise.all(oui.map(async (c, i) => { await this.an.attend(i * 90); const z = range(c, true), s = c.o.scale.x; void this.an.joue(520, (q) => c.o.scale.setScalar(MathUtils.lerp(s, 0.96, q)), droit); await this.file_(c.o, V(0, 1.2, -0.9), z, 0.85, 520, 1, sort); this.o.sound("carte"); this.eclats(z, 6, 1.1, T.or); })); this.ouvreV = 0; if (seul) this.o.sound("porte"); }
    if (non.length) { this.visage("non"); this.va1.v -= 5; this.o.sound("sceau"); if (seul) { this.dis("renvoie", V(0, 2.72, 0.6)); this.secoue(0.3); this.frappe(V(0, 1.4, 0), 0.25); } this.face.position.z = FACE.z + 0.16; void this.an.joue(260, (q) => { this.face.position.z = FACE.z + 0.16 * (1 - q); }, sort); this.fumee(SEUIL.clone().add(V(0, 0.2, 0)), seul ? 8 : 3, T.poudre, 0.5); await Promise.all(non.map(async (c, i) => { await this.an.attend(i * 90); const z = range(c, false), s = c.o.scale.x; void this.an.joue(620, (q) => c.o.scale.setScalar(MathUtils.lerp(s, 0.96, q)), droit); await this.file_(c.o, c.o.position.clone(), z, 0.9, 620, 3, sort); this.o.sound("bois"); })); }
  }
  /** Mon camp montre ses cartes ensemble. */
  private async leursCartes(l: Fait[]) {
    this.regard = null; this.conduit(); void this.va(this.vueRecit(), 520); for (const e of l) this.gens.get(e.s!)?.passe("ordonne"); const vu = l.slice(0, 8), c = vu.map((e) => { const q = this.cartes.pose(lit(e.t!)); q.o.position.copy(this.depart(e.s)); q.o.scale.setScalar(0.6); return q; }); this.o.sound("carte"); await Promise.all(c.map(async (q, i) => { await this.an.attend(i * 70); void this.an.joue(420, (u) => q.o.scale.setScalar(0.6 + 0.4 * u), droit); await this.file_(q.o, q.o.position.clone(), V((i - (c.length - 1) / 2) * 0.44, 1.45, 0.95), 0.5, 440, 1, sort); })); this.visage("pense"); await this.an.attend(340); await this.verdict(c, vu.map((e) => !!e.n), false); await this.an.attend(260, true); this.visage("calme");
  }
  private vueRecit(): Camera { return this.large ? { p: V(0, 2.5, 7.6), c: V(0, 2, 0), f: 44 } : { p: V(0, 2.5, 7.9), c: V(0, 1.95, 0), f: this.champ(1.95, 2.4, 7.9) }; }
  /** L'autre camp : on ne voit que le dos de ses cartes, et jamais la réponse. */
  private async enFace(l: Fait[]) {
    this.conduit(); void this.va(this.vueRecit(), 420); const c = l.slice(0, 6).map((e) => { this.gens.get(e.s!)?.passe("ordonne"); const q = this.cartes.pose(null); q.o.position.copy(this.depart(e.s)); q.o.scale.setScalar(0.55); return q; }); this.o.sound("carte"); await Promise.all(c.map(async (q, i) => { await this.an.attend(i * 80); await this.file_(q.o, q.o.position.clone(), V(0.25 + i * 0.1, 1.5, 0.5), 0.4, 420, 1, sort); await this.an.attend(200); const s = q.o.scale.x; await this.an.joue(260, (u) => { q.o.scale.setScalar(s * (1 - u) + 0.001); q.o.position.y = 1.5 + u * 0.3; }, entre); this.cartes.ote(q); })); await this.an.attend(160, true);
  }
  /** Raté : la carte hésite, retombe et se recouche dans la main. La porte ne dit rien. */
  private async monRate() {
    const k = this.tenue, c = k === null ? null : this.main[k], a = this.moi; this.joue_ = true; this.conduit(); a?.passe("oups"); if (a) a.humeur = "moue"; this.dis("rate", V(0, 2, 1)); this.o.sound("faux"); void this.va(this.large ? { p: V(-0.2, 2.5, 7.9), c: V(-0.1, 1.5, 0.6), f: 44 } : { p: V(0, 2.5, 7.9), c: V(0, 1.55, 0.6), f: 62 }, 700);
    if (c && k !== null) { const o = c.o, l = this.lieuMain(k), s = o.scale.x, d = o.position.clone(), q0 = o.quaternion.clone(), q1 = PENCHE.clone().multiply(new Quaternion().setFromEuler(new Euler(0, 0, l.r))), f = lance(d, l.p, 0.35); await this.an.joue(240, (q) => { o.rotation.z = Math.sin(q * 10) * 0.16; }, droit); await this.an.joue(760, (q) => { f(q, o.position); o.position.x += Math.sin(q * 9) * 0.16 * (1 - q); o.quaternion.slerpQuaternions(q0, q1, q); o.rotateZ(Math.sin(q * 9 + 1) * 0.3 * (1 - q)); o.scale.setScalar(MathUtils.lerp(s, 1, q)); }, droit); this.o.sound("carte"); } else await this.an.attend(600, true); const t = this.loi(this.choix.dire); if (t.length) { this.libreLoi = true; await this.an.joue(520, (q) => t.forEach((x, i) => { x.position.y = 1.42 - q * 0.9; x.rotation.z = Math.sin(q * 7 + i) * 0.3; x.scale.setScalar(1.2 * (1 - q) + 0.001); }), entre); } await this.an.attend(320, true);
  }
  /** Quelqu'un énonce la loi : ses tuiles se posent devant la porte, et le visage tranche. */
  private async uneLoi(e: Fait, w1: Vue, moi: boolean) {
    const juste = e.k === "loi-dite", l = juste ? w1.loi : (JSON.parse(e.x!) as Loi), t = this.loi(l), a = this.gens.get(e.s!); this.joue_ = true; this.libreLoi = true; this.conduit(); this.regard = V(0, 1.7, 0.6); if (a?.g.visible) { a.passe("ordonne"); a.humeur = "calme"; } if (!moi) this.dis("enonce", V(0, 2.72, 0.6), undefined, e.s);
    for (const x of Object.values(this.tuiles)) if (!t.includes(x)) x.visible = false; void this.va(this.large ? { p: V(0.5, 2, 5), c: V(0, 2.1, 0), f: 44 } : { p: V(0.25, 2.1, 6), c: V(0, 2.1, 0), f: 58 }, 600); this.o.sound("encre"); const de = moi ? null : this.depart(e.s); await Promise.all(t.map(async (x, k) => { if (de && !juste) { x.position.copy(de); x.scale.setScalar(0.4); } else if (!x.visible) { x.position.copy(de ?? V(0, 0.6, 2.6)); x.scale.setScalar(0.4); } x.visible = true; await this.an.attend(k * 130); const q0 = x.position.clone(), z = V((k - (t.length - 1) / 2) * 0.56, 1.62, 0.34), s = x.scale.x; await this.an.joue(380, (q) => { x.position.lerpVectors(q0, z, q); x.scale.setScalar(MathUtils.lerp(s, 1.15, q)); x.rotation.set(0, (1 - q) * 3, 0); }, sort); this.o.sound("pose"); this.eclats(z, 7, 1.5, T.or); this.secoue(0.1); }));
    this.visage("pense"); await this.an.attend(560); if (juste) { await this.scelle(t); if (a?.g.visible) { a.passe(a.fete); a.humeur = "joie"; } return; }
    this.visage("non"); this.va1.v -= 6; this.o.sound("sceau"); this.secoue(0.35); this.dis("ecartee", V(0, 2.3, 0.7)); if (a?.g.visible) { a.passe("oups"); a.humeur = "moue"; } this.fumee(V(0, 1.6, 0.5), 7, T.poudre, 0.6); await this.an.joue(700, (q) => t.forEach((x, k) => { const c = k - (t.length - 1) / 2; x.position.set(c * (0.56 + q * 0.9), 1.62 + 0.9 * q - 2.6 * q * q, 0.34 + q * 1.1); x.rotation.set(q * 3, c * q, c * q * 4); x.scale.setScalar(1.15 * (1 - q * 0.6)); }), droit); for (const x of t) x.visible = false; await this.an.attend(420, true); this.visage("calme");
  }
  /** C'est elle : la cire tombe, la herse se lève, la cour dorée s'ouvre. */
  private async scelle(t: Mesh[]) {
    const s = this.sceau, L = this.large; this.visage("oh"); s.visible = true; this.o.sound("saut"); await this.an.joue(420, (k) => { s.position.set(0, 1.5 + (1 - k) * 0.5, 0.52 + (1 - k) * 2.4); s.rotation.z = (1 - k) * 2; s.scale.setScalar(1.15 + (1 - k) * 1.6); }, entre); this.o.sound("sceau"); this.frappe(V(0, 1.5, 0.4), 0.5); this.secoue(0.6); this.an.ralentit(0.3, 240); this.eclats(V(0, 1.5, 0.6), 26, 3.2, T.or); this.onde(V(0, 1.5, 0.6), T.or, 4, 0.6); this.dis("trouvee", V(0, 2.95, 0.6)); this.foule?.acclame(4); await this.an.attend(520, true);
    this.visage("oui"); this.va1.v += 8; this.ouvreV = 1; this.leveV = 1; this.o.sound("porte"); void this.va(L ? { p: V(0, 1.9, 6.4), c: V(0, 2, 0), f: 46 } : { p: V(0, 2, 6.9), c: V(0, 2, 0), f: 60 }, 900); this.lumiere(V(0, 1.4, 0), 6, T.or); const y0 = t.map((x) => x.position.y); await this.an.joue(800, (k) => { t.forEach((x, i) => { x.position.y = MathUtils.lerp(y0[i]!, 2.28, k); x.position.z = MathUtils.lerp(0.34, 0.5, k); x.scale.setScalar(MathUtils.lerp(1.15, 1, k)); }); s.position.y = 1.5 + k * 1.5; s.scale.setScalar(1.15 * (1 - k) + 0.001); }, elan); s.visible = false; this.o.sound("couronne"); await this.an.attend(420, true);
  }
  private async revele(ev: Fait[], w: Vue) {
    const dite = ev.some((e) => e.k === "loi-dite"), mien = this.w.mine; this.gagne = dite && mien !== null && (w.gagne === mien || w.gagne === null); this.perdu = !this.gagne; this.joue_ = true; this.conduit(); this.regard = null; const t = this.loi(w.loi);
    if (!dite) { this.libreLoi = true; this.visage("oui"); this.leveV = 1; this.ouvreV = 1; this.o.sound("porte"); for (const x of Object.values(this.tuiles)) x.visible = t.includes(x); void this.va(this.vueRecit(), 800); await this.an.joue(900, (k) => t.forEach((x, i) => { x.position.set((i - (t.length - 1) / 2) * 0.56 * k, 1.1 + 1.18 * k, -0.8 + 1.3 * k); x.scale.setScalar(0.3 + 0.7 * k); x.rotation.set(0, (1 - k) * 4, 0); }), elan); await this.an.attend(900, true); }
    this.ouvreV = 1; for (const c of this.main) c.vue = false; if (this.gagne) { this.o.sound("victoire"); const a = this.moi; if (a && !this.o.reduced) { a.place(V(0, 0, -0.3), 0); a.passe("bravo"); void a.va(V(0, 0, 0.85), 2).then(() => { a.face(V(0, 0, 9)); a.passe("brandit"); }); } else a?.place(V(0, 0, 0.85), 0); await this.va(this.vueFin(), 800); await this.fete([V(-0.98, 0, 0.5), V(0.98, 0, 0.5), V(-1.66, 0, 1.1), V(1.66, 0, 1.1), V(2.3, 0, 1.3)], 1500, { couronne: false, moi: "brandit" }); } else { this.o.sound("defaite"); for (const [i, a] of this.gens) { const g = this.m.seats[i]!.team === w.gagne; a.passe(g ? a.fete : "salut"); a.humeur = g ? "joie" : "moue"; } await this.va(this.vueFin(), 900); await this.an.attend(700, true); } this.ph = "fin";
  }
  private vueFin(): Camera { const p = this.ph; this.ph = "fin"; const v = this.vueDe(); this.ph = p; return v; }
  protected override range() { super.range(); this.cartes.detruit(); }
}
