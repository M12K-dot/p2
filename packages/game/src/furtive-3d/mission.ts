import type { MissionView } from "@p2/pedagogy/client";
import { Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Vector3, type BufferAttribute } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../furtive/types";
import { doux, droit, entre, sort } from "../trois-d/anime";
import { monteLieu } from "../trois-d/lieu";
import type { Pieces } from "../trois-d/lire";
import type { Posture } from "../trois-d/personnage";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D, Place } from "../trois-d/types";
import { ANNEXE, PAS, REFLETS_ANNEXE, salle } from "./annexe";
import { COULEURS, ClasseScene, TEINTES as T } from "./base";
import type { DitFurtif } from "./types";

const TABLE = V(0, 0, 4.6), ECHELLE = 0.85, SOMBRE = 0.66, MAISON = V(0, 3.9, 0);
const POSTES: Record<string, Posture> = {
  /** Oreille contre la porte, une main à plat. */
  ecoute: (o, { t }) => { o.tangue = 0.34; o.acc = 0.3; o.suit = 0.1; o.coudes = 0.6; o.mg.set(-0.16, 0.34, 0.36); o.md.set(0.15, 0.56, 0.27); o.tete = [0.05, 0.9 + Math.sin(t * 1.4) * 0.05, 0.16]; },
  /** Pris par le col : les jambes pendent, les bras battent. */
  pendu: (o, { q }) => { o.vif = true; o.saut = 0.02; o.tangue = 0.12; o.roulis = Math.sin(q * 5) * 0.1; o.mg.set(-0.34, 0.3 + Math.sin(q * 11) * 0.06, 0.16); o.md.set(0.34, 0.3 + Math.cos(q * 11) * 0.06, 0.16); o.pieds = [V(-0.1, 0.2 + Math.sin(q * 9) * 0.05, 0.12), V(0.1, 0.2 - Math.sin(q * 9) * 0.05, -0.04)]; },
  grimpe: (o, { q }) => { const k = Math.sin(q * 9); o.vif = true; o.tangue = 0.06; o.coudes = 0.5; o.mg.set(-0.17, 0.62 + k * 0.16, 0.33); o.md.set(0.17, 0.62 - k * 0.16, 0.33); o.pieds = [V(-0.12, 0.32 - k * 0.15, 0.22), V(0.12, 0.32 + k * 0.15, 0.22)]; },
  fouille: (o, { q }) => { o.acc = 0.62; o.tangue = 0.5; o.coudes = 0.6; o.mg.set(-0.12 + Math.sin(q * 6) * 0.1, 0.14, 0.42); o.md.set(0.16 + Math.sin(q * 3.2) * 0.06, 0.34, 0.34); o.ad.set(0, 1, 0.1); o.tete = [0.3, Math.sin(q * 3.2) * 0.3, 0]; },
  torche: (o, { q }) => { o.coudes = 0.5; o.tangue = 0.12; o.acc = 0.14; o.mg.set(-0.2, 0.02, 0.18); o.md.set(0.16, 0.26 + Math.sin(q * 1.7) * 0.02, 0.36); o.ad.set(0, 1, 0.1); o.tete = [0, Math.sin(q * 0.9) * 0.4, 0]; },
};
type Ombre = { g: Group; i: number };

/**
 * La Mission Secrète. L'annexe est ouverte comme une maison de poupée, la nuit : on prend son élève par le col et on le
 * pose dans la salle voisine, par la porte ou par l'échelle. On ne voit des autres que ceux qui sont là, ceux qui ont fait
 * du bruit, et des traces de pas. Aux conseils, tout le monde s'assoit autour d'une table et la lampe désigne.
 */
export class MissionScene extends ClasseScene {
  protected override gestesFin = ["complice"];
  private portes = new Map<string, { g: Mesh; but: number; a: number }>(); private voiles: { m: MeshBasicMaterial; but: number }[] = []; private traces: Mesh[] = []; private plis: Mesh[] = []; private ombres: Ombre[] = []; private seau: Mesh; private balai: Mesh; private torche: Mesh; private poche = new PointLight(0xffdca0, 2.2, 3.4, 1.7); private table: Mesh; private lustre = new Group(); private ampoule = new PointLight(0xffc070, 0, 9, 1.6); private sieges = new Map<number, Vector3>(); private tenu = false; private porte = false; private chute = 0; private bal = 0; private conseil = false; private chaises: Mesh[] = []; private cran = -1;
  constructor(r: Rendu, private packs: { salle: Pieces; jeu: Pieces; eleves: Pieces }, m: SceneModel, o: Options3D<SoundName, DitFurtif>) {
    super(r, packs.eleves, m, o, REFLETS_ANNEXE, 0x0a0c1c, 0.9); this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, ANNEXE); const P = packs.jeu;
    for (let e = 0; e < 3; e++) for (const w of [0, 1]) { const g = this.objet(P, "porte"); g.position.set((w - 0.5) * PAS, e * PAS, -1.25); this.s.add(g); this.portes.set(`${e}-${w}`, { g, but: 0, a: 0 }); }
    const q = this.tient(new PlaneGeometry(PAS, PAS)); for (let i = 0; i < 9; i++) { const y = this.tient(new MeshBasicMaterial({ color: 0x05060f, transparent: true, opacity: SOMBRE, depthWrite: false })), x = new Mesh(q, y), [a, b] = salle(i); x.position.set(a, b + PAS / 2 - 0.07, 0.085); x.renderOrder = 4; if (i === 8) { x.scale.y = 0.42; x.position.y = b + 0.5; } this.s.add(x); this.voiles.push({ m: y, but: SOMBRE }); const t = this.objet(P, "pas", this.mat, { ombre: false }); t.position.set(a - 0.15, b, -0.5); t.rotation.y = 1.35; t.visible = false; this.s.add(t); this.traces.push(t); const l = this.objet(P, "pli"); l.visible = false; this.s.add(l); this.plis.push(l); }
    this.seau = this.objet(P, "seau"); this.balai = this.objet(P, "balai"); this.s.add(this.seau, this.balai); this.torche = this.objet(P, "torche"); this.torche.scale.setScalar(1.25); this.s.add(this.poche); this.poche.layers.enableAll();
    this.table = this.objet(P, "table"); this.table.position.copy(TABLE); this.table.scale.set(0.74, 1, 0.74); this.lustre.add(this.objet(P, "lustre", this.mat, { ombre: false }), this.ampoule); this.ampoule.position.y = -0.3; this.ampoule.layers.enableAll(); this.lustre.position.copy(TABLE).add(V(0, 2.55, 0)); this.s.add(this.table, this.lustre);
    r.grade = { exposition: 1.32, contraste: 1.08, saturation: 1.14, ombres: [0.008, 0.008, 0.04], lumieres: [1.03, 1, 0.94], vignette: 0.42, halo: 0.5, grain: 0.02 }; this.pose(); this.coupe(); this.voiles.forEach((v) => { v.m.opacity = v.but; });
  }
  private get w() { return this.m.world as MissionView; }
  private ou(i: number, k = 0) { const [x, y, z] = salle(i); return V(x + [-0.42, 0.28, -0.05, 0.42, -0.85][k % 5]!, y, z + [0.35, 0.1, 0.5, 0.6, 0.15][k % 5]!); }
  private salleDe(p: Vector3) { const c = Math.round(p.x / PAS) + 1, e = Math.floor((p.y + 0.3) / PAS); return c < 0 || c > 2 || e < 0 || e > 2 ? -1 : e * 3 + c; }

  protected pose() {
    const w = this.w, me = this.m.me, at = w.at ?? 4, conseil = w.council; this.conseil = conseil; this.table.visible = this.lustre.visible = conseil; this.torche.visible = !conseil; for (const g of this.ombres) this.s.remove(g.g); this.ombres = []; for (const a of this.gens.values()) a.g.visible = false; for (const x of this.chaises) x.visible = false;
    const passe = w.round > 1 ? w.round - 1 : 0, vues = new Set(w.exits.concat(at)); this.voiles.forEach((v, i) => { v.but = conseil ? 0.5 : i === at ? 0 : vues.has(i) ? 0.3 : SOMBRE; }); if (!conseil) for (const x of w.seen) if (x.loud && x.round === passe) this.voiles[x.at]!.but = Math.min(0.2, this.voiles[x.at]!.but); this.traces.forEach((t, i) => { t.visible = !conseil && passe > 0 && !!w.traces.find((x) => x.round === passe)?.rooms.includes(i) && i !== at; });
    const buts = new Map<number, boolean>(); for (const m of w.missions) if (m.done < m.need) m.rooms.forEach((r, k) => { if (!m.marks.includes(r)) buts.set(r, m.kind !== "coursier" || k === m.done); }); this.plis.forEach((p, i) => { p.visible = !conseil && buts.has(i); p.scale.setScalar(buts.get(i) ? 1 : 0.6); const [x, y] = salle(i); p.position.set(x - 0.02, y + 1.9, -0.55); });
    if (conseil) { this.conseilPose(); return; } const Q = this.lieu.plan; this.lieu.lampe.position.set(...Q.p); this.lieu.lampe.target.position.set(...Q.vers); this.gain = 1;
    if (me !== null) { const a = this.eleve(me, POSTES); a.jambes = true; a.g.visible = true; if (!this.porte) { a.place(this.ou(at), 0.3); a.passe("torche"); } a.vise.set(a.g.position.x + 0.6, a.g.position.y + 1.3, 3); a.mains[1].add(this.torche); this.torche.position.set(0, 0.02, 0.06); this.torche.rotation.set(0, 0, 0); }
    w.here.slice(0, Math.min(4, this.r.r.agents - 1)).forEach((i, k) => { const a = this.eleve(i, POSTES); a.jambes = true; a.g.visible = true; a.place(this.ou(at, k + 1), k % 2 ? -0.6 : 0.5); a.passe(k % 2 ? "pense" : "fouille"); a.vise.set(a.g.position.x - 0.5, a.g.position.y + 0.9, 2); });
    const bruits = new Map(w.seen.filter((x) => x.loud && x.round === passe && !w.here.includes(x.who)).map((x) => [x.who, x.at])); let k = 0; for (const [who, r] of bruits) this.silhouette(who, r, k++);
    const [x, y] = salle(at); this.seau.position.set(x + 0.62, y, -0.62); this.seau.rotation.set(0, 0.4, 0); this.balai.position.set(x + 0.98, y, -0.95); this.balai.rotation.set(0.05, 0.3, -0.16);
  }
  private silhouette(i: number, r: number, k: number) { const g = new Group(), m = this.objet(this.packs.jeu, "silhouette", this.teinteDe(i)); g.add(m); g.position.copy(this.ou(r, k + 1)); g.rotation.y = k % 2 ? -0.3 : 0.3; this.s.add(g); this.ombres.push({ g, i }); return g; }
  private teintes = new Map<number, ReturnType<ClasseScene["teintee"]>>();
  private teinteDe(i: number) { const c = i % COULEURS.length; let m = this.teintes.get(c); if (!m) { m = this.teintee(COULEURS[c]!); this.teintes.set(c, m); } return m; }
  /** Tous autour de la table : soi au premier plan, de dos ; les autres en arc, face à nous. */
  private conseilPose() {
    const Q = this.lieu.lampe; Q.position.set(1.6, 4.4, TABLE.z + 6.5); Q.target.position.set(0, 1.1, TABLE.z - 1); this.gain = 130 / this.lieu.plan.force;
    const me = this.m.me, l = this.m.seats.filter((x) => x.i !== me).map((x) => x.i), n = l.length, max = this.r.r.agents - 1; l.forEach((i, k) => { const rang = n > 8 ? k % 2 : 0, j = n > 8 ? Math.floor(k / 2) : k, d = n > 8 ? Math.ceil((n - rang) / 2) : n, a = d > 1 ? (j / (d - 1) - 0.5) * (this.large ? 2.9 : 2.7) + rang * 0.16 : 0, R = 1.52 + rang * 0.85, p = TABLE.clone().add(V(Math.sin(a) * R, 0, -Math.cos(a) * R)); this.sieges.set(i, p); if (k < max) { const q = this.eleve(i, POSTES); q.jambes = true; q.g.visible = true; q.place(p, Math.atan2(TABLE.x - p.x, TABLE.z - p.z)); q.passe(["pense", "debout", "pense", "montre", "debout"][k % 5]!); q.vise.copy(TABLE).add(V(Math.sin(k * 2) * 0.8, 1.2, 0.8)); } else { const g = this.silhouette(i, 0, 0); g.position.copy(p); g.rotation.y = Math.atan2(TABLE.x - p.x, TABLE.z - p.z); } });
    if (me !== null) { const a = this.eleve(me, POSTES); a.g.visible = true; a.jambes = true; a.place(TABLE.clone().add(V(this.large ? -1.15 : -0.78, 0, 1.6)), Math.PI + 0.25); a.passe("debout"); a.vise.copy(TABLE).add(V(0, 1, -1)); this.sieges.set(me, a.g.position.clone()); }
  }

  // ───── page ─────
  /** Les neuf salles puis son élève, qu'on prend par le col ; au conseil, chaque siège dans l'ordre. */
  places(): Place[] {
    const w = this.w; if (this.conseil) return this.m.seats.map((x) => { const p = this.sieges.get(x.i); return p && x.i !== this.m.me ? this.placeDe(p.clone().add(V(0, 1.3, 0)), 0.34) : { x: 0, y: 0, r: 0, vu: false }; }); const a = this.moi;
    return [...this.voiles.map((_, i) => { const [x, y] = salle(i); return this.placeDe(V(x, y + 1.2, -0.4), 1.05, w.exits.includes(i) || i === w.at); }), a && !this.viseur ? this.placeDe(a.g.position.clone().add(V(0, 1, 0)), 0.4, true, true) : { x: 0, y: 0, r: 0, vu: false }];
  }
  protected override choisi(pick: unknown) { const p = pick as { to?: number; accuse?: number } | null; return p?.to ?? p?.accuse ?? null; }
  private cadre2(r: number, zoom: number): Camera { const [x, y] = salle(r), L = this.large, l = L ? 3.2 : 2.75, d = 11.5, cx = MathUtils.clamp(x * 0.9, -1.65, 1.65), cy = MathUtils.clamp(y + 1.35, 2.6, 6.7) - (L ? 0.6 : 0); return { p: V(cx * 0.8 + 0.5, cy + 0.9, d), c: V(cx, cy, -0.6), f: this.champ(l / zoom, (L ? 4.1 : 3.6) / zoom, d, 12) }; }
  protected vueDe(): Camera {
    const L = this.large, at = this.w.at ?? 4, v = this.accroche; if (this.ph === "fin") return this.gagne ? this.autour(TABLE.clone(), 1) : { p: V(Math.sin(this.t * 0.16) * 1.2, 4.6, 17), c: V(0, 3.9, 0), f: this.champ(4.3, 4.6, 17) };
    if (this.conseil) { const s = v === null ? null : this.sieges.get(v); return { p: V(0.45, 2.75, TABLE.z + (L ? 4.4 : 5.1)), c: V(s ? s.x * 0.28 : 0, 1.12, TABLE.z - 0.7), f: this.champ(2.3, L ? 1.5 : 2, L ? 5 : 5.7) }; }
    if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) { const [x, y] = salle(at), [x1, y1] = salle(v ?? at); return { p: V((x + x1) / 2 + 0.5, (y + y1) / 2 + 1.9, 7.4), c: V(x * 0.65 + x1 * 0.35, y * 0.65 + y1 * 0.35 + 1.2, -0.9), f: this.champ(1.75, 1.5, 8.2, 14) }; }
    return this.cadre2(at, 1);
  }

  // ───── chaque image ─────
  protected bouge(dt: number, t: number) {
    const L = this.lieu, b = this.o.reduced ? 0.3 : 1, v = this.viseur, a = this.moi, w = this.w; L.lampe.intensity = L.plan.force * this.gain; L.teinte.setScalar(this.conseil ? 0.62 : 1.12); this.c.lueur.value = 0.9 + 0.1 * Math.sin(t * 7 + Math.sin(t * 19)) * b; this.c.r0c.value.setRGB(0.35, 0.45, 1.1); this.c.r1c.value.setRGB(1, 0.55, 0.2); this.c.lisere.value.setRGB(0.4, 0.5, 1).multiplyScalar(0.55);
    const vise = this.accroche; this.voiles.forEach((q, i) => { const but = !this.conseil && vise === i && this.ph !== "recit" ? 0.04 : q.but; q.m.opacity += (but - q.m.opacity) * (1 - Math.exp(-dt * 7)); q.m.visible = q.m.opacity > 0.01; }); for (const p of this.portes.values()) { p.a += (p.but - p.a) * (1 - Math.exp(-dt * 9)); p.g.rotation.y = p.a; }
    this.plis.forEach((p, i) => { if (p.visible && !p.userData.pris) { p.rotation.y = Math.sin(t * 1.1 + i) * 0.5 * b; p.position.y = salle(i)[1] + 1.86 + Math.sin(t * 1.8 + i * 2) * 0.05 * b; } }); this.traces.forEach((p, i) => { p.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.04 * b); }); for (const g of this.ombres) g.g.rotation.z = Math.sin(t * 1.5 + g.i) * 0.02 * b;
    if (this.chute > 0) { this.bal += dt; const k = Math.exp(-this.bal * 2.2); this.seau.rotation.z = -Math.PI / 2 * Math.min(1, this.bal * 5); this.seau.rotation.y = Math.sin(this.bal * 9) * 0.9 * k; }
    if (this.conseil) { const s = vise === null || this.ph === "recit" ? null : this.sieges.get(vise); const p = s ? s.clone().lerp(TABLE, 0.34) : TABLE, k = 1 - Math.exp(-dt * 5); if (!this.tenu) { this.lustre.position.x += (p.x - this.lustre.position.x) * k; this.lustre.position.z += (p.z - this.lustre.position.z) * k; } this.lustre.rotation.z = Math.sin(t * 1.2) * 0.03 * b; if (s) this.gens.get(vise!)?.vise.copy(this.cam.position); this.ampoule.intensity += ((this.tenu ? 0 : 14) - this.ampoule.intensity * 1) * k; }
    else this.ampoule.intensity = 0;
    if (a && !this.conseil && !this.tenu && this.ph !== "fin") { const at = w.at ?? 4, va = vise ?? (this.ph === "question" || this.ph === "attente" ? this.choisi(this.m.pick) : null), but = this.ou(at); if (v && v.force > 0.05) { this.porte = true; a.passe("pendu"); const q = this.aDistance(v.x, v.y, this.cur.p.z - 0.35); q.y -= 1.35; a.g.position.lerp(q, 1 - Math.exp(-dt * 16)); a.g.rotation.y += (0 - a.g.rotation.y) * 0.2; } else { this.porte = false; const s = va !== null && va !== at && this.ph !== "choix" ? this.seuil(at, va) : null, fin = s?.p ?? but; if (a.g.position.distanceTo(fin) > 0.03) { if (a.posture === "pendu") { a.g.position.lerp(fin, 1 - Math.exp(-dt * 9)); if (a.g.position.distanceTo(fin) < 0.12) { a.place(fin); this.o.sound("pas"); } } else if (!a.enRoute) { a.passe("marche"); void a.va(fin, 1.9); } } else { a.passe(s ? (s.haut ? "ecoute" : "ecoute") : "torche"); if (s) a.face(s.vers); } } const sa = this.salleDe(a.g.position); if (this.porte && sa !== this.cran) { this.cran = sa; } }
    this.poche.intensity = this.conseil || !a?.g.visible ? 0 : 1.7 + Math.sin(t * 17) * 0.06; this.bougeGens(dt, t); if (a) this.poche.position.copy(a.g.position).add(V(Math.sin(a.g.rotation.y) * 0.7, 1.15, Math.cos(a.g.rotation.y) * 0.5 + 0.35));
  }
  /** Devant la porte, ou au pied de l'échelle, du côté où l'on est. */
  private seuil(de: number, vers: number) { const [x, y] = salle(de), [x1, y1] = salle(vers), dx = Math.sign(x1 - x), dy = Math.sign(y1 - y); return dy ? { p: V(x + ECHELLE, y, -1.5), vers: V(x + ECHELLE, y, -3), haut: dy } : { p: V(x + dx * 0.92, y, -0.82), vers: V(x1, y, -0.82), haut: 0 }; }

  // ───── récit ─────
  protected override apres() { this.tenu = false; this.porte = false; this.chute = 0; this.bal = 0; for (const p of this.portes.values()) p.but = 0; for (const p of this.plis) p.userData.pris = false; }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, n = next.world as MissionView, me = this.m.me, fini = w.council ? n.round === w.round : n.round === w.round && !n.council; this.conduit(); this.tenu = true;
    if (w.council) await this.jugement(ev, next); else {
      if (me !== null) { const rate = ev.some((e) => e.k === "bruit" && e.s === me), pick = this.m.pick as { to?: number } | null; if (rate) await this.monBruit(ev); else if (pick && n.at !== null) await this.monPas(ev, n); }
      await this.lesAutres(ev, n); if (n.council) { await this.appelle(next); return; }
    }
    if (fini) await this.finit(n);
  }
  private async traverse(a: NonNullable<ClasseScene["moi"]>, de: number, vers: number) {
    const s = this.seuil(de, vers), [x1, y1] = salle(vers), e = Math.floor(de / 3); this.voiles[vers]!.but = 0; if (s.haut) {
      a.place(a.g.position.clone()); if (a.g.position.distanceTo(s.p) > 0.05) { a.passe("furtif"); await a.va(s.p, 2.2); } a.passe("grimpe"); a.face(s.vers, true); const y0 = a.g.position.y, z0 = a.g.position.z; this.o.sound("metal"); let pas = 0; await this.an.joue(1150, (k) => { a.g.position.set(s.p.x, y0 + (y1 - y0) * k, z0 - 0.17 * Math.min(1, k * 6, (1 - k) * 6)); if (Math.floor(k * 4) > pas) { pas++; this.o.sound("pas"); } }, doux, true); a.place(V(s.p.x, y1, z0));
    } else {
      const cle = `${e}-${Math.min(de % 3, vers % 3)}`, p = this.portes.get(cle)!, d = Math.sign(x1 - s.p.x); if (a.g.position.distanceTo(s.p) > 0.05) { a.passe("furtif"); await a.va(s.p, 2.2); } this.o.sound("verrou"); p.but = d * 1.45; await this.an.attend(260, true); a.passe("furtif"); await a.va(V(x1 - d * 0.95, y1, -0.82), 1.5);
      p.but = 0; this.o.sound("pas");
    }
  }
  /** Juste : il passe sans bruit, fouille à la lampe, et ce qu'il cherchait vient à lui. */
  private async monPas(ev: SceneEvent[], n: MissionView) {
    const a = this.moi!, de = this.w.at!, vers = n.at!, [x, y] = salle(vers); const suite = this.va(this.pres(vers), 1500, entre); if (de !== vers) await this.traverse(a, de, vers); else { a.passe("furtif"); } const ici = V(x - 0.25, y, -1.05); a.passe("furtif"); await a.va(ici, 1.6); a.passe("fouille"); a.face(V(x - 0.6, y, -3)); this.o.sound("papier"); await suite;
    if (this.libre) { const p = this.plis[vers]!, trouve = ev.find((e) => (e.k === "mission-avance" || e.k === "mission-faite") && e.s === this.m.me); await this.an.attend(420, true); if (trouve) { const fait = trouve.k === "mission-faite"; p.visible = true; p.userData.pris = true; const p0 = p.position.clone(), b = V(x + 0.15, y + 1.55, 0.35); this.o.sound("indice"); this.lumiere(p0, 10, T.or); await this.an.joue(620, (k) => { p.position.lerpVectors(p0, b, k); p.rotation.y = k * Math.PI * 2; p.scale.setScalar(1 + k * 0.6); }, doux, true); this.dis(fait ? "accompli" : "avance", b.clone().add(V(0, 0.45, 0)), trouve.n); if (fait) { this.o.sound("victoire"); this.eclats(b, 26, 3.4, T.or); a.passe("joie"); a.face(V(x, y, 6)); } else { this.o.sound("cloche"); this.eclats(b, 10, 2, T.or); } await this.an.attend(780, true); await this.an.joue(260, (k) => { p.scale.setScalar(1.6 * (1 - k) + 0.01); }, doux, true); p.visible = false; } else { this.dis("calme", V(x, y + 1.9, 0)); await this.an.attend(480, true); } }
    a.passe("torche"); for (const i of n.here.filter((j) => !this.w.here.includes(j)).slice(0, 2)) { const q = this.eleve(i, POSTES); q.jambes = true; q.g.visible = true; q.place(this.ou(vers, 1 + n.here.indexOf(i)), 0.3); this.fumee(q.g.position.clone().add(V(0, 0.9, 0.1)), 3, T.fumee, 0.4); this.dis("croise", q.g.position.clone().add(V(0, 1.85, 0)), undefined, i); q.passe("leve"); this.o.sound("alerte"); await this.an.attend(420, true); }
  }
  private pres(r: number): Camera { const [x, y] = salle(r); return { p: V(x + 0.45, y + 1.75, 5.4), c: V(x, y + 1.15, -0.9), f: this.champ(1.2, 1.35, 6.2, 16) }; }
  /** Raté : le pied dans le seau. Le bruit s'entend partout, et on reste où l'on est. */
  private async monBruit(ev: SceneEvent[]) {
    const a = this.moi!, at = this.w.at!, [x, y] = salle(at); a.place(a.g.position.clone()); void this.va(this.pres(at), 700); a.passe("furtif"); await a.va(V(x + 0.3, y, -0.6), 1.9); a.passe("rate"); this.chute = 1; this.bal = 0; this.o.sound("rate"); this.o.sound("metal"); this.secoue(0.4); const c = V(x + 0.6, y + 0.15, -0.3); this.eclats(c, 8, 2.2, T.chaud); void this.an.joue(520, (k) => { this.balai.rotation.z = -0.16 - k * k * 1.3; this.balai.rotation.x = 0.05 + k * 0.4; }, droit, true).then(() => this.o.sound("tampon")); this.ondes(V(x, y + 1.1, 0.2), T.chaud); this.dis("rate", V(x - 0.1, y + 1.95, 0)); await this.an.attend(1050, true); a.face(V(x, y, 6)); a.passe("cache"); await this.va(this.maison(), 800); this.ondes(V(x, y + 1.1, 0.2), T.rouge); this.dis("vacarme", V(x, y + 2.3, 0)); void ev; await this.an.attend(500, true);
  }
  private maison(): Camera { const d = 17; return { p: V(0.9, 5, d), c: MAISON.clone(), f: this.champ(4.35, this.large ? 4.4 : 4.9, d, 14) }; }
  /** Anneaux de son, face à nous. */
  private ondes(p: Vector3, c: Color) { for (let k = 0; k < 3; k++) void this.an.attend(k * 170, true).then(() => { const m = new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, depthWrite: false, side: DoubleSide, toneMapped: false }), o = new Mesh(this.anneau, m); o.position.copy(p); o.renderOrder = 6; this.s.add(o); void this.an.joue(780, (q) => { o.scale.setScalar(0.4 + q * 2.6); m.opacity = 0.8 * (1 - q); }, sort, true).then(() => { this.s.remove(o); m.dispose(); }); }); }
  private anneau = this.tient(anneau());
  /** La maison entière : qui a fait du bruit, et où l'on est passé. */
  private async lesAutres(ev: SceneEvent[], n: MissionView) {
    const me = this.m.me, bruits = ev.filter((e) => e.k === "bruit" && e.s !== me), pas = ev.filter((e) => e.k === "trace" && e.t !== n.at); if (!bruits.length && !pas.length) return; for (const t of this.traces) t.visible = false; for (const g of this.ombres) this.s.remove(g.g); this.ombres = []; await this.va(this.maison(), 620);
    bruits.slice(0, 6).forEach((e, k) => { const r = e.t!, [x, y] = salle(r); void this.an.attend(k * 260, true).then(() => { this.voiles[r]!.but = 0.1; if (!n.here.includes(e.s!)) this.silhouette(e.s!, r, k); this.ondes(V(x, y + 1.1, 0.2), T.chaud); this.o.sound("alerte"); this.dis("bruit", V(x, y + 2.15, 0), undefined, e.s); }); }); if (bruits.length) await this.an.attend(Math.min(6, bruits.length) * 260 + 620, true);
    pas.forEach((e, k) => { const t = this.traces[e.t!]!; void this.an.attend(k * 110, true).then(() => { t.visible = true; const [x, y] = salle(e.t!); this.jette({ p: V(x - 0.5, y + 0.1, 0), v: V(), vie: 0.5, taille: 0.5, c: T.or, sorte: 5, grandit: 1 }); this.o.sound("pas"); }); }); await this.an.attend(pas.length * 110 + 480, true);
  }
  /** Le conseil : la cloche, le noir, et la lampe de la table qui s'allume. */
  private async appelle(next: SceneModel) { this.o.sound("cloche"); this.dis("conseil", V(0, 5.4, 0)); this.voiles.forEach((v) => { v.but = 0.97; }); await this.va({ p: V(0.6, 4.2, 14), c: V(0, 2.9, 0) }, 900, entre); this.voile(0, 0, 0, 1); this.m = { ...next, pick: null }; this.accroche = null; this.pose(); this.tenu = true; this.ampoule.intensity = 0; const v = ((): Camera => { const a = this.ph; this.ph = "choix"; const x = this.vueDe(); this.ph = a; return x; })(); await this.plan({ p: V(0.2, 1.6, TABLE.z + 3), c: V(0, 2.5, TABLE.z), f: v.f }, {}, 200); this.tenu = false; this.o.sound("tampon"); await this.va(v, 1100, sort); }
  /** Les accusations, une à une : bien vu, l'ordre de l'accusé éclate au grand jour ; mal vu, l'accusateur se rassoit. */
  private async jugement(ev: SceneEvent[], next: SceneModel) {
    const me = this.m.me, l = ev.filter((e) => e.k === "perce-a-jour" || e.k === "fausse-piste").sort((a, b) => Number(b.s === me || b.o === me) - Number(a.s === me || a.o === me)).slice(0, 4); this.accroche = null; for (const e of l) {
      const s = this.sieges.get(e.s!)!, o = this.sieges.get(e.o!)!, a = this.gens.get(e.s!), b = this.gens.get(e.o!), bon = e.k === "perce-a-jour"; a?.face(o); a?.vise.copy(o).add(V(0, 1.4, 0)); a?.passe("montre"); this.o.sound("papier"); this.dis("accuse", s.clone().add(V(0, 2, 0)), undefined, e.o); void this.an.joue(520, (k) => { this.lustre.position.x = MathUtils.lerp(this.lustre.position.x, o.x * 0.7, k); this.lustre.position.z = MathUtils.lerp(this.lustre.position.z, MathUtils.lerp(TABLE.z, o.z, 0.66), k); }, doux, true); this.ampoule.intensity = 16; const c = e.o === me ? V(0, 1.4, TABLE.z + 1.4) : o.clone().add(V(0, 1.25, 0)); await this.va({ p: V(c.x * 0.5 + 0.3, 2.05, TABLE.z + (e.o === me ? 6 : 2.4)), c, f: this.large ? 34 : 46 }, 560); await this.an.attend(260, true);
      if (bon) { const p = this.objet(this.packs.jeu, "pli"); p.position.copy(o).add(V(0, 1.1, 0.25)); this.s.add(p); await this.an.joue(520, (k) => { p.position.y = o.y + 1.1 + k * 0.85; p.rotation.y = k * Math.PI * 4; p.scale.setScalar(0.6 + k * 1.2); }, doux, true); this.o.sound("explosion"); this.lumiere(p.position, 20, T.chaud); this.secoue(0.4); this.eclats(p.position, 26, 3.6, T.chaud); this.s.remove(p); b?.passe("triste"); if (e.s === me) a?.passe("joie"); this.dis("perce", o.clone().add(V(0, 2.05, 0)), undefined, e.o); await this.an.attend(950, true); }
      else { b?.passe("leve"); this.o.sound("rate"); this.dis("fausse", o.clone().add(V(0, 2.05, 0)), undefined, e.s); await this.an.attend(620, true); a?.passe("triste"); await this.an.attend(280, true); }
    }
    if (!l.length) { this.dis("personne", TABLE.clone().add(V(0, 2, 0))); await this.an.attend(900, true); } const n = next.world as MissionView; if (n.round !== this.w.round) { this.o.sound("cloche"); this.voile(0, 0, 0, 1); this.m = { ...next, pick: null }; this.pose(); this.coupe(); const [, y] = salle(n.at ?? 4); this.cur = { ...this.maison() }; this.cur.p.y += 0.2 * y * 0; await this.an.attend(160, true); await this.va(this.cadre2(n.at ?? 4, 1), 1000); }
  }
  private async finit(n: MissionView) {
    const me = this.m.me, ok = me !== null && n.missions.every((m) => m.done >= m.need && !m.burned); if (!ok) { this.o.sound("defaite"); for (const a of this.gens.values()) a.passe("triste"); this.conseil = false; this.table.visible = this.lustre.visible = false; await this.va(this.maison(), 1200); this.ph = "fin"; return; }
    this.voile(0, 0, 0, 1); this.conseil = false; this.lustre.visible = this.table.visible = false; for (const a of this.gens.values()) a.g.visible = false; for (const g of this.ombres) g.g.visible = false; const a = this.moi!; a.g.visible = true; a.jambes = true; this.torche.visible = false; a.place(TABLE.clone(), 0); this.m.seats.filter((x) => x.i !== me).slice(0, 2).forEach((x, k) => { const q = this.eleve(x.i, POSTES); q.g.visible = true; q.jambes = true; q.place(TABLE.clone().add(V(k ? 1 : -1, 0, -0.6)), 0); }); this.voiles.forEach((v) => { v.but = 0; }); await this.fete(TABLE.clone(), 1, 4);
  }
  protected override async arrive() { const at = this.w.at ?? 4; this.voiles.forEach((v) => { v.m.opacity = 0.97; }); await this.plan({ p: V(-4.6, 9.2, 13.5), c: V(0.6, 7, 0), f: this.large ? 34 : 46 }, { p: V(0.9, 5, 16), c: MAISON.clone(), f: this.maison().f }, 1500, doux); this.o.sound("papier"); await this.va(this.cadre2(at, 1), 1000); }
}
function anneau() { const g = new PlaneGeometry(1, 1, 48, 1), p = g.getAttribute("position") as BufferAttribute; for (let i = 0; i < p.count; i++) { const a = (p.getX(i) + 0.5) * Math.PI * 2, r = p.getY(i) > 0 ? 0.5 : 0.455; p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, 0); } return g; }
