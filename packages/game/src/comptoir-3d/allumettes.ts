import type { comptoir } from "@p2/pedagogy/client";
import { Color, InstancedMesh, Matrix4, Quaternion, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait } from "../trois-d/types";
import { Commis } from "./commis";
import { FETE, SceneComptoir, type Packs } from "./commun";
import { COMPARTIMENT } from "./lieux";
import { WAGON as W } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.AllumettesView; type Pick = { rang: number; prend: number } | null;
const FEU = new Color(1, 0.66, 0.24), GRIS = new Color(0.5, 0.44, 0.42), M = new Matrix4(), Q = new Quaternion(), S = V(), P = V(), HAUT = V(0, 1, 0), LANTERNES = 5;
/** Le contrôleur tient l'autre côté de la table quand personne n'est assis en face. */
const CONTROLEUR = { hair: 6, hairColor: 0, skin: 1, eyes: 3, mark: 4, outfit: 3 };
/**
 * Le Jeu des allumettes, en volume. Dans le train du soir, deux joueurs face à face retirent des allumettes géantes ; qui prend
 * la dernière l'allume, et sa lanterne avec. Un raté : l'allumette fait pschit, la rangée ne perd rien.
 */
export class AllumettesScene extends SceneComptoir<Vue> {
  protected override jambes = true; private tas: InstancedMesh; private vus = new Map<string, Vector3>(); private volants = new Set<string>(); private lanternes: Mesh[][]; private boites: Mesh[]; private reglettes: Mesh[]; private feu: Mesh; private autre_: Commis | null = null; private dehors: { o: Mesh; z: number; x: number }[] = []; private saut = 0; private prises: [number, number] = [0, 0]; private porte_ = false; private flamme = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, COMPARTIMENT); this.tas = new InstancedMesh(packs.objets.geo.allumette!, this.mat, 72); this.tas.frustumCulled = false; this.tas.castShadow = r.r.niveau !== "legere"; this.tas.receiveShadow = true; this.s.add(this.tas);
    const [x0, pas, y, z] = W.tringle; this.lanternes = [-1, 1].map((s) => Array.from({ length: LANTERNES }, (_, i) => { const q = this.obj("lanterne", this.s, { ombre: false }); q.position.set(s * (x0 + i * pas), y + 0.07, z); return q; }));
    this.boites = [-1, 1].map((s, i) => { const q = this.obj("boite", this.s, { mat: this.teintee(i ? "#1f7f83" : "#c9462c", "#fff2d8") }); q.position.set(s * 0.33, W.y, -0.68); q.rotation.y = s * -0.3; return q; }); this.reglettes = [0, 1, 2].map(() => this.obj("reglette", this.s, { ombre: false })); this.feu = this.obj("flamme", this.s, { ombre: false, mobile: true }); this.feu.visible = false;
    const noms = ["arbre", "buisson", "poteau", "arbre", "case", "buisson", "arbre", "poteau", "buisson", "arbre"]; (r.r.niveau === "legere" ? noms.slice(0, 6) : noms).forEach((n, i) => { const x = this.obj(n, this.s, { ombre: false, mobile: true }), z2 = n === "poteau" ? -4.4 : n === "buisson" ? -3.6 - (i % 3) : -7 - ((i * 37) % 9); x.scale.setScalar(n === "arbre" ? 0.9 + (i % 3) * 0.3 : 1); this.dehors.push({ o: x, z: z2, x: i * 5.4 }); }); this.pret();
  }
  protected override sol(x: number, z: number) { return Math.abs(x) < W.l && z < W.pres && z > W.loin ? W.y : 0; }
  private get moiI() { return this.m.me ?? this.m.seats[0]!.i; }
  private get face() { const f = this.m.me === null ? this.w.joueurs[this.moiI]?.face ?? null : this.w.face; return f; }
  /** Celui d'en face : un élève, un guerrier, ou le contrôleur. */
  private vis(): Commis { const f = this.face, g = f === null ? undefined : this.gens.get(f); if (g) { if (this.autre_) this.autre_.g.visible = false; return g; } if (!this.autre_) { const look = (f === null ? undefined : this.m.seats.find((s) => s.i === f)?.look) ?? CONTROLEUR, a = new Commis(this.packs.gens, look, this.c, this.r.r.fin, 91); a.jambes = true; a.ombre(this.r.r.niveau === "haute"); this.s.add(a.g); this.autre_ = a; } this.autre_.g.visible = true; return this.autre_; }
  protected poste(k: number) {
    const i = [...this.rang.entries()].find(([, q]) => q === k)?.[0] ?? this.moiI, siege = (s: 1 | -1, c = 0, z = -0.22) => ({ p: V(c + s * 0.74, 0, z), vers: V(c + s * 0.16, 0, z + 1.0) }); if (k === 0) return siege(-1); if (i === this.face) return siege(1);
    const l = [...this.rang.keys()].filter((q) => q !== this.moiI && q !== this.face), n = l.indexOf(i), c = [[-2.75, 1], [2.75, -1], [-2.75, -1], [2.75, 1]] as const, [x, s] = c[n % 4]!; return n < 4 ? siege(s, x) : { p: V(x * 1.3, 0, 1.1), vers: V(0, 0, 1) };
  }
  private get R() { return this.w.mienne?.rangs.length ?? 1; }
  private x(r: number, R = this.R) { return R === 1 ? 0 : W.rangs[r]!; }
  /** Où est couchée la `i`-ième allumette de la rangée, comptée depuis nous. */
  private slot(r: number, i: number, n: number, R = this.R, v = V()) { const pas = Math.min(W.pas * (R === 1 ? 1 : 1.35), (W.pres - 0.2 + 0.5) / Math.max(1, n - 1)); return v.set(this.x(r, R), W.y + 0.004, W.pres - 0.14 - i * pas); }
  /** L'autre table, en petit, près de la vitre. */
  private loin(r: number, i: number, R: number, v = V()) { return v.set((i - 2.5) * (R === 1 ? 0.075 : 0.09) - (R === 1 ? 0.18 : 0), W.y + 0.004, R === 1 ? -0.85 : -0.74 - r * 0.1); }
  places() { const w = this.w.mienne, libre = !this.issue; return (w?.rangs ?? [0]).map((n, r) => this.placeDe(this.slot(r, this.R === 1 ? 1 : 0.6, n).add(V(0, 0.03, 0)), this.R === 1 ? 0.24 : 0.13, libre && n > 0)); }
  protected override choisi(pick: unknown) { return (pick as Pick)?.rang ?? null; }
  protected pose() { if (this.issue) return; this.rangeGens(); const v = this.vis(); for (const [i, a] of this.gens) a.assis = [...this.rang.keys()].filter((q) => q !== this.moiI && q !== this.face).indexOf(i) < 4; v.assis = true; if (v === this.autre_) { const q = { p: V(0.74, 0, -0.22), vers: V(0.16, 0, 0.78) }; v.place(q.p); v.face(q.vers, true); } if (this.joue_) return; this.volants.clear(); this.feu.visible = false; this.porte_ = false; const g = this.packs.objets.geo; this.lanternes.forEach((l, c) => l.forEach((x, i) => { x.geometry = g[i < this.w.lanternes[c]! ? "lanterne-feu" : "lanterne"]!; })); this.reglettes.forEach((x, r) => { x.visible = r < this.R; x.position.set(this.x(r), W.y, -0.06); x.scale.set(this.R === 1 ? 1.45 : 0.62, 1, 0.96); }); }

  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", f = this.champ.bind(this), e = this.viseur?.force ?? 0; if (q) return L ? { p: V(0.9, 1.75, 2.7), c: V(-0.35, 1.02, -0.15), f: f(1.35, 0.8, 3.1) } : { p: V(0.2, 1.8, 2.5), c: V(-0.56, 1.1, -0.2), f: f(0.62, 0.72, 2.9) };
    return L ? { p: V(0.5, 2.1, 3.5 - e * 0.2), c: V(0.28, 1.04, -0.15), f: f(1.7, 1.0, 3.7) } : { p: V(0, 2.5, 3.55 - e * 0.2), c: V(0, 1.02, -0.05), f: f(0.93, 1.15, 3.9, 24, 68) };
  }
  private vueFin(): Camera { const a = this.moi ?? this.gens.get(this.moiI)!, p = a.g.position, L = this.large, q = Math.sin(this.t * 0.22) * 0.25; return this.issue === "gagne" ? { p: V(p.x + 1.2 + q, 1.5, p.z + 2.5), c: V(p.x + 0.12, L ? 1.2 : 1.24, p.z), f: this.champ(0.64, L ? 0.72 : 0.85, 2.7) } : { p: V(p.x + 1.3 + q, 1.45, p.z + 2.2), c: V(p.x + 0.1, L ? 1.1 : 1.14, p.z), f: this.champ(0.6, L ? 0.66 : 0.8, 2.6) }; }
  protected bouge(dt: number, t: number) {
    const w = this.w, pick = this.m.pick as Pick, at = this.accroche ?? pick?.rang ?? null, f = this.viseur?.force ?? 0, choix = !this.joue_ && !this.issue, R = this.R, k = 1 - Math.exp(-dt * 9), vus = new Set<string>(); let n = 0; this.saut *= Math.exp(-dt * 3.5);
    const met = (cle: string, but: Vector3, e: V3, ry: number, dx = 0) => { vus.add(cle); let p = this.vus.get(cle); if (!p) this.vus.set(cle, (p = but.clone())); p.lerp(but, k); if (this.volants.has(cle) || n >= 72) return; M.compose(P.copy(p).setX(p.x + dx), Q.setFromAxisAngle(HAUT, ry), S.set(...e)); this.tas.setMatrixAt(n++, M); };
    (w.mienne?.rangs ?? []).forEach((c, r) => { const prend = at === r ? Math.min(c, pick?.rang === r ? pick.prend : 1) : 0; for (let i = 0; i < c; i++) { const on = choix && i < prend, b = this.slot(r, i, c, R, V()); if (on) b.y += 0.035 + Math.sin(t * 5 + i) * 0.006 * this.b; if (this.saut > 0.02) b.y += Math.abs(Math.sin(t * 21 + i)) * 0.03 * this.saut; met(`m${r}.${i}`, b, R === 1 ? [1.45, 1.35, 1.35] : [0.62, 1, 1], 0, on ? Math.sin(t * 24) * 0.05 * f + 0.05 : 0); } });
    (w.autre?.rangs ?? []).forEach((c, r) => { for (let i = 0; i < c; i++) met(`a${r}.${i}`, this.loin(r, i, w.autre!.rangs.length, V()), R === 1 ? [0.44, 0.8, 0.8] : [0.24, 0.7, 0.7], 1.5708); }); for (const c of [...this.vus.keys()]) if (!vus.has(c)) this.vus.delete(c);
    this.tas.count = n; this.tas.instanceMatrix.needsUpdate = true;
    const moi = this.gens.get(this.moiI), vis = this.vis(); for (const a of new Set([...this.gens.values(), vis])) { if (choix) { const mien = a === moi, prepare = mien && at !== null && (f > 0.02 || this.ph === "question" || pick); a.passe(prepare ? (this.ph === "question" ? "cogite" : "cueille") : mien ? "attable" : a === vis ? (Math.sin(t * 0.3) > 0.75 ? "cogite" : "attable") : a.i % 2 ? "cogite" : "attable"); a.force += ((prepare ? 0.4 + f * 0.6 : 0) - a.force) * (1 - Math.exp(-dt * 6)); a.vise.lerp(mien ? (at !== null ? this.slot(at, 1, 5) : V(0.3, 1.1, 2)) : a === vis ? (Math.sin(t * 0.23) > 0.6 ? V(0, W.y, -0.2) : V(-0.15, 1.15, 1.9)) : V(a.g.position.x * 0.8, 1.1, 1.4), 1 - Math.exp(-dt * 4)); } a.avance(dt, t); }
    // le train : il berce, et la campagne file
    const roule = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 3.7) * 0.5; this.lanternes.forEach((l, c) => l.forEach((x, i) => { x.rotation.z = (Math.sin(t * 2.1 + i * 0.3 + c) * 0.07 + roule * 0.02) * this.b; })); const v = 6.5 * (this.o.reduced ? 0.25 : 1); for (const d of this.dehors) { const u = (((d.x + t * v) % 54) + 54) % 54; d.o.position.set(u - 27, -1.35, d.z); d.o.rotation.y = d.x; }
    if (this.feu.visible) { const p = this.porte_ && moi ? moi.main(V()) : null; if (p) this.feu.position.copy(p).add(V(0.02, 0.1, 0.02)); this.flamme += dt; this.feu.scale.set(1 + Math.sin(t * 23) * 0.12, 1.15 + Math.sin(t * 17) * 0.16, 1); } moi?.prend(this.issue === "gagne" ? this.packs.objets.geo["lanterne-feu"]! : this.porte_ ? this.packs.objets.geo.allumette! : null); if (moi?.tient.children[0]) { const q = moi.tient.children[0]!; if (this.issue === "gagne") { q.scale.setScalar(1.25); q.rotation.set(0, 0, 0); q.position.set(0, 0.0, 0.02); } else { q.scale.setScalar(0.5); q.rotation.set(0, 0, 1.5708); q.position.set(0, 0.06, 0); } }
  }
  protected override async arrive() { const v = this.vueDe(), L = this.large; await this.plan({ p: V(-0.9, 1.5, 1.0), c: V(0.5, 1.5, -6), f: L ? 52 : 62 }, { p: V(-0.3, 1.9, 2.4), c: V(0.1, 1.3, -1.6) }, 1700, doux); this.o.sound("bois"); await this.va(v, 1000, doux); }

  // ───── récits ─────
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], me = this.moiI, a = this.gens.get(me)!, vis = this.vis(), f = this.face, nw = n.world as Vue, pick = this.m.pick as Pick, apres = nw.mienne?.rangs, avant = this.w.autre?.rangs ?? [];
    this.joue_ = true; this.conduit(); this.accroche = null; const mien = ev.find((e) => e.s === me && (e.k === "retire" || e.k === "main-tremble")), lui = ev.find((e) => (f === null ? e.s === undefined : e.s === f) && (e.k === "retire" || e.k === "main-tremble")), feuMoi = ev.some((e) => e.k === "lanterne" && e.s === me), feuLui = ev.some((e) => e.k === "lanterne" && (f === null ? e.s === undefined : e.s === f));
    if (mien?.k === "main-tremble") await this.maladresse(a, "cueille", { d: 2.4, cote: 0.1, x: 0.12, haut: 1.14, lache: () => { this.saut = 1; const p = this.slot(pick?.rang ?? 0, 0, 5); this.fumee(p, 3, GRIS, 0.3); this.o.sound("bois"); } }); else if (mien) { const r = pick?.rang ?? Math.max(0, (this.w.mienne?.rangs ?? []).findIndex((x) => x >= (mien.n ?? 1))); this.prises[0] += mien.n ?? 0; await this.retire(a, "m", r, mien.n ?? 1, 0, feuMoi, true); } this.conduit();
    if (lui?.k === "main-tremble") { void this.va(this.portrait(vis, 2.3, -0.3, 1.1), 420); await this.an.attend(300); vis.passe("rate"); this.o.sound("rate"); await this.an.attend(700, true); } else if (lui) { const c = avant.findIndex((x, r) => (apres?.length === avant.length ? x - apres[r]! === (lui.n ?? 0) && x > 0 : x > 0)), r = c >= 0 ? c : Math.max(0, avant.findIndex((x) => x >= (lui.n ?? 1))); this.prises[1] += lui.n ?? 0; await this.retire(vis, "a", r, lui.n ?? 1, 1, feuLui, false); }
    for (const e of ev) if (e.s !== undefined && e.s !== me && e.s !== f && (e.k === "lanterne" || e.k === "main-tremble")) this.gens.get(e.s)?.passe(e.k === "lanterne" ? "fier" : "rate");
    await this.retenue(ev, V(0, 1.7, 0)); if (this.fini(n)) await this.cloture(n);
  }
  /** Une, deux ou trois allumettes quittent la rangée. La dernière de toutes s'enflamme, et une lanterne avec elle. */
  private async retire(a: Commis, cote: "m" | "a", r: number, n: number, c: 0 | 1, feu: boolean, gros: boolean) {
    const L = this.large, s = c ? 1 : -1, boite = this.boites[c]!.position.clone().add(V(0, 0.09, 0)), vers = cote === "m" ? this.slot(r, 1, 5) : V(0, W.y, -0.85); a.vise.copy(vers); a.passe("cueille"); void this.va(gros ? (L ? { p: V(0.7, 1.55, 2.3), c: V(-0.16, 0.98, -0.15), f: 44 } : { p: V(0.3, 1.75, 2.3), c: V(-0.16, 1.0, -0.15), f: 58 }) : L ? { p: V(-0.7, 1.6, 2.2), c: V(0.25, 1.0, -0.4), f: 44 } : { p: V(-0.35, 1.8, 2.3), c: V(0.22, 1.02, -0.4), f: 58 }, 460);
    await this.an.joue(gros ? 340 : 240, (u) => { a.force = u; }, sort); const petit = cote === "a" || this.R > 1; this.dis("retire", vers.clone().add(V(0, 0.34, 0)), n, a.i === 91 ? undefined : a.i);
    for (let i = 0; i < n; i++) { const cle = `${cote}${r}.${i}`, de = this.vus.get(cle)?.clone() ?? vers.clone(), x = this.obj("allumette", this.s, { mobile: true }), der = feu && i === n - 1; this.volants.add(cle); x.scale.setScalar(petit ? 0.62 : 1.2); if (der) { this.s.remove(x); break; } const arc = lance(de, boite, 0.42); this.o.sound("papier"); void this.an.joue(440, (u) => { arc(u, x.position); x.rotation.set(0, u * 5, u * 9); x.scale.setScalar((petit ? 0.62 : 1.2) * (1 - u * 0.45)); }, entre).then(() => { this.s.remove(x); this.o.sound("bois"); this.boites[c]!.position.y = W.y; this.frappe(boite, 0.1); }); await this.an.attend(gros ? 190 : 120); }
    await this.an.attend(gros ? 300 : 180); if (!feu) { a.passe("fier"); a.vise.copy(this.cur.p); await this.an.attend(gros ? 620 : 420, true); return; }
    // on la craque
    const k = Math.min(LANTERNES, c === 0 && this.m.me !== null ? this.w.lanternes[0] + 1 : this.w.lanternes[1] + 1) - 1, l = this.lanternes[c]![k]!, p = a.g.position; a.vise.set(p.x - s * 0.3, 1.0, p.z + 0.5); a.passe("craque"); void this.va(L ? { p: V(p.x - s * 1.3, 1.5, 1.75), c: V(p.x - s * 0.1, 1.24, -0.2), f: 42 } : { p: V(p.x - s * 0.7, 1.55, 1.95), c: V(p.x - s * 0.06, 1.26, -0.2), f: 54 }, 420); await this.an.joue(420, (u) => { a.force = u; }); const q = a.main(V()); this.o.sound("allume"); this.eclats(q, 20, 2.2, FEU); this.lumiere(q, 7, FEU); this.secoue(0.1); this.feu.visible = true; if (gros) this.porte_ = true; else this.feu.position.copy(q).add(V(0, 0.1, 0)); await this.an.attend(260);
    a.passe("tendfeu"); const h = l.position.clone().add(V(0, -0.2, 0.05)); a.vise.copy(h); const de = this.feu.position.clone(); void this.va(L ? { p: V(h.x * 0.4 - s * 0.5, 1.7, 1.7), c: V(h.x * 0.85, 1.62, -0.5), f: 42 } : { p: V(h.x * 0.6 - s * 0.3, 1.75, 1.9), c: V(h.x * 0.9, 1.6, -0.5), f: 52 }, 520); await this.an.attend(300); this.porte_ = false; await this.an.joue(340, (u) => { this.feu.position.lerpVectors(de.setY(Math.max(de.y, 1.3)), h, u); }, doux); this.feu.visible = false; l.geometry = this.packs.objets.geo["lanterne-feu"]!; this.o.sound("cloche"); this.lumiere(h, 9, FEU); this.onde(h, FEU, 2.2, 0.5); this.eclats(h, 14, 1.4, FEU); this.dis("lanterne", h.clone().add(V(0, 0.34, 0)), undefined, a.i === 91 ? undefined : a.i); void this.an.joue(500, (u) => { l.scale.setScalar(1 + Math.sin(u * 3.14) * 0.3); }); a.passe("fier"); a.vise.copy(this.cur.p); await this.an.attend(gros ? 950 : 700, true); l.scale.setScalar(1);
  }
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.gens.get(this.moiI)!, l = w.lanternes, gagne = this.m.me === null || l[0] > l[1] || (l[0] === l[1] && this.prises[0] > this.prises[1]), v = this.vis(); this.issue = gagne ? "gagne" : "perdu"; this.w.lanternes = l; const g = this.packs.objets.geo; this.lanternes.forEach((q, c) => q.forEach((x, i) => { x.geometry = g[i < l[c]! ? "lanterne-feu" : "lanterne"]!; })); a.passe(gagne ? "brandit" : "baille"); a.vise.set(a.g.position.x + 1.2, 1.3, 2.4); v.passe(gagne ? "applaudit" : "fier"); v.vise.copy(a.g.position).add(V(0, 1.1, 0));
    this.o.sound(gagne ? "victoire" : "defaite"); if (gagne) void this.confettis(FETE, V(-0.6, -2.6, 0.2), 4); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(0.9, 0.6, 1)), c: q.c.clone().add(V(0.5, 0.1, 0)), f: q.f + 4 }, q, 1600);
  }
  protected override libere() { this.tas.dispose(); this.autre_?.detruit(); }
}
type V3 = [number, number, number];
