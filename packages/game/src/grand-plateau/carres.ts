import { plateau as P } from "@p2/pedagogy/client";
import { PIERRES, S, alea, at, bombe, halo, hex, mix, ovale, p, pente, rond, svg, trait, type Sol } from "./pierre";
import { PlateauScene, type Art } from "./scene";
import type { PlateauEvent, PlateauModel, PlateauSeat } from "./types";

const box = (x: number, y: number, w: number, h: number, r: number, c: string, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ""}/>`;

/** La Conquête : une terrasse de grès à trois marches. Plus c'est haut, plus ça vaut. */
export class TerrasseScene extends PlateauScene<P.ConqueteView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#f7e7c4", sombre: "#cda063", pas: 7, tour: 44, relief: 0.14 }; }
  protected override board() {
    const v = this.v, u = this.u, W = this.bw, H = this.bh, step = ["#c99c60", "#ddb679", "#f1d59d"], g = u * 0.045, out: string[] = [box(3, 6, W - 4, H - 4, u * 0.22, S.brun, 0.45), box(0, 0, W - 2, H - 4, u * 0.22, "#a87843"), box(2, 2, W - 6, H - 9, u * 0.2, "#b98a52")];
    // les marches : l'ombre d'une terrasse tombe sur celle du dessous
    for (const level of [1, 2, 3]) {
      const cells = v.value.flatMap((x, i) => (x >= level ? [i] : [])), xs = cells.map((i) => this.inb(i)); if (!xs.length) continue; const a = Math.min(...xs.map((q) => q.x)) - u / 2, b = Math.min(...xs.map((q) => q.y)) - u / 2, w = Math.max(...xs.map((q) => q.x)) + u / 2 - a, h = Math.max(...xs.map((q) => q.y)) + u / 2 - b;
      if (level > 1) out.push(box(a + u * 0.02, b + u * 0.12, w + u * 0.1, h + u * 0.06, u * 0.16, S.brun, 0.42), box(a - u * 0.03, b - u * 0.03, w + u * 0.06, h + u * 0.08, u * 0.14, mix(step[level - 1]!, S.brun, 0.4)));
    }
    v.value.forEach((x, i) => { const q = this.inb(i), t = 0.09 * (v.zone[i]! % 5) - 0.12, c = mix(step[x - 1]!, t > 0 ? "#ffffff" : S.terre, Math.abs(t) + 0.05 * alea(i)), s = u - 2 * g; out.push(box(q.x - s / 2, q.y - s / 2 + 1.4, s, s, u * 0.12, mix(c, S.brun, 0.45)), box(q.x - s / 2, q.y - s / 2, s, s - 1.2, u * 0.12, c), trait(`M${q.x - s * 0.4} ${q.y - s / 2 + 1.6}H${q.x + s * 0.36}`, "#ffffff", 1.3, 0.45)); if (alea(i * 7) > 0.6) out.push(trait(`M${q.x - s * 0.3} ${q.y + s * (alea(i) - 0.5) * 0.6}q${s * 0.2} ${s * 0.08} ${s * 0.5} 0`, S.terre, 1, 0.22)); for (let k = 0; k < x; k++) out.push(rond(q.x + (k - (x - 1) / 2) * u * 0.15, q.y + u * 0.33, u * 0.045, S.brun, 0.55)); });
    return { key: `${v.zone.length}.${v.zone.join("")}`, svg: svg(W, H, out.join("")) };
  }
  protected override under() {
    this.names(S.brun, { a: 0.62 });
    this.v.clear.forEach((c, i) => { if (c < 0) return; const q = this.at(i), g = this.add.graphics().setDepth(65); g.fillStyle(hex(PIERRES[c]!.base), 0.26).fillCircle(q.x, q.y, this.u * 0.4); g.lineStyle(2, hex(PIERRES[c]!.base), 0.9).strokeCircle(q.x, q.y, this.u * 0.4); g.lineStyle(1.4, hex(PIERRES[c]!.light), 0.9).strokeCircle(q.x, q.y, this.u * 0.27); });
  }
  protected override async tell(ev: PlateauEvent[], next: PlateauModel) {
    const now = (next.world as P.ConqueteView).clear, was = this.v.clear, fresh = now.flatMap((c, i) => (c >= 0 && was[i] !== c ? [i] : [])); if (!ev.some((e) => e.k === "clairiere") || !fresh?.length) return;
    this.o.sound("gemme"); for (const i of fresh) { const q = this.at(i); this.puff(q.x, q.y, this.u * 0.42, PIERRES[now[i]!]!.light, 6); } await this.wait(420);
  }
}

/** Les six pouvoirs, gravés et allumés. Cadre 100 × 100. */
export const GLYPHES: Record<P.Pouvoir, { c: string; d: string }> = {
  source: { c: "#8fe3f2", d: trait("M50 24C38 42 32 50 32 60 32 72 40 78 50 78S68 72 68 60C68 50 62 42 50 24Z", "#8fe3f2", 6) + trait("M42 62C42 67 45 70 50 70", "#8fe3f2", 5) }, pont: { c: "#ffd27a", d: trait("M20 62C32 34 68 34 80 62M20 62V72M80 62V72M36 50V70M50 45V70M64 50V70M18 72H82", "#ffd27a", 5.500) },
  phare: { c: "#fff2a8", d: trait("M42 78 46 44H54L58 78ZM43 44H57V34H43Z", "#fff2a8", 5) + trait("M34 34 22 26M66 34 78 26M34 42 20 44M66 42 80 44M50 26V16", "#fff2a8", 5) }, forge: { c: "#ff9b61", d: trait("M26 40H66C66 50 76 50 80 48 76 60 64 60 60 62V70H68V78H36V70H44V60C34 58 26 52 26 40Z", "#ff9b61", 5.500) + trait("M40 30 44 20M52 30V18M62 30 60 21", "#ff9b61", 4.500) },
  eboulis: { c: "#ffb3a0", d: trait("M16 76 44 30 62 56 70 44 86 76Z", "#ffb3a0", 5.500) + rond(30, 40, 5, "#ffb3a0") + rond(20, 54, 4, "#ffb3a0") + rond(72, 30, 4.500, "#ffb3a0") }, miroir: { c: "#d9c8ff", d: trait("M50 18V82", "#d9c8ff", 4.500) + trait("M38 34 20 50 38 66ZM62 34 80 50 62 66Z", "#d9c8ff", 5.500) },
};
/** Les Zones spéciales : un jardin de mousse, des dalles d'ardoise, six signes qui brillent. */
export class MousseScene extends PlateauScene<P.ZonesView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#a9c07a", sombre: "#4d6f43", pas: 9, tour: 36, relief: 0.08, onde: 7 }; }
  protected override art(): Art { return Object.fromEntries(P.POUVOIRS.map((k) => [`signe-${k}`, svg(100, 100, rond(50, 50, 48, "url(#h)") + GLYPHES[k].d, halo("h", GLYPHES[k].c, 0.55))])); }
  protected override board() {
    const v = this.v, u = this.u, W = this.bw, H = this.bh, out = [box(3, 6, W - 4, H - 4, u * 0.3, "#1f3324", 0.5), box(0, 0, W - 2, H - 3, u * 0.3, "#3c5b3a")]; for (let i = 0; i < 90; i++) out.push(ovale(alea(i) * W, alea(i + 50) * H, u * 0.13, u * 0.09, alea(i + 9) > 0.5 ? "#6f9553" : "#557a45", 0.8));
    v.zone.forEach((z, i) => { const q = this.inb(i), s = u * 0.88, c = mix(["#66727a", "#737a74", "#5d6b72", "#7a7c80", "#6b746c"][z % 5]!, "#ffffff", 0.08 * alea(i)), j = (k: number) => (alea(i * 9 + k) - 0.5) * u * 0.07, d = `M${q.x - s / 2 + 4 + j(1)} ${q.y - s / 2 + j(2)}L${q.x + s / 2 - 4 + j(3)} ${q.y - s / 2 + j(4)}Q${q.x + s / 2} ${q.y - s / 2} ${q.x + s / 2 + j(5)} ${q.y - s / 2 + 5}L${q.x + s / 2 + j(6)} ${q.y + s / 2 - 5}Q${q.x + s / 2} ${q.y + s / 2} ${q.x + s / 2 - 5} ${q.y + s / 2 + j(7)}L${q.x - s / 2 + 5} ${q.y + s / 2 + j(8)}Q${q.x - s / 2} ${q.y + s / 2} ${q.x - s / 2 + j(9)} ${q.y + s / 2 - 5}L${q.x - s / 2 + j(10)} ${q.y - s / 2 + 5}Q${q.x - s / 2} ${q.y - s / 2} ${q.x - s / 2 + 4 + j(1)} ${q.y - s / 2 + j(2)}Z`; out.push(at(1, 2.5, p(d, "#22302a", 0.8)), p(d, c), trait(`M${q.x - s * 0.36} ${q.y - s * 0.44}H${q.x + s * 0.3}`, "#cfd8d2", 1.4, 0.5)); if (alea(i + 77) > 0.7) out.push(ovale(q.x + s * 0.34, q.y + s * 0.36, u * 0.14, u * 0.1, "#7fa55c", 0.9)); });
    return { key: v.zone.join(""), svg: svg(W, H, out.join("")) };
  }
  protected override under() {
    this.names("#eef4e6", { a: 0.8 });
    for (const z of this.v.zones) { const q = this.at(z.at), used = this.v.own[z.at]! >= 0, s = this.img(`signe-${z.p}`, q.x, q.y, (this.u * 0.92) / 100).setDepth(used ? 210 : 62); if (used) s.setScale(s.scale * 0.5).setPosition(q.x + this.u * 0.27, q.y - this.u * 0.27); else if (!this.o.reduced) this.tweens.add({ targets: s, alpha: 0.6, duration: 1100, yoyo: true, repeat: -1, delay: (z.at * 137) % 900 }); }
    if (this.v.bridge) this.plate(this.W / 2, this.H - 12, this.m.words.bridge, { size: this.big ? 14 : 11, bg: "#ffd27a", max: this.W - 20 }).setDepth(500);
  }
  protected override async tell(ev: PlateauEvent[]) {
    for (const e of ev) {
      if (e.k === "source" || e.k === "miroir") { this.o.sound(e.k === "source" ? "eau" : "gemme"); await this.drop(this.at(e.o!), e.t!, this.colOf(e.s) ?? 0); }
      else if (e.k === "eboulis") { const from = this.at(e.o!); this.o.sound("eboulis"); this.shake(5); const list = (e.x ?? "").split(",").map(Number); await Promise.all(list.map(async (i) => { const q = this.at(i), s = this.stone(this.v.own[i]!, q.x, q.y, this.u * 0.86, i).setDepth(620), c = this.rect(q.x - this.u * 0.4, q.y - this.u * 0.4, this.u * 0.8, this.u * 0.8, "#6b746c").setDepth(180); await this.move(s, { x: q.x + (q.x - from.x) * 3, y: q.y + (q.y - from.y) * 3, angle: 260, alpha: 0 }, 560, "Quad.easeIn"); s.destroy(); void c; })); }
      else if (e.k === "phare" || e.k === "forge" || e.k === "pont") { const q = this.at(e.t!), s = this.img(`signe-${e.k}`, q.x, q.y, (this.u * 0.8) / 100).setDepth(640); this.o.sound(e.k === "forge" ? "gong" : "gemme"); await this.move(s, { scale: s.scale * 2, alpha: 0 }, 460); s.destroy(); }
      else if (e.k === "eveil") { this.o.sound("gemme"); for (const i of (e.x ?? "").split(",").map(Number)) { const q = this.at(i); this.puff(q.x, q.y, this.u * 0.5, "#fff2a8"); } await this.wait(420); }
    }
  }
}

const GEMME = svg(100, 100, rond(50, 52, 48, "url(#h)") + p("M50 14 78 38 66 82H34L22 38Z", "#25b3c9") + p("M50 14 78 38 58 42Z", "#b7f5ff") + p("M50 14 22 38 42 42Z", "#79dcec") + p("M42 42 58 42 50 80Z", "#46c9dd") + p("M58 42 78 38 66 82 50 80Z", "#1488a1") + trait("M30 34 44 22", "#ffffff", 3, 0.9), halo("h", "#7ff0ff", 0.6));
/** Le couvercle d'une jarre enterrée. Fêlé : on l'a sondé. */
const couvercle = (k: number, sonde: boolean) => svg(100, 100, ovale(54, 60, 44, 38, "url(#o)") + rond(50, 50, 40, "url(#c)") + `<circle cx="50" cy="50" r="30" fill="none" stroke="#1c2348" stroke-width="2.4" opacity="0.5"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2 + k; return trait(`M${50 + Math.cos(a) * 31} ${50 + Math.sin(a) * 31}L${50 + Math.cos(a) * 38} ${50 + Math.sin(a) * 38}`, "#1c2348", 2.4, 0.5); }).join("") + (sonde ? trait("M30 26 44 44 38 56 56 66 60 82", "#ffd98a", 3.4) : rond(50, 50, 9, "url(#c)") + rond(48, 48, 3, "#c4cbff", 0.7)), bombe("c", { base: "#4a5590", light: "#8f9ad6", dark: "#222a57", vein: "#8f9ad6", ink: "#fff" }) + halo("o", "#070a1c", 0.7));
/** Le Plateau mystérieux : la nuit, des jarres enterrées, des gemmes, des nombres qui luisent. */
export class NuitScene extends PlateauScene<P.MysterieuxView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#58639c", sombre: "#1a2146", pas: 7, tour: 46, relief: 0.13 }; }
  protected override art(): Art { return { gemme: GEMME, "jarre-0": couvercle(0, false), "jarre-1": couvercle(0.4, false), sonde: couvercle(0.2, true) }; }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, out = [box(3, 7, W - 4, H - 6, u * 0.3, "#05081a", 0.6), box(0, 0, W - 2, H - 3, u * 0.3, "#29326a"), box(4, 4, W - 10, H - 11, u * 0.26, "#313b78")]; this.v.own.forEach((_, i) => { const q = this.inb(i); out.push(rond(q.x + 0.8, q.y + 1.4, u * 0.44, "#4d589c"), rond(q.x, q.y, u * 0.44, "#1a2150"), rond(q.x + 1, q.y + 2, u * 0.4, "#222b60")); });
    return { key: String(this.v.own.length), svg: svg(W, H, out.join("")) };
  }
  protected override stoneSize() { return 0.8; }
  protected override under() {
    this.v.own.forEach((o, i) => {
      const q = this.at(i); if (o !== P.LIBRE) return; const known = this.v.known.includes(i), s = this.img(known ? "sonde" : `jarre-${i % 2}`, q.x, q.y, (this.u * 0.96) / 100).setDepth(60); void s;
      if (known) { if (this.v.gem[i]) this.img("gemme", q.x, q.y, (this.u * 0.62) / 100).setDepth(64); const t = this.v.topics[this.v.zone[i]!]; if (t && this.u > 34) this.text(q.x, q.y + this.u * 0.36, this.m.subjects[t.subject] ?? t.subject, Math.max(8, this.u * 0.17), "#ffe9b8", { w: this.u }).setDepth(66); }
    });
  }
  protected override over() {
    this.v.own.forEach((o, i) => { if (o < 0) return; const q = this.at(i); if (this.v.gem[i]) { const g = this.img("gemme", q.x, q.y - this.u * 0.02, (this.u * 0.66) / 100).setDepth(205); if (!this.o.reduced) this.tweens.add({ targets: g, scale: g.scale * 1.1, duration: 900 + (i % 5) * 90, yoyo: true, repeat: -1 }); } const n = this.v.count[i]; if (n !== null && n !== undefined) this.plate(q.x + this.u * 0.27, q.y + this.u * 0.27, String(n), { size: Math.max(9, this.u * 0.27), bg: n ? "#ffe08a" : "#8f9ad6" }).setDepth(208); });
  }
  protected override dot() { /* les jarres se suffisent */ }
  protected override async tell(ev: PlateauEvent[]) {
    for (const e of ev.filter((x) => x.k === "gemme").slice(0, 6)) { const q = this.at(e.t!), g = this.img("gemme", q.x, q.y, (this.u * 0.7) / 100).setDepth(650); this.o.sound("gemme"); this.puff(q.x, q.y, this.u * 0.5, "#b7f5ff"); await this.move(g, { y: q.y - this.u * 0.6, scale: g.scale * 1.3 }, 260, "Back.easeOut"); await this.move(g, { y: q.y, scale: g.scale / 1.3 }, 160); g.destroy(); }
    const s = ev.find((e) => e.k === "sonde"); if (s) { const q = this.at(s.t!); this.img("sonde", q.x, q.y, (this.u * 0.96) / 100).setDepth(640); if (s.n) this.img("gemme", q.x, q.y, (this.u * 0.6) / 100).setDepth(645); this.o.sound(s.n ? "gemme" : "touche"); this.say(q.x, q.y - this.u * 0.6, s.n ? "✦" : this.m.words.empty, { bg: "#ffe08a" }); await this.wait(700); }
  }
}

/** Un quart de roue dentée, au bord des lignes qui vont bouger. */
const ROUE = svg(100, 100, ovale(53, 56, 44, 42, "url(#o)") + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => at(50, 50, p("M-7 -48H7L9 -34H-9Z", "#b5713c"), { r: i * 36 })).join("") + rond(50, 50, 38, "url(#c)") + rond(50, 50, 14, "#33211a") + rond(50, 50, 9, "#d99a5c") + [0, 1, 2, 3, 4].map((i) => at(50, 50, rond(0, -25, 5, "#5b3219"), { r: i * 72 })).join(""), bombe("c", { base: "#c07a42", light: "#f3bd84", dark: "#6b3a1b", vein: "#fff", ink: "#000" }) + halo("o", "#101820", 0.6));
const FLECHE = svg(100, 100, trait("M16 50H78M56 26 82 50 56 74", "#2b1d17", 20, 0.5) + trait("M16 50H78M56 26 82 50 56 74", "#ffcf6b", 13)), TOURNE = svg(100, 100, trait("M78 34A34 34 0 1 0 84 56M82 12 80 36 57 32", "#2b1d17", 18, 0.5) + trait("M78 34A34 34 0 1 0 84 56M82 12 80 36 57 32", "#ffcf6b", 11));
/** Le Plateau vivant : un mécanisme de dalles d'ardoise et de cuivre qui glisse et tourne. */
export class MecaScene extends PlateauScene<P.VivantView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#a7b4b8", sombre: "#4b5a62", pas: 6, tour: 38, relief: 0.11, droit: true }; }
  protected override margin() { return 0.42; }
  protected override art(): Art { return { roue: ROUE, fleche: FLECHE, tourne: TOURNE }; }
  private tile(x: number, y: number, z: number, i: number) { const u = this.u, s = u * 0.93, c = ["#5f7480", "#6c7f86", "#566a78", "#788a8d", "#64797a"][z % 5]!; return box(x - s / 2 + 0.8, y - s / 2 + 2.4, s, s, u * 0.08, "#1c262c") + box(x - s / 2, y - s / 2, s, s - 1.4, u * 0.08, mix(c, "#ffffff", 0.07 * alea(i))) + trait(`M${x - s * 0.42} ${y - s * 0.45}H${x + s * 0.4}`, "#d6e0e2", 1.3, 0.5) + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => rond(x + a! * s * 0.38, y + b! * s * 0.38, u * 0.035, "#c98a4e")).join(""); }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, m = u * 0.4, out = [box(3, 7, W - 4, H - 6, u * 0.16, "#0e1519", 0.6), box(0, 0, W - 2, H - 3, u * 0.16, "#8f5a30"), box(3, 3, W - 8, H - 9, u * 0.14, "#b9783f"), box(m - 3, m - 3, W - 2 * m + 4, H - 2 * m + 4, 4, "#28343b")]; this.v.zone.forEach((z, i) => { const q = this.inb(i); out.push(this.tile(q.x, q.y, z, i)); });
    for (let k = 0; k < 10; k++) out.push(rond(W * ((k + 0.5) / 10), m * 0.42, u * 0.06, "#6b3a1b"), rond(W * ((k + 0.5) / 10), H - m * 0.5, u * 0.06, "#6b3a1b")); return { key: this.v.zone.join(""), svg: svg(W, H, out.join("")) };
  }
  private cells(mv: P.Mouvement): number[] { const w = this.carte.w; return mv.k === "ligne" ? Array.from({ length: w }, (_, x) => mv.i * w + x) : mv.k === "colonne" ? Array.from({ length: this.carte.h }, (_, y) => y * w + mv.i) : Array.from({ length: mv.n * mv.n }, (_, k) => (mv.y + Math.floor(k / mv.n)) * w + mv.x + (k % mv.n)); }
  protected override under() {
    this.names("#f3f6ef", { a: 0.72 }); const u = this.u, w = this.carte.w;
    this.v.next.forEach((mv, n) => {
      const g = this.add.graphics().setDepth(75), c = n ? 0xe2582b : 0xffcf6b; for (const i of this.cells(mv)) { const q = this.at(i); g.fillStyle(c, 0.2).fillRoundedRect(q.x - u * 0.47, q.y - u * 0.47, u * 0.94, u * 0.94, u * 0.08); }
      if (mv.k === "tour") { const a = this.at(mv.y * w + mv.x), b = this.at((mv.y + mv.n - 1) * w + mv.x + mv.n - 1), t = this.img("tourne", (a.x + b.x) / 2, (a.y + b.y) / 2, (u * 0.95) / 100).setDepth(330).setAlpha(0.95); t.setFlipX(mv.d < 0); g.lineStyle(3, c).strokeRoundedRect(a.x - u / 2, a.y - u / 2, u * mv.n, u * mv.n, u * 0.12); if (!this.o.reduced) this.tweens.add({ targets: t, angle: 26 * mv.d, duration: 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }); }
      else { const row = mv.k === "ligne", a = this.at(row ? mv.i * w : mv.i), b = this.at(row ? mv.i * w + w - 1 : (this.carte.h - 1) * w + mv.i), e = mv.d > 0 ? b : a, s = mv.d > 0 ? a : b, off = u * 0.62; for (const [q, sign, key] of [[s, -mv.d, "roue"], [e, mv.d, "fleche"]] as const) { const x = q.x + (row ? sign * off : 0), y = q.y + (row ? 0 : sign * off), im = this.img(key, x, y, (u * (key === "roue" ? 0.62 : 0.55)) / 100).setDepth(330); if (key === "fleche") im.setAngle(row ? (mv.d > 0 ? 0 : 180) : mv.d > 0 ? 90 : -90); if (!this.o.reduced) this.tweens.add(key === "roue" ? { targets: im, angle: 360 * mv.d, duration: 5200, repeat: -1 } : { targets: im, [row ? "x" : "y"]: (row ? x : y) + mv.d * u * 0.09, duration: 480, yoyo: true, repeat: -1 }); } }
    });
  }
  protected override over() {
    // la plus longue chaîne : ses pierres sont reliées
    const near = P.voisines(this.carte), g = this.add.graphics().setDepth(95); this.v.chain.forEach((cells, c) => { if (cells.length < 2) return; const set = new Set(cells); for (const i of cells) for (const j of near[i]!) if (j > i && set.has(j)) { const a = this.at(i), b = this.at(j); g.lineStyle(this.u * 0.36, 0x101820, 0.5).lineBetween(a.x, a.y + 2, b.x, b.y + 2); g.lineStyle(this.u * 0.28, hex(PIERRES[c]!.light), 1).lineBetween(a.x, a.y, b.x, b.y); } });
  }
  protected override async tell(ev: PlateauEvent[], next: PlateauModel) {
    const own = [...this.v.own]; for (const e of ev) if (e.k === "pose") own[e.t!] = this.colOf(e.s) ?? 0;
    for (const mv of this.v.next) {
      // les dalles et leurs pierres partent ensemble
      const cells = this.cells(mv), to = P.bouge(this.carte, mv), u = this.u; this.o.sound("rouage"); this.shake(3); const cover = this.add.graphics().setDepth(690); for (const i of cells) { const q = this.at(i); cover.fillStyle(0x28343b).fillRect(q.x - u / 2, q.y - u / 2, u, u); }
      const bits = cells.map((i) => { const q = this.at(i), c = this.add.container(q.x, q.y).setDepth(700), t = this.add.graphics(); t.fillStyle(0x1c262c).fillRoundedRect(-u * 0.46, -u * 0.44, u * 0.92, u * 0.92, u * 0.08); t.fillStyle(0x6c7f86).fillRoundedRect(-u * 0.46, -u * 0.46, u * 0.92, u * 0.9, u * 0.08); c.add(t); if (own[i]! >= 0) { const s = this.stone(own[i]!, 0, 0, u * 0.86, i); c.add(s); } return { i, c }; });
      const a = this.at(cells[0]!), b = this.at(cells[cells.length - 1]!), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (mv.k === "tour") { const s = { t: 0 }; await new Promise<void>((r) => { this.tweens.add({ targets: s, t: (mv.d * Math.PI) / 2, duration: this.o.reduced ? 1 : 620, ease: "Cubic.easeInOut", onUpdate: () => { for (const x of bits) { const q = this.at(x.i), dx = q.x - cx, dy = q.y - cy; x.c.setPosition(cx + dx * Math.cos(s.t) - dy * Math.sin(s.t), cy + dx * Math.sin(s.t) + dy * Math.cos(s.t)); } }, onComplete: () => r() }); }); }
      else await Promise.all(bits.map(async (x) => { const q = this.at(to[x.i]!), p0 = this.at(x.i), wrap = Math.hypot(q.x - p0.x, q.y - p0.y) > u * 1.5, dx = mv.k === "ligne" ? mv.d * u : 0, dy = mv.k === "colonne" ? mv.d * u : 0; await this.move(x.c, { x: p0.x + dx, y: p0.y + dy, ...(wrap ? { alpha: 0 } : {}) }, 480, "Cubic.easeInOut"); if (wrap) { x.c.setPosition(q.x, q.y); await this.move(x.c, { alpha: 1 }, 120); } }));
      const old = [...own]; for (const i of cells) own[to[i]!] = old[i]!; await this.wait(160);
    }
    const best = ev.filter((e) => e.k === "chaine"), mine = best.find((e) => e.o === this.v.mine); if (mine) { this.o.sound("corde"); const q = this.pile(mine.o); this.say(this.W / 2, this.by + this.bh / 2, `${this.m.words.chain} ${mine.n}`, { bg: PIERRES[mine.o!]!.base, fg: PIERRES[mine.o!]!.ink }); void q; await this.wait(520); } void next;
  }
}

/** Un sablier : deux verres, un cadre. Le sable se dessine par-dessus. */
const SABLIER = svg(80, 120, ovale(42, 112, 32, 7, "url(#o)") + p("M12 6H68V16H12ZM12 104H68V114H12Z", "url(#b)") + p("M18 16H62C62 40 48 50 44 60 48 70 62 80 62 104H18C18 80 32 70 36 60 32 50 18 40 18 16Z", "#ffffff", 0.34) + trait("M18 16C18 40 32 50 36 60 32 70 18 80 18 104M62 16C62 40 48 50 44 60 48 70 62 80 62 104", "#fffaf0", 2.6, 0.9) + trait("M25 20C25 34 31 42 34 48", "#ffffff", 3, 0.9), pente("b", "#d98b4a", "#8a4a20") + halo("o", "#2b1d17", 0.5));
/** La Conquête chronométrée : l'argile rouge de midi, et le sablier de chacun. */
export class SablierScene extends PlateauScene<P.ChronometreeView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#f6c58c", sombre: "#b4502c", pas: 8, tour: 42, relief: 0.12, onde: 9 }; }
  protected override art(): Art { return { sablier: SABLIER }; }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, out = [box(3, 6, W - 4, H - 5, u * 0.1, "#4a1a0c", 0.5), box(0, 0, W - 2, H - 3, u * 0.1, "#8e3a1d"), box(3, 3, W - 8, H - 9, u * 0.08, "#a84c29")];
    this.v.zone.forEach((z, i) => { const q = this.inb(i), s = u * 0.9, c = ["#e9a46c", "#efb27c", "#df955c", "#f3bf8c", "#e5a878"][z % 5]!; out.push(box(q.x - s / 2, q.y - s / 2 + 1.8, s, s, 2, "#6e2a12"), box(q.x - s / 2, q.y - s / 2, s, s - 1, 2, mix(c, "#ffffff", 0.06 * alea(i)))); if (alea(i * 3) > 0.55) out.push(trait(`M${q.x - s * 0.3} ${q.y - s * 0.4}L${q.x - s * 0.1 + alea(i) * 6} ${q.y - s * 0.05}L${q.x + s * (alea(i + 4) - 0.4) * 0.6} ${q.y + s * 0.38}`, "#a85a30", 1.1, 0.55)); });
    return { key: this.v.zone.join(""), svg: svg(W, H, out.join("")) };
  }
  protected override under() { this.names("#5a1f0c", { a: 0.7 }); }
  /** Le sablier de chacun, au pied de son cairn : le temps est la ressource du mode. */
  protected override face(s: PlateauSeat, c: number, x: number, y: number, h: number, w: number, mates: number, mine: boolean) {
    const tall = h * 0.94, up = y - h * 0.44, f = super.face(s, c, x, up, h, w, mates, mine), part = Math.max(0, Math.min(1, this.v.left[s.i]! / this.v.full)), cy = up + (this.big ? 24 : 17) + tall / 2, wide = (tall * 80) / 120, g = this.add.graphics().setDepth(403), top = cy - tall * 0.36, bot = cy + tall * 0.36, sand = part < 0.2 ? 0xe2582b : 0xf2b632;
    const half = (t: number) => wide * (0.05 + 0.25 * Math.min(1, t * 1.25)); for (let k = 0; k < 24; k++) { const t = k / 24, y1 = cy - (cy - top) * t; if (t < part) g.fillStyle(sand).fillRect(x - half(t), y1 - (cy - top) / 24, half(t) * 2, (cy - top) / 24 + 1); if (t > part) g.fillStyle(sand).fillRect(x - half(t), cy + (bot - cy) * t, half(t) * 2, (bot - cy) / 24 + 1); }
    if (part > 0) g.fillStyle(sand).fillRect(x - 0.8, cy, 1.6, bot - cy); this.img("sablier", x, cy, tall / 120).setDepth(404); return f;
  }
  protected override laid(ev: PlateauEvent[]) { return ev.filter((e) => e.k === "chantier").map((e) => ({ s: e.s, cells: (e.x ?? "").split(",").map(Number) })); }
  protected override touch(i: number) { const o = this.m.pick as { size?: number; turn?: number } | null; this.o.onPick({ at: i, size: o?.size ?? 1, turn: o?.turn ?? 0 }); }
  protected override async tell(ev: PlateauEvent[]) { const dry = ev.filter((e) => e.k === "sablier-vide"); if (!dry.length) return; this.o.sound("sable"); for (const e of dry.slice(0, 3)) { const q = this.seat(e.s); this.say(q.x, q.y, this.m.words.empty, { bg: "#e2582b", fg: "#ffffff" }); } await this.wait(700); }
}

const PAVILLON = svg(100, 100, ovale(52, 84, 40, 10, "url(#o)") + p("M24 82V52H76V82Z", "#f6ead0") + p("M44 82V60H58V82Z", "#7a4a2a") + p("M12 54 50 18 88 54Z", "url(#t)") + trait("M22 50 50 24 78 50", "#ffd9a8", 2.4, 0.7) + rond(50, 16, 5, "#f2b632"), pente("t", "#d9653b", "#8f2f16") + halo("o", "#123b3f", 0.5));
/** Le Territoire partagé : un étang, des dalles sur l'eau, deux pavillons à relier. */
export class EtangScene extends PlateauScene<P.PartageView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#9fdad3", sombre: "#1f6e78", pas: 10, tour: 60, relief: 0.1, onde: 6 }; }
  protected override art(): Art { return { pavillon: PAVILLON }; }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, out: string[] = []; this.v.zone.forEach((z, i) => { const q = this.inb(i), s = u * 0.86, c = ["#e8dcc0", "#dfe2cc", "#eee0c8", "#d9dcc6", "#e6d6b8"][z % 5]!; out.push(ovale(q.x + 1, q.y + u * 0.14, s * 0.52, s * 0.5, "#0d4a53", 0.45), `<rect x="${q.x - s / 2}" y="${q.y - s / 2}" width="${s}" height="${s}" rx="${u * 0.3}" fill="${mix(c, "#7c8f7e", 0.45)}"/>`, `<rect x="${q.x - s / 2}" y="${q.y - s / 2 - 1.6}" width="${s}" height="${s - 1}" rx="${u * 0.3}" fill="${mix(c, "#ffffff", 0.12 * alea(i))}"/>`); if (alea(i * 5) > 0.86) out.push(at(q.x + s * 0.4, q.y + s * 0.42, ovale(0, 0, u * 0.15, u * 0.1, "#3f9a5c") + rond(u * 0.03, -u * 0.05, u * 0.05, "#ffc4d6"))); });
    return { key: this.v.zone.join(""), svg: svg(W, H, out.join("")) };
  }
  protected override under() { this.names("#1d5560", { a: 0.75 }); }
  private links(own: readonly number[], cells: readonly number[], c: number, depth: number) { const near = P.autour(this.carte), set = new Set(cells), g = this.add.graphics().setDepth(depth); for (const i of cells) for (const j of near[i]!) if (j > i && set.has(j) && own[j] === c) { const a = this.at(i), b = this.at(j); g.lineStyle(this.u * 0.34, 0x0d4a53, 0.4).lineBetween(a.x, a.y + 3, b.x, b.y + 3); g.lineStyle(this.u * 0.26, hex(PIERRES[c]!.light), 0.95).lineBetween(a.x, a.y, b.x, b.y); } return g; }
  protected override over() {
    this.v.main.forEach((cells, c) => { this.links(this.v.own, cells, c, 95); });
    this.v.home.forEach((h, c) => { for (const i of h) { const q = this.at(i); this.img("pavillon", q.x, q.y - this.u * 0.3, (this.u * 0.82) / 100).setDepth(206); } if (this.v.joined[c]) { const q = this.pile(c); void q; } });
    const mine = this.v.mine; if (mine !== null) { const [a, b] = this.v.bag[mine]!, y = this.H - (this.big ? 20 : 13), s = this.big ? 11 : 7.5, x0 = this.W / 2, g = this.add.graphics().setDepth(500), t = (x: number, n: number, cells: number[][]) => { for (const [i, j] of cells) g.fillStyle(hex(mine === 0 ? "#9fb0b5" : PIERRES[mine]!.light)).fillRoundedRect(x + i! * s, y + (j! - 1) * s, s - 1, s - 1, 2); this.text(x + s * 3.3, y - s * 0.4, `×${n}`, s * 1.6, "#ffffff", { weight: 800 }).setDepth(501); }; g.fillStyle(0x0d4a53, 0.8).fillRoundedRect(x0 - s * 10.5, y - s * 1.9, s * 21, s * 2.9, s); t(x0 - s * 8, a, [[0, 0], [1, 0]]); t(x0 + s * 2.4, b, [[0, 0], [1, 0], [0, 1]]); }
  }
  protected override laid(ev: PlateauEvent[]) { return ev.filter((e) => e.k === "chantier").map((e) => ({ s: e.s, cells: (e.x ?? "").split(",").map(Number) })); }
  protected override touch(i: number) { const o = this.m.pick as { size?: number; turn?: number } | null; this.o.onPick({ at: i, size: o?.size ?? 1, turn: o?.turn ?? 0 }); }
  protected override async tell(ev: PlateauEvent[], next: PlateauModel) {
    const w = next.world as P.PartageView;
    for (const e of ev) if (e.k === "rejoints") { this.o.sound("corde"); const g = this.links(w.own, w.main[e.o!]!, e.o!, 700).setAlpha(0); await this.move(g, { alpha: 1 }, 380); const [a, b] = this.v.home[e.o!]!, A = this.at(a), B = this.at(b); this.say((A.x + B.x) / 2, (A.y + B.y) / 2, this.m.words.joined, { bg: PIERRES[e.o!]!.base, fg: PIERRES[e.o!]!.ink, ms: 1300 }); this.o.sound("gong"); await this.wait(1100); } else if (e.k === "main-dans-la-main" && (e.s === this.m.me || e.o === this.m.me)) { this.o.sound("gemme"); this.say(this.W / 2, this.by + 20, `+${e.n}`, { bg: S.or, size: 20 }); await this.wait(520); }
  }
}

/** Le Duel des stratèges : une table, moitié jour, moitié nuit, et deux grands cairns face à face. */
export class DuelScene extends PlateauScene<P.DuelView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#ead9b4", sombre: "#7a6650", pas: 9, tour: 70, relief: 0.12 }; }
  protected override camps0() { return [0, 1]; }
  protected override colOf(i: number | undefined) { return i === undefined ? undefined : i === this.v.foes[0] ? 0 : i === this.v.foes[1] ? 1 : undefined; }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, out = [box(3, 7, W - 4, H - 6, u * 0.18, "#1b120c", 0.55), box(0, 0, W - 2, H - 3, u * 0.18, "#5d3a22"), box(4, 4, W - 10, H - 11, u * 0.14, "#7b5131")];
    this.v.own.forEach((_, i) => { const q = this.inb(i), s = u * 0.92, x = i % 5, y = Math.floor(i / 5), night = x > y || (x === y && x > 2), mid = i === 12, c = mid ? "#e9a63a" : night ? "#e9e0cc" : "#4a4754"; out.push(box(q.x - s / 2, q.y - s / 2 + 2, s, s, u * 0.1, "#2b1a10"), box(q.x - s / 2, q.y - s / 2, s, s - 1.2, u * 0.1, mix(c, "#ffffff", 0.06 * alea(i))), trait(`M${q.x - s * 0.4} ${q.y - s * 0.44}H${q.x + s * 0.38}`, "#ffffff", 1.4, night || mid ? 0.7 : 0.25)); });
    return { key: "duel", svg: svg(W, H, out.join("")) };
  }
  protected override under() { this.v.value.forEach((n, i) => { const q = this.at(i), x = i % 5, y = Math.floor(i / 5), light = i === 12 || x > y || (x === y && x > 2); this.text(q.x, q.y, n === null ? "?" : String(n), this.u * 0.46, light ? "#6b4a2c" : "#d9d3e6", { weight: 850 }).setAlpha(0.8).setDepth(60); const z = this.v.topics[this.v.zone[i]!]; if (z && this.u > 44) this.text(q.x, q.y + this.u * 0.36, this.m.subjects[z.subject] ?? z.subject, this.u * 0.15, light ? "#6b4a2c" : "#d9d3e6", { w: this.u * 0.86 }).setDepth(60); }); }
  protected override over() { this.v.own.forEach((o, i) => { const n = this.v.value[i]; if (o >= 0 && n) { const q = this.at(i); this.plate(q.x + this.u * 0.29, q.y + this.u * 0.29, String(n), { size: this.u * 0.2, bg: S.or }).setDepth(208); } }); }
  protected override camps() {
    const gap = (this.W - this.bw) / 2, h = Math.min(gap * 1.5, this.H * 0.5, 230); [0, 1].forEach((c) => { const s = this.m.seats[this.v.foes[c as 0 | 1]]; if (s) this.face(s, c, c ? this.W - gap / 2 : gap / 2, this.H * 0.5 + h * 0.55, h, gap - 4, 1, this.v.side === c); });
  }
  protected override aimed(c: unknown): number[] { const x = c as { at?: number; to?: number } | null; return typeof x?.at === "number" ? [x.at, ...(typeof x.to === "number" ? [x.to] : [])] : []; }
  protected override aims() {
    super.aims(); const x = this.m.pick as { act?: string; at?: number; to?: number } | null; if (x?.act === "contrer" && x.at !== undefined) { const q = this.at(x.at), g = this.add.graphics().setDepth(420), r = this.u * 0.36; g.lineStyle(this.u * 0.1, hex(S.braise)).lineBetween(q.x - r, q.y - r, q.x + r, q.y + r).lineBetween(q.x + r, q.y - r, q.x - r, q.y + r); }
    if (x?.act === "relier" && x.at !== undefined && x.to !== undefined) { const a = this.at(x.at), b = this.at(x.to), g = this.add.graphics().setDepth(145); g.lineStyle(this.u * 0.14, hex(S.or)).lineBetween(a.x, a.y, b.x, b.y); }
  }
  protected override touch(i: number) { this.o.onPick({ cell: i }); }
  protected override laid() { return []; }
  protected override async tell(ev: PlateauEvent[]) {
    // les deux coups se découvrent ensemble
    const mine = ev.filter((e) => ["pose", "lien", "contre"].includes(e.k)); await Promise.all(mine.map(async (e, k) => { const c = this.colOf(e.s) ?? 0; if (e.k === "contre") { const q = this.at(e.t!), foe = await this.drop(this.pile(1 - c), e.t!, 1 - c, { quiet: true }); this.o.sound("gong"); this.shake(6); this.puff(q.x, q.y, this.u * 0.7, S.or, 14); this.say(q.x, q.y - this.u * 0.6, `${this.who(e.s)} +${e.n}`, { bg: S.or, ms: 900 }); await this.move(foe, { scaleX: 0 }, 160); foe.destroy(); const n = this.stone(c, q.x, q.y, this.u * 0.86, e.t!).setDepth(660), z = n.scaleX; n.setScale(0, z); await this.move(n, { scaleX: z }, 200, "Back.easeOut"); } else await this.drop(this.pile(c), e.t!, c, { delay: k * 60, name: e.k === "pose" ? this.who(e.s) : undefined }); }));
    for (const e of ev.filter((x) => x.k === "contre-vide")) { const q = this.at(e.t!), g = this.add.graphics({ x: q.x, y: q.y }).setDepth(640), r = this.u * 0.34; g.lineStyle(this.u * 0.1, hex(S.braise)).lineBetween(-r, -r, r, r).lineBetween(r, -r, -r, r); this.say(q.x, q.y - this.u * 0.4, this.m.words.empty); await this.move(g, { alpha: 0 }, 640); } if (mine.length) await this.wait(300);
  }
}
