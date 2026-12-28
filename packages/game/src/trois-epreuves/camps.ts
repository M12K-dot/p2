import type { ParcheminsView } from "@p2/pedagogy";
import { E, aplat, brume, casePointue, courbe, degrade, estampe, filet, hex, main, mont, parasol, rond, sapin, svg, tour } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, echarpe, type Art } from "./scene";
import type { SceneEvent, SceneModel } from "./types";

/** Parchemins Sacrés : une clairière la nuit, un camp par équipe, et la tour des gardiens au milieu. */
export class CampsScene extends EpreuveScene {
  private get w() { return this.m.world as ParcheminsView; }
  protected override poses(): Pose[] { return ["course"]; }
  protected override ambiance() { return `${this.w.teams.length}-${this.w.mine}`; }
  protected override art(): Art { return { feu: svg(40, 46, aplat(rond(20, 26, 18, 18), E.kaki, 0.3) + aplat(courbe([[20, 4], [28, 18], [31, 30], [20, 40], [9, 30], [14, 20]]), E.braise) + aplat(courbe([[20, 16], [25, 26], [20, 37], [14, 29]]), "#ffd277") + filet("M8 42L32 36M8 36L32 42", 4, E.brun)), oeil: svg(50, 30, estampe(courbe([[3, 15], [14, 5], [27, 3], [40, 8], [47, 15], [38, 24], [25, 27], [12, 23]]), E.blanc, 3) + aplat(rond(25, 15, 7, 7, 2), E.encre)), secret: svg(74, 48, estampe("M8 12H64V34H8Z", E.papier, 3) + estampe("M4 8H11V38H4ZM61 8H68V38H61Z", E.bois, 3) + aplat("M27 12H45V34H27Z", E.encre) ) }; }
  private get u() { return Math.min(this.large ? 1.25 : 0.86, Math.sqrt((this.W * this.H) / (this.w.teams.length + 1)) / 165); }
  /** Mon camp en bas, les autres tout autour. */
  private camp(k: number) { const n = this.w.teams.length; if (k === n) return { x: this.W / 2, y: this.H * (this.large ? 0.5 : 0.55) }; const mine = this.w.mine ?? 0, a = Math.PI / 2 + (2 * Math.PI * ((k - mine + n) % n)) / n; return { x: this.W / 2 + Math.cos(a) * this.W * (n > 6 ? 0.4 : 0.35), y: this.H * 0.51 + Math.sin(a) * this.H * 0.335 }; }
  protected fond(): string {
    const { W, H } = this, r = main(77), n = this.w.teams.length, u = this.u; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * 0.84, H * 0.08, 19, 19), E.papier) + aplat(rond(W * 0.84 - 8, H * 0.075, 17, 17), E.nuit);
    for (let i = 0; i < 26; i++) b += aplat(rond(r() * W, r() * H * 0.14, 1.4, 1.4), E.papier, 0.8);
    b += mont(W, H * 0.13, H * 0.05, 12, H, E.indigo, { trait: 2, n: 7 }) + `<path d="M0 ${H * 0.16}H${W}V${H}H0Z" fill="${E.pin}"/>`;
    for (let i = 0; i < W / 17; i++) b += sapin(i * 18 + r() * 10, H * (0.17 + r() * 0.03), 40 + r() * 34, i % 3 ? "#17393a" : E.foret);
    b += aplat(rond(W / 2, H * 0.57, W * 0.56, H * 0.42, 3), E.foret) + aplat(rond(W / 2, H * 0.57, W * 0.47, H * 0.35, 5), E.mousse, 0.55) + aplat(rond(W / 2, H * 0.5, W * 0.2, H * 0.14, 5), "#ffd277", 0.16);
    // les pistes entre les camps et la tour
    for (let k = 0; k < n; k++) { const p = this.camp(k), c = this.camp(n); b += `<path d="M${p.x} ${p.y}Q${(p.x + c.x) / 2 + 14} ${(p.y + c.y) / 2 + 10} ${c.x} ${c.y + 12}" fill="none" stroke="${E.lin}" stroke-width="${7 * u}" stroke-linecap="round" stroke-dasharray="1 ${13 * u}" opacity="0.7"/>`; }
    b += tour(W / 2, this.camp(n).y + 8, u * 0.64, 3, { feu: true, fanion: E.papier });
    for (let k = 0; k < n; k++) { const p = this.camp(k); b += aplat(rond(p.x, p.y + 8 * u, 62 * u, 25 * u, k), E.lin, 0.9) + filet(rond(p.x, p.y + 8 * u, 62 * u, 25 * u, k), 2, E.encre, 0.5) + casePointue(p.x - 34 * u, p.y - 4 * u, 0.5 * u, { feu: true, toit: echarpe(k) }) + casePointue(p.x + 38 * u, p.y - 8 * u, 0.42 * u, { feu: true, toit: echarpe(k) }); }
    for (let i = 0; i < 12; i++) { const x = r() < 0.5 ? r() * W * 0.07 : W * (0.93 + r() * 0.07), y = H * (0.3 + r() * 0.72); b += i % 2 ? parasol(x, y, this.large ? 82 : 52, E.foret, i) : sapin(x, y, this.large ? 86 : 54, "#17393a"); }
    return svg(W, H, b + brume(W * 0.03, H * 0.94, W * 0.34, 11, E.celadon, 0.35), { defs: degrade("c", [[0, E.nuit], [0.16, E.indigo], [0.3, E.pin]]) });
  }
  private rouleaux(x: number, y: number, has: { soleil: number; lune: number } | null, count: number, u: number) {
    const keys = has ? [...Array(has.soleil).fill("rouleau-soleil"), ...Array(has.lune).fill("rouleau-lune")] : Array(count).fill("secret"), max = 4; keys.slice(0, max).forEach((k: string, i) => { this.img(k, x + (i - (Math.min(max, keys.length) - 1) / 2) * 30 * u, y, 0.6 * u).setDepth(320); if (k === "secret") this.texte(x + (i - (Math.min(max, keys.length) - 1) / 2) * 30 * u, y - 0.5, "?", 13 * u, { titre: true, c: E.papier }).setDepth(321); });
    if (keys.length > max) this.plaque(x + 74 * u, y, `x${keys.length}`, { size: 12 }).setDepth(322);
  }
  protected draw() {
    const w = this.w, n = w.teams.length, u = this.u, pick = this.m.pick as { voler?: number; garder?: boolean; epier?: number } | null, aim = pick?.voler ?? pick?.epier;
    for (let k = 0; k <= n; k++) {
      const p = this.camp(k), t = w.teams[k], mine = k === w.mine, safe = t?.order !== null && t !== undefined;
      if (k < n && t) {
        const list = this.m.seats.filter((s) => Math.floor(s.i / 3) === k); list.forEach((s, i) => { const h = this.tete(s, p.x + (i - (list.length - 1) / 2) * 30 * u, p.y - 2 * u - (i === 1 ? 5 * u : 0), (s.me ? 46 : 39) * u).setDepth(300); if (safe) h.setAlpha(0.45); });
        if (safe) this.img("sceau", p.x, p.y - 4, 0.8 * u).setDepth(330); else this.rouleaux(p.x, p.y + 25 * u, t.has, t.count, u);
        if (t.climbing) { const f = this.img("feu", p.x + 52 * u, p.y + 16 * u, 0.95 * u).setDepth(325); if (!this.o.reduced) this.tweens.add({ targets: f, scaleY: f.scaleY * 1.16, duration: 260, yoyo: true, repeat: -1 }); }
      } else this.rouleaux(p.x, p.y + 26 * u, w.wardens, w.wardens.soleil + w.wardens.lune, u);
      const l = safe ? null : this.plaque(p.x, p.y + (k === n ? 48 : 49) * u, mine ? this.m.words.you : this.sujet(w.places[k]!.subject), { size: Math.max(11.5, 13.5 * u), max: 104 * u, bg: mine ? E.kaki : aim === k ? "#ffd9a8" : E.papier });
      if (mine) { if (!safe && t && t.count) this.touche(p.x, p.y, 110 * u, 84 * u, { garder: true }); if (pick?.garder) this.entoure(p.x, p.y + 6 * u, 92 * u, 1.35); }
      else if (!safe) { this.touche(p.x, p.y + 10 * u, 110 * u, 92 * u, { voler: k }); if (l && aim !== undefined && aim === k) { this.entoure(p.x, p.y + 8 * u, 96 * u, 1.3); if (pick?.epier === k) this.img("oeil", p.x, p.y - 34 * u, 0.9 * u).setDepth(810); } }
      const here = this.m.picks.filter((x) => { const c = x.choice as { voler?: number; epier?: number; garder?: boolean }; return (c.voler ?? c.epier) === k || (c.garder && mine); }); here.forEach((x, i) => { const s = this.seat(x.seat); if (s && !mine) this.tete(s, p.x - 46 * u - i * 5, p.y - 24 * u + i * 26 * u, 30 * u).setDepth(345); });
    }
    this.nappes(this.H * 0.9, 0.25);
  }
  protected async tell(ev: SceneEvent[], next: SceneModel) {
    const w = this.w, mine = w.mine ?? -1, u = this.u, sync = new Set(ev.filter((e) => e.k === "synchro").map((e) => e.t)), raids = ev.filter((e) => ["vol", "repousse", "vide"].includes(e.k)), rest = ev.filter((e) => !["vol", "repousse", "vide", "synchro", "prend"].includes(e.k)), run = [...raids.filter((e) => e.t === mine), ...raids.filter((e) => e.o === mine), ...raids.filter((e) => e.t !== mine && e.o !== mine).slice(0, 3)]; void next;
    for (const e of rest.filter((x) => x.k.startsWith("epie"))) { const p = this.camp(e.t ?? w.teams.length), o = this.img("oeil", p.x, p.y - 20, 1.3 * u).setDepth(860); this.o.sound(e.k === "epie" ? "souffle" : "rate"); if (e.k !== "epie") o.setTint(0x8f82b5); await this.move(o, { y: p.y - 40, alpha: 0.2 }, 620); o.destroy(); }
    for (const e of run) {
      const a = this.camp(e.t!), b = this.camp(e.o!), fast = e.t !== mine && e.o !== mine, went = new Set((e.x ?? "").split(",")), team = this.m.seats.filter((s) => went.has(String(s.i))), all = team.map((s, i) => this.perso(s, a.x + (i - 1) * 18 * u, a.y, 56 * u, "course").setFlipX(b.x < a.x).setDepth(840)); this.o.sound("pas");
      if (sync.has(e.t)) { const r = this.add.ellipse(a.x, a.y, 20, 20).setStrokeStyle(4, hex(E.kaki)).setDepth(839); this.o.sound("tambour"); void this.move(r, { scale: 7, alpha: 0 }, 460).then(() => r.destroy()); }
      await this.move(all, { x: `+=${(b.x - a.x) * 0.86}`, y: `+=${(b.y - a.y) * 0.86}` }, fast ? 300 : 480, "Sine.easeIn");
      if (e.k === "vol") { this.o.sound("coup"); this.nuage(b.x, b.y, 80 * u); const k = ev.find((x) => x.k === "prend" && x.t === e.t), s = this.img(k?.x ? `rouleau-${k.x}` : "rouleau", b.x, b.y, 0.95 * u).setDepth(850); void this.move(all, { x: `-=${(b.x - a.x) * 0.86}`, y: `-=${(b.y - a.y) * 0.86}` }, fast ? 280 : 480); await this.move(s, { x: a.x, y: a.y - 12 }, fast ? 280 : 480); if (e.t === mine) { this.o.sound("juste"); await this.wait(260); } s.destroy(); }
      else { this.o.sound(e.k === "vide" ? "rate" : "parade"); this.nuage(b.x, b.y, 60 * u); if (e.o === mine) this.secoue(4); await this.move(all, { x: a.x, y: a.y, alpha: 0 }, fast ? 260 : 420, "Quad.easeOut"); }
      all.forEach((x) => x.destroy());
    }
    for (const e of rest.filter((x) => !x.k.startsWith("epie"))) { const p = this.camp(e.t ?? 0), t = this.camp(w.teams.length); if (e.k === "monte") { this.o.sound("corne"); const f = this.img("feu", p.x, p.y - 20, 1.4 * u).setDepth(850); await this.move(f, { y: p.y - 44 }, 380); f.destroy(); } else if (e.k === "tour") { this.o.sound("gong"); await this.move(this.img("rouleau", p.x, p.y, u).setDepth(850), { x: t.x, y: t.y - 40 }, 460); await this.tampon(p.x, p.y, true, 60 * u); await this.wait(e.t === mine ? 500 : 120); } else if (e.k === "redescend") { this.o.sound("rate"); this.monte(p.x, p.y, "!", { bg: E.lilas }); await this.wait(280); } }
  }
}
