import type { royaume } from "@p2/pedagogy/client";
import { MathUtils, Mesh, Object3D, Vector3, type BufferGeometry } from "three";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { doux, droit, elan, entre, sort } from "../trois-d/anime";
import type { Pieces } from "../trois-d/lire";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Options3D, Phase, Place } from "../trois-d/types";
import { CourScene, PAPIERS, T } from "./base";
import { ETANG, INVITES, REFLETS_ETANG } from "./etang";
import type { DitRoyaume } from "./types";

type Vue = royaume.AlliancesView; type Choix = { aide?: number; soi?: true; allies?: number[] };
/** Cotes de l'étang (`atelier/royaume/etang.ts`) : les pierres, la traverse des mâts, la rive où je suis. */
const SOL = 0.11, PIERRES = [V(-0.78, SOL, -1.75), V(0.78, SOL, -1.75), V(0, SOL, -2.5), V(-1.62, SOL, -2.35), V(1.62, SOL, -2.35)], TRAVERSE = V(0, 4.95, -4.05), SOI = 5, OUTIL = 6, MATS = 7, NOMS = 13, MAX = 5;

/**
 * Le Jeu des alliances, en volume. Un bal masqué autour d'un étang : on pousse un lotus allumé vers quelqu'un, et la lanterne de
 * SA maison monte au mât. À la fin on noue un ruban à ceux qu'on croit des siens, et les masques tombent. Raté : la flamme
 * s'éteint entre nos mains ; aucun lotus ne part, aucune lanterne ne bouge.
 */
export class AlliancesScene extends CourScene {
  private G: Record<string, BufferGeometry>; private lanternes: { o: Mesh; fil: Mesh; y: number; x: number; lueur: number }[] = []; private masques = new Map<number, Mesh>(); private lotus: Mesh; private noeud: Mesh; private noeuds: Mesh[] = []; private potence: Mesh; private mienne: Mesh | null = null; private volants: Mesh[] = []; private geante = new Object3D(); private trapeze: Mesh; private grande_: Mesh | null = null; private pierre: Mesh; private tombes: Mesh[] = [];
  private recit = false; private gagne = false; private perdu = false; private regard: Vector3 | null = null; private envol = 0; private vol = 0;
  constructor(r: Rendu, packs: { lieu: Pieces; jeu: Pieces; cour: Pieces; fete: Pieces }, m: RegleModel, o: Options3D<RegleSound, DitRoyaume>) {
    super(r, packs.cour, m, o, REFLETS_ETANG, 0xbfd6d2, 0.55); this.installe(packs.lieu, ETANG); this.assemble(packs.fete, r.r.niveau === "haute" ? INVITES : r.r.niveau === "moyenne" ? INVITES.filter((_, i) => i % 3 === 0) : []); r.grade = { ...r.grade, exposition: 0.64, ombres: [0.005, 0.015, 0.04], lumieres: [1.03, 1, 0.95], vignette: 0.22, halo: 0.3 }; this.c.lisere.value.setRGB(1, 0.84, 0.66).multiplyScalar(0.36); this.c.r0c.value.setRGB(0.34, 0.5, 0.58); this.c.r1c.value.setRGB(0.6, 0.4, 0.26);
    this.G = packs.jeu.geo; const fin = r.r.niveau !== "legere", P = (k: string, q: Parameters<CourScene["piece"]>[2] = {}) => this.neuf(k, { ombre: fin, ...q }); this.lotus = P("lotus"); this.noeud = P("noeud"); this.noeud.scale.setScalar(1.3); this.potence = P("potence", { mobile: false }); this.pierre = P("pierre", { ombre: false }); this.trapeze = P("trapeze"); this.geante.add(this.trapeze); this.s.add(this.geante); this.geante.visible = false; this.pose(); this.coupe();
  }
  private neuf(k: string, q: Parameters<CourScene["piece"]>[2] = {}) { const x = this.piece(this.G[k]!, this.mat, { reflet: false, ...q }); this.s.add(x); return x; }
  private get w() { return this.m.world as Vue; }
  /** Ma pierre, ma lanterne et le lotus : au premier plan, sans cacher personne. */
  private get ici() { return this.large ? V(-2.3, SOL, 0.55) : V(-0.82, SOL, 1.75); }
  private get pot() { return this.large ? V(1.9, 0, 0.5) : V(0.66, 0, 1.6); }
  private get fleur() { return this.ici.add(V(this.large ? 0.75 : 0.6, 0.62, 0.35)); }
  private get choix() { return (this.m.pick ?? {}) as Choix; }
  /** Les autres joueurs, dans l'ordre de la table : les cinq premiers ont une pierre. */
  private get autres() { return this.m.seats.filter((s) => s.i !== this.m.me).map((s) => s.i).slice(0, MAX); }
  /** Hauteur d'une lanterne sous la traverse : elle monte toujours, de moins en moins vite. */
  private haut(total: number) { return 2.95 + 1.85 * (1 - Math.exp(-total / 13)); }
  private colonne(k: number, n: number) { return TRAVERSE.x + (k - (n - 1) / 2) * Math.min(1.55, 4.6 / Math.max(1, n - 1)); }

  protected pose() {
    this.pierre.position.copy(this.ici).setY(0); this.pierre.visible = this.ph !== "fin"; this.potence.position.copy(this.pot); const w = this.w, me = this.m.me, autres = this.autres, fin = this.ph === "fin", vus = [...(me === null ? [] : [me]), ...autres]; for (const [i, a] of this.gens) a.g.visible = vus.includes(i);
    if (!fin) { if (me !== null) { const a = this.enfant(me); a.g.visible = true; if (!a.enRoute) a.place(this.ici, 0.45); a.passe("mains"); a.humeur = "calme"; } autres.forEach((i, k) => { const neuf = !this.gens.has(i), a = this.enfant(i), p = PIERRES[k]!; if (neuf) a.ombres(false); a.g.visible = true; if (!a.enRoute) a.place(p, -p.x * 0.16); a.passe(["droit", "regarde", "mains", "droit", "mains"][k]!); a.humeur = "calme"; }); }
    // chacun son masque, tant que la partie dure ; l'élève sait qui il est, son visage reste nu
    autres.forEach((i, k) => { let x = this.masques.get(i); if (!x) { x = this.neuf(`masque-${k % 5}`, { ombre: false }); this.masques.set(i, x); this.gens.get(i)!.tete.add(x); x.position.set(0, 0, 0); } x.visible = !w.maison && !fin; });
    const n = w.total.length; if (this.lanternes.length !== n) { for (const l of this.lanternes) { this.s.remove(l.o); this.s.remove(l.fil); } this.lanternes = w.total.map((_, k) => { const o = this.neuf(`lampion-${k}`, { ombre: false }), fil = this.neuf("chaine", { mobile: false, ombre: false }), x = this.colonne(k, n); o.scale.setScalar(n > 4 ? 0.95 : 1.2); return { o, fil, y: this.haut(w.total[k]!), x, lueur: 0 }; }); } this.lanternes.forEach((l, k) => { l.y = this.haut(w.total[k]!); l.o.visible = l.fil.visible = true; });
    if (this.mienne) this.s.remove(this.mienne); this.mienne = null; if (w.mine !== null && !fin) { this.mienne = this.neuf(`lampion-${w.mine}`); this.mienne.scale.setScalar(0.62); } this.potence.visible = !fin && w.mine !== null; for (const x of this.volants) this.s.remove(x); this.volants = []; for (const x of this.noeuds) this.s.remove(x); this.noeuds = []; this.lotus.visible = !w.finale && !fin && me !== null; this.lotus.geometry = this.G.lotus!; this.lotus.position.copy(this.fleur); this.noeud.visible = w.finale && !fin && !w.maison && me !== null; this.noeud.position.copy(this.fleur); this.geante.visible = fin; if (fin) for (const x of this.tombes) x.visible = false;
  }

  // ───── ce que la page demande ─────
  protected override choisi(pick: unknown) { const c = (pick ?? {}) as Choix; if (c.soi) return SOI; const k = typeof c.aide === "number" ? this.autres.indexOf(c.aide) : c.allies?.length ? this.autres.indexOf(c.allies.at(-1)!) : -1; return k < 0 ? null : k; }
  /** Dans l'ordre de la page : cinq invités, ma lanterne, le lotus ou le ruban, six mâts, puis les noms. */
  places(): Place[] {
    const c = this.ph === "choix", w = this.w, vide = { x: 0, y: 0, r: 1, vu: false, source: true }, l: Place[] = PIERRES.map((p, k) => (this.autres[k] === undefined ? vide : this.placeDe(p.clone().add(V(0, 0.95, 0.1)), 0.36, c))); l.push(w.finale || w.mine === null ? vide : this.placeDe(this.pot.add(V(0.2, 0.75, 0)), 0.3, c), this.placeDe((w.finale ? this.noeud : this.lotus).position.clone().add(V(0, 0.08, 0)), 0.26, c && this.m.me !== null, true));
    for (let k = 0; k < 6; k++) { const q = this.lanternes[k]; l.push(q ? this.placeDe(V(q.x, q.y - 1.16 * q.o.scale.x, TRAVERSE.z), 0.1, true, true) : vide); } for (const s of this.m.seats) { const a = this.gens.get(s.i); l.push(a?.g.visible ? this.placeDe(a.g.position.clone().add(V(0, s.i === this.m.me ? 1.72 : 1.62, 0)), 0.1, true, true) : vide); } return l;
  }
  protected override change(p: Phase) { if (p === "fin" && !this.gagne && !this.perdu) { this.juge(this.w); this.pose(); this.podium(this.w, true); } }

  // ───── caméra : de la rive, des visages jusqu'aux lanternes ─────
  protected vueDe(): Camera {
    const L = this.large, k = this.viseur?.force ?? 0; if (this.ph === "fin") { const q = Math.sin(this.t * 0.24) * 0.5; return L ? { p: V(q, 1.7, 6.6), c: V(0, 2.1, -0.8), f: this.champ(2.9, 2.15, 6.6) } : { p: V(q * 0.7, 1.7, 6.9), c: V(0, 2.25, -0.6), f: this.champ(1.5, 2.9, 7.2) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return L ? { p: V(0.6, 2.3, 5.2), c: V(0, 1.9, -2), f: this.champ(2.1, 2.0, 7) } : { p: V(0.1, 2.5, 5.4), c: V(0, 2.0, -2), f: this.champ(1.75, 3.3, 7.4, 30, 68) };
    return L ? { p: V(-0.4, 2.35 - k * 0.1, 5.9 - k * 0.3), c: V(-0.4, 1.85, -2), f: this.champ(3.1, 2.15, 7.4, 24, 58) } : { p: V(0, 3.2 - k * 0.1, 6.5 - k * 0.3), c: V(0, 1.75, -1.6), f: this.champ(1.72, 3.1, 8, 30, 66) };
  }

  // ───── chaque image ─────
  private poitrine(i: number) { const a = this.gens.get(i)!; return a.g.position.clone().add(V(0, 0.86, 0)).add(V(Math.sin(a.g.rotation.y) * 0.24, 0, Math.cos(a.g.rotation.y) * 0.24)); }
  /** Où attend ce qu'on donne, au point `k`. */
  private lieu_(k: number) { if (k === SOI) return this.pot.add(V(0.26, 0.24, 0.2)); const p = PIERRES[k]!; return this.w.finale ? this.poitrine(this.autres[k]!) : V(p.x, 0.02, p.z + 0.62); }
  protected bouge(dt: number, t: number) {
    const b = this.o.reduced ? 0 : 1, e = (k: number) => 1 - Math.exp(-dt * k), w = this.w, v = this.viseur, at = this.accroche, me = this.m.me, jeu = (this.ph === "choix" || this.ph === "question" || this.ph === "attente") && !this.recit; this.lieu.lampe.intensity = this.lieu.plan.force * this.gain;
    this.lanternes.forEach((l, k) => { const o = l.o; if (o.userData.libre) return; const a = b * Math.sin(t * 0.9 + k * 1.9) * 0.05, y = l.y + b * Math.sin(t * 1.3 + k) * 0.012; l.lueur *= 1 - e(2.4); const h = TRAVERSE.y - y; l.fil.position.set(l.x, TRAVERSE.y, TRAVERSE.z); l.fil.rotation.z = a; l.fil.scale.set(1, Math.max(0.01, h), 1); o.position.set(l.x + Math.sin(a) * h, TRAVERSE.y - Math.cos(a) * h, TRAVERSE.z); o.rotation.set(0, b * Math.sin(t * 0.5 + k * 2.3) * 0.3, a); const s = (this.lanternes.length > 4 ? 0.95 : 1.2) * (1 + 0.1 * l.lueur); o.scale.setScalar(s); });
    if (this.mienne) { const x = at === SOI && jeu ? 0.74 : 0.62; this.mienne.scale.setScalar(this.mienne.scale.x + (x - this.mienne.scale.x) * e(8)); this.mienne.position.set(this.potence.position.x + 0.26, 1.07, this.potence.position.z); this.mienne.rotation.set(0, b * Math.sin(t * 0.7) * 0.4, b * Math.sin(t * 1.4) * 0.05); }
    if (jeu && me !== null) {
      if (w.finale) { // un ruban par allié choisi, et celui qu'on tient
        const l = (this.choix.allies ?? []).filter((i) => this.gens.get(i)?.g.visible); while (this.noeuds.length < l.length) { const x = this.neuf("noeud", { ombre: false }); x.position.copy(this.noeud.position); this.noeuds.push(x); } while (this.noeuds.length > l.length) this.s.remove(this.noeuds.pop()!); this.noeuds.forEach((x, k) => { const a = this.gens.get(l[k]!)!; x.position.lerp(this.poitrine(l[k]!), e(10)); x.rotation.y = a.g.rotation.y; x.scale.setScalar(1.25); }); const reste = l.length < w.allies; this.noeud.visible = !w.maison && (reste || !!v); let q = this.fleur.add(V(0, 0.12 + Math.sin(t * 2.2) * 0.02 * b, 0)); if (v) q = at !== null && at < MAX ? this.lieu_(at).add(V(0, 0, 0.1)) : this.aDistance(v.x, v.y, 5.6); this.noeud.position.lerp(q, e(v ? 20 : 10)); this.noeud.rotation.y = Math.sin(t * 1.6) * 0.3 * b;
      } else { // le lotus : entre mes mains, puis sur l'eau devant la personne visée
        let q = this.fleur.add(V(0, Math.sin(t * 2.1) * 0.016 * b, 0)); if (at !== null && at <= SOI) q = this.lieu_(at).add(V(0, at === SOI ? 0 : Math.sin(t * 1.7) * 0.012 * b, 0)); else if (v) q = this.aDistance(v.x, v.y, 5.7); this.lotus.position.lerp(q, e(v ? 18 : 7)); this.lotus.rotation.y += dt * 0.35 * b; const s = at === null || at === SOI ? 1.15 : 1.5; this.lotus.scale.setScalar(this.lotus.scale.x + (s - this.lotus.scale.x) * e(8)); if (b && this.rnd() < dt * 3) this.eclats(this.lotus.position.clone().add(V(0, 0.28, 0)), 1, 0.4, T.flamme); }
      const vise = at !== null && at < MAX ? this.autres[at] : undefined; for (const [i, a] of this.gens) if (i !== me && a.g.visible) { const p = i === vise ? "voix" : this.choix.allies?.includes(i) ? "voix" : null; if (p && a.posture !== p) a.passe(p); else if (!p && a.posture === "voix") a.passe("mains"); }
    }
    if (this.geante.visible) { this.vol += (this.envol - this.vol) * e(1.6); const y = this.vol * (1.15 + Math.sin(t * 1.1) * 0.07 * b), a = Math.sin(t * 1.35) * 0.07 * b * this.vol; this.geante.position.set(Math.sin(t * 0.6) * 0.1 * b, y, 0.1); this.geante.rotation.z = a; const r = [...this.gens.values()].find((x) => x.posture === "emporte"); if (r) { r.g.position.set(this.geante.position.x, y + 0.02, 0.1); r.g.rotation.z = a * 0.6; } if (this.grande_) this.grande_.rotation.y = Math.sin(t * 0.5) * 0.3 * b; }
    const but = this.regard ?? (jeu && (at !== null || v) ? (w.finale ? this.noeud : this.lotus).position : V(Math.sin(t * 0.4) * 1.4, 1.4, 6)); for (const [i, x] of this.gens) x.vise.lerp(this.ph === "fin" ? V(x.g.position.x * 0.4 + this.cur.p.x * 0.6, 1.5, 8) : i === me || this.regard ? but : V(Math.sin(t * 0.33 + i * 2) * 1.6, 1.35, 3.4), e(6)); this.bougeGens(dt, t); if (this.geante.visible) { const r = [...this.gens.values()].find((x) => x.posture === "emporte"); if (r) { const p = V(); r.mains[0]!.updateWorldMatrix(true, false); r.mains[0]!.getWorldPosition(p); const h = p.y - this.geante.position.y; this.trapeze.position.y = h; if (this.grande_) this.grande_.position.y = h + 2.05; } } this.bougeFete(dt, t);
  }

  // ───── récit ─────
  protected override async arrive() { const L = this.large; this.tous("salut", "calme", (i) => i !== this.m.me); await this.plan({ p: V(1.6, 4.3, -0.6), c: V(-0.3, 3.5, -4), f: L ? 46 : 60 }, { p: V(-0.9, 1.7, 2.4), c: V(0.2, 1.4, -2.2) }, 1600, doux); this.o.sound("flamme"); await this.va(this.vueDe(), 1200, doux); }
  protected override apres() { this.recit = false; this.regard = null; }
  protected async raconte(ev: Fait[], next: RegleModel) {
    const w = this.w, w1 = next.world as Vue; this.recit = true; this.conduit(); if (w.finale) { await this.demasque(ev, w1); await this.finale(w1); return; } await this.aides(ev, w1); if (ev.some((e) => e.k === "retenue")) { this.dis("tenu", V(0, 2, 0)); await this.an.attend(800, true); }
  }
  private eau(l = 1.75, h = 1.75, y = 1.1): Camera { return this.large ? { p: V(0.5, 1.9, 4.3), c: V(0, y, -1.6), f: this.champ(2.3, 1.45, 6, 24, 58) } : { p: V(-0.05, 2.7, 6), c: V(-0.12, y, -1.1), f: this.champ(l, h + 0.1, 7.1, 30, 66) }; }
  private versMats(): Camera { return this.large ? { p: V(0.3, 2.1, 3.6), c: V(0, 3.1, -4), f: this.champ(3, 1.9, 7.6, 24, 58) } : { p: V(0.1, 2.3, 4.7), c: V(0, 3.0, -4), f: this.champ(2.15, 2.5, 8.7, 30, 64) }; }
  /** Un lotus glisse de `a` à `z` sur l'eau, ou passe de main en main. */
  private async glisse_(x: Mesh, a: Vector3, z: Vector3, ms: number, arc = 0.25) { const f = lance(a, z, arc); await this.an.joue(ms, (q) => { f(q, x.position); x.rotation.y = q * 3; }, doux); }
  private async aides(ev: Fait[], w1: Vue) {
    const me = this.m.me, a = this.moi, mien = ev.find((e) => (e.k === "aide" || e.k === "pour-soi") && e.s === me), rate = ev.some((e) => e.k === "rate" && e.s === me), x = this.lotus;
    if (me !== null && mien) {
      const k = mien.k === "aide" ? this.autres.indexOf(mien.o!) : SOI; this.o.sound("juste"); a?.passe("ordonne"); void this.va(this.eau(), 480); if (k >= 0) { const z = this.lieu_(k); this.regard = z.clone().add(V(0, 0.4, 0)); await this.glisse_(x, x.position.clone(), z, x.position.distanceTo(z) > 0.7 ? 620 : 240); } const p = x.position.clone().add(V(0, 0.2, 0)); this.o.sound("flamme"); this.lumiere(p, 3.5, T.flamme); this.eclats(p, 20, 1.9, T.or); this.onde(p, T.flamme, 3, 0.55); this.frappe(p, 0.3); if (a) { a.passe(a.fete); a.humeur = "joie"; } const b = mien.o === undefined ? undefined : this.gens.get(mien.o); if (b) { b.passe("salut"); b.humeur = "joie"; } this.foule?.acclame(1.4); this.dis("aide", V(k >= 0 && k < MAX ? PIERRES[k]!.x * 0.7 : 0.4, 2, -1), undefined, mien.o ?? me); await this.an.attend(560, true);
    } else if (me !== null && rate) {
      // la flamme meurt entre mes mains ; le lotus revient, rien ne part
      void this.va(this.eau(1.5, 1.7, 1.25), 420); const de = x.position.clone(); await this.an.joue(300, (q) => x.position.lerpVectors(de, this.fleur, q), sort); this.regard = this.fleur; this.o.sound("faux"); x.geometry = this.G["lotus-eteint"]!; this.fumee(this.fleur.add(V(0, 0.25, 0)), 5, T.brume, 0.4); if (a) { a.passe("oups"); a.humeur = "oh"; } this.dis("rate", V(0, 1.9, 0.4)); await this.an.attend(620, true); if (a) a.humeur = "moue"; await this.an.attend(760, true);
    }
    // les autres : des lotus se croisent sur l'eau
    const eux = ev.filter((e) => (e.k === "aide" || e.k === "pour-soi") && e.s !== me), ou = (i: number) => { const a_ = this.gens.get(i); return a_?.g.visible ? (i === me ? this.fleur : V(a_.g.position.x, 0.02, a_.g.position.z + 0.55)) : null; }; for (const e of ev) if (e.k === "rate" && e.s !== me) { const q = this.gens.get(e.s!); q?.passe("oups"); }
    if (eux.length) { this.regard = null; void this.va(this.eau(1.85, 1.9), 480); await Promise.all(eux.map(async (e, i) => { await this.an.attend(i * 190); const p = ou(e.s!) ?? V(i % 2 ? 2.9 : -2.9, 0.02, -2 + i * 0.1), z = e.k === "pour-soi" ? p.clone().add(V(0.22, 0, 0.12)) : ou(e.o!) ?? V(i % 2 ? -2.9 : 2.9, 0.02, -2.6); const o = this.neuf("lotus", { ombre: false }); o.scale.setScalar(1.25); this.volants.push(o); const q = this.gens.get(e.s!); q?.passe("seme"); this.o.sound("graine"); await this.glisse_(o, p, z, 620, e.o === me ? 0.5 : 0.12); this.eclats(z.clone().add(V(0, 0.2, 0)), 8, 1.2, T.or); const r = e.o === undefined ? q : this.gens.get(e.o); if (r && e.o !== me) r.passe("salut"); })); await this.an.attend(260, true); }
    // les flammes plongent, et les lanternes montent toutes ensemble : on ne sait pas laquelle répond à qui
    const l = ev.filter((e) => e.k === "lanterne"); if (!l.length) return; const feux = [...(mien ? [x] : []), ...this.volants]; void this.va(this.versMats(), 760); this.regard = V(0, 3.4, -4); await this.an.joue(380, (q) => { for (const f of feux) f.scale.setScalar(1.25 * (1 - q) + 0.001); }, entre); for (const f of feux) { f.visible = false; this.onde(f.position.clone().add(V(0, 0.05, 0)), T.lagune, 2.4, 0.5); } this.o.sound("glisse"); for (const e of l) { const q = this.lanternes[e.t!]; if (q) this.onde(V(q.x, 0.08, TRAVERSE.z + 0.6), T.flamme, 2.6, 0.5); } await this.an.attend(220, true);
    await Promise.all(l.map(async (e, i) => { await this.an.attend(i * 150); const q = this.lanternes[e.t!]; if (!q) return; const y0 = q.y, y1 = this.haut(w1.total[e.t!]!), p = V(q.x, y0 - 0.5, TRAVERSE.z + 0.4); this.o.sound("levier"); this.eclats(p, 16, 1.8, T.or); q.lueur = 1; await this.an.joue(680, (u) => { q.y = MathUtils.lerp(y0, y1, u); }, elan); this.o.sound("flamme"); q.lueur = 1; this.dis("lueur", V(q.x, y1 - 0.2, TRAVERSE.z), e.n, e.t); this.lumiere(V(q.x, y1 - 0.5, TRAVERSE.z + 0.5), 2, T.flamme); })); await this.an.attend(640, true); this.regard = null;
  }
  /** Les masques s'envolent, chaque lanterne de maison descend à qui elle appartient. */
  private async demasque(ev: Fait[], w1: Vue) {
    const me = this.m.me, mien = ev.find((e) => (e.k === "allie-trouve" || e.k === "allie-rate") && e.s === me); this.regard = null; void this.va(this.eau(1.85, 2), 560); this.o.sound("compte"); await this.an.attend(420, true); const l = [...this.masques].filter(([i]) => this.gens.get(i)?.g.visible), maison = w1.maison ?? []; await Promise.all(l.map(async ([i, x], k) => { await this.an.attend(k * 240); const a = this.gens.get(i)!, p = V(); x.updateWorldMatrix(true, false); x.getWorldPosition(p); this.s.attach(x); a.passe("bravo"); a.humeur = "joie"; this.o.sound("carte"); this.eclats(p, 12, 1.7, T.or); this.lache(x, V(this.rnd(-1.2, 1.2), 3.4, 1.2), V(5, this.rnd(-6, 6), 3), { r: 0.1, vie: 2.2, sol: 0.02 }); this.masques.delete(i); this.tombes.push(x); const h = maison[i]; if (h !== undefined) { const o = this.neuf(`lampion-${h}`, { ombre: false }); this.volants.push(o); const q = this.lanternes[h], de = q ? V(q.x, q.y, TRAVERSE.z + 0.3) : V(0, 4, -4), z = a.g.position.clone().add(V(0, 2.25, 0.1)), f = lance(de, z, 0.1); await this.an.joue(620, (u) => { f(u, o.position); o.scale.setScalar(0.2 + 0.36 * u); }, doux); } })); await this.an.attend(520, true);
    if (mien) { const ok = mien.k === "allie-trouve"; this.o.sound(ok ? "juste" : "faux"); this.noeuds.forEach((x, k) => { const i = this.choix.allies?.[k]; if (i === undefined) return; if (maison[i] === maison[me!]) { this.eclats(x.position, 18, 2, T.rose); this.onde(x.position, T.rose, 3, 0.5); } else this.lache(x, V(0, 0.6, 0.5), V(2, 1, 4), { r: 0.06, vie: 1.8, sol: 0.05 }); }); const a = this.moi; if (a) { a.passe(ok ? a.fete : "oups"); a.humeur = ok ? "joie" : "oh"; } this.dis(ok ? "trouves" : "manques", V(0, 2.2, 0), mien.n, me!); await this.an.attend(1050, true); }
    await Promise.all(this.lanternes.map(async (q, k) => { const y0 = q.y, y1 = this.haut(w1.total[k]!); if (y1 - y0 < 0.001) return; q.lueur = 1; await this.an.joue(560, (u) => { q.y = MathUtils.lerp(y0, y1, u); }, elan); })); for (const x of this.noeuds) this.s.remove(x); this.noeuds = [];
  }
  private juge(w: Vue) { const me = this.m.me, top = Math.max(...w.total); this.gagne = me !== null && w.pages.length > 0 && top > 0 && w.total[w.mine ?? 0] === top && w.mine !== null; this.perdu = !this.gagne; }
  /** La maison la mieux éclairée : sa lanterne géante emporte l'un des siens au-dessus de l'étang. */
  private podium(w: Vue, net: boolean) {
    const me = this.m.me, top = Math.max(...w.total), h = this.gagne ? w.mine! : w.total.indexOf(top), m = w.maison ?? [], l = [...this.gens].filter(([, a]) => a.g.visible).map(([i]) => i), roi = this.gagne ? me! : l.find((i) => m[i] === h && i !== me) ?? l.find((i) => i !== me) ?? me!, r = this.gens.get(roi); this.geante.visible = true; if (this.grande_) this.geante.remove(this.grande_); this.grande_ = this.neuf(`lampion-${h}`); this.grande_.scale.setScalar(1.9); this.grande_.position.set(0, 3.95, 0); this.geante.add(this.grande_); this.trapeze.position.set(0, 1.86, 0); this.envol = 1; if (net) { this.vol = 1; r?.place(V(0, 1.1, 0.1), 0); } r?.passe("emporte"); if (r) r.humeur = "joie"; this.lanternes.forEach((q, k) => { q.y = this.haut(w.total[k]!); q.o.visible = k !== h; q.fil.visible = k !== h; });
    const amis = l.filter((i) => i !== roi).sort((a, b) => Number(m[b] === h) - Number(m[a] === h)), places = [V(-0.92, 0, 0.75), V(0.92, 0, 0.7), ...PIERRES.slice(0, 2), PIERRES[3]!, PIERRES[4]!]; amis.forEach((i, k) => { const a = this.gens.get(i)!, p = places[k] ?? V(0, 0, 3); a.place(p, p.x < 0 ? 0.3 : -0.3); const ami = m[i] === h; a.passe(ami ? a.fete : i === me ? "salut" : "bravo"); a.humeur = ami || i !== me ? "joie" : "calme"; });
  }
  private async finale(w: Vue) {
    this.juge(w); this.ph = "fin"; const vue = this.vueDe(); this.pose(); this.podium(w, false); this.vol = 0; const r = [...this.gens.values()].find((a) => a.posture === "emporte"); r?.place(V(0, 0.02, 0.1), 0); this.o.sound(this.gagne ? "victoire" : "defaite"); void this.va(vue, 1100); this.eclats(V(0, 1.6, 0.4), 26, 2.6, T.or); if (this.gagne) { void this.confettis(PAPIERS, V(0, 0.5, 0.5), 2.6); await this.an.attend(700, true); await this.fete([], 1300, { couronne: false, moi: "emporte", sol: 0 }); } else await this.an.attend(1500, true);
  }
}
