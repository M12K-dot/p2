import type { DeuxView } from "@p2/pedagogy/client";
import { Group, type Mesh, type Vector3 } from "three";
import type { SceneEvent, SceneModel, SoundName } from "../selection/plan";
import { Ressort, sort } from "../trois-d/anime";
import type { Rendu } from "../trois-d/rendu";
import { V, type Camera } from "../trois-d/scene";
import type { Options3D } from "../trois-d/types";
import type { Athlete } from "./athlete";
import { Ampoules, BRAISE, CHAUX, CIEL, CITRON } from "./cratere";
import { R, SceneCratere, rondSol, type Packs, type Point } from "./scene";
import type { DitSelection } from "./types";

const MOI = [V(-0.55, 0, 2.3), V(1.05, 0, 2.75), V(-1.9, 0, 2.95), V(2.3, 0, 3.2)], EUX = [V(0.55, 0, -2.0), V(-1.1, 0, -2.4), V(1.9, 0, -2.6), V(-2.3, 0, -2.9), V(0.2, 0, -3.3)], PHARE = [V(-2.7, 0, 2.1), V(1.9, 0, -3.7)] as const;
/**
 * Duel 2 contre 2 : deux camps face à face sur l'arène suspendue, chacun devant son totem. Attaquer seul, c'est un
 * tir ; attaquer avec un soutien, c'est une passe levée et une reprise de volée qui fend le totem d'en face.
 * Après le duel, les battus s'alignent et le vainqueur tend le bras.
 */
export class DeuxScene extends SceneCratere<DeuxView> {
  private totems: { g: Group; r: Ressort; verre: Mesh }[] = []; private tab = new Ampoules(40, 9); private plaque: Mesh; private ronds: Mesh[] = []; private camps: [number[], number[]] = [[], []];
  constructor(r: Rendu, packs: Packs, m: SceneModel, o: Options3D<SoundName, DitSelection>) {
    super(r, packs, m, o, "arene"); for (const k of [0, 1] as const) { const g = new Group(), c = (k ? CIEL : CITRON).clone().multiplyScalar(0.4), mat = this.matiere({ couleurs: [c, c, c, c] }), s = this.piece(this.O.socle!, this.mat, { mobile: false }), v = this.piece(this.O.ego!, mat); s.scale.setScalar(1.3); v.scale.setScalar(1.7); v.position.y = 1.2; g.add(s, v); g.position.copy(PHARE[k]); this.s.add(g); this.totems.push({ g, r: new Ressort(0, 120, 5), verre: v }); const x = rondSol(this.temps, (k ? CIEL : CITRON).clone(), { value: 0.35 }, 0.9); x.position.set(PHARE[k].x, 0.025, PHARE[k].z); this.s.add(x); this.ronds.push(x); }
    this.plaque = this.tab.plaque(3.2); this.plaque.position.set(0, 4.1, -5.6); this.s.add(this.plaque); this.pret();
  }
  private get monCamp() { const k = this.m.me === null ? 0 : this.w.squads.findIndex((q) => q.includes(this.m.me!)); return k; }
  protected pose() {
    const w = this.w, me = this.m.me, k = this.monCamp, a = k >= 0 ? k : 0, mien = k >= 0 ? w.squads[a]! : (me === null ? w.squads[0]! : [me, ...w.bench.filter((i) => i !== me)]), eux = k >= 0 ? (w.squads[a ^ 1] ?? []) : []; const A = [...mien].sort((x, y) => Number(y === me) - Number(x === me)).slice(0, 4), B = eux.slice(0, Math.max(2, this.r.r.agents - A.length)).slice(0, 5); this.camps = [A, B]; this.seuls([...A, ...B]);
    A.forEach((i, j) => { const x = this.joueur(i, 0); x.g.rotation.z = 0; x.place(MOI[j]!); x.vise.set(0, 1.2, -3); x.face(V(0, 0, -3), true); x.passe(j ? "debout" : "pret"); }); B.forEach((i, j) => { const x = this.joueur(i, 1); x.g.rotation.z = 0; const p = w.phase === "recrue" ? V((j - (B.length - 1) / 2) * 1.15, 0, -1.2) : EUX[j]!; x.place(p); x.vise.set(0, 1.3, 3); x.face(V(0, 0, 4), true); x.passe(w.phase === "recrue" ? (j % 2 ? "tete" : "debout") : "marque"); });
    this.totems[1]!.g.visible = this.ronds[1]!.visible = B.length > 0; this.balle.visible = w.phase === "duel"; this.balle.position.set(-0.1, R, 1.75); const s = k >= 0 ? [w.score[a] ?? 0, w.score[a ^ 1] ?? 0] : [w.warm, 0], t = this.tab; t.efface(); const g = String(Math.round(s[0]!)), d = String(Math.round(s[1]!)); t.texte(g, 17 - t.largeur(g, 1), 1, 1, [224, 255, 70]); if (B.length) { t.texte(":", 19, 1, 1, [255, 240, 210]); t.texte(d, 23, 1, 1, [110, 210, 255]); } t.montre();
  }
  /** Duel : le ballon, puis mon partenaire. Recrutement : chaque battu. */
  protected points(): Point[] { const w = this.w; if (w.phase === "recrue") return w.offers.map((i) => { const a = this.gens.get(i); return { p: a ? a.g.position.clone().setY(1.2) : V(0, -9, 0), vu: !!a, r: 0.4, doux: true }; }); const p = this.gens.get(this.camps[0][1] ?? -1)?.g.position ?? V(1, 0, 2.6); return [{ p: V(-0.1, 0.9, -0.2), r: 0.42 }, { p: V(p.x, 1.15, p.z - 0.3), r: 0.36, doux: true }]; }
  protected override choisi(pick: unknown) { const c = pick as { act?: string; recrue?: number } | null; if (!c) return null; if (c.act) return c.act === "attaque" ? 0 : 1; const k = this.w.offers.indexOf(c.recrue!); return k < 0 ? null : k; }
  protected override get chaud() { return (this.m.pick as { act?: string } | null)?.act === "attaque"; }
  protected override elan(a: Athlete) { a.passe(this.chaud ? "vise" : "appelle"); }
  protected vue(): Camera { const L = this.large, f = this.champ.bind(this), P = this.accroche === null ? null : this.points()[this.accroche]?.p, x = P ? P.x * 0.1 : 0; if (this.ph === "question" || (this.ph === "attente" && this.basV > 0.2)) return { p: V(-1.9, 1.5, 4.4), c: V(0.35, 1.1, 0.6), f: f(1.5, 1.3, 3.2) }; if (this.w.phase === "recrue" && this.w.offers.length) return { p: V(0.3 + x, 1.9, 4.3), c: V(x, 1.0, -1.2), f: f(L ? 2.9 : 2.1, 1.6, 5.5) }; return L ? { p: V(1.1 + x, 2.5, 6.3), c: V(0, 1.1, -1.6), f: f(3.4, 2.2, 7.8) } : { p: V(0.5 + x, 3.1, 6.9), c: V(0.1, 0.35, -1.4), f: 58 }; }
  protected override anime(dt: number, t: number) { this.totems.forEach((x, k) => { const b = x.r.avance(dt); x.g.rotation.x = (k ? -1 : 1) * b * 0.5; x.verre.rotation.y = t * 0.6 + k; x.verre.position.y = 1.2 + 0.05 * Math.sin(t * 1.6 + k); }); if (this.enJeu) return; const P = this.accroche === null ? null : this.points()[this.accroche]?.p, me = this.moi; if (me && P && this.ph !== "fin") me.vise.lerp(P, 1 - Math.exp(-dt * 7)); }
  protected override libere() { this.tab.libere(); this.plaque.geometry.dispose(); }
  protected override depart() { return { p: V(11, 3.5, 9), c: V(0, -0.8, 0) }; }
  protected override relais(): Partial<Camera> { return { p: V(5.2, 1.4, 1.5), c: V(0, 1.2, 0) }; }

  /** Un coup sur le totem d'en face. `S` : celui qui lève le ballon ; sans lui, le coup part seul. */
  private async coup(A: Athlete, S: Athlete | null, camp: 0 | 1, n: number) {
    const b = this.balle, s = camp ? 1 : -1, c = camp ? CIEL : CITRON, T = this.totems[1 - camp]!, but = PHARE[1 - camp]!.clone().setY(1.3), moi = A === this.moi || S === this.moi, L = this.large; for (const a of this.gens.values()) a.vise.copy(A.g.position).setY(1.2); b.visible = true;
    const d = V(but.x - A.g.position.x, 0, but.z - A.g.position.z).normalize(), g = V(-d.z, 0, d.x), ou = (r: number, l: number, y: number) => V().copy(A.g.position).addScaledVector(d, r).addScaledVector(g, l).setY(y); b.position.copy(ou(0.5, 0.15, R));
    if (S) {
      // la passe se lève, la caméra la suit vers le ciel, puis tout ralentit sur la reprise
      b.position.copy(V(S.g.position.x, R, S.g.position.z + s * 0.4)); void this.va({ p: ou(-2.5, 1.5, 0.75), c: ou(0.8, 0, 1.35), f: this.champ(1.5, 1.3, 2.9, 36, 64) }, 380); await this.an.attend(200); S.face(A.g.position, true); S.passe("frappe"); await this.an.attend(190); this.choc(b.position, 0.3, c, "tir"); const haut = ou(0.35, 0.1, 1.15); void this.an.attend(260).then(() => A.passe("vise")); await this.vole(haut, { ms: 620, haut: 1.5, c, lent: [0.35, 260] }); A.face(but, true); A.passe("frappe"); this.an.ralentit(0.25, 300); await this.an.attend(150); this.feu = 1; this.choc(b.position, 0.8, BRAISE, "feu"); if (moi) this.auraVers = 1;
    } else { void this.va({ p: ou(-2.7, 1.2, 1.1), c: ou(1.8, 0, 1.1), f: this.champ(1.5, 1.3, 2.9, 36, 62) }, 380); await this.an.attend(160); await this.shoote(A, but, 0.3); this.choc(b.position, 0.4, c, "tir"); }
    const p0 = this.cur.p.clone(); await this.vole(but, { ms: S ? 420 : 520, haut: 0.3, courbe: S ? 0 : 0.3, c, feu: S ? 1 : 0, lent: [0.35, 260], suit: (_p, k) => { if (this.libre) { this.cur.p.lerpVectors(p0, V(but.x + 1.5, 1.6, but.z - s * 3.2), k); this.cur.c.lerp(but, 0.12); this.cur.f += ((L ? 46 : 60) - this.cur.f) * 0.08; } } });
    T.r.v = S ? 9 : 4.5; this.choc(but, S ? 1 : 0.55, c, S ? "brise" : "impact"); this.feu = 0; this.voile(c.r, c.g, c.b, S ? 0.26 : 0.12); this.volent(but, S ? 9 : 3, [this.O.tesson!], T.verre.material as never); this.dis(S ? "duo" : "attaque", but.clone().add(V(0, 1.1, 0)), n); void this.vole(V(but.x + 1.1, R, but.z - s * 1.4), { ms: 520, haut: 0.6, c }); A.passe("poing"); S?.passe("poing"); await this.an.attend(S ? 560 : 420);
  }
  protected async recit(ev: SceneEvent[]) {
    const w = this.w, me = this.m.me, G = (i?: number) => (i === undefined ? undefined : this.gens.get(i)), k = this.monCamp;
    if (w.phase === "recrue") {
      const e = ev.find((x) => x.k === "recrute" && (this.camps[1].includes(x.o!) || x.o === me)), X = G(e?.o), C = G(e?.s) ?? this.moi;
      if (e && X) { if (e.o === me) { this.dis("recrute", this.tete(X)); this.auraVers = 1; this.o.sound("foule"); X.passe("sacre"); await this.portrait(X, 1200); } else { C?.passe("defie"); C?.vise.copy(X.g.position).setY(1.3); void this.va({ p: V(X.g.position.x * 0.5 + 1.2, 1.5, 1.6), c: X.g.position.clone().setY(1.1), f: this.champ(1.1, 1.1, 3, 30, 60) }, 620); await this.an.attend(560); this.dis("recrute", this.tete(X)); this.o.sound("foule"); this.lumiere(X.g.position.clone().setY(1.4), 24, CITRON); this.onde(X.g.position.clone().setY(0.03), CITRON, 7); this.voile(0.8, 1, 0.2, 0.2); const p = X.g.position.clone(); const Y = this.joueur(e.o!, 0); Y.place(p, 0); Y.vise.set(0, 1.4, 4); Y.passe("poing"); await this.an.attend(620); Y.passe("court"); void this.va({ p: V(2.1, 1.7, 4.9), c: V(0.2, 1.1, 1.8), f: this.champ(1.6, 1.3, 3.4) }, 900); await Y.va(MOI[Math.min(3, this.camps[0].length)]!.clone(), 4.6); Y.face(V(0, 0, -3)); for (const i of this.camps[0]) G(i)?.passe("applaudit"); await this.an.attend(460); } } else if (me !== null && ev.some((x) => x.k === "au-banc" && x.s === me) && this.moi) { this.moi.passe("tete"); await this.portrait(this.moi, 900); }
      if (ev.some((x) => x.k === "finale")) { this.o.sound("gong"); this.dis("finale", V(0, 2.4, 0)); this.voile(1, 0.5, 0.1, 0.3); await this.plan({ p: V(6.5, 3, 5.5), c: V(0, 1, 0), f: 52 }, { p: V(4.6, 2, 5.6) }, 900); } return;
    }
    // le duel : mon coup d'abord, puis le meilleur d'en face ; les autres comptent sans s'attarder
    const cote = (t?: number) => (k >= 0 ? (t === k ? 0 : t === (k ^ 1) ? 1 : null) : null), coups = ev.filter((e) => (e.k === "duo" || e.k === "attaque") && cote(e.t) !== null), mien = coups.filter((e) => cote(e.t) === 0).sort((a, b) => Number(b.s === me || b.o === me) - Number(a.s === me || a.o === me)), sien = coups.filter((e) => cote(e.t) === 1).sort((a, b) => b.n! - a.n!);
    const echec = ev.find((e) => e.s === me && (e.k === "perdu" || e.k === "loupe")); if (echec && this.moi) { void this.plan({ p: V(-2, 1.3, 4.6), c: this.moi.g.position.clone().setY(0.8), f: this.champ(1, 1.05, 2.7, 30, 60) }, {}, 300); await this.rate(this.moi, { chute: echec.k === "perdu" }); }
    for (const e of mien.slice(0, 1)) { const A = G(e.s); if (A) await this.coup(A, G(e.o) ?? null, 0, e.n ?? 0); } const seul = ev.find((e) => e.k === "soutien" && e.s === me); if (seul && this.moi) { this.moi.passe("appelle"); this.dis("gene", this.tete(this.moi)); await this.an.attend(560); } for (const e of sien.slice(0, 1)) { const A = G(e.s); if (A) await this.coup(A, G(e.o) ?? null, 1, e.n ?? 0); }
    const ch = ev.find((e) => e.k === "echauffe" && e.s === me); if (ch && this.moi) { const a = this.moi; void this.plan({ p: V(2.2, 1.2, 4.6), c: V(0, 1.1, 2), f: this.champ(1.3, 1.1, 3, 32, 60) }, { p: V(1.4, 1, 4.4) }, 1200); a.passe("court"); this.auraVers = 0.8; this.dis("nombre", this.tete(a), 1); await a.va(V(1.3, 0, 1.2), 4); await a.va(V(-0.55, 0, 2.3), 4); a.passe("poing"); await this.an.attend(300); }
    const g = ev.find((e) => e.k === "duel-gagne" && cote(e.t) !== null); if (g) { const moi = cote(g.t) === 0, V0 = this.camps[moi ? 0 : 1].map((i) => G(i)!), P0 = this.camps[moi ? 1 : 0].map((i) => G(i)!), T = this.totems[moi ? 1 : 0]!; T.r.v = 14; this.choc(T.g.position.clone().setY(1.3), 1, BRAISE, "brise"); this.volent(T.g.position.clone().setY(1.4), 14, [this.O.tesson!], T.verre.material as never); for (const a of V0) a.passe("sacre"); for (const a of P0) a.passe("tete"); this.dis(moi ? "gagne" : "perdu", V(0, 2.4, 0)); this.o.sound(moi ? "victoire" : "defaite"); if (moi) void this.confettis([CITRON, CHAUX, BRAISE], V(0, 0, 1.5), 1.2); const c: Vector3 = V0[0]!.g.position; await this.plan(this.autour(c, V0[0]!.g.rotation.y + 0.4, 3.6, 0.8, 1.3, 1.3, 1.2), { p: this.autour(c, V0[0]!.g.rotation.y + 0.1, 3.5, 0.7).p }, 1300, sort); }

  }
}
