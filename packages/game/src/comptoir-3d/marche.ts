import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, elan, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Visee } from "../trois-d/types";
import type { Commis } from "./commis";
import { FETE, OR, POUSSIERE, SceneComptoir, type Packs } from "./commun";
import { PLACE } from "./lieux";
import { Monnaie } from "./monnaie";
import { ETAL, hautCours } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.MarcheView; type Pick = { t: number; garde: boolean } | null;
const TONS = ["#d8472b", "#4a33a8", "#2f8f4a", "#1f7f8c", "#f2b327"], VENDRE = 5, GARDER = 6;
/**
 * Le Marché fluctuant, en volume. Sur la place, à midi, cinq paniers et cinq mâts : la bague monte quand une marchandise se fait
 * rare, descend quand tout le monde la vend. On porte son panier sur la balance, ou au coffre. Un raté : le fruit roule et revient.
 */
export class MarcheScene extends SceneComptoir<Vue> {
  protected override jambes = true; private paniers: Mesh[]; private bagues: Mesh[]; private stocks: Mesh[]; private fleau: Mesh; private plats: Mesh[]; private haut: Mesh; private lots: Mesh[]; private couffin: Mesh; private fruit: Mesh; private argent: Monnaie; private cours: number[]; private penche = 0; private pencheV = 0; private ouvert = 0; private pris: number | null = null; private tinte = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, PLACE); const E = ETAL; this.cours = this.w.etals.map((e) => e.cours);
    this.paniers = E.paniers.map((p, k) => { const x = this.obj(`tas-${k}`, this.s, { mobile: true }); x.position.set(p[0], p[1] + 0.075, p[2]); return x; }); this.bagues = TONS.map((c) => this.obj("bague", this.s, { mobile: true, mat: this.teintee(c, c) })); this.stocks = E.paniers.map((p) => { const x = this.obj("stock-1", this.s); x.position.set(p[0] - Math.sign(p[0]) * 0.0, p[1], p[2] + 0.235); x.visible = false; return x; });
    const b = new Group(); b.position.set(...E.balance); this.s.add(b); this.obj("balance", b); this.fleau = this.obj("fleau", b, { mobile: true }); this.fleau.position.y = 0.33; this.plats = [-1, 1].map((s) => { const x = this.obj("plat", b, { mobile: true }); x.position.set(s * 0.2, 0.32, 0); return x; });
    const c = new Group(); c.position.set(...E.coffre); c.rotation.y = 0.12; this.s.add(c); this.obj("coffre", c); this.haut = this.obj("coffre-haut", c); this.lots = [0, 1, 2, 3, 4].map((k) => { const x = this.obj(`lot-${k}`, this.s, { mobile: true }); x.visible = false; return x; }); this.couffin = this.obj("couffin"); this.couffin.visible = false; this.fruit = this.obj("fruit", this.s, { mobile: true }); this.fruit.visible = false;
    this.argent = new Monnaie(this.s, packs.objets, this.mat, r.r.niveau === "legere" ? 40 : 80, (x, z) => this.sol(x, z), (k) => { if (this.t > this.tinte) { this.tinte = this.t + 0.07; this.o.sound(k > 0.5 ? "jeton" : "touche"); } }); this.pret();
  }
  protected override sol(x: number, z: number) { return Math.abs(x) < 1.25 && z > -0.2 && z < 1.18 ? (z < 0.28 ? ETAL.haut : ETAL.y) : 0; }
  protected poste(k: number) { const l: [number, number, number][] = this.large ? [[0, 0, -0.56], [-2.62, 0, -2.86], [2.62, 0, -2.86], [-1.2, 0, -5.3], [1.4, 0, -5.5], [-3.2, 0, -2.6], [3.2, 0, -2.6], [0.1, 0, -4.4]] : [[0, 0, -0.56], [-1.5, 0, -2.5], [1.5, 0, -2.5], [-1.0, 0, -5.2], [1.2, 0, -5.4], [-0.3, 0, -3.6], [2.6, 0, -2.9], [0.4, 0, -6]]; const p = V(...l[k % l.length]!); return { p, vers: V(p.x * 0.5, 0, p.z + 4) }; }
  private source(k: number) { const p = ETAL.paniers[k]!; return V(p[0], p[1] + 0.13, p[2]); }
  private cible(garde: boolean) { const p = garde ? ETAL.coffre : ETAL.balance; return V(p[0], p[1] + (garde ? 0.14 : 0.18), p[2]); }
  /** Les cinq paniers, puis la balance, puis le coffre. */
  places() { const libre = !this.issue; return [...ETAL.paniers.map((_, k) => this.placeDe(this.source(k), 0.17, libre, true)), this.placeDe(this.cible(false), !this.large && this.W < 380 ? 0.27 : 0.19, libre), this.placeDe(V(ETAL.coffre[0], ETAL.coffre[1] + 0.05, ETAL.coffre[2] + 0.06), 0.19, libre && this.w.round < this.w.rounds)]; }
  protected override choisi(pick: unknown) { const p = pick as Pick; return p ? (p.garde ? GARDER : VENDRE) : null; }
  override vise(v: Visee | null) { if (!v) { this.pris = null; return super.vise(null); } if (this.pris === null) { let b = 60; this.places().forEach((p, i) => { const d = Math.hypot(p.x - v.x0, p.y - v.y0) - p.r * 0.5; if (p.vu && p.source && d < b) { b = d; this.pris = i; } }); } return super.vise(v); }
  protected pose() {
    if (this.issue) return; this.rangeGens(); const w = this.w; if (this.joue_) return; this.argent.efface(); this.cours = w.etals.map((e) => e.cours); this.fruit.visible = false;
    w.etals.forEach((e, k) => { const s = this.stocks[k]!; s.visible = e.stock > 0; if (e.stock) s.geometry = this.packs.objets.geo[`stock-${Math.min(3, e.stock)}`]!; this.lots[k]!.visible = false; this.paniers[k]!.scale.setScalar(1); });
  }
  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", f = this.champ.bind(this); if (q) return L ? { p: V(0, 2.1, 3.5), c: V(0, 1.16, 0.1), f: f(1.5, 0.85, 3.5) } : { p: V(0, 2.15, 3.2), c: V(0, 1.2, 0.2), f: f(0.95, 0.9, 3.1) };
    return L ? { p: V(0, 2.5, 4.2), c: V(0, 1.42, -0.4), f: f(1.9, 1.15, 4.2) } : { p: V(0, 2.75, 3.75), c: V(0, 1.3, -0.1), f: f(1.14, 1.3, 3.7, 24, 70) };
  }
  private vueFin(): Camera { const a = this.moi ?? [...this.gens.values()][0]!, p = a.g.position, L = this.large, q = Math.sin(this.t * 0.25) * 0.3; return this.issue === "gagne" ? { p: V(p.x + 0.8 + q, 1.45, p.z + 3.4), c: V(p.x, L ? 1.25 : 1.5, p.z), f: this.champ(0.7, L ? 1.0 : 1.25, 3.3) } : { p: V(p.x - 0.5 + q, 1.95, p.z + 2.9), c: V(p.x, L ? 1.35 : 1.55, p.z), f: this.champ(0.62, L ? 0.72 : 0.95, 2.9) }; }
  protected bouge(dt: number, t: number) {
    const w = this.w, pick = this.m.pick as Pick, at = this.pris ?? pick?.t ?? null, cible = this.viseur && this.pris !== null ? this.accroche : pick ? (pick.garde ? GARDER : VENDRE) : null, choix = !this.joue_ && !this.issue;
    w.etals.forEach((e, k) => { const b = this.bagues[k]!, p = ETAL.paniers[k]!, s = p[0] > 0.1 ? 1 : p[0] < -0.1 ? -1 : 1, vif = w.caravane === k ? 1 : 0; b.position.set(p[0] + (Math.abs(p[0]) < 0.1 ? 0.27 : ETAL.mat[0] * s), p[1] + hautCours(this.cours[k]!) + 0.0, p[2] - 0.16); b.scale.set(1 + vif * 0.35, 1 + vif * 0.35, 1); b.rotation.y = (s < 0 ? Math.PI : 0) + Math.sin(t * 2.2 + k) * 0.18 * this.b; if (choix) { const on = at === k, x = this.paniers[k]!; const porte = on && (this.pris !== null || this.ph === "question" || !!pick); x.visible = !porte; const l = this.lots[k]!; l.visible = porte; if (porte) { const f = this.pris !== null && this.viseur ? this.auSol(this.viseur.x, this.viseur.y, 1.28) : null, but = f ? V(Math.max(-1.1, Math.min(1.1, f.x)), 1.24, Math.max(0.1, Math.min(1.1, f.z))) : this.ph === "question" ? V(0.02, 1.34, 0.22) : this.source(k).add(V(0, 0.16 + Math.sin(t * 3) * 0.015 * this.b, 0.05)); if (l.userData.vu) l.position.lerp(but, 1 - Math.exp(-dt * 16)); else l.position.copy(this.source(k)); l.rotation.y = Math.sin(t * 1.4) * 0.2; l.scale.setScalar(1.12); } l.userData.vu = porte; } });
    this.ouvert += ((choix && cible === GARDER ? 1 : 0) - this.ouvert) * (choix ? 1 - Math.exp(-dt * 8) : 0); this.haut.rotation.x = -this.ouvert * 1.5; { const v = (choix && cible === VENDRE ? 0.16 : this.charge) + Math.sin(t * 1.6) * 0.03 * this.b; this.pencheV += ((v - this.penche) * 60 - this.pencheV * 5) * Math.min(dt, 0.03); this.penche += this.pencheV * Math.min(dt, 0.03); this.fleau.rotation.z = this.penche; this.plats.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(Math.cos(this.penche) * 0.2 * s, 0.32 + Math.sin(this.penche) * 0.2 * s, 0); p.rotation.z = Math.sin(t * 2 + i) * 0.02; }); }
    if (choix) for (const [i, a] of this.gens) { const moi = i === this.m.me; a.vise.lerp(moi ? (at === null ? V(0, 1.4, 3) : this.lots[at]!.position) : V(a.g.position.x * 0.4, 1.5, 3), 1 - Math.exp(-dt * 4)); a.passe(moi ? (at !== null ? "porte" : "etale") : i % 3 === 0 ? "evente" : i % 3 === 1 ? "harangue" : "etale"); }
    for (const a of this.gens.values()) a.avance(dt, t); if (this.issue === "gagne") { const a = this.moi ?? [...this.gens.values()][0]!; a.tete.getWorldPosition(this.couffin.position).add(V(0, 0.235, 0)); this.couffin.rotation.set(0, a.g.rotation.y, Math.sin(t * 2.4) * 0.05); } this.argent.avance(dt);
  }
  private charge = 0;
  protected override async arrive() { const v = this.vueDe(); await this.plan({ p: V(-2.6, 4.2, 1.2), c: V(0.8, 3.2, -9), f: v.f }, { p: V(-0.4, 3.3, 3.2), c: V(0, 1.9, -3) }, 1700, doux); await this.va(v, 1100, doux); }

  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], moi = this.m.me, a = this.moi, L = this.large, w = n.world as Vue, mien = ev.find((e) => e.s === moi && moi !== null && ["caisse-fermee", "depose", "vend"].includes(e.k)); this.joue_ = true; this.conduit(); this.accroche = null; for (const [k, l] of this.lots.entries()) if (k !== mien?.t) { l.visible = false; this.paniers[k]!.visible = true; }
    if (mien && a) await (mien.k === "caisse-fermee" ? this.roule(a, mien.t!) : this.porte(a, mien)); this.conduit();
    // la place s'anime : chacun vend, garde ou rate
    const autres = ev.filter((e) => e.s !== undefined && e.s !== moi && this.gens.has(e.s) && ["caisse-fermee", "depose", "vend"].includes(e.k)); void this.va(L ? { p: V(0, 2.3, 3.4), c: V(0, 1.5, -2.6), f: 44 } : { p: V(0, 2.5, 3.0), c: V(0, 1.5, -2.8), f: 58 }, 700); await Promise.all(autres.map(async (e, i) => { await this.an.attend(260 + i * 150); const x = this.gens.get(e.s!)!; if (e.k === "caisse-fermee") { x.passe("rate"); return; } x.passe(e.k === "vend" ? "harangue" : "fier"); if (e.k === "vend") { const o = x.g.position.clone().add(V(0.1, 1.15, 0.7)); this.argent.jaillit(o, 7, this.rnd, { f: 0.7, large: 0.4, or: 0.4 }); this.dis("gain", this.dessus(x), e.n ?? 0, e.s!); this.o.sound("jeton"); } })); await this.an.attend(autres.length ? 620 : 120, true);
    // la cloche de midi : les cours bougent, bague après bague
    await this.an.attend(60); void this.va(L ? { p: V(0, 1.95, 3.1), c: V(0, 1.32, 0), f: 42 } : { p: V(0, 2.2, 3.1), c: V(0, 1.38, 0), f: this.champ(1.1, 1.0, 3.1) }, 620); this.o.sound("cloche"); await this.an.attend(560); const de = [...this.cours]; await Promise.all(w.etals.map(async (e, k) => { await this.an.attend(k * 130); const d = e.cours - de[k]!; if (d) { this.o.sound(d > 0 ? "monte" : "touche"); this.dis(d > 0 ? "monte" : "baisse", this.bagues[k]!.position.clone().add(V(0, 0.12, 0)), d); } await this.an.joue(520, (u) => { this.cours[k] = de[k]! + d * u; }, elan); })); await this.an.attend(560, true); await this.retenue(ev, V(0, 2, 0)); if (this.fini(n)) await this.cloture(n);
  }
  /** Mon panier va sur la balance, ou au coffre. */
  private async porte(a: Commis, e: SceneEvent) {
    const k = e.t!, l = this.lots[k]!, vend = e.k === "vend", but = this.cible(!vend), L = this.large; l.visible = true; this.paniers[k]!.visible = false; if (!l.userData.vu) l.position.copy(this.source(k)); l.userData.vu = true; a.vise.copy(but); a.passe("porte"); void this.va(L ? { p: V(but.x * 0.6, 1.75, 2.9), c: V(but.x * 0.5, 1.26, 0.2), f: 42 } : { p: V(but.x * 0.7, 1.9, 2.7), c: V(but.x * 0.5, 1.32, 0.2), f: 50 }, 520); if (!vend) void this.an.joue(300, (u) => { this.ouvert = u; }); const de = l.position.clone(), c = lance(de, but.clone().add(vend ? V(-0.2, 0.02, 0) : V(0, 0.02, 0)), 0.4); await this.an.joue(560, (u) => { c(u, l.position); l.scale.setScalar(1.12 - u * (vend ? 0.42 : 0.5)); l.rotation.y += 0.05; }); this.o.sound(vend ? "jeton" : "bois");
    if (!vend) { await this.an.joue(260, (u) => { this.ouvert = 1 - u; l.position.y = but.y - u * 0.1; }); l.visible = false; this.secoue(0.16); this.o.sound("verrou"); this.fumee(but, 2, POUSSIERE, 0.2); this.dis("garde", but.clone().add(V(0, 0.25, 0)), e.n); const s = this.stocks[k]!; s.visible = true; s.geometry = this.packs.objets.geo[`stock-${Math.min(3, e.n ?? 1)}`]!; a.passe("fier"); await this.an.attend(780, true); this.paniers[k]!.visible = true; return; }
    this.charge = 0.3; const lots = Number(e.x ?? 1); this.pencheV += 3; if (lots > 1) { for (let i = 1; i < lots; i++) { const s = this.stocks[k]!, x = this.obj("stock-1", this.s, { mobile: true }), q = lance(s.position.clone(), but.clone().add(V(-0.2, 0.1 + i * 0.05, 0)), 0.5); if (i === 1) s.visible = false; await this.an.joue(300, (u) => { q(u, x.position); }); this.o.sound("bois"); this.pencheV += 2; void this.an.attend(900).then(() => this.s.remove(x)); } } await this.an.attend(180); l.visible = false; this.charge = 0; const o = but.clone().add(V(0.12, 0.06, 0)); this.frappe(o, 0.35 + lots * 0.1); this.lumiere(o, 4 + lots * 1.5, OR); this.o.sound("pluie"); this.argent.jaillit(o, Math.min(40, 10 + Math.round((e.n ?? 0) / 2)), this.rnd, { f: 0.72 + lots * 0.1, large: 0.5, or: 0.3 + lots * 0.15 }); this.dis("gain", o.clone().add(V(0, 0.35, 0)), e.n ?? 0, a.i); a.vise.copy(this.cur.p); a.passe("fier"); await this.an.attend(1150, true); this.paniers[k]!.visible = true;
  }
  /** Le panier bascule : un fruit roule sur l'étal, puis tout revient à sa place. */
  private async roule(a: Commis, k: number) { const l = this.lots[k]!, de = this.source(k); this.fruit.visible = false; await this.maladresse(a, "porte", { d: 2.5, cote: 0.14, lache: () => { l.visible = false; this.paniers[k]!.visible = true; this.fruit.visible = true; this.fruit.position.copy(a.main()).add(V(0, 0.05, 0.1)); this.lache(this.fruit, V(0.35, 1.1, 0.9), V(9, 1, -4), { r: 0.045, garde: true }); this.fumee(de, 1, POUSSIERE, 0.2); } }); this.conduit(); await this.an.attend(80); this.debris = this.debris.filter((d) => d.o !== this.fruit); this.fruit.visible = false; }
  /** La fin : le couffin plein sur la tête, une main pour le tenir, un pas de danse. Sinon, on s'évente, on range. */
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.moi ?? [...this.gens.values()][0]!, gagne = this.devant_(w.joueurs.map((j) => j.bourse)); this.issue = gagne ? "gagne" : "perdu"; for (const l of this.lots) l.visible = false; if (gagne) { a.place(V(0, 0, 2.3)); a.face(V(0.8, 0, 6), true); a.passe("portetete"); this.couffin.visible = true; for (const x of this.gens.values()) if (x !== a) { x.passe("applaudit"); x.vise.copy(a.g.position).add(V(0, 1.4, 0)); } a.vise.set(0.8, 1.5, 7); void this.confettis(FETE, V(0, -1, 2.2), 5); } else { a.passe("evente"); a.vise.set(0, 1.3, 4); for (const x of this.gens.values()) if (x !== a) x.passe("harangue"); }
    this.o.sound(gagne ? "victoire" : "defaite"); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(-1.4, 0.8, 1)), c: q.c.clone().add(V(0, 0.2, 0)), f: q.f + 3 }, q, 1600);
  }
  protected override libere() { this.argent.detruit(); }
}
export type { Vector3, Color };
