import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, elan, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait, Place, Visee } from "../trois-d/types";
import type { Commis } from "./commis";
import { FETE, OR, POUSSIERE, SceneComptoir, type Packs } from "./commun";
import { FLOTTANT } from "./lieux";
import { MARE as M } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.NoirView; type Pick = { verifie: number } | { donne: number; prend: number } | { achete: number } | null;
const FEU = new Color(1, 0.68, 0.28), VERT = new Color(0.3, 1, 0.5), ROUGE = new Color(1, 0.3, 0.18), FUMEE = new Color(0.42, 0.38, 0.46), FAITS = ["lampe-soufflee", "achete", "verifie", "troque"];
type Caisse = { g: Group; couvercle: Mesh; ruban: Mesh; tresor: Mesh; pouls: number; leve: number };
/**
 * Le Marché noir, en volume. La nuit, sur l'eau : on passe un billet au-dessus de la lampe et l'encre cachée paraît, on l'échange
 * contre un de ceux qui pendent à la corde, ou on noue un ruban sur une caisse. À l'aube, on les ouvre. Un raté : un souffle éteint la lampe.
 */
export class NoirScene extends SceneComptoir<Vue> {
  protected override jambes = true; private miens: Mesh[] = []; private pendus: Mesh[] = []; private caisses: Caisse[]; private lampe: Mesh; private flamme: Mesh; private mangue: Mesh; private feu = 1; private pris: number | null = null; private aube = 0; private encre = 0;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, FLOTTANT); this.caisses = Array.from({ length: 6 }, (_, k) => { const g = new Group(); g.position.copy(this.ou(k)); this.s.add(g); this.obj(`caisse-${k}`, g, { mobile: true }); const couvercle = this.obj("couvercle", g, { ombre: false }), ruban = this.obj("ruban", g, { ombre: false }), tresor = this.obj("tresor", g, { ombre: false }); couvercle.position.y = M.cote / 2; ruban.visible = tresor.visible = false; return { g, couvercle, ruban, tresor, pouls: 0, leve: 0 }; });
    this.lampe = this.obj("lampe"); this.lampe.position.set(...M.lampe); this.flamme = this.obj("flamme", this.s, { ombre: false, mobile: true }); this.mangue = this.obj("mangue"); this.mangue.visible = false; this.pret();
  }
  protected override sol(x: number, z: number) { return Math.abs(x) < 1.1 && z < 0.7 && z > -0.1 ? M.y : z > -0.8 && z < 1 ? 0 : M.eau - 0.1; }
  private ou(k: number) { return V((k - 2.5) * M.caisses[0], M.caisses[1], M.caisses[2]); }
  private ouBillet(i: number, n = this.w.billets.length) { return V((i - (n - 1) / 2) * (n > 2 ? 0.34 : 0.62), M.y + 0.06, M.billets + (n > 2 ? 0.06 : 0)); }
  private ouCorde(j: number, n = this.w.table.length) { const u = n > 1 ? j / (n - 1) - 0.5 : 0; return V(u * Math.min(1.9, n * 0.34), M.corde - 0.19 - 0.05 * (1 - 4 * u * u), M.cordeZ + 0.03); }
  private get surLampe() { return V(M.lampe[0], M.y + 0.44, M.lampe[2] + 0.06); }
  protected poste(k: number) { if (k === 0) return { p: V(0, 0, -0.42), vers: V(0, 0, 4) }; const l: [number, number][] = [[-1.95, -2.15], [1.95, -2.15], [0.78, -3.6], [-3.6, -4.15], [3.6, -4.15], [-2.7, -2.1], [2.8, -2.1], [0.9, -3.6]], [x, z] = l[(k - 1) % l.length]!; return { p: V(x, M.eau + 0.28, z), vers: V(x * 0.55, 0, 3) }; }
  /** Mes billets, ceux de la corde, les six caisses, puis la lampe. */
  places(): Place[] { const w = this.w, libre = !this.issue; return [...w.billets.map((_, i) => this.placeDe(this.ouBillet(i), 0.16, libre, true)), ...w.table.map((_, j) => this.placeDe(this.ouCorde(j), 0.14, libre)), ...this.caisses.map((c, k) => this.placeDe(c.g.position.clone().setZ(M.caisses[2] + M.cote / 2), 0.15, libre && !w.achats.includes(k))), this.placeDe(this.surLampe.add(V(0, 0.1, 0)), 0.17, libre)]; }
  protected override choisi(pick: unknown) { const p = pick as Pick, w = this.w, B = w.billets.length, T = w.table.length; return !p ? null : "verifie" in p ? p.verifie : "achete" in p ? B + T + p.achete : p.prend === undefined ? p.donne : B + p.prend; }
  override vise(v: Visee | null) { if (!v) { this.pris = null; return super.vise(null); } if (this.pris === null) { let b = 60; this.places().forEach((p, i) => { const d = Math.hypot(p.x - v.x0, p.y - v.y0) - p.r * 0.5; if (p.vu && p.source && d < b) { b = d; this.pris = i; } }); } return super.vise(v); }
  private geo(i: number) { const s = this.w.billets[i]?.su; return this.packs.objets.geo[s === null || s === undefined ? "billet" : s ? "billet-vrai" : "billet-faux"]!; }
  protected pose() {
    if (this.issue) return; this.rangeGens(); if (this.joue_) return; const w = this.w; this.feu = 1;
    while (this.miens.length < w.billets.length) this.miens.push(this.obj("billet", this.s, { mobile: true })); while (this.pendus.length < w.table.length) this.pendus.push(this.obj("billet-corde", this.s, { ombre: false }));
    this.miens.forEach((x, i) => { x.visible = i < w.billets.length; x.geometry = this.geo(i); x.scale.setScalar(1.1); }); this.pendus.forEach((x, j) => { x.visible = j < w.table.length; x.position.copy(this.ouCorde(j)); x.scale.setScalar(1.15); }); this.caisses.forEach((c, k) => { c.ruban.visible = w.achats.includes(k); });
  }
  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", f = this.champ.bind(this); if (q) return L ? { p: V(0.4, 1.95, 3.4), c: V(0, 1.36, 0), f: f(1.4, 0.85, 3.4) } : { p: V(0.2, 2.0, 3.2), c: V(0, 1.4, 0), f: f(0.8, 0.85, 3.2) };
    return L ? { p: V(0.5, 2.0, 4.2), c: V(0.36, 1.58, 0), f: f(1.8, 1.3, 4.2) } : { p: V(0.06, 2.0, 4.3), c: V(0, 1.24, 0.1), f: f(1.14, 1.35, 4.2, 24, 66) };
  }
  private vueFin(): Camera { const a = this.moi ?? [...this.gens.values()][0]!, p = a.g.position, L = this.large, q = Math.sin(this.t * 0.22) * 0.3; return this.issue === "gagne" ? { p: V(p.x - 0.9 + q, p.y + 1.35, p.z + 2.7), c: V(p.x + 0.03, p.y + (L ? 0.95 : 0.98), p.z), f: this.champ(0.66, L ? 0.8 : 0.98, 2.9) } : { p: V(0.5 + q, 1.95, 2.9), c: V(0, L ? 1.3 : 1.42, -0.2), f: this.champ(0.66, L ? 0.78 : 0.95, 3) }; }
  protected bouge(dt: number, t: number) {
    const w = this.w, p = this.m.pick as Pick, choix = !this.joue_ && !this.issue, B = w.billets.length, T = w.table.length, k = 1 - Math.exp(-dt * 11), at = this.accroche ?? this.choisi(p), doigt = this.pris !== null && this.viseur ? this.aDistance(this.viseur.x, this.viseur.y, this.cam.position.distanceTo(V(0, 1.2, 0.5))) : null;
    if (choix) { this.miens.forEach((x, i) => { if (i >= B) return; const tenu = doigt && this.pris === i, on = p && (("verifie" in p && p.verifie === i) || ("donne" in p && p.donne === i)), surL = tenu ? at === B + T + 6 : p && "verifie" in p && p.verifie === i && this.ph === "question", v = tenu ? (surL ? this.surLampe : doigt!) : surL ? this.surLampe : this.ouBillet(i).add(V(0, on ? 0.07 + Math.sin(t * 3) * 0.008 * this.b : 0, 0)); x.position.lerp(v, tenu ? 1 - Math.exp(-dt * 24) : k); const s = tenu || on ? 1.35 : 1.1; x.scale.setScalar(x.scale.x + (s - x.scale.x) * k); const pen = tenu || surL ? -0.15 : -0.62; x.rotation.x += (pen - x.rotation.x) * k; x.rotation.z += ((tenu ? Math.sin(t * 9) * 0.06 : 0) - x.rotation.z) * k; }); }
    this.pendus.forEach((x, j) => { if (this.joue_ && x.userData.vole) return; const on = choix && at === B + j ? 1 : 0; x.rotation.z = Math.sin(t * 1.5 + j * 1.3) * 0.09 * this.b; x.rotation.x = Math.sin(t * 1.1 + j) * 0.08 * this.b; const s = x.scale.x + ((on ? 1.45 : 1.15) - x.scale.x) * k; x.scale.setScalar(s); });
    this.caisses.forEach((c, i) => { const on = choix && at === B + T + i && !w.achats.includes(i) ? 1 : 0; c.pouls += (on - c.pouls) * k; const q = this.ou(i); if (!this.issue) { q.y += c.pouls * 0.05 + c.leve; q.z += c.pouls * 0.03; c.g.position.copy(q); c.g.scale.setScalar(1 + c.pouls * 0.1); c.g.rotation.y = Math.sin(t * 4) * 0.05 * c.pouls; } });
    this.encre *= Math.exp(-dt * 2); const fort = (choix && at === B + T + 6) || this.encre > 0.1 ? 1.5 : 1; this.flamme.visible = this.feu > 0.05; this.flamme.position.set(M.lampe[0], M.y + 0.11, M.lampe[2]); this.flamme.scale.set((1 + Math.sin(t * 21) * 0.1) * this.feu, (1.1 + Math.sin(t * 17) * 0.14) * this.feu * fort, 1);
    const B2 = [1, 0.86, 0.78]; if (this.aube > 0) { const a = this.aube; this.lieu.teinte.setRGB(1 + a * 1.5 * B2[0]!, 1 + a * 1.25 * B2[1]!, 1 + a * 0.95 * B2[2]!); }
    if (choix) for (const [i, a] of this.gens) { const moi = i === this.m.me; a.passe(moi ? (doigt ? "porte" : p && "verifie" in p && this.ph === "question" ? "scrute" : "comptoir") : i % 3 === 0 ? "scrute" : i % 3 === 1 ? "pagaie" : "chuchote"); a.force = 0; a.vise.lerp(moi ? (doigt ?? (at !== null && at < B + T ? (at < B ? this.ouBillet(at) : this.ouCorde(at - B)) : p && "achete" in p ? V(this.ou(p.achete).x, 0.7, 1.4) : this.cur.p)) : V(a.g.position.x * 0.3, 1.1, 2), 1 - Math.exp(-dt * 5)); }
    const moi = this.moi ?? [...this.gens.values()][0]; for (const a of this.gens.values()) a.avance(dt, t); if (this.issue === "gagne" && moi) { this.mangue.position.copy(moi.main(V())).add(V(0, 0.05, 0.03)); this.mangue.scale.setScalar(1.05); }
  }
  protected override async arrive() { const v = this.vueDe(), L = this.large; await this.plan({ p: V(-3.2, 2.6, 1.6), c: V(1.4, 1.7, -7), f: L ? 50 : 62 }, { p: V(-0.8, 2.4, 3.2), c: V(0.2, 1.5, -3) }, 1900, doux); this.o.sound("eau"); await this.va(v, 1000, doux); }

  // ───── récits ─────
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], me = this.m.me, a = this.moi, p = this.m.pick as Pick, w = this.w; this.joue_ = true; this.conduit(); this.accroche = null; const mien = ev.find((e) => e.s === me && me !== null && FAITS.includes(e.k));
    if (mien && a) { if (mien.k === "lampe-soufflee") await this.maladresse(a, "scrute", { d: 2.5, cote: 0.16, lache: () => { const L = V(...M.lampe).add(V(0, 0.26, 0)); void this.an.joue(260, (u) => { this.feu = 1 - u; }); this.fumee(L, 4, FUMEE, 0.3); for (const x of this.pendus) { x.rotation.z = 0.7; } void this.an.attend(700).then(() => this.an.joue(300, (u) => { this.feu = u; })); } }); else if (mien.k === "achete") await this.achete(a, mien.t!); else if (mien.k === "verifie") await this.verifie(a, p && "verifie" in p ? p.verifie : 0, ev.some((e) => e.k === "billet-vrai" && e.s === me)); else await this.troque(a, p && "donne" in p ? p.donne : 0, p && "prend" in p ? p.prend : 0); this.conduit(); }
    const autres = ev.filter((e) => e.s !== undefined && e.s !== me && this.gens.has(e.s) && FAITS.includes(e.k)); if (autres.length) { const L = this.large; void this.va(L ? { p: V(0.5, 2.0, 1.6), c: V(0, 1.1, -2.8), f: 52 } : { p: V(0.1, 2.3, 2.0), c: V(0, 1.05, -2.8), f: 62 }, 700); await this.an.attend(380); await Promise.all(autres.map(async (e, i) => { await this.an.attend(i * 140); const x = this.gens.get(e.s!)!; if (e.k === "lampe-soufflee") { x.passe("rate"); return; } x.passe("fier"); if (e.k === "achete") { this.dis("achete", this.dessus(x), e.t, e.s!); this.o.sound("jeton"); } else if (e.k === "verifie") this.lumiere(this.dessus(x, -0.2), 3, FEU); })); await this.an.attend(560, true); }
    void w; await this.retenue(ev, V(0, 2, 0)); if (this.fini(n)) await this.cloture(n);
  }
  /** Le billet passe au-dessus de la flamme : l'encre cachée paraît, verte ou rouge. */
  private async verifie(a: Commis, i: number, vrai: boolean) {
    const x = this.miens[i]!, h = this.surLampe, L = this.large, de = x.position.clone(); a.vise.copy(h); a.passe("scrute"); void this.va(L ? { p: V(0.55, 1.6, 2.0), c: V(0.03, 1.36, 0), f: 40 } : { p: V(0.3, 1.65, 2.1), c: V(0, 1.36, 0), f: 50 }, 520); await this.an.joue(420, (u) => { x.position.lerpVectors(de, h, u); x.rotation.x = -0.62 + u * 0.5; x.scale.setScalar(1.1 + u * 0.35); }, doux); this.encre = 1.5; this.o.sound("allume"); void this.an.joue(700, () => { x.position.copy(h).add(V(Math.sin(this.t * 22) * 0.006, Math.sin(this.t * 9) * 0.01, 0)); this.encre = 1.5; }); await this.an.attend(640); x.geometry = this.packs.objets.geo[vrai ? "billet-vrai" : "billet-faux"]!; this.lumiere(h, 7, vrai ? VERT : ROUGE); this.onde(h, vrai ? VERT : ROUGE, 2.2, 0.5); this.eclats(h, 14, 1.4, vrai ? VERT : ROUGE); this.o.sound(vrai ? "cloche" : "tampon"); this.frappe(h, 0.3); this.dis(vrai ? "vrai" : "faux", h.clone().add(V(0, 0.34, 0))); await this.an.joue(260, (u) => { x.scale.setScalar(1.45 + Math.sin(u * 3.14) * 0.5); }); a.passe(vrai ? "fier" : "surpris"); a.vise.copy(this.cur.p); await this.an.attend(1000, true); const r = this.ouBillet(i); await this.an.joue(280, (u) => { x.position.lerpVectors(h, r, u); x.scale.setScalar(1.45 - u * 0.35); }, doux);
  }
  /** Mon billet part à la corde, l'autre en descend. */
  private async troque(a: Commis, i: number, j: number) {
    const x = this.miens[i]!, y = this.pendus[j]!, r = this.ouBillet(i), c = y.position.clone(), L = this.large; y.userData.vole = true; a.vise.copy(c); a.passe("porte"); void this.va(L ? { p: V(0.6, 1.9, 2.8), c: V(c.x * 0.4, 1.6, 0), f: 44 } : { p: V(0.3, 1.9, 3.0), c: V(c.x * 0.4, 1.58, 0), f: 54 }, 480); await this.an.attend(260); this.o.sound("papier"); const p1 = lance(x.position.clone(), c, 0.1), p2 = lance(c, r.clone().add(V(0, 0.1, 0)), 0.35); void this.an.joue(560, (u) => { p1(u, x.position); x.rotation.set(-0.6 + u * 0.6, u * 6.28, 0); }, sort); await this.an.attend(160); await this.an.joue(620, (u) => { p2(u, y.position); y.rotation.set(-u * 0.6, u * -6.28, Math.sin(u * 6) * 0.3); }, sort); this.o.sound("bois"); this.eclats(y.position, 10, 1.3, OR); this.onde(y.position.clone(), FEU, 1.6, 0.4); this.dis("troc", y.position.clone().add(V(0, 0.3, 0))); a.passe("fier"); a.vise.copy(y.position); await this.an.attend(820, true); y.userData.vole = false;
  }
  /** Une caisse se soulève, un ruban s'y noue. */
  private async achete(a: Commis, k: number) {
    const c = this.caisses[k]!, p = this.ou(k), L = this.large; a.vise.copy(p); a.passe("tamponne"); void this.va(L ? { p: V(p.x * 0.6 + 0.3, 1.2, 2.7), c: V(p.x * 0.7, 0.86, 0.5), f: 42 } : { p: V(p.x * 0.7 + 0.1, 1.35, 2.9), c: V(p.x * 0.6, 0.92, 0.4), f: 54 }, 480); await this.an.attend(240); this.o.sound("bois"); await this.an.joue(360, (u) => { c.leve = u * 0.2; }, elan); c.ruban.visible = true; await this.an.joue(260, (u) => { c.ruban.scale.setScalar(Math.max(0.01, u)); }, elan); this.o.sound("tampon"); const h = p.clone().add(V(0, 0.4, 0.1)); this.lumiere(h, 6, OR); this.eclats(h, 16, 1.6, OR); this.dis("achete", h.clone().add(V(0, 0.16, 0)), k); a.passe("fier"); await this.an.attend(760, true); await this.an.joue(260, (u) => { c.leve = (1 - u) * 0.2; }, entre); this.o.sound("bois"); this.fumee(p.clone().add(V(0, -0.1, 0.15)), 2, POUSSIERE, 0.2);
  }
  /** L'aube : le ciel rosit, les caisses achetées s'ouvrent l'une après l'autre. */
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.moi ?? [...this.gens.values()][0]!, L = this.large, l = this.m.me === null ? [] : w.achats, v = w.valeurs ?? []; void this.va(L ? { p: V(0.3, 2.4, 4.4), c: V(0, 1.7, -3), f: 46 } : { p: V(0.1, 2.5, 4.4), c: V(0, 1.7, -3), f: 60 }, 900); this.o.sound("cloche"); this.voile(1, 0.72, 0.5, 0.25); await this.an.joue(1500, (u) => { this.aube = u; }, doux); this.aube = 1;
    void this.va(L ? { p: V(0.4, 1.5, 3.2), c: V(0, 0.8, 0.5), f: 46 } : { p: V(0.1, 1.9, 3.4), c: V(0, 0.84, 0.5), f: 60 }, 600); a.passe("comptoir"); a.vise.set(0, 0.6, 1.2); await this.an.attend(460); let somme = 0; for (const k of l) { const c = this.caisses[k]!, x = v[k] ?? 0; somme += x; c.ruban.visible = false; c.tresor.visible = true; c.tresor.position.y = 0.02; c.tresor.scale.setScalar(0.3 + 0.8 * Math.min(1, x / 60)); this.o.sound("bois"); await this.an.joue(300, (u) => { c.couvercle.rotation.x = -u * 2.1; c.couvercle.position.set(0, M.cote / 2 + u * 0.02, -u * M.cote * 0.5); c.tresor.position.y = 0.02 + u * 0.09; }, elan); this.o.sound(x >= 40 ? "pluie" : "jeton"); this.eclats(c.g.position.clone().add(V(0, 0.25, 0)), 6 + Math.round(x / 5), 1.6, OR); this.dis("gain", c.g.position.clone().add(V(0, 0.42, 0)), x); await this.an.attend(420); }
    await this.an.attend(300, true); const moyenne = v.length ? (v.reduce((s, x) => s + x, 0) / v.length) * Math.max(1, w.achatsMax) : 60, gagne = this.m.me === null || somme >= moyenne; this.issue = gagne ? "gagne" : "perdu"; this.miens.forEach((x) => { x.visible = false; });
    if (gagne) { a.place(V(0.1, 0.34, 1.3)); a.face(V(-0.5, 0, 6), true); a.passe("croque"); a.vise.set(-0.9, 1.5, 4); this.mangue.visible = true; this.caisses.forEach((c, k) => { c.g.visible = Math.abs(this.ou(k).x - 0.1) > 0.34 || false; }); const siege = this.caisses.find((c) => !c.g.visible)!; siege.g.visible = true; siege.g.position.set(0.1, 0.36, 1.18); siege.g.scale.setScalar(1.7); siege.couvercle.rotation.x = 0; siege.couvercle.position.set(0, M.cote / 2, 0); siege.tresor.visible = false; for (const x of this.gens.values()) if (x !== a) x.passe("applaudit"); void this.confettis(FETE, V(0, -1.4, 1), 4); } else { a.passe("hausse"); a.vise.set(0.4, 1.3, 3); for (const x of this.gens.values()) if (x !== a) x.passe("pagaie"); }
    this.o.sound(gagne ? "victoire" : "defaite"); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(-1.2, 0.7, 1)), c: q.c.clone().add(V(0, 0.2, 0)), f: q.f + 4 }, q, 1600);
  }
}
export type { Vector3 };
