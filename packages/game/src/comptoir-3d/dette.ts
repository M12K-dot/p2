import type { comptoir } from "@p2/pedagogy/client";
import { Color, Group, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel } from "../grand-comptoir/planche";
import { doux, entre, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, lance, type Camera } from "../trois-d/scene";
import type { Fait } from "../trois-d/types";
import type { Commis } from "./commis";
import { FETE, POUSSIERE, SceneComptoir, type Packs } from "./commun";
import { GORGE } from "./lieux";
import { PONT, tablier } from "./plan";
import type { OptionsComptoir } from "./types";

type Vue = comptoir.DetteView; type Pick = { pas: 1 | 2 | 3 } | { rembourse: true } | null;
/** Combien de sacs pour cette dette : les mêmes seuils que la règle du grand pas. */
const sacs = (d: number) => (d <= 0 ? 0 : d < 40 ? 1 : d < 75 ? 2 : d < 110 ? 3 : 4), ECLAT = new Color(1, 0.86, 0.5), VENT = new Color(0.9, 0.86, 0.74);
const VOIE = [0, 0.78, -0.78, 0.42, -0.42, 0.95, -0.95, 0.2];
/**
 * La Dette, en volume. Un pont de planches au-dessus de la gorge, le soir doré : on prend son élan et on saute une, deux ou trois
 * travées, mais chaque pas ajoute un sac sur le dos. La cabine du péage suit, pour s'alléger. Un raté : la planche tremble, on ne bouge pas.
 */
export class DetteScene extends SceneComptoir<Vue> {
  protected override jambes = true; private travees: Mesh[] = []; private secousse: number[] = []; private L: number; private cabine = new Group(); private volet: Mesh; private ferme = 0; private dos = new Map<number, Mesh>(); private ou = new Map<number, number>(); private feuilles: Mesh[] = []; private saute = new Set<number>(); private oiseaux: Mesh[] = []; private pirogue: Mesh;
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: OptionsComptoir) {
    super(r, packs, m, o, GORGE); const n = this.w.travees; this.L = n * PONT.pas; for (let i = 0; i < n; i++) { const x = this.obj("travee", this.s, { mobile: true }); this.travees.push(x); this.secousse.push(0); } this.obj("perron").position.z = -this.L - PONT.pas / 2; this.obj("cable", this.s, { ombre: false }).position.set(0.98, 2.06, 0);
    this.s.add(this.cabine); this.obj("peage", this.cabine, { mobile: true }); this.volet = this.obj("volet", this.cabine); this.volet.position.set(0, 0.28, 0.2); for (let i = 0; i < 7; i++) { const f = this.obj("feuille", this.s, { ombre: false }); f.visible = false; this.feuilles.push(f); } this.oiseaux = [0, 1, 2, 3, 4].map(() => this.obj("oiseau", this.s, { ombre: false })); this.pirogue = this.obj("pirogue", this.s, { ombre: false }); this.pret();
  }
  private z(ou: number) { return (ou - this.w.travees) * PONT.pas; }
  protected override sol(x: number, z: number) { return Math.abs(x) < PONT.demi && z > -this.L - 3 && z < PONT.rive ? tablier(z, this.L) : z >= PONT.rive ? 0.03 : PONT.fleuve; }
  private lieuDe(k: number, ou: number) { const z = this.z(ou), fin = ou >= this.w.travees; const x = fin ? [0, 1.0, -1.0, 1.7, -1.7, 0.6, -0.6, 2.2][k]! : VOIE[k % 8]! * (k && this.rang.size > 1 ? 1 : 1); return V(x, fin ? 0.04 : tablier(z, this.L), z + (fin ? 1.0 + (k % 3) * 0.3 : (k % 3) * 0.06 - (k ? 0.1 : 0)) - (ou ? 0 : k ? 1.15 : 0.72)); }
  protected poste(k: number) { const i = [...this.rang.entries()].find(([, q]) => q === k)?.[0] ?? this.m.me ?? 0, p = this.lieuDe(k, this.w.joueurs[i]?.ou ?? 0); return { p, vers: V(p.x * 0.4, 0, p.z + 5) }; }
  private get moiZ() { const i = this.m.me ?? this.m.seats[0]!.i, a = this.gens.get(i); return a ? a.g.position.z : this.z(0); }
  /** Les trois travées devant soi, puis la cabine. */
  places() { const w = this.w, libre = !this.issue; return [...[1, 2, 3].map((n) => { const z = this.z(Math.min(w.travees, w.ou + n)); return this.placeDe(V(0, tablier(z, this.L) + 0.04, z), 0.27, libre && w.ou + n <= w.travees); }), this.placeDe(this.cabine.position.clone().add(V(0, 0.04, 0.2)), 0.3, libre && w.dette > 0)]; }
  protected override choisi(pick: unknown) { const p = pick as Pick; return !p ? null : "pas" in p ? p.pas - 1 : 3; }
  protected pose() { if (this.issue) return; this.rangeGens(); if (this.joue_) return; this.ferme = 0; this.saute.clear(); for (const [i, a] of this.gens) this.charge(a, this.w.joueurs[i]?.dette ?? 0); }
  private charge(a: Commis, d: number) { const n = sacs(d); let x = this.dos.get(a.i); if (!x) { x = this.obj("charge-1", a.bassin, { mobile: false }); x.position.set(0, 0.3, -0.3); x.scale.setScalar(1.35); this.dos.set(a.i, x); } x.visible = n > 0; if (n) x.geometry = this.packs.objets.geo[`charge-${n}`]!; return n; }

  protected vueDe(): Camera {
    if (this.issue) return this.vueFin(); const L = this.large, q = this.ph === "question", z = this.moiZ, y = tablier(z, this.L), f = this.champ.bind(this), e = this.viseur?.force ?? 0; if (q) return L ? { p: V(-1.5, y + 1.75, z + 3.3), c: V(0.1, y + 0.95, z + 0.1), f: f(1.5, 1.0, 3.5) } : { p: V(-0.7, y + 1.9, z + 3.5), c: V(0.06, y + 0.95, z + 0.1), f: f(0.8, 1.1, 3.5) };
    return L ? { p: V(2.3, y + 2.6, z + 6.2 - e * 0.3), c: V(0.5, y + 0.72, z + 0.9), f: 46 } : { p: V(-0.5, y + 4.0, z + 7.4 - e * 0.35), c: V(0.06, y - 0.3, z + 2.1), f: 58 };
  }
  private vueFin(): Camera { const a = this.moi ?? [...this.gens.values()][0]!, p = a.g.position, L = this.large, q = Math.sin(this.t * 0.22) * 0.35; return this.issue === "gagne" ? { p: V(p.x - 1.1 + q, p.y + 1.15, p.z + 2.9), c: V(p.x + 0.05, p.y + (L ? 0.85 : 1.1), p.z), f: this.champ(0.72, L ? 0.85 : 1.15, 3.0) } : { p: V(p.x - 0.9 + q, p.y + 1.8, p.z + 3.2), c: V(p.x + 0.05, p.y + (L ? 1.1 : 1.3), p.z), f: this.champ(0.66, L ? 0.9 : 1.15, 3.2) }; }

  protected bouge(dt: number, t: number) {
    const w = this.w, pick = this.m.pick as Pick, f = this.viseur?.force ?? 0, vent = w.vent ? 1 : 0.25, at = this.accroche ?? this.choisi(pick), choix = !this.joue_ && !this.issue;
    this.travees.forEach((x, i) => { this.secousse[i]! *= Math.exp(-dt * 2.6); const z = this.z(i + 1), s = this.secousse[i]!, on = choix && at !== null && at < 3 && i === w.ou + at && w.ou < w.travees ? 1 : 0; x.position.set(Math.sin(t * 0.9 + i * 0.35) * 0.02 * vent * this.b, tablier(z, this.L) + Math.sin(t * 26) * 0.03 * s + on * (0.03 + Math.sin(t * 5) * 0.012 * this.b) - Math.max(0, s - 0.9) * 0.3, z); x.rotation.z = (Math.sin(t * 1.1 + i * 0.5) * 0.018 * vent + Math.sin(t * 21 + 1) * 0.05 * s) * this.b; });
    { const z = this.moiZ + 0.35; const p = this.cabine.position; if (!this.joue_ || p.y === 0) p.set(0.86, 1.34, z); else p.z += (z - p.z) * (1 - Math.exp(-dt * 4)); p.y = 1.34 + tablier(z, this.L) * 0.5; this.cabine.rotation.z = Math.sin(t * 1.3) * 0.05 * this.b; this.cabine.visible = this.issue === null && this.moiZ < 0.5; this.volet.position.y = 0.3 - this.ferme * 0.23; this.cabine.scale.setScalar(1 + (choix && at === 3 ? 0.09 + Math.sin(t * 6) * 0.01 : 0)); }
    if (choix) for (const [i, a] of this.gens) { const moi = i === this.m.me, d = w.joueurs[i]?.dette ?? 0, fini = w.joueurs[i]?.fini, arme = moi && at !== null && (f > 0.04 || this.ph === "question" || (pick && "pas" in pick)); a.passe(fini ? "adieu" : arme ? (at === 3 ? "tendsac" : "elance") : sacs(d) >= 2 ? "ploie" : "equilibre"); a.force += ((this.ph === "question" ? 0.7 + Math.sin(t * 3) * 0.05 * this.b : f * 0.9) - a.force) * (1 - Math.exp(-dt * 9)); a.vise.lerp(moi && at !== null && at < 3 ? V(0, tablier(this.z(w.ou + at + 1), this.L), this.z(w.ou + at + 1) + 0.6) : moi && at === 3 ? this.cabine.position : V(a.g.position.x * 0.3, a.g.position.y + 1.5, a.g.position.z + 4), 1 - Math.exp(-dt * 4)); }
    for (const [i, a] of this.gens) { if (!this.saute.has(i) && a.g.position.z < 0.2) { const k = this.travees.length - 1 - Math.round(-a.g.position.z / PONT.pas), T = this.travees[k]; if (T) a.g.position.y = T.position.y; } a.avance(dt, t); }
    // un vol d'oiseaux passe en rond au-dessus de la gorge, une pirogue descend le fleuve
    this.oiseaux.forEach((x, i) => { const u = t * 0.16 + i * 0.13 + (i > 2 ? 2.6 : 0), r = 5.2 + (i % 3) * 0.7, z = this.moiZ - 1; x.position.set(Math.cos(u) * r - 0.6, 1.5 + Math.sin(u * 1.7 + i) * 0.5 + (i % 2) * 0.35, z + Math.sin(u) * r * 0.8); x.rotation.set(0, -u, 0.22); x.scale.set(1, 0.3 + Math.sin(t * (6.5 + i * 0.4) + i * 2) * 1.1 * (Math.sin(t * 0.7 + i) > -0.4 ? 1 : 0.12), 1); }); { const u = (t * 0.02 + 0.42) % 1; this.pirogue.position.set(-11 + u * 20, PONT.fleuve + 0.12 + Math.sin(t * 1.3) * 0.04, this.moiZ + 1.2 + Math.sin(u * 5) * 1.5); this.pirogue.rotation.set(Math.sin(t * 1.1) * 0.03, -0.25 + Math.sin(u * 5) * 0.2, 0); }
    // le vent emporte des feuilles
    this.feuilles.forEach((x, i) => { const on = w.vent || this.souffle > 0 || i < 2; x.visible = on; if (!on) return; const v = (t * (w.vent ? 0.34 : 0.11) + i * 0.37) % 1, z = this.moiZ + 1.6 - (i % 4) * 1.1; x.position.set(-4 + v * 8, 1.2 + Math.sin(v * 9 + i) * 0.5 + (i % 3) * 0.5 + tablier(z, this.L), z); x.rotation.set(t * 3 + i, t * 2, i); x.scale.setScalar(1.3); });
  }
  private souffle = 0;
  protected override async arrive() { const v = this.vueDe(), z = this.moiZ, L = this.large; await this.plan({ p: V(L ? 6 : 3.6, 6.5, z + 9), c: V(-1, -2.2, -18), f: 54 }, { p: V(1.2, 4.4, z + 7.2), c: V(0, 0.3, z - 2) }, 1900, doux); await this.va(v, 1100, doux); }

  // ───── récits ─────
  protected async raconte(ev0: Fait[], n: SceneModel) {
    const ev = ev0 as SceneEvent[], moi = this.m.me, a = this.moi, w = n.world as Vue, k = (e: SceneEvent) => ["avance", "planche-tremble", "rembourse", "guichet-ferme"].includes(e.k), mien = ev.find((e) => e.s === moi && moi !== null && k(e)); this.joue_ = true; this.conduit(); this.accroche = null;
    if (mien && a) { const d = w.joueurs[moi!]!.dette; if (mien.k === "avance") await this.bond(a, mien.n!, d, true); else if (mien.k === "planche-tremble") await this.tremble(a); else if (mien.k === "rembourse") await this.rend(a, mien.n ?? 0, d); else { this.o.sound("verrou"); await this.maladresse(a, "tendsac", { d: 2.9, cote: -0.35, x: 0.1, lache: () => { void this.an.joue(160, (u) => { this.ferme = u; }, entre); } }); } this.conduit(); }
    // les autres, tous ensemble
    const autres = ev.filter((e) => e.s !== undefined && e.s !== moi && this.gens.has(e.s) && k(e)); if (autres.length) { const z = Math.max(-this.L, Math.min(-1, autres.reduce((s, e) => s + this.gens.get(e.s!)!.g.position.z, 0) / autres.length)), L = this.large; void this.va(L ? { p: V(-2.7, 2.3, z + 5.6), c: V(0, 0.7, z), f: 46 } : { p: V(-1.0, 3.1, z + 6.2), c: V(0, 0.9, z), f: this.champ(1.4, 2, 6.2) }, 700); await this.an.attend(380); await Promise.all(autres.map(async (e, i) => { await this.an.attend(i * 130); const x = this.gens.get(e.s!)!, d = w.joueurs[e.s!]!.dette; if (e.k === "avance") await this.bond(x, e.n!, d, false); else if (e.k === "rembourse") { x.passe("salue"); this.charge(x, d); this.dis("moins", this.dessus(x, 0.2), e.n ?? 0, e.s!); this.o.sound("jeton"); await this.an.attend(500); } else { x.passe("rate"); const q = this.w.joueurs[e.s!]!.ou - 1; if (q >= 0) this.secousse[q] = 0.6; await this.an.attend(400); } })); await this.an.attend(260, true); }
    for (const e of ev) if (e.k === "traverse" && this.gens.has(e.s!)) await this.arrivee(this.gens.get(e.s!)!, e.s === moi);
    await this.retenue(ev, V(0, 1.6, this.moiZ)); if (this.fini(n) || w.joueurs.every((j) => j.fini)) await this.cloture(n);
  }
  /** L'élan, le bond, la planche qui plie, et le sac qui tombe sur le dos. */
  private async bond(a: Commis, n: number, dette: number, gros: boolean) {
    const k = this.rang.get(a.i)!, avant = this.w.joueurs[a.i]!.ou, vers = this.lieuDe(k, avant + n), de = a.g.position.clone(), arc = lance(de, vers, 0.75 + n * 0.5), sol = avant + n - 1; if (gros) { a.passe("elance"); const z = de.z; void this.va(this.large ? { p: V(-2.3, de.y + 1.3, z + 3.2 + n * 0.5), c: V(0, de.y + 0.9, z + n * 0.5), f: 46 } : { p: V(-1.2, de.y + 1.5, z + 4.0 + n), c: V(0, de.y + 1.05, z + n * 0.55), f: 56 }, 420); await this.an.joue(340, (u) => { a.force = 0.6 + u * 0.4; }); } this.saute.add(a.i); a.passe("vole"); this.o.sound("papier"); if (gros && n > 1) this.an.ralentit(0.5, 260 + n * 60);
    await this.an.joue(330 + n * 110, (u) => { arc(u, a.g.position); }, (u) => u); a.g.position.copy(vers); this.saute.delete(a.i); this.o.sound("bois"); if (sol < this.travees.length) this.secousse[sol] = 1 + n * 0.12; a.passe("recoit"); if (gros) { this.secoue(0.22 + n * 0.1); this.fumee(vers.clone().add(V(0, 0.05, 0.2)), 3, POUSSIERE, 0.35); this.onde(vers.clone().add(V(0, 0.06, 0)), VENT, 3, 0.4); } await this.an.attend(gros ? 260 : 120);
    // la dette tombe du ciel
    const pas = this.w.prix[n - 1]!, s = this.obj("sac", this.s, { mobile: true }), dos = a.g.position.clone().add(V(0, 1.2, -0.25)), h = dos.clone().add(V(0.3, 2.3, 0)); await this.an.joue(gros ? 380 : 260, (u) => { s.position.lerpVectors(h, dos, u); s.rotation.z = u * 3; }, entre); this.s.remove(s); this.charge(a, dette); this.o.sound("chute"); a.passe("ploie"); this.dis("dette", this.dessus(a, 0.25), pas, a.i); if (gros) { this.secoue(0.14); this.fumee(dos, 2, POUSSIERE, 0.3); await this.an.attend(760, true); }
  }
  /** La planche tremble : il agite les bras, il tient, il n'a pas bougé. */
  private async tremble(a: Commis) { const k = Math.max(0, this.w.joueurs[a.i]!.ou - 1); this.secousse[k] = 0.5; if (k + 1 < this.travees.length) this.secousse[k + 1] = 1; this.o.sound("bois"); await this.maladresse(a, "elance", { d: 3.1, cote: -0.3, lache: () => { this.secousse[k] = 1; this.feuilles.forEach((f, i) => { if (i > 3) f.visible = true; }); } }); }
  /** Un sac par le guichet : la cloche tinte, le dos se redresse. */
  private async rend(a: Commis, n: number, reste: number) {
    const L = this.large, c = this.cabine.position.clone().add(V(0, 0.02, 0.2)), p = a.g.position; a.vise.copy(c); void this.va(L ? { p: V(p.x - 1.3, p.y + 1.7, p.z + 2.9), c: V(0.45, p.y + 1.15, p.z + 0.1), f: 44 } : { p: V(p.x - 0.5, p.y + 1.75, p.z + 3.1), c: V(0.36, p.y + 1.16, p.z + 0.1), f: 52 }, 460); a.passe("tendsac"); await this.an.joue(420, (u) => { a.force = u; }); const s = this.obj("sac", this.s, { mobile: true }), q = lance(p.clone().add(V(0, 1.3, -0.1)), c, 0.55); this.charge(a, reste); a.passe("jette"); this.o.sound("papier"); await this.an.joue(420, (u) => { q(u, s.position); s.rotation.set(u * 5, 0, u * 2); s.scale.setScalar(1 - u * 0.45); }, sort); this.s.remove(s); this.o.sound("cloche"); this.lumiere(c, 5, ECLAT); this.eclats(c, 12, 2, ECLAT); this.frappe(c, 0.35); this.cabine.rotation.z = 0.2; this.dis("moins", c.clone().add(V(-0.1, 0.5, 0)), n, a.i); await this.an.attend(240); a.passe("soulage"); a.vise.copy(this.cur.p); await this.an.attend(900, true);
  }
  private async arrivee(a: Commis, mien: boolean) { if (!mien) { a.passe("adieu"); this.dis("arrive", this.dessus(a), undefined, a.i); return; } const p = a.g.position, L = this.large; void this.plan({ p: V(-1.6, 2.0, p.z + 4.2), c: V(0, 1.3, p.z), f: L ? 44 : 56 }, { p: V(-0.8, 1.6, p.z + 3.1), c: V(0, 1.25, p.z) }, 1100); this.dis("arrive", this.dessus(a)); this.o.sound("victoire"); a.passe("soulage"); void this.confettis(FETE, V(0, -1, p.z), 2); await this.an.attend(1300, true); }
  private async cloture(n: SceneModel) {
    const w = n.world as Vue, a = this.moi ?? [...this.gens.values()][0]!, gagne = this.m.me === null || !!w.joueurs[this.m.me]?.fini; this.issue = gagne ? "gagne" : "perdu"; if (gagne) { this.charge(a, 0); a.place(V(0.02, 0.14, 2.42)); a.face(V(-0.6, 0, 6), true); a.passe("assisborne"); a.vise.set(-1.2, 1.4, 7); let k = 0; for (const [i, x] of this.gens) if (x !== a) { if (w.joueurs[i]?.fini) { x.place(V(k % 2 ? 1.15 : -1.15, 0.05, 1.75 + (k % 3) * 0.2)); x.passe("applaudit"); k++; } else x.passe("adieu"); x.vise.copy(a.g.position).add(V(0, 1, 0)); } } else { a.passe("essuie"); a.vise.set(a.g.position.x - 0.5, a.g.position.y + 1.3, a.g.position.z + 4); for (const [i, x] of this.gens) if (x !== a) x.passe(w.joueurs[i]?.fini ? "adieu" : "ploie"); }
    this.o.sound(gagne ? "victoire" : "defaite"); if (gagne) void this.confettis(FETE, V(0, -1.4, 2.4), 5); const q = this.vueFin(); await this.plan({ p: q.p.clone().add(V(-1.6, 1.3, 1.2)), c: q.c.clone().add(V(0, 0.3, -0.5)), f: q.f + 3 }, q, 1700);
  }
}
export type { Vector3 };
