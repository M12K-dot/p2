import type { sceaux } from "@p2/pedagogy/client";
import { Color, Group, InstancedMesh, MathUtils, Matrix4, MeshBasicMaterial, Quaternion, Vector3, Mesh } from "three";
import type { SceneEvent, SceneModel } from "../academie-des-sceaux/types";
import { Ressort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance } from "../trois-d/scene";
import type { Exorciste } from "./eleve";
import { ModeScene, type Cadre, type PacksMode, type Point } from "./mode";
import { DECOR_COUR } from "./lieux";
import { Sceau, TEINTES } from "./sceau";
import type { OptionsAcademie } from "./types";

type Vue = sceaux.TournoiView;
const CLAIRS = [new Color(0.16, 0.95, 0.74), new Color(1, 0.26, 0.52)], M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), P = new Vector3(), K = new Color(), VIES = 24, X = 1.5, Y = 2.42;
/**
 * Tournoi des écoles. D'abord la balance : on lance sa lumière dans un cerceau d'or, elle tombe dans le plateau de son école et
 * le fait descendre. Ensuite les champions se font face, cinq sceaux entre les mains ; les lampes au-dessus d'eux comptent leurs vies.
 */
export class TournoiScene extends ModeScene<Vue> {
  private balance = new Group(); private bras: Mesh; private plats: Group[]; private cerceaux: Mesh[]; private penche = new Ressort(0, 26, 3.4); private poids = 0; private marques: Sceau[]; private cinq: Sceau[]; private vies: InstancedMesh; private nv = [0, 0]; private foe: Exorciste | null = null; private socle: Mesh; private cote: 1 | -1; private or: MeshBasicMaterial; private gains: Mesh[];
  constructor(r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) {
    super(r, packs, m, o, DECOR_COUR); this.cote = (this.m.seats.find((s) => s.me)?.team ?? 0) ? 1 : -1; const j = (n: string) => this.piece(packs.jeu.geo[n]!, this.mat); this.bras = j("bras"); this.bras.position.y = Y; this.plats = [-1, 1].map((k) => { const g = new Group(); const x = j("plat"); x.position.y = -1.32; g.add(x); g.position.set(k * X, Y - 0.1, 0); return g; }); this.balance.add(j("pied"), this.bras, ...this.plats); this.balance.position.set(0, 0.28, -0.5); this.s.add(this.balance);
    this.socle = this.objet("socle", false); this.cerceaux = [0, 1].map(() => { const x = this.objet("cerceau"); x.castShadow = false; return x; }); this.marques = this.w.trials.map((t) => { const x = new Sceau(packs.sceaux, this.mat, 0, this.temps, false); x.montre(packs.jeu.geo[`signe-${t.kind}`]!, new Color(0xffe2a8)); this.s.add(x.g); return x; }); this.cinq = [0, 1, 2, 3, 4].map((k) => { const x = new Sceau(packs.sceaux, this.mat, k, this.temps); this.s.add(x.g); return x; });
    this.gains = this.plats.map((g, i) => { const x = new Mesh(packs.jeu.geo.vie!, this.tient(new MeshBasicMaterial({ color: CLAIRS[i]!.clone().multiplyScalar(1.1), toneMapped: false }))); x.position.y = -1.14; g.add(x); return x; }); this.or = this.tient(new MeshBasicMaterial({ toneMapped: false })); this.vies = new InstancedMesh(packs.jeu.geo.vie!, this.or, VIES); this.vies.frustumCulled = false; this.vies.setColorAt(0, K); this.s.add(this.vies); this.regard.set(0, 2.2, -0.4); this.tenue = ["pret", "recule", "tient"]; this.pose(); this.coupe();
  }
  private get groupe3() { return this.w.phase === "groupe"; }
  private get duel() { return this.w.mine === null ? undefined : this.w.duels[this.w.mine]; }
  private get autre() { const d = this.duel; return d ? (d.a === this.m.me ? d.b : d.a) : null; }
  private siege(k: number) { const d = k - 2, l = this.large; return l ? V(d * 0.66, 1.92 + d * d * 0.045, 4.05 - d * d * 0.07) : V(d * 0.405, 1.78 + d * d * 0.062, 4.3 - d * d * 0.05); }
  private trou(at: number) { const c = this.cote, l = this.large; return at === 0 ? V(c * X * (l ? 1 : 0.62), l ? 4.1 : 4.35, 0.35) : V(c * X * (l ? 1 : 0.62), 3.02, 1); }
  protected override pose() {
    if (this.issue) return; const g = this.groupe3, l = this.large, t = (k: number) => this.m.seats.filter((s) => s.team === k), moi = this.m.seats.find((s) => s.me), mien = moi?.team ?? 0;
    for (const a of this.eleves.values()) a.g.visible = false; this.foe = null;
    if (g) { const A = l ? [[0, 5.85], [-1.7, 4.3], [-2.7, 3.5], [-3.5, 2.6]] : [[0, 5.8], [-0.95, 4.2], [-1.6, 3.5], [-2.2, 2.6]], B = l ? [[1.9, 3.9], [2.8, 3.1], [3.5, 2.2], [1.2, 2.8]] : [[1.05, 3.9], [1.75, 3.1], [2.2, 2.2], [0.8, 2.6]], c = this.cote; this.range2(A.map(([x, z]) => [x! * (c < 0 ? 1 : -1), z!] as [number, number]), t(mien).sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 4)); this.range2(B.map(([x, z]) => [x! * (c < 0 ? 1 : -1), z!] as [number, number]), t(1 - mien).slice(0, 4)); for (const s of this.m.seats) { const a = this.eleves.get(s.i); if (a) a.g.visible = true; } }
    else { const o = this.autre, d = this.duel; if (moi && o !== null && d) { this.range2([[0, 5.85]], [moi]); this.range2([[0, 0]], [this.m.seats[o]!]); const f = (this.foe = this.eleves.get(o)!); f.place(V(0, this.large ? 1.08 : 1.28, -0.4), 0); f.vise.set(0, 1.5, 6); f.g.visible = this.moi!.g.visible = true; } else this.range2([[-1.2, 0.3], [1.2, 0.3]], this.m.seats.slice(0, 2)); }
    for (const a of this.eleves.values()) a.passe(this.tenue[0]); this.balance.visible = g; this.socle.visible = !g; this.socle.position.set(0, this.large ? 0 : 0.2, -0.4); for (const [k, c] of this.cerceaux.entries()) { c.visible = g; c.position.copy(this.trou(k)); c.scale.setScalar(k ? 0.56 : 0.42); } this.dispose(); this.mien.libre = true;
  }
  protected dispose() {
    const w = this.w, g = this.groupe3, l = this.large; this.marques.forEach((x, i) => { const t = w.trials[i]!, n = w.trials.length, actif = g && i === w.now; x.g.visible = g || l; x.place(V((i - (n - 1) / 2) * (l ? 0.72 : 0.5), l ? 5.25 : 5.75, -1.2), (l ? 0.24 : 0.19) * (actif ? 1.25 : 1)); if (t.won !== null) x.montre(this.packs.jeu.geo[`signe-${t.kind}`]!, CLAIRS[t.won]!); x.eclat = t.won !== null ? 1.5 : actif ? 1.7 : 0.25; x.halo = actif ? 0.8 : 0; x.trace = 1; }); this.poids = 0;
    for (const x of this.cinq) { x.g.visible = !g && !!this.moi; x.fond = 0.93; if (!g) x.vers.copy(this.siege(x.k)); } const d = this.duel; this.nv = d ? (d.a === this.m.me ? [d.ha, d.hb] : [d.hb, d.ha]) : [0, 0]; this.vies.visible = !g;
  }
  protected points(): Point[] { return this.groupe3 ? [0, 1].map((k) => ({ p: this.trou(k), r: k ? 0.52 : 0.38 })) : this.cinq.map((x) => ({ p: x.g.position, r: this.large ? 0.25 : 0.2, vu: this.w.heat[this.m.me ?? 0] !== x.k })); }
  protected override choisi(pick: unknown) { const p = pick as { act?: string; seal?: number } | null; return this.groupe3 ? (p?.act === "elan" ? 0 : p?.act === "appui" ? 1 : null) : (p?.seal ?? null); }
  protected signe(at: number) { const w = this.w; return this.groupe3 ? { g: this.packs.jeu.geo[`signe-${w.trials[w.now]!.kind}`]!, c: CLAIRS[this.cote < 0 ? 0 : 1]! } : { g: this.packs.sceaux.geo[`glyphe-${at}`]!, c: TEINTES[at]! }; }
  protected cadres(): { choix: Cadre; question: Cadre; fin?: Cadre } {
    const l = this.large; if (this.groupe3) return { choix: { p: V(0, 2.3, 9), c: V(0, l ? 2.75 : 2.95, 0), l: 1.95, h: l ? 2.75 : 3.3 }, question: { p: V(0, 2.4, 7.6), c: V(0, 2.75, 0), l: 1.7, h: 1.9 } };
    return { choix: { p: V(0, 2.1, 8.9), c: V(0, l ? 2.3 : 2.35, 0), l: 1.95, h: l ? 2.1 : 2.9 }, question: { p: V(0, 2.3, 7.4), c: V(0, 2.35, 0), l: 1.3, h: 1.6 } };
  }
  protected override bouge(dt: number, t: number) {
    super.bouge(dt, t); if (this.foe && !this.joue_) this.foe.vise.set(0, 1.5, 6); const b = this.o.reduced ? 0.25 : 1, g = this.groupe3, a = MathUtils.clamp(this.penche.avance(dt, this.poids), -0.3, 0.3) + Math.sin(t * 0.7) * 0.012 * b; this.bras.rotation.z = -a; this.plats.forEach((p, i) => { const k = i ? 1 : -1; p.position.set(k * X * Math.cos(a), Y - 0.12 - Math.sin(a) * k * X, 0); p.rotation.z = Math.sin(t * 0.9 + i) * 0.03 * b; const v = 0.07 + Math.max(0, k * this.poids) * 0.55, e = this.gains[i]!.scale.x; this.gains[i]!.scale.setScalar(e + (v - e) * (1 - Math.exp(-dt * 6))); });
    this.cerceaux.forEach((c, i) => { c.position.copy(this.trou(i)); c.rotation.set(Math.sin(t * 0.8 + i) * 0.05 * b, Math.sin(t * 0.6 + i * 2) * 0.1 * b, 0); }); for (const x of this.marques) x.avance(dt, t, b);
    const at = this.accroche, libre = !this.joue_ && !this.issue, q = this.ph === "question", k = this.viseur?.force ?? 0; if (!g) { const chaud = this.w.heat[this.m.me ?? 0]; for (const x of this.cinq) { const on = libre && at === x.k; x.vers.copy(this.siege(x.k)); if (q) x.vers.add(V(Math.sign(x.k - 2) * 0.3, -0.5, -0.2)); else if (on) x.vers.add(V(0, 0.05, 0.08 + k * 0.1)); x.taille = (this.large ? 0.235 : 0.184) * (q ? 0.02 : on ? 1.15 + k * 0.2 : 1); x.eclat = chaud === x.k ? 0.08 : on ? 1.6 + k : at === null ? 1.05 : 0.5; x.halo = on ? 0.9 : 0; x.trace = 1; x.tour = on ? 2 : 0.22; if (x.g.visible) x.avance(dt, t, b); } }
    // les vies : deux arcs de petites lampes
    if (this.vies.visible) { const max = this.w.hearts, l = this.large; for (let i = 0; i < VIES; i++) { const c = i < 12 ? 0 : 1, n = i % 12, vu = n < max && this.nv[c] !== undefined, allume = n < this.nv[c]!, y = l ? 3.75 : 4.15, pas = l ? 0.2 : 0.155, x = (l ? 1.5 : 0.85) * (c ? 1 : -1) + (n % 6 - (Math.min(6, max) - 1) / 2) * pas; P.set(x, y - Math.floor(n / 6) * 0.27 + Math.sin(t * 1.6 + i) * 0.015 * b, 0.6); const e = vu ? (allume ? 0.078 : 0.055) : 0; M.compose(P, Q, S.set(e, e * 1.15, e)); this.vies.setMatrixAt(i, M); const mine = (this.m.seats.find((s) => s.me)?.team ?? 0) === 0 ? c : 1 - c; K.copy(CLAIRS[mine]!).multiplyScalar(allume ? 1.15 + 0.12 * Math.sin(t * 5 + i) : 0.05); this.vies.setColorAt(i, K); } this.vies.instanceMatrix.needsUpdate = true; if (this.vies.instanceColor) this.vies.instanceColor.needsUpdate = true; }
  }
  /** Une lumière traverse le cerceau et tombe dans le plateau de son école. */
  private async tombe2(de: Vector3, team: number, c: Color, poids: number) { const x = this.vols[3]!, but = this.plats[team]!.localToWorld(V(0, -1.1, 0)), arc = lance(de, but, 0.35); x.montre(this.signe(0).g, c); x.g.visible = true; x.eclat = 2; x.halo = 0.6; x.fond = 0.3; await this.an.joue(330, (k) => { arc(k, x.g.position); x.g.scale.setScalar(0.3 * (1 - k * 0.55)); }, (k) => k * k); x.g.visible = false; this.o.sound("compte"); this.poids += (team ? 1 : -1) * poids; this.penche.v += (team ? 1 : -1) * poids * 3; this.lumiere(but, 6, c); this.eclats(but, 6, 1.8, c); }
  protected async raconte(ev: SceneEvent[], next: SceneModel) {
    this.joue_ = true; this.conduit(); const me = this.m.me, moi = this.moi, nx = next.world as Vue, mien = ev.find((e) => e.s === me && ["elan", "appui", "touche", "touche-forte"].includes(e.k)), rate = ev.find((e) => e.s === me && e.k === "faux-pas");
    if (this.groupe3) {
      const at = this.accroche ?? 1, sg = this.signe(at); if (rate && moi) await this.monRate(moi, sg.c, sg.g);
      if (mien && moi) { const k = mien.k === "elan" ? 0 : 1, but = this.trou(k), team = this.cote < 0 ? 0 : 1; await this.monCoup(moi, { c: sg.c, signe: sg.g, but, fort: !k, arme: "recule", part: "jette", taille: k ? 0.4 : 0.3, arc: 0.7, dit: ["mot", k], touche: () => void this.tombe2(but, team, sg.c, k ? 0.07 : 0.13) }); }
      await this.recule(moi ? 320 : 0); const l = ev.filter((e) => e.s !== me && (e.k === "elan" || e.k === "appui")); this.ratent(ev.filter((e) => e.k === "faux-pas"));
      await this.volee(l, async (e, i) => { const k = e.k === "elan" ? 0 : 1, T = e.t!, sg2 = { c: CLAIRS[T]!, signe: sg.g }, but = this.trou(k); if ((T ? 1 : -1) !== this.cote) but.x *= -1; await this.sonCoup(i % 3, e.s!, { ...sg2, but, part: "jette" }); this.poids += (T ? 1 : -1) * 0.04; }, 210);
      for (const e of ev) {
        if (e.k === "epreuve" || e.k === "epreuve-nulle") { const nul = e.k === "epreuve-nulle", T = e.t ?? 0; await this.va({ p: V(0, 2.3, 6.4), c: V(0, 2.6, -0.3), f: this.champ(1.95, 1.9, 6.6) }, 420); this.poids = nul ? 0 : (T ? 1 : -1) * 0.26; await this.an.attend(460, true); this.o.sound("gong"); const c = nul ? new Color(1, 0.85, 0.6) : CLAIRS[T]!, x = this.marques[this.w.now]!; if (!nul) { const p = this.plats[T]!.localToWorld(V(0, -1.1, 0)); this.lumiere(p, 15, c); this.eclats(p, 26, 3.6, c); } this.secoue(0.3); x.montre(sg.g, c); x.eclat = 3; x.halo = 1.4; this.dis("mot", V(0, 3.6, 0), nul ? 2 : (T ? 1 : -1) === this.cote ? 3 : 4); for (const a of this.eleves.values()) { const s = this.m.seats[a.i]!; a.passe(!nul && s.team === T ? "joie" : "pret"); } await this.an.attend(950, true); }
        if (e.k === "duels") { this.o.sound("alerte"); this.gainV = 0.2; await this.an.attend(520, true); this.gainV = 1; }
      }
    } else {
      const f = this.foe, recu = ev.find((e) => e.o === me && (e.k === "touche" || e.k === "touche-forte")), coeur = V(0, (this.foe?.g.position.y ?? 1) + 1.25, -0.15), at = this.accroche ?? 0, sg = this.signe(at), cacher = (v: boolean) => { for (const x of this.cinq) x.g.visible = v; }; cacher(false);
      if (rate && moi) await this.monRate(moi, sg.c, sg.g);
      if (mien && moi) await this.monCoup(moi, { c: TEINTES[mien.t!]!, signe: this.packs.sceaux.geo[`glyphe-${mien.t}`]!, but: coeur, fort: mien.k === "touche-forte", arme: "arme", part: "pousse", arc: 0.3, taille: 0.4, dit: [mien.k === "touche-forte" ? "double" : "mien", mien.n], touche: () => { f?.passe("touche"); if (f) f.vent = 1; this.nv[1] = Math.max(0, this.nv[1]! - mien.n!); } });
      if (recu && moi && f) { await this.recule(300); f.passe("arme"); await this.an.attend(320, true); this.o.sound("alerte"); await this.sonCoup(0, f.i, { c: TEINTES[recu.t!]!, signe: this.packs.sceaux.geo[`glyphe-${recu.t}`]!, but: V(0, 1.45, 5.2), fort: recu.k === "touche-forte", dit: ["perte", recu.n], touche: () => { moi.passe("touche"); moi.vent = 1; this.secoue(0.35); this.nv[0] = Math.max(0, this.nv[0]! - recu.n!); } }); }
      if (!mien && !recu) { this.ratent(ev.filter((e) => e.k === "faux-pas")); await this.an.attend(500, true); } this.nv = (() => { const d = nx.mine === null ? undefined : nx.duels[nx.mine]; return d ? (d.a === me ? [d.ha, d.hb] : [d.hb, d.ha]) : this.nv; })(); await this.recule(300); if (!this.finit(next)) cacher(!!moi);
    }
    if (this.finit(next)) { const v = this.verdict(nx), e = this.m.seats.find((s) => s.me)?.team ?? 0; for (const a of this.eleves.values()) a.g.visible = true; this.vies.visible = false; this.range2([[0, 5.85], [-1, 4.4], [1, 4.4]], this.m.seats.filter((s) => s.team === e).sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 5)); if (v === e) await this.gagne(this.m.seats.filter((s) => s.team === e)); else await this.perd(); }
  }
  /** Même compte que le serveur : il ne sert qu'à choisir l'image de fin. */
  private verdict(w: Vue): number | null { const n = Math.max(1, w.duels.length), p = (x: number) => (x / n) * (w.trials.length + 1), a = w.laurels[0] + p(w.duelsWon[0]), b = w.laurels[1] + p(w.duelsWon[1]); if (Math.abs(a - b) > 1e-9) return a > b ? 0 : 1; const h = [0, 0]; for (const d of w.duels) { h[0]! += d.ha; h[1]! += d.hb; } return h[0] === h[1] ? null : h[0]! > h[1]! ? 0 : 1; }
  protected override range() { super.range(); this.vies.dispose(); for (const x of [...this.marques, ...this.cinq]) x.detruit(); }
}

