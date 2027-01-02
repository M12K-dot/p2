import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, type Mesh } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, elan, entre } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait } from "../trois-d/types";
import type { Commis } from "./commis";
import { FETE, OR, SceneComptoir, type Packs } from "./commun";
import { PUITS_CLAIR } from "./lieux";
import { Monnaie } from "./monnaie";
import { PUITS as P } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.TravailView; type Pick = { tache: number; pour: "ardoise" | "outil" | "corde" } | null;
const FER = new Color(1, 0.8, 0.45), EAU = new Color(0.6, 0.95, 0.95), VOIES = [[0, P.z], [-1.4, -1.0], [1.4, -1.0], [-0.72, -1.75], [0.72, -1.75], [-1.5, -0.4], [1.5, -0.4], [0, -1.9]] as const;
type Nacelle = { g: Group; cable: Mesh; poulie: Mesh };
/**
 * Le Travail forcé, en volume. Au fond d'un puits de pierre blonde, chacun dans sa nacelle : on choisit une tâche sur la tablette, on
 * tourne la manivelle, et la paie fait monter vers le jour. Un outil gardé reste accroché au bord. Un raté : le treuil dérape, on ne redescend pas.
 */
export class TravailScene extends SceneComptoir<Vue> {
  protected override jambes = true; private nacelles = new Map<number, Nacelle>(); private tablette = new Group(); private postes: Mesh[]; private treuil: Mesh; private outils: Mesh[]; private argent: Monnaie; private saut = [0, 0, 0, 0]; private tour = 0; private fil: Mesh; private haubans: Mesh; private quitte = false; private tenu: string | null = null;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, PUITS_CLAIR); this.s.add(this.tablette); this.obj("tablette", this.tablette, { mobile: true }); this.postes = P.taches.map(([x, z], i) => { const q = this.obj(`tache-${i}`, this.tablette, { mobile: true }); q.position.set(x, P.tablette, z); q.rotation.y = -x * 0.5; return q; }); this.haubans = this.obj("haubans", this.tablette, { mobile: true }); this.treuil = this.obj("treuil", this.tablette, { mobile: true }); this.treuil.position.set(...P.treuil);
    this.outils = [0, 1, 2].map((k) => { const q = this.obj(`outil-${k}`, this.tablette, { mobile: true }); q.position.set([-0.5, 0, 0.5][k]!, P.tablette - 0.2, 0.79 - [0.085, 0, 0.085][k]!); q.visible = false; return q; }); this.fil = this.obj("cable", this.s, { ombre: false }); this.fil.visible = false; this.argent = new Monnaie(this.s, packs.objets, this.mat, r.r.niveau === "legere" ? 30 : 60, (x, z) => this.sol(x, z), () => this.o.sound("jeton")); this.pret();
  }
  protected override sol(x: number, z: number) { const a = this.moi; return a && !this.dehors && Math.abs(x) < 0.95 && z > 0.3 && z < 0.8 ? a.g.position.y + P.tablette : Math.hypot(x, z) > P.r - 0.1 && z < 1 ? 0.39 : P.eau - 1; }
  private get dehors() { const i = this.m.me; return i !== null && !!this.w.joueurs[i]?.dehors; }
  private haut(solde: number) { return P.fond * Math.min(1, Math.max(0, -solde / this.w.fond)); }
  private lieuDe(k: number, solde: number) { if (solde < 0) { const [x, z] = VOIES[k % 8]!; return V(x, this.haut(solde), z); } const a = [0, -0.55, 0.55, -1.0, 1.0, -1.4, 1.4, 0.28][k % 8]!, r = P.r + 0.72; return V(Math.sin(a) * r, 0.02, -Math.cos(a) * r); }
  protected poste(k: number) { const i = [...this.rang.entries()].find(([, q]) => q === k)?.[0] ?? this.m.me ?? 0, p = this.lieuDe(k, this.w.joueurs[i]?.solde ?? -this.w.fond); return { p, vers: V(p.x * 0.4, 0, p.z + 5) }; }
  places() { const libre = !this.issue; return this.postes.map((q) => this.placeDe(this.tablette.position.clone().add(q.position).add(V(0, 0.13, 0.02)), 0.17, libre)); }
  protected override choisi(pick: unknown) { return (pick as Pick)?.tache ?? null; }
  private nacelle(i: number) { let n = this.nacelles.get(i); if (!n) { const g = new Group(); this.s.add(g); this.obj("nacelle", g, { mobile: true }); n = { g, cable: this.obj("cable", this.s, { ombre: false }), poulie: this.obj("poulie", this.s) }; this.nacelles.set(i, n); } return n; }
  /** La nacelle suit son passager ; la corde se tend jusqu'à la poulie. */
  private suit(i: number, p: { x: number; y: number; z: number }) { const n = this.nacelle(i), t = this.t, b = Math.sin(t * 0.9 + i * 1.7) * 0.014 * this.b; n.g.position.set(p.x, p.y, p.z); n.g.rotation.set(Math.sin(t * 0.7 + i) * 0.01 * this.b, 0, b); const y = p.y + 2.33; n.cable.position.set(p.x, y, p.z - 0.12); n.cable.scale.set(1, Math.max(0.05, P.poutre - 0.25 - y), 1); n.poulie.position.set(p.x, P.poutre - 0.24, p.z - 0.12); n.poulie.rotation.z = -p.y * 7; }
  protected pose() { if (this.issue) return; this.rangeGens(); if (this.joue_) return; this.quitte = false; this.argent.efface(); this.outils.forEach((x, k) => { x.visible = k < this.w.outils && !this.dehors; }); for (const [i, a] of this.gens) { const k = this.rang.get(i)!, j = this.w.joueurs[i]; if (!j || j.dehors) { const [x, z] = VOIES[k % 8]!; this.suit(i, { x, y: -2.1, z }); } else this.suit(i, a.g.position); const n = this.nacelle(i); n.g.visible = n.cable.visible = n.poulie.visible = i !== this.m.me || !j?.dehors; } this.poseTablette(); }
  private poseTablette() { const a = this.moi ?? [...this.gens.values()][0]; if (!a) return; const d = this.dehors; this.tablette.position.copy(a.g.position); if (d) this.tablette.position.y += -0.35 + 0.02; this.tablette.visible = this.issue !== "gagne" && !this.quitte; }

  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", a = this.moi ?? [...this.gens.values()][0], y = a?.g.position.y ?? P.fond, z = a?.g.position.z ?? 0, d = this.dehors, h = d ? y - 0.3 : y, f = this.champ.bind(this), e = this.viseur?.force ?? 0;
    if (q) return L ? { p: V(-0.5, h + 1.85, z + 3.3), c: V(0, h + 1.02, z), f: f(1.4, 0.85, 3.3) } : { p: V(-0.3, h + 1.9, z + 3.2), c: V(0, h + 1.12, z), f: f(0.86, 0.95, 3.2) };
    return L ? { p: V(0, h + 2.2, z + 4.3 - e * 0.25), c: V(0, h + 1.0, z), f: f(1.6, 1.15, 4.3) } : { p: V(0, h + 2.5, z + 4.1 - e * 0.25), c: V(0, h + 0.95, z), f: f(1.02, 1.35, 4.1, 24, 66) };
  }
  private vueFin(): Camera { const a = this.moi ?? [...this.gens.values()][0]!, p = a.g.position, L = this.large, q = Math.sin(this.t * 0.22) * 0.35; return this.issue === "gagne" ? { p: V(p.x + 0.9 + q, p.y + 1.25, p.z + 2.7), c: V(p.x - 0.02, p.y + (L ? 1.08 : 1.2), p.z), f: this.champ(0.6, L ? 0.85 : 1.1, 2.9) } : { p: V(p.x + q * 0.25, p.y + 1.75, p.z + 2.7), c: V(p.x, p.y + (L ? 1.18 : 1.3), p.z), f: this.champ(0.62, L ? 0.78 : 1.0, 2.8) }; }
  protected bouge(dt: number, t: number) {
    const pick = this.m.pick as Pick, at = this.accroche ?? pick?.tache ?? null, f = this.viseur?.force ?? 0, choix = !this.joue_ && !this.issue, d = this.dehors;
    this.postes.forEach((x, i) => { const on = choix && at === i ? 1 : 0; this.saut[i]! *= Math.exp(-dt * 4); const s = x.scale.x + ((on ? 1.18 + Math.sin(t * 5) * 0.015 * this.b : 1) - x.scale.x) * (1 - Math.exp(-dt * 10)); x.scale.setScalar(s); x.position.y = P.tablette + on * 0.03 + Math.abs(Math.sin(t * 13)) * 0.09 * this.saut[i]! + (on ? Math.abs(Math.sin(t * 15)) * 0.03 * f : 0); });
    if (choix) for (const [i, a] of this.gens) { const moi = i === this.m.me, j = this.w.joueurs[i], tourne = moi && !d && at !== null && (f > 0.02 || this.ph === "question"); a.passe(j?.dehors ? (moi && at !== null ? "hisse" : moi ? "tablette" : "hisse") : tourne ? "manivelle" : moi ? "tablette" : i % 2 ? "manivelle" : "tablette"); a.force = tourne ? (this.ph === "question" ? 0.12 : f) : moi ? 0 : 0.1 + 0.1 * Math.max(0, Math.sin(t * 0.6 + i)); a.vise.lerp(moi && at !== null && !tourne ? this.tablette.position.clone().add(this.postes[at]!.position) : moi ? this.cur.p : V(a.g.position.x * 0.4, a.g.position.y + 1.6 + Math.sin(t * 0.4 + i * 2) * 0.6, 4), 1 - Math.exp(-dt * 5)); }
    const a = this.moi; if (a && a.posture === "manivelle") this.tour += dt * (1.5 + a.force * 9); this.treuil.rotation.z = this.tour; this.treuil.visible = this.haubans.visible = !d;
    for (const [i, x] of this.gens) { const o = this.packs.objets.geo; x.prend(this.tenu && x === a ? o[this.tenu]! : null); if (x.g.position.y < -0.02) this.suit(i, x.g.position); x.avance(dt, t); } this.poseTablette(); this.argent.avance(dt);
  }
  protected override async arrive() { const v = this.vueDe(), L = this.large, y = (this.moi?.g.position.y ?? P.fond); if (this.dehors) { await this.va(v, 900, doux); return; } await this.plan({ p: V(0.6, 3.6, 5.2), c: V(0, 1.2, -3), f: L ? 50 : 60 }, { p: V(0.5, 1.2, 5.0), c: V(0, -2.2, -1) }, 1100, doux); this.o.sound("verrou"); await this.va({ ...v, p: v.p.clone().setY(y + 2.8) }, 1500, doux); await this.va(v, 400, doux); }

  // ───── récits ─────
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], moi = this.m.me, a = this.moi, w = n.world as Vue, k = (e: SceneEvent) => ["tache-ratee", "outil", "corde", "corde-libre", "remonte"].includes(e.k), mien = ev.find((e) => e.s === moi && moi !== null && k(e)), parti = new Set<number>(); this.joue_ = true; this.conduit(); this.accroche = null;
    if (mien && a) {
      if (mien.k === "tache-ratee") await this.maladresse(a, this.dehors ? "hisse" : "manivelle", { d: 3.0, cote: 0.16, lache: () => { this.saut[mien.t ?? 0] = 1; this.tour -= 1.4; this.eclats(this.tablette.position.clone().add(V(...P.treuil)), 9, 1.4, FER); this.o.sound("bois"); } });
      else if (mien.k === "outil") await this.garde(a, mien); else if (mien.k === "remonte") await this.grimpe(a, mien, w.joueurs[moi!]!.solde); else { if (mien.o !== undefined) parti.add(mien.o); await this.tend(a, mien, w); } this.conduit();
    }
    const autres = ev.filter((e) => e.s !== undefined && e.s !== moi && this.gens.has(e.s) && k(e)); if (autres.length) { const ys = [...autres.map((e) => this.gens.get(e.s!)!.g.position.y), ...(a ? [a.g.position.y] : [])], bas = Math.min(...ys), haut = Math.max(...ys), y = (bas + haut) / 2 + 1.05, L = this.large, d = 5.6; void this.va({ p: V(0, y + 1.1, d), c: V(0, y, -0.9), f: Math.min(76, this.champ(1.7, (haut - bas) / 2 + (L ? 1.25 : 1.75), d)) }, 700); await this.an.attend(380); await Promise.all(autres.map(async (e, i) => { await this.an.attend(i * 140); const x = this.gens.get(e.s!)!; if (e.k === "remonte") { x.passe("manivelle"); this.dis("remonte", this.dessus(x), e.n ?? 0, e.s!); await this.glisse(x, this.haut(w.joueurs[e.s!]!.solde), 800); x.passe("fier"); } else if (e.k === "outil") { x.passe("fier"); this.dis("outil", this.dessus(x), undefined, e.s!); this.o.sound("tampon"); } else if (e.k === "tache-ratee") x.passe("rate"); else { x.passe("hisse"); const q = e.o === undefined ? null : this.gens.get(e.o); if (q && e.o !== undefined && !parti.has(e.o)) { this.dis("corde", this.dessus(q), e.n ?? 0, e.o); await this.glisse(q, this.haut(w.joueurs[e.o]!.solde), 800); } } })); await this.an.attend(420, true); }
    for (const e of ev) if (e.k === "dehors" && this.gens.has(e.s!)) await this.sort_(this.gens.get(e.s!)!, e.s === moi);
    await this.retenue(ev, V(0, (a?.g.position.y ?? 0) + 2, 0)); if (this.fini(n) || w.joueurs.every((j) => j.dehors)) await this.cloture(n);
  }
  private async glisse(a: Commis, y: number, ms: number) { const y0 = a.g.position.y; if (y0 > -0.01) return; await this.an.joue(ms, (u) => { a.g.position.y = y0 + (Math.min(-0.03, y) - y0) * u; }, doux); }
  /** La tâche finie, le jeton tombe dans le treuil, et les pierres défilent jusqu'au prochain palier. */
  private async grimpe(a: Commis, e: SceneEvent, solde: number) {
    const p = a.g.position, L = this.large, q = this.postes[e.t!]!, o = this.tablette.position.clone().add(q.position), y1 = Math.min(-0.03, this.haut(solde)), h = y1 - p.y; void this.va(L ? { p: V(-0.9, p.y + 1.6, 2.9), c: V(0.05, p.y + 1.08, 0.1), f: 42 } : { p: V(-0.5, p.y + 1.7, 3.0), c: V(0.02, p.y + 1.14, 0.1), f: 52 }, 420); this.saut[e.t!] = 1; a.passe("tablette"); a.vise.copy(o); this.o.sound("tampon"); this.eclats(o.clone().add(V(0, 0.15, 0)), 12, 1.4, OR); await this.an.attend(320); const c = this.tablette.position.clone().add(V(...P.treuil)); this.argent.jaillit(o.clone().add(V(0, 0.2, 0)), 5, this.rnd, { f: 0.5, large: 0.1, vers: V((c.x - o.x) * 2, 0, (c.z - o.z) * 2) }); this.lumiere(c, 4, OR); await this.an.attend(240);
    a.passe("manivelle"); a.vise.set(p.x, y1 + 2.6, 2.2); this.o.sound("verrou"); const y0 = p.y, ms = 900 + Math.min(900, h * 420); void this.va(L ? { p: V(-1.0, y1 + 0.7, 3.2), c: V(0.05, y1 + 1.2, 0), f: 48 } : { p: V(-0.55, y1 + 0.75, 3.4), c: V(0.02, y1 + 1.24, 0), f: 58 }, ms, doux); this.dis("remonte", this.dessus(a, 0.3), e.n ?? 0, a.i); await this.an.joue(ms, (u) => { p.y = y0 + h * u; a.force = Math.sin(Math.min(1, u * 1.05) * Math.PI); }, doux); this.o.sound("monte"); this.secoue(0.12); a.passe("fier"); a.vise.copy(this.cur.p); await this.an.attend(650, true);
  }
  /** La paie devient un outil : il descend du ciel au bout d'un fil, et reste accroché au bord. */
  private async garde(a: Commis, e: SceneEvent) {
    const p = a.g.position, L = this.large, k = Math.min(2, (e.n ?? 1) - 1), nom = `outil-${k}`, o = this.obj(nom, this.s, { mobile: true }), main = p.clone().add(V(0.3, 1.52, 0.3)), h = main.clone().add(V(0, 2.4, 0)); void this.va(L ? { p: V(0.9, p.y + 1.6, 2.7), c: V(0.1, p.y + 1.3, 0.1), f: 42 } : { p: V(0.5, p.y + 1.6, 2.8), c: V(0.08, p.y + 1.36, 0.1), f: 52 }, 480); this.saut[e.t!] = 1; this.o.sound("papier"); a.passe("tablette"); a.vise.copy(h); this.fil.visible = true; await this.an.joue(620, (u) => { o.position.lerpVectors(h, main, u); o.scale.setScalar(1.5); o.rotation.y = (1 - u) * 6; this.fil.position.copy(o.position).add(V(0, 0.2, 0)); this.fil.scale.set(0.5, 4, 0.5); }, elan); this.fil.visible = false; this.s.remove(o); this.tenu = nom; a.passe("epaule"); this.o.sound("tampon"); this.lumiere(main, 5, OR); this.eclats(main, 14, 1.8, FER); this.dis("outil", this.dessus(a, 0.3)); a.vise.copy(this.cur.p); await this.an.attend(1050, true); this.tenu = null; this.outils[k]!.visible = true; this.outils[k]!.scale.setScalar(1.6); void this.an.joue(300, (u) => { this.outils[k]!.scale.setScalar(1.6 - 0.6 * u); }, entre); a.passe("fier"); await this.an.attend(260);
  }
  /** Du bord, on hisse la nacelle la plus basse. */
  private async tend(a: Commis, e: SceneEvent, w: Vue) {
    const b = e.o === undefined ? null : this.gens.get(e.o), p = a.g.position, L = this.large; a.passe("hisse"); this.o.sound("verrou"); this.fil.visible = !!b; const fil = () => { if (!b) return; const q = b.g.position, h = p.clone().add(V(0.02, 1.02, 0.36)), y = q.y + 2.3; this.fil.position.set(q.x, y, q.z - 0.1); const d = h.clone().sub(this.fil.position); this.fil.scale.set(1, d.length(), 1); this.fil.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }; fil(); if (b) a.vise.copy(b.g.position).add(V(0, 1.5, 0));
    void this.va(L ? { p: V(1.4, 2.6, 1.6), c: V(0, 0.3, -2.3), f: 52 } : { p: V(0.8, 3.0, 2.2), c: V(0, 0.2, -2.3), f: 58 }, 520); await this.an.attend(420); if (b) { const y0 = b.g.position.y, y1 = Math.min(-0.03, this.haut(w.joueurs[e.o!]!.solde)); b.passe("hisse"); b.vise.copy(p).add(V(0, 1.4, 0)); this.dis("corde", this.dessus(a, 0.3), e.n ?? 0, a.i); void this.an.attend(260).then(() => this.va({ p: V(0.5, y1 + 2.4, 4.4), c: V(b.g.position.x * 0.5, y1 + 1.2, b.g.position.z), f: L ? 44 : 54 }, 700, doux)); await this.an.joue(1100, (u) => { b.g.position.y = y0 + (y1 - y0) * u; fil(); }, doux); b.passe("salue"); } this.fil.visible = false; this.fil.quaternion.identity(); a.passe("fier"); await this.an.attend(520, true);
  }
  /** Le bond hors de la nacelle, par-dessus la margelle. */
  private async sort_(a: Commis, mien: boolean) {
    const k = this.rang.get(a.i)!, p = a.g.position, vers = this.lieuDe(k, 0), L = this.large; if (p.y < -0.05) await this.glisse(a, -0.03, 300); if (mien) void this.va(L ? { p: V(1.6, 1.9, 1.9), c: V(0, 1.1, -1.7), f: 48 } : { p: V(1.0, 2.0, 2.1), c: V(0, 1.15, -1.7), f: 58 }, 480); await this.an.attend(mien ? 260 : 60); const de = p.clone().setY(0.0), arc = lance(de, vers, 1.0); a.passe("vole"); this.o.sound("papier"); if (mien) { this.quitte = true; this.an.ralentit(0.55, 320); } await this.an.joue(mien ? 620 : 420, (u) => { arc(u, p); p.y = Math.max(0, p.y); }, (u) => u); p.copy(vers); a.passe("recoit"); this.o.sound("chute"); this.dis("dehors", this.dessus(a), undefined, a.i); if (mien) { this.secoue(0.2); this.onde(vers.clone().add(V(0, 0.06, 0)), EAU, 2.4, 0.4); await this.an.attend(360); a.passe("soulage"); a.vise.copy(this.cur.p); void this.confettis(FETE, V(0, -1.2, -2.6), 2); await this.an.attend(900, true); }
  }
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.moi ?? [...this.gens.values()][0]!, gagne = this.m.me === null || !!w.joueurs[this.m.me]?.dehors; this.issue = gagne ? "gagne" : "perdu"; if (gagne) { a.place(V(0, 0.06, -5.0)); a.face(V(0.6, 0, 2), true); this.tenu = "fleur"; a.passe("respire"); a.vise.set(0.5, 1.6, 0); let k = 0; for (const [i, x] of this.gens) if (x !== a) { if (w.joueurs[i]?.dehors) { x.place(V([-1.5, 1.5, -2.3, 2.3, -0.9][k % 5]!, 0.08, -6.4 - (k % 2) * 0.5)); x.face(V(0, 0, 0), true); x.passe(k % 2 ? "soulage" : "applaudit"); x.vise.set(0, 1.4, 0); k++; } else x.passe("tablette"); } } else { a.passe("accoude"); a.vise.set(0.3, a.g.position.y + 3.2, 2.4); for (const [i, x] of this.gens) if (x !== a) x.passe(w.joueurs[i]?.dehors ? "adieu" : "manivelle"); }
    this.o.sound(gagne ? "victoire" : "defaite"); if (gagne) void this.confettis(FETE, V(0, -1.4, -5), 5); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(1.5, gagne ? 1.2 : -0.5, 1.2)), c: q.c.clone().add(V(0, gagne ? 0.3 : 1.2, -0.5)), f: q.f + 4 }, q, 1700);
  }
  protected override libere() { this.argent.detruit(); }
}
