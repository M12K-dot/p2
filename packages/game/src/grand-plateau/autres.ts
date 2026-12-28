import { plateau as P } from "@p2/pedagogy/client";
import { S, alea, hex, p, rocher, rond, svg, trait, type Sol } from "./pierre";
import { PlateauScene, type Art } from "./scene";
import type { PlateauEvent, PlateauModel } from "./types";

const box = (x: number, y: number, w: number, h: number, r: number, c: string, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;

/** L'Encerclement : une natte tressée au soleil couchant, des cordes, des pierres aux croisements. */
export class NatteScene extends PlateauScene<P.EncerclementView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#eba06e", sombre: "#84364a", pas: 7, tour: 48, relief: 0.12, onde: 5 }; }
  protected override art(): Art { return { "roc-0": rocher(undefined, 0), "roc-1": rocher(undefined, 1) }; }
  protected override margin() { return 0.2; }
  protected override board() {
    const v = this.v, u = this.u, W = this.bw, H = this.bh, out = [`<defs><pattern id="t" width="${u * 0.34}" height="${u * 0.34}" patternUnits="userSpaceOnUse"><rect width="${u * 0.34}" height="${u * 0.34}" fill="#d8b06a"/><rect x="0" y="0" width="${u * 0.17}" height="${u * 0.17}" fill="#e9c884"/><rect x="${u * 0.17}" y="${u * 0.17}" width="${u * 0.17}" height="${u * 0.17}" fill="#c99b55"/><path d="M0 ${u * 0.085}H${u * 0.17}M${u * 0.255} ${u * 0.17}V${u * 0.34}" stroke="#a87a3a" stroke-width="0.8" opacity="0.6"/></pattern></defs>`, box(4, 7, W - 6, H - 8, 4, "#2b0f18", 0.5)];
    // les franges, puis la natte et ses bandes teintes
    for (let k = 0; k < 40; k++) { const x = (W * (k + 0.5)) / 40; out.push(trait(`M${x} 3L${x + (alea(k) - 0.5) * 5} -3M${x} ${H - 4}L${x + (alea(k + 60) - 0.5) * 5} ${H + 4}`, "#e9c884", 2)); } out.push(box(1, 2, W - 4, H - 6, 3, "url(#t)"), box(1, 2, u * 0.12, H - 6, 0, "#8c2f3c"), box(W - 3 - u * 0.12, 2, u * 0.12, H - 6, 0, "#8c2f3c"));
    const w = this.carte.w, h = this.carte.h; for (let k = 0; k < w; k++) { const a = this.inb(k), b = this.inb((h - 1) * w + k); out.push(trait(`M${a.x} ${a.y + 1.4}V${b.y + 1.4}`, "#5a3014", 2.4, 0.4), trait(`M${a.x} ${a.y}V${b.y}`, "#fff4d6", 2)); } for (let k = 0; k < h; k++) { const a = this.inb(k * w), b = this.inb(k * w + w - 1); out.push(trait(`M${a.x} ${a.y + 1.6}H${b.x}`, "#5a3014", 2.4, 0.4), trait(`M${a.x} ${a.y}H${b.x}`, "#fff4d6", 2)); }
    v.zone.forEach((_, i) => { const q = this.inb(i); out.push(rond(q.x, q.y, u * 0.075, "#8c2f3c")); }); return { key: `${v.zone.length}`, svg: svg(W, H, out.join("")) };
  }
  protected override under() {
    // une teinte par terroir, puis les rochers
    this.v.zone.forEach((z, i) => { const q = this.at(i), g = this.add.graphics().setDepth(12); g.fillStyle([0x8c2f3c, 0x2f6a78, 0xb5701c, 0x5c6b2c, 0x6a4a86][z % 5]!, 0.15).fillRect(q.x - this.u / 2, q.y - this.u / 2, this.u, this.u); }); this.names("#5a1626", { a: 0.95 });
    this.v.own.forEach((o, i) => { if (o === P.ROCHER) { const q = this.at(i); this.img(`roc-${i % 2}`, q.x, q.y - this.u * 0.04, (this.u * 0.98) / 100).setDepth(100 + q.y / 100); } });
  }
  protected override over() { for (const a of this.v.alert) { const c = a.own === this.v.mine ? S.braise : S.or, g = this.add.graphics().setDepth(212); for (const i of a.cells) { const q = this.at(i); g.lineStyle(3, hex(c)).strokeCircle(q.x, q.y, this.u * 0.45); } if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.3, duration: 520, yoyo: true, repeat: -1 }); } }
  protected override async tell(ev: PlateauEvent[]) { for (const e of ev) if (e.k === "capture") { const to = this.pile(e.o); await this.carry((e.x ?? "").split(",").map(Number), 1 - e.o!, to); this.say(to.x, to.y - 20, `+${e.n}`, { bg: S.or, size: 20 }); await this.wait(280); } }
}

const BLOC = (k: number, key: boolean) => svg(100, 100, box(2, 5, 96, 95, 6, "#4b2c1b") + box(1, 1, 97, 93, 6, key ? "#f0b43c" : ["#e6c79a", "#dcb987", "#eed3aa"][k]!) + p("M1 7C1 3 3 1 7 1H92C96 1 98 3 98 7L90 11H9Z", "#fff6e0", 0.7) + p("M98 7V88C98 92 96 94 92 94L88 86V12Z", "#8d6238", 0.4) + (key ? trait("M50 26V70M34 40 50 26 66 40", "#8a4b12", 7) : trait(["M20 66C34 60 46 70 62 64", "M58 24 70 40 64 56", "M18 30H44"][k]!, "#a07a4c", 2.6, 0.6)));
/** La Reconstruction : une porte de ville en ruine, de face, au lever du jour. */
export class PorteScene extends PlateauScene<P.ReconstructionView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#ffe9c2", sombre: "#f0a878", pas: 60, tour: 0, relief: 0.02, onde: 0 }; }
  protected override shapes() { return []; }
  protected override art(): Art { return { "bloc-0": BLOC(0, false), "bloc-1": BLOC(1, false), "bloc-2": BLOC(2, false), cle: BLOC(0, true) }; }
  protected override margin() { return 0.1; }
  protected override sides(): "haut" { return "haut"; }
  protected override camps0() { return []; }
  protected override layout() { super.layout(); const keep = this.big ? 92 : 58, k = Math.min(1, (this.H - keep - 10) / this.bh), cx = this.bx + this.bw / 2, cy = this.by + this.bh / 2; this.u *= k; this.bw *= k; this.bh *= k; this.bx = cx - this.bw / 2; const by = this.H - keep - this.bh; const dy = by - (cy - this.bh / 2); this.by = by; this.recentre(k, cx, cy, dy); }
  protected override board() {
    const v = this.v, u = this.u, W = this.bw, H = this.bh, out: string[] = [];
    v.own.forEach((o, i) => { if (o === P.ROCHER) return; const q = this.inb(i), key = v.keys.includes(i); out.push(box(q.x - u / 2 + 1.5, q.y - u / 2 + 1.5, u - 3, u - 3, 4, key ? "#ffdf8a" : "#ffffff", key ? 0.55 : 0.28), `<rect x="${q.x - u / 2 + 2}" y="${q.y - u / 2 + 2}" width="${u - 4}" height="${u - 4}" rx="4" fill="none" stroke="${key ? "#b36a10" : "#8a5a3a"}" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.7"/>`); });
    return { key: `${v.keys.join(".")}-${v.own.map((o) => (o === P.ROCHER ? 1 : 0)).join("")}`, svg: svg(W, H, out.join("")) };
  }
  protected override under() {
    // le ciel : un soleil, des collines en lointain, le sol de sable
    const W = this.W, H = this.H, sol = this.by + this.bh, g = this.add.graphics().setDepth(1); g.fillStyle(0xfff3cf, 0.9).fillCircle(W * 0.5, sol - H * 0.36, H * 0.24); g.fillStyle(0xffe0a0, 0.35).fillCircle(W * 0.5, sol - H * 0.36, H * 0.36);
    const hill = (y: number, a: number, f: number, c: number) => { g.fillStyle(c); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, y - a * (0.5 + 0.5 * Math.sin(x / f + y)) - a * 0.4 * Math.sin(x / (f * 0.37) + 2)); g.lineTo(W, H); g.closePath(); g.fillPath(); }; hill(sol - 34, 40, 90, 0xe59a78); hill(sol - 10, 26, 62, 0xc97a5c); g.fillStyle(0xd9a866).fillRect(0, sol - 2, W, H - sol + 2); g.fillStyle(0xf0cd92).fillRect(0, sol - 2, W, 4); for (let k = 0; k < 9; k++) g.lineStyle(1.6, 0xb98448, 0.5).lineBetween(0, sol + 10 + k * 11, W, sol + 10 + k * 11 + 3);
    if (this.v.water) this.sea(this.v.water, 300); const v = this.v, size = this.big ? 16 : 11.5; this.plate(W / 2, this.big ? 22 : 14, `${v.scores[0]} / ${v.goal}`, { size: size * 1.2, bg: S.or }).setDepth(500); if (v.rise !== null) this.plate(W - (this.big ? 90 : 58), this.big ? 22 : 14, `${this.m.words.tide} ${v.rise}`, { size, bg: "#2f7f92", fg: "#ffffff", max: this.big ? 170 : 110 }).setDepth(500);
  }
  private sea(rows: number, depth: number) { const sol = this.by + this.bh, y = sol - rows * this.u, g = this.add.graphics().setDepth(depth); g.fillStyle(0x3f9fb0, 0.62).fillRect(0, y, this.W, this.H - y); for (let k = 0; k < 3; k++) { g.lineStyle(2.4 - k * 0.6, 0xe6fbff, 0.8 - k * 0.2); g.beginPath(); for (let x = 0; x <= this.W; x += 6) { const yy = y + k * 8 + Math.sin(x / 16 + k) * 2.4; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); } g.strokePath(); } if (!this.o.reduced) this.tweens.add({ targets: g, y: 3, duration: 1500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); return g; }
  private bloc(i: number, x: number, y: number, key = false) { return this.img(key ? "cle" : `bloc-${Math.floor(alea(i) * 3)}`, x, y, this.u / 100); }
  protected override stones() { this.v.own.forEach((o, i) => { if (o !== 0) return; const q = this.at(i); this.bloc(i, q.x, q.y).setDepth(100 + i / 1000); }); }
  protected override aims() {
    if (this.m.can) for (const i of this.v.open) { const q = this.at(i), g = this.add.graphics({ x: q.x, y: q.y }).setDepth(80); g.fillStyle(0xffffff, 0.5).fillRoundedRect(-this.u / 2 + 3, -this.u / 2 + 3, this.u - 6, this.u - 6, 4); if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.35, duration: 800, yoyo: true, repeat: -1 }); this.hot(q.x, q.y, this.u, () => this.touch(i)); }
    for (const i of this.aimed(this.m.pick)) { const q = this.at(i), b = this.bloc(i, q.x, q.y - this.u * 0.14, this.v.keys.includes(i)).setDepth(330).setAlpha(0.9); if (!this.o.reduced) this.tweens.add({ targets: b, y: q.y, duration: 520, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); const g = this.add.graphics().setDepth(331); g.lineStyle(3, hex(S.or)).strokeRoundedRect(q.x - this.u / 2, q.y - this.u / 2, this.u, this.u, 5); }
    for (const k of this.m.picks) for (const i of this.aimed(k.choice)) { const q = this.at(i), s = this.m.seats[k.seat]; if (s) this.person(s, q.x + this.u * 0.2, q.y + this.u * 0.45, this.u * 0.8).setDepth(335).setAlpha(0.92); }
  }
  /** L'équipe au pied du mur. */
  protected override camps() { const all = [...this.m.seats], h = this.big ? 84 : 54, step = Math.min(h * 0.92, (this.W - 12) / all.length), y = this.H - (this.big ? 12 : 9), size = this.big ? 13 : 9; all.forEach((s, k) => { const x = this.W / 2 + (k - (all.length - 1) / 2) * step; this.person(s, x, y, h).setDepth(400 + k); this.place(s.i, x, y - h * 0.5); if (step > 30 || s.me) this.plate(x, y, s.me ? this.m.words.you : s.short, { size, max: Math.max(40, step - 2), bg: s.me ? S.or : S.lait }).setDepth(480 + k); }); }
  protected override colOf() { return undefined; }
  protected override laid() { return []; }
  protected override async tell(ev: PlateauEvent[], next: PlateauModel) {
    const all = ev.filter((e) => e.k === "bloc" || e.k === "cle"), few = all.length < 9; void next;
    await Promise.all(all.map(async (e, k) => { const q = this.at(e.t!), from = this.seat(e.s), b = this.bloc(e.t!, from.x, from.y, e.k === "cle").setDepth(640).setAlpha(0); await this.wait((e.s === this.m.me ? 0 : 220) + k * (few ? 110 : 40)); b.setAlpha(1); await this.move(b, { x: q.x, y: q.y - this.u * 1.2 }, 300); await this.move(b, { y: q.y }, 140, "Quad.easeIn"); this.o.sound(e.k === "cle" ? "gong" : "pierre"); this.puff(q.x, q.y + this.u * 0.4, this.u * 0.4); if (few) this.say(q.x, q.y - this.u * 0.6, this.who(e.s), { ms: 560 }); }));
    for (const e of ev) if (e.k === "entraine") { const a = this.at(e.o!), q = this.at(e.t!), b = this.bloc(e.t!, a.x, a.y - this.u).setDepth(645).setAlpha(0); this.o.sound("corde"); await this.move(b, { alpha: 1 }, 100); await this.move(b, { x: q.x, y: q.y }, 280, "Quad.easeIn"); this.o.sound("pierre"); this.puff(q.x, q.y + this.u * 0.4, this.u * 0.35, S.or); } else if (e.k === "maree") { this.o.sound("eau"); const g = this.sea(this.v.water + 1, 700); g.y = this.u; await this.move(g, { y: 0 }, 700, "Sine.easeOut"); await this.wait(300); }
    if (all.length) await this.wait(200);
  }
}
