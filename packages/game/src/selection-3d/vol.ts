import type { VolView } from "@p2/pedagogy/client";
import { Color, type Mesh, type MeshStandardMaterial } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { BRAISE, CHAUX, CIEL, CITRON } from "./cratere";
import { SceneCratere, faitFace, lance, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

type Talent = VolView["bag"][number]["id"]; type Medaille = { m: Mesh; id: Talent; use: boolean };
const TEINTE: Record<Talent, Color> = { seche: new Color(1, 0.3, 0.08), miroir: new Color(0.4, 0.66, 1), ancre: new Color(0.7, 0.76, 0.9), rafale: new Color(0.3, 1, 0.84), plane: new Color(0.7, 0.55, 1), brouillard: new Color(0.7, 0.76, 0.84), souffle: new Color(1, 0.66, 0.16), crochet: new Color(1, 0.3, 0.56) };
/**
 * Vol de Talent : un combat vu de profil. Mes médaillons sont posés devant moi ; j'en glisse un sur l'autre pour
 * attaquer, sur moi pour garder. Le ballon nu marche aussi. Qui gagne le match arrache un médaillon.
 */
export class VolScene extends SceneCratere<VolView> {
  private miens: Medaille[] = []; private siens: Medaille[] = []; private eteint: MeshStandardMaterial;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) { super(r, packs, m, o, "arene"); const g = new Color(0.1, 0.1, 0.13); this.eteint = this.matiere({ couleurs: [g, g, g, g] }); this.pret(); }
  private get duo(): [number, number] | null { const a = this.m.me ?? 0, b = this.w.players[a]?.foe; return b === undefined ? null : [a, b]; }
  private get X() { return this.large ? 1.35 : 0.82; }
  private ou(k: number) { return V(k ? this.X : -this.X, 0, k ? -0.35 : 0.1); }
  private sac(l: Medaille[], bag: VolView["bag"]) { for (const x of l) this.s.remove(x.m); l.length = 0; for (const b of bag) { const m = this.piece(this.O[`t-${b.id}`]!, this.mat); this.s.add(m); l.push({ m, id: b.id, use: b.used }); } }
  protected pose() { const d = this.duo; if (!d) return; this.seuls(d); d.forEach((i, k) => { const a = this.joueur(i, k as 0 | 1); a.g.rotation.z = 0; a.place(this.ou(k)); a.face(this.ou(1 - k), true); a.vise.copy(this.ou(1 - k)).setY(1.4); a.passe("pret"); }); this.sac(this.miens, this.m.me === null ? [] : this.w.bag); this.sac(this.siens, this.w.theirs); this.balle.visible = this.m.me !== null; this.miens.forEach((x, i) => x.m.position.copy(this.rang(i + 1))); this.balle.position.copy(this.rang(0)); this.siens.forEach((x, i) => x.m.position.copy(this.haut(i))); }
  /** Ma rangée : le ballon d'abord, puis mes médaillons. */
  private rang(i: number) { const n = this.miens.length + 1, e = Math.min(this.large ? 0.66 : 0.5, (this.large ? 4 : 2.0) / n), x = (i - (n - 1) / 2) * e; return V(x, 0.34 - 0.06 * x * x, this.large ? 1.75 : 1.5); }
  private haut(i: number) { const n = this.siens.length, p = this.ou(1); return V(p.x + (i - (n - 1) / 2) * 0.34, 2.25, p.z); }
  /** L'autre, moi, le ballon, puis mes médaillons. */
  protected points(): Point[] { if (this.m.me === null || !this.duo) return []; return [{ p: this.ou(1).setY(1.2), r: 0.46, doux: true }, { p: this.ou(0).setY(1.2), r: 0.46, doux: true }, { p: this.rang(0), r: 0.25, source: true, nu: true }, ...this.miens.map((x, i) => ({ p: this.rang(i + 1), r: 0.27, source: true, nu: true, vu: !x.use }))]; }
  private get pris() { return (this.m.pick as { tech?: Talent | null } | null)?.tech ?? null; }
  protected override choisi(pick: unknown) { const a = (pick as { act?: string } | null)?.act; return a === "attaque" ? 0 : a === "garde" ? 1 : null; }
  protected override elan(a: Athlete) { a.passe(this.choisi(this.m.pick) === 1 ? "garde" : "vise"); }
  protected vue(): Camera { const L = this.large, f = this.champ.bind(this), at = this.accroche, x = at === 0 ? 0.16 : at === 1 ? -0.16 : 0; if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(-this.X - 1.25, 1.5, 2.5), c: V(-this.X + 0.45, 1.3, -0.1), f: f(1.3, 1.25, 2.9) }; return L ? { p: V(x - 0.3, 1.35, 5.7), c: V(x, 1.2, 0), f: f(2.9, 1.55, 5.6) } : { p: V(x - 0.25, 1.5, 5.9), c: V(x, 1.3, 0), f: f(1.38, 2.3, 5.8) }; }
  protected override anime(dt: number, t: number) {
    const k = 1 - Math.exp(-dt * 11), V0 = this.viseur; this.siens.forEach((x, i) => { if (x.m.userData.vol) return; x.m.position.lerp(this.haut(i).add(V(0, 0.03 * Math.sin(t * 1.6 + i), 0)), k); faitFace(x.m, this.cam); x.m.scale.setScalar(x.use ? 0.42 : 0.62); x.m.material = x.use ? this.eteint : this.mat; });
    const pris = this.pris, tenu = V0 && V0.force > 0.05; this.miens.forEach((x, i) => { if (x.m.userData.vol) return; const on = x.id === pris, p = this.rang(i + 1).add(V(0, (on ? 0.14 : 0) + 0.015 * Math.sin(t * 2 + i), on ? 0.05 : 0)); if (this.enJeu) p.y -= 1.4; x.m.position.lerp(p, k); faitFace(x.m, this.cam); x.m.rotation.x = -0.25; x.m.rotation.z = on && tenu ? 0.1 * Math.sin(t * 18) : 0; const e = (x.use ? 0.66 : on ? 1.06 : 0.9) * (this.large ? 1.05 : 0.84), s = x.m.scale.x; x.m.scale.setScalar(s + (e - s) * k); x.m.material = x.use ? this.eteint : this.mat; });
    if (!this.enJeu) { this.balle.position.lerp(this.rang(0).add(V(0, pris === null && this.m.pick ? 0.12 : 0, 0)), k); this.balle.rotation.y = t * 0.6; }
  }
  protected override depart() { return { p: V(-11, 3.4, -7), c: V(0, 0.6, 0) }; }
  protected override relais(): Partial<Camera> { return { p: V(0, 0.55, 3.4), c: V(0, 1.5, -0.4) }; }

  /** Le médaillon monte au-dessus de sa tête et s'ouvre. */
  private async montre(a: Athlete, k: 0 | 1, id: Talent, vif: boolean) { const l = k ? this.siens : this.miens, x = l.find((q) => q.id === id) ?? null, m = x?.m ?? this.piece(this.O[`t-${id}`]!, this.mat); if (!x) { m.position.copy(this.tete(a, 2.2)); this.s.add(m); } m.userData.vol = true; m.material = this.mat; const de = m.position.clone(), but = this.tete(a, 2.3).add(V(0, 0, 0.3)), c = TEINTE[id]; this.o.sound("monte"); a.passe("appelle"); if (!k) this.auraVers = 1; await this.an.joue(420, (q) => { m.position.lerpVectors(de, but, q); m.rotation.set(0, (1 - q) * 9, 0); m.scale.setScalar(0.8 + 0.9 * q); }, sort); if (vif) { this.choc(but, 0.55, c, "feu"); this.dis("technique", but.clone().add(V(0, 0.3, 0)), undefined, k ? this.duo![1] : this.duo![0]); } else { this.fumee(but, 7, new Color(0.3, 0.32, 0.38), 0.8); m.material = this.eteint; this.o.sound("rate"); } await this.an.attend(380); await this.an.joue(260, (q) => { m.scale.setScalar(1.7 * (1 - q) + 0.01); }, entre); m.userData.vol = false; if (x) x.use = true; else this.s.remove(m); }
  /** L'assaut d'un côté à l'autre, dans la couleur de la technique. */
  private async fonce(a: Athlete, b: Athlete, c: Color, fort: boolean, o: { garde?: boolean; n?: number }) {
    const p = a.g.position, q = b.g.position, s = Math.sign(q.x - p.x) || 1, de = p.clone(), but = V(q.x - s * 0.62, 0, q.z + 0.1); a.face(q); a.passe("court"); this.o.sound("pas"); await a.va(de.clone().lerp(but, 0.45), 7); a.passe("heurte"); const e = p.clone(), h = lance(e, but, fort ? 0.5 : 0.12); let lent = false; await this.an.joue(300, (k) => { h(k, p); this.jette({ p: p.clone().add(V(0, 0.95, 0)), v: V(-s * 0.4, 0, 0), vie: 0.32, taille: 0.3, c, sorte: 5 }); if (k > 0.55 && !lent) { lent = true; this.an.ralentit(0.25, 340); } }); const z = V(q.x - s * 0.3, 1.2, q.z + 0.2);
    this.choc(z, fort ? 0.7 : 0.45, c); if (o.garde) { b.passe("garde"); this.onde(z, CHAUX, 6); this.dis("repousse", this.tete(b)); } else { b.passe("recule"); b.humeur = "surpris"; this.voile(1, 0.9, 0.7, 0.18); void this.an.joue(420, (k) => { q.x += s * 0.012 * (1 - k); }, sort); this.poussiere(q, 6); this.dis("touche", this.tete(b), o.n); } await this.an.attend(360); b.humeur = null; const r = p.clone(); a.passe("recule"); void this.an.joue(380, (k) => { p.lerpVectors(r, de, k); }, sort).then(() => a.passe("pret"));
  }
  protected async recit(ev: SceneEvent[]) {
    const d = this.duo; if (!d) return; const A = this.gens.get(d[0])!, B = this.gens.get(d[1])!, G = [A, B] as const, f = this.champ.bind(this), L = this.large, de = (i: number, ks: string[]) => ev.find((e) => e.s === i && ks.includes(e.k)), ACT = ["touche", "garde", "bloque", "rate"]; this.balle.visible = false; void this.va({ p: V(-0.6, 1.2, L ? 4.5 : 4.9), c: V(0, 1.45, 0), f: f(this.X + 0.5, 1.4, 4.8) }, 420);
    for (const k of [1, 0] as const) { const e = de(d[k], ["technique", "eteinte"]); if (e) await this.montre(G[k], k, e.x as Talent, e.k === "technique"); }
    const a = de(d[0], ACT), b = de(d[1], ACT), c = (k: 0 | 1) => { const e = de(d[k], ["technique"]); return e ? TEINTE[e.x as Talent] : k ? CIEL : CITRON; }, fort = (k: 0 | 1) => !!de(d[k], ["technique"]) || (k ? b : a)!.n! > 3;
    if (a?.k === "touche" && b?.k === "touche") { // les deux touchent : le choc est au milieu
      const pa = A.g.position.clone(), pb = B.g.position.clone(); this.auraVers = 1; A.passe("court"); B.passe("court"); await Promise.all([A.va(pa.clone().lerp(pb, 0.3), 5), B.va(pb.clone().lerp(pa, 0.3), 5)]); A.passe("heurte"); B.passe("heurte"); await this.an.attend(200); this.an.ralentit(0.2, 420); const z = V(0, 1.2, 0.1); this.choc(z, 1, c(0)); this.lumiere(z, 30, c(1)); this.voile(1, 1, 0.9, 0.26); this.dis("nombre", this.tete(B), a.n); this.dis("nombre", this.tete(A), b.n); await this.an.attend(300); A.passe("recule"); B.passe("recule"); const qa = A.g.position.clone(), qb = B.g.position.clone(); await this.an.joue(420, (k) => { A.g.position.lerpVectors(qa, pa, k); B.g.position.lerpVectors(qb, pb, k); }, sort); this.poussiere(pa, 5); this.poussiere(pb, 5); await this.an.attend(260);
    } else for (const k of [1, 0] as const) { const e = k ? b : a, o = k ? a : b, X = G[k], Y = G[1 - k]!; if (!e) continue; if (e.k === "rate") { await this.rate(X, { ms: 480 }); continue; } if (!k) this.auraVers = 1; if (e.k === "touche" || e.k === "bloque") await this.fonce(X, Y, c(k), fort(k), { garde: e.k === "bloque" || o?.k === "garde", n: e.n }); else { X.passe("garde"); this.onde(V(X.g.position.x, 0.6, X.g.position.z), k ? CIEL : CITRON, 5); this.dis("garde", this.tete(X), e.n); await this.an.attend(300); } }
    const g = ev.find((e) => e.k === "gagne" && d.includes(e.s!)); if (g) { // le vol : le médaillon quitte l'un et vient se poser chez l'autre
      const k = g.s === d[0] ? 0 : 1, W = G[k]!, P = G[1 - k]!, v = ev.find((e) => e.k === "vole" && e.s === g.s); P.passe("tete"); W.passe("poing"); this.dis(k ? "perdu" : "manche", this.tete(W, 2.2)); this.o.sound(k ? "defaite" : "victoire"); await this.an.attend(460); if (v) { const id = v.x as Talent, m = this.piece(this.O[`t-${id}`]!, this.mat), p = this.tete(P, 1.3).add(V(0, 0, 0.35)), q = this.tete(W, 1.1).add(V(0, 0, 0.5)); m.position.copy(p); this.s.add(m); W.passe("tire"); this.o.sound("monte"); await this.an.joue(300, (x) => { m.scale.setScalar(0.3 + 1.1 * x); m.position.z = p.z + 0.25 * x; }, sort); const h = lance(m.position.clone(), q, 0.9); this.an.ralentit(0.6, 300); await this.an.joue(620, (x) => { h(x, m.position); m.rotation.y += 0.4; this.jette({ p: m.position.clone(), v: V(), vie: 0.45, taille: 0.2, c: TEINTE[id], sorte: 5 }); }, entre); m.rotation.y = 0; this.choc(q, 0.6, TEINTE[id], "feu"); W.passe("porte"); this.dis("vole", this.tete(W, 2.3), undefined, g.s); this.tourne(W, 0); W.vise.set(W.g.position.x, 1.5, 6); m.rotation.y = 0; const wx = W.g.position.x; void this.plan({ p: V(wx - 0.7, 1.2, 3.1), c: V(wx, 1.25, 0), f: f(0.95, 1.1, 3.1) }, { p: V(wx + 0.3, 1.3, 2.8), c: V(wx, 1.3, 0) }, 1100, sort); await this.an.attend(1150); this.s.remove(m); } }
    else if (ev.some((e) => e.k === "nul" && d.includes(e.s!))) { this.dis("nul", V(0, 2.3, 0)); A.passe("bras"); B.passe("bras"); await this.an.attend(700); }
  }
  protected override async bilan(g: boolean, next: SceneModel) { for (const x of [...this.miens, ...this.siens]) x.m.visible = false; await super.bilan(g, next); }
}
