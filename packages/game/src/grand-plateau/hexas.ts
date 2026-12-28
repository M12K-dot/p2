import { plateau as P } from "@p2/pedagogy/client";
import { patteSocle, teteSocle } from "./gens";
import { PIERRES, S, alea, at, bombe, halo, hex, mix, ovale, p, pente, rond, svg, trait, type Obstacle, type Sol } from "./pierre";
import { PlateauScene, type Art, type XY } from "./scene";
import type { PlateauEvent, PlateauModel, PlateauSeat } from "./types";

/** Hexagone pointe en haut, rayon `r`. */
const six = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k - Math.PI / 2; return { x: x + r * Math.cos(a), y: y + r * Math.sin(a) }; });
const chemin = (q: readonly XY[]) => `M${q.map((a) => `${a.x.toFixed(1)} ${a.y.toFixed(1)}`).join("L")}Z`;
const R = 1 / Math.sqrt(3);

/** Le Territoire contesté : des orgues de basalte qui montent vers un sommet doré. */
export class OrguesScene extends PlateauScene<P.ContesteView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#dfe7e4", sombre: "#8ba3a6", pas: 9, tour: 50, relief: 0.1, onde: 8 }; }
  protected override shapes(): Obstacle[] { return [{ k: "hexa", x: this.bx + this.bw / 2, y: this.by + this.bh / 2 + this.u * 0.2, r: Math.max(this.bw, this.bh) * 0.47 }]; }
  protected override margin() { return 0.75; }
  private lift(i: number) { return this.v.top.includes(i) ? 0.62 : this.v.next?.includes(i) ? 0.3 : 0.12; }
  protected override at(i: number): XY { const q = super.at(i); return { x: q.x, y: q.y - this.lift(i) * this.u }; }
  protected override board() {
    const v = this.v, u = this.u, xy = P.centres(this.carte), order = xy.map((_, i) => i).sort((a, b) => xy[a]!.y - xy[b]!.y || a - b), out = [ovale(this.bw / 2 + 4, this.bh * 0.56, this.bw * 0.48, this.bh * 0.46, "#33474c", 0.3)];
    for (const i of order) {
      const q = this.inb(i), h = u * (this.lift(i) + 0.42), top = v.top.includes(i), c = top ? "#efb440" : v.next?.includes(i) ? "#d9c08a" : ["#7d8b93", "#8a949a", "#747f8a", "#929a9c", "#80898f"][v.zone[i]! % 5]!, r = u * R * 0.985, a = six(q.x, q.y, r), low = a.map((z) => ({ x: z.x, y: z.y + h }));
      out.push(p(chemin([a[2]!, a[3]!, low[3]!, low[2]!]), mix(c, "#1c2227", 0.62)), p(chemin([a[3]!, a[4]!, low[4]!, low[3]!]), mix(c, "#1c2227", 0.42)), p(chemin([a[1]!, a[2]!, low[2]!, low[1]!]), mix(c, "#1c2227", 0.68)), p(chemin(a), c), p(chemin(six(q.x - u * 0.02, q.y - u * 0.02, r * 0.86)), mix(c, "#ffffff", 0.16 + 0.08 * alea(i))), trait(`M${a[5]!.x} ${a[5]!.y}L${a[0]!.x} ${a[0]!.y}L${a[1]!.x} ${a[1]!.y}`, "#ffffff", 1.4, 0.6));
    }
    return { key: `${v.zone.join("")}|${v.top.join(".")}|${(v.next ?? []).join(".")}`, svg: svg(this.bw, this.bh, out.join("")) };
  }
  protected override under() {
    this.names("#1f2a30", { a: 0.72 }); const mid = this.at(this.v.top[Math.floor(this.v.top.length / 2)]!), c = this.v.holder, g = this.add.graphics().setDepth(330), u = this.u, x = mid.x + u * 0.4, y = mid.y - u * 0.12, col = c === null ? 0xf0dfba : hex(PIERRES[c]!.base);
    g.lineStyle(3, 0x4a3323).lineBetween(x, y, x, y - u * 0.86); const flag = this.add.graphics({ x, y: y - u * 0.86 }).setDepth(331); flag.fillStyle(col).fillTriangle(0, 0, u * 0.5, u * 0.14, 0, u * 0.29); flag.fillStyle(0xffffff, 0.22).fillTriangle(0, 0, u * 0.5, u * 0.14, 0, u * 0.1); if (!this.o.reduced) this.tweens.add({ targets: flag, scaleX: 0.82, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
  /** L'assise se voit : une, deux ou trois pierres l'une sur l'autre. */
  protected override stones() { this.v.own.forEach((o, i) => { if (o < 0) return; const q = this.at(i); for (let k = 0; k < Math.max(1, this.v.grip[i]!); k++) this.stone(o, q.x, q.y - k * this.u * 0.17, this.u * (0.84 - 0.09 * k), i + k).setDepth(100 + q.y / 100 + k * 0.001); }); }
  protected override async tell(ev: PlateauEvent[], next: PlateauModel) {
    const w = next.world as P.ContesteView, acts = ev.filter((e) => e.k === "cale" || e.k === "pousse");
    await Promise.all(acts.map(async (e, k) => { const q = this.at(e.t!), from = this.seat(e.s), s = this.stone(this.colOf(e.s) ?? 0, from.x, from.y, this.u * 0.6, k).setDepth(640); await this.wait(k * 70); await this.move(s, { x: q.x, y: q.y - this.u * 0.8 }, 240); await this.move(s, { y: q.y - this.u * 0.2 }, 110, "Quad.easeIn"); this.o.sound(e.k === "cale" ? "pierre" : "eboulis"); this.puff(q.x, q.y, this.u * 0.4); if (acts.length < 7) this.say(q.x, q.y - this.u * 0.7, this.who(e.s), { ms: 520 }); await this.move(s, { alpha: 0, scale: s.scale * 1.3 }, 160); s.destroy(); }));
    for (const e of ev.filter((x) => x.k === "bascule")) { const q = this.at(e.t!), s = this.stone(1 - e.o!, q.x, q.y, this.u * 0.84, e.t!).setDepth(650), z = s.scaleX; this.o.sound("capture"); await this.move(s, { scaleX: 0 }, 130); s.destroy(); const n = this.stone(e.o!, q.x, q.y, this.u * 0.84, e.t!).setDepth(650); n.setScale(0, z); await this.move(n, { scaleX: z }, 170, "Back.easeOut"); }
    const top = ev.find((e) => e.k === "sommet" || e.k === "sommet-pris"); if (top) { this.o.sound(top.k === "sommet-pris" ? "gong" : "gemme"); const q = this.at(this.v.top[Math.floor(this.v.top.length / 2)]!); this.say(q.x, q.y - this.u, `${this.m.words.summit} +${top.n}`, { bg: PIERRES[top.o!]!.base, fg: PIERRES[top.o!]!.ink, size: this.big ? 20 : 14 }); await this.wait(760); }
    if (ev.some((e) => e.k === "sommet-bouge")) { this.shake(5); this.o.sound("eboulis"); const q = this.pile(0); void q; void w; await this.wait(360); }
  }
}

const PITON = svg(100, 150, ovale(54, 136, 40, 11, "url(#o)") + p("M20 134C22 104 30 92 32 66 34 40 42 18 52 12 62 18 68 44 72 68 76 94 84 108 84 134Z", "url(#g)") + p("M52 12C62 18 68 44 72 68 76 94 84 108 84 134H62C64 98 58 60 52 12Z", "#5d2a14", 0.35) + trait("M30 98C44 92 60 96 76 90M34 70C46 64 58 68 70 64M27 118C44 112 66 116 81 110", "#fbd9a2", 2.4, 0.6) + trait("M46 24C42 40 40 56 36 74", "#fff1cf", 3, 0.6), pente("g", "#efb070", "#8c4522") + halo("o", "#2b1d17", 0.55));
/** Le Sacrifice stratégique : un canyon d'argile et cinq pitons qui coûtent des pierres. */
export class CanyonScene extends PlateauScene<P.SacrificeView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#f3c08d", sombre: "#a5552f", pas: 6, tour: 34, relief: 0.13, onde: 12 }; }
  protected override art(): Art { return { piton: PITON }; }
  protected override margin() { return 0.25; }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, out: string[] = []; this.v.zone.forEach((_, i) => { const q = this.inb(i); out.push(p(chemin(six(q.x + 2, q.y + u * 0.16, u * R * 1.12)), "#4d2110", 0.55)); }); this.v.zone.forEach((_, i) => { const q = this.inb(i); out.push(p(chemin(six(q.x, q.y + u * 0.08, u * R * 1.02)), "#8d4524")); });
    this.v.zone.forEach((z, i) => { const q = this.inb(i), c = ["#d98d57", "#e09a66", "#cf814c", "#e6a673", "#d58a5e"][z % 5]!, r = u * R * 0.95; out.push(p(chemin(six(q.x, q.y, r)), c), p(chemin(six(q.x - 0.6, q.y - 1, r * 0.88)), mix(c, "#ffffff", 0.14 + 0.08 * alea(i)))); if (alea(i * 11) > 0.6) out.push(trait(`M${q.x - u * 0.24} ${q.y + u * 0.1}Q${q.x} ${q.y + u * 0.2} ${q.x + u * 0.26} ${q.y + u * 0.06}`, "#9c5128", 1.2, 0.5)); });
    return { key: this.v.zone.join(""), svg: svg(W, H, out.join("")) };
  }
  protected override under() {
    this.names("#5a2511", { a: 0.72 });
    for (const k of this.v.peaks) { const q = this.at(k.at), own = this.v.own[k.at]!; this.img("piton", q.x, q.y + this.u * 0.42, (this.u * 1.02) / 100, 0.5, 0.9).setDepth(200 + q.y / 100); if (own >= 0) this.stone(own, q.x, q.y - this.u * 0.85, this.u * 0.66, k.at).setDepth(205 + q.y / 100); this.plate(q.x, q.y + this.u * 0.36, `${k.value}`, { size: Math.max(9, this.u * 0.25), bg: S.or }).setDepth(260 + q.y / 100); }
  }
  protected override stones() { this.v.own.forEach((o, i) => { if (o >= 0 && !this.v.peaks.some((k) => k.at === i)) { const q = this.at(i); this.stone(o, q.x, q.y, this.u * 0.8, i).setDepth(100 + q.y / 100); } }); }
  protected override aims() {
    const c = this.m.pick as { at?: number; give?: number[] } | null, mine = this.v.mine; super.aims();
    if (this.m.can && c?.at !== undefined && this.v.peaks.some((k) => k.at === c.at)) this.v.own.forEach((o, i) => { if (o !== mine || this.v.peaks.some((k) => k.at === i)) return; const q = this.at(i), on = c.give?.includes(i); if (on) this.ring(q.x, q.y, this.u * 0.46, S.braise, 230); this.hot(q.x, q.y, this.u, () => this.o.onPick({ give: i })); });
  }
  protected override aimed(c: unknown): number[] { const x = c as { at?: number } | null; return typeof x?.at === "number" ? [x.at] : []; }
  protected override async tell(ev: PlateauEvent[]) {
    for (const e of ev) if (e.k === "sacrifice") {
      const c = this.colOf(e.s) ?? 0, q = this.at(e.t!), cells = (e.x ?? "").split(",").map(Number), list = cells.map((i) => { const a = this.at(i); return this.stone(c, a.x, a.y, this.u * 0.8, i).setDepth(640); }); this.say(q.x, q.y - this.u * 1.3, `${this.who(e.s)} −${e.n}`, { bg: PIERRES[c]!.base, fg: PIERRES[c]!.ink, ms: 1100 }); await this.move(list, { y: `-=${this.u * 0.6}` }, 200, "Back.easeOut");
      await Promise.all(list.map(async (s, k) => { await this.wait(k * 90); await this.move(s, { x: q.x, y: q.y - this.u * 0.3, scale: s.scale * 0.5 }, 280, "Cubic.easeIn"); this.o.sound("pierre"); this.puff(q.x, q.y - this.u * 0.2, this.u * 0.4, S.or, 6); s.destroy(); })); const top = this.stone(c, q.x, q.y - this.u * 2, this.u * 0.66, e.t!).setDepth(660); await this.move(top, { y: q.y - this.u * 0.85 }, 260, "Bounce.easeOut"); this.o.sound("gong"); await this.wait(180);
    } else if (e.k === "mise-battue" && e.s === this.m.me) { const q = this.at(e.t!); this.say(q.x, q.y, this.m.words.beaten, { bg: S.terre, fg: S.lait }); await this.wait(520); } else if (e.k === "mise-egale") { const q = this.at(e.t!); this.say(q.x, q.y, this.m.words.clash); await this.wait(420); }
  }
}

/** Sommets partagés d'un pavage irrégulier : deux cases voisines ont exactement le même bord. */
function pave(c: P.Carte, i: number, j = 0.17): XY[] { const q = P.centres(c)[i]!; return six(q.x, q.y, R).map((a) => { const k = Math.round(a.x * 2) * 7 + Math.round(a.y * 2 * Math.sqrt(3)) * 131; return { x: a.x + (alea(k) - 0.5) * j * 2, y: a.y + (alea(k + 5) - 0.5) * j * 2 }; }); }
abstract class PaveScene<V extends P.Base> extends PlateauScene<V> {
  protected override margin() { return 0.2; }
  protected edge(i: number, o: XY = { x: 0, y: 0 }): XY[] { const a = this.at(i), q = P.centres(this.carte)[i]!; return pave(this.carte, i).map((z) => ({ x: a.x + (z.x - q.x) * this.u - o.x, y: a.y + (z.y - q.y) * this.u - o.y })); }
  protected inside(i: number): XY[] { return this.edge(i, { x: this.bx, y: this.by }); }
  protected fill(i: number, c: string, a: number, depth: number, k = 1) { const q = this.at(i), g = this.add.graphics().setDepth(depth); g.fillStyle(hex(c), a); const e = this.edge(i).map((z) => ({ x: q.x + (z.x - q.x) * k, y: q.y + (z.y - q.y) * k })); g.beginPath(); g.moveTo(e[0]!.x, e[0]!.y); for (const z of e.slice(1)) g.lineTo(z.x, z.y); g.closePath(); g.fillPath(); return g; }
  /** Les bords entre deux maîtres différents. */
  protected borders(own: readonly number[], w: number, depth: number, paint: (a: number, b: number) => string | null) { const near = P.voisines(this.carte), g = this.add.graphics().setDepth(depth); own.forEach((o, i) => { const e = this.edge(i), q = this.at(i); for (let k = 0; k < 6; k++) { const a = e[k]!, b = e[(k + 1) % 6]!, mx = (a.x + b.x) / 2 - q.x, my = (a.y + b.y) / 2 - q.y, j = near[i]!.find((n) => { const z = this.at(n); return Math.hypot(z.x - q.x - 2 * mx, z.y - q.y - 2 * my) < this.u * 0.45; }), other = j === undefined ? -9 : own[j]!; if (other === o || (j !== undefined && j < i && other >= 0 && o >= 0)) continue; const c = paint(o, other); if (!c) continue; g.lineStyle(w + 2, 0x2b1d17, 0.35).lineBetween(a.x + 1, a.y + 2, b.x + 1, b.y + 2); g.lineStyle(w, hex(c), 1).lineBetween(a.x, a.y, b.x, b.y); } }); return g; }
}
const FORT = svg(100, 100, ovale(54, 84, 42, 11, "url(#o)") + p("M14 82V40H24V48H34V40H44V30H40V18H48V24H54V18H62V30H58V40H66V48H76V40H88V82Z", "#f3e2bb") + p("M66 48H76V40H88V82H62V40H66Z", "#b99565") + p("M42 82V66C42 56 60 56 60 66V82Z", "#5b3a20") + trait("M16 60H40M62 60H86M20 72H38M64 72H84", "#a98553", 2, 0.7), halo("o", "#1a120c", 0.55));
const VILLE = svg(100, 100, ovale(54, 82, 40, 10, "url(#o)") + p("M14 80V54L30 40 46 54V80Z", "#f6e7c8") + p("M10 56 30 36 50 56Z", "#c9512f") + p("M46 80V46L64 30 82 46V80Z", "#e7cf9f") + p("M42 48 64 26 86 48Z", "#8f3420") + p("M58 80V64H70V80ZM24 62H34V70H24Z", "#6b4527") + rond(64, 48, 4, "#6b4527"), halo("o", "#1a120c", 0.55));
/** La Grande carte : un continent en relief posé sur la mer. */
export class ContinentScene extends PaveScene<P.CarteView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#8fd0cb", sombre: "#1d5f78", pas: 9, tour: 64, relief: 0.1, onde: 10 }; }
  protected override shapes(): Obstacle[] { return [{ k: "cadre", x: this.bx + this.u * 0.2, y: this.by + this.u * 0.2, w: this.bw - this.u * 0.4, h: this.bh - this.u * 0.4, r: this.u * 0.8 }]; }
  protected override sides(): "haut" { return "haut"; }
  protected override art(): Art { return { fort: FORT, ville: VILLE }; }
  protected override board() {
    const v = this.v, u = this.u, out: string[] = []; v.zone.forEach((_, i) => { const e = this.inside(i); out.push(`<path d="${chemin(e.map((a) => ({ x: a.x + 3, y: a.y + u * 0.16 })))}" fill="#0f3d50" stroke="#0f3d50" stroke-width="4" stroke-linejoin="round"/>`); }); v.zone.forEach((_, i) => { out.push(`<path d="${chemin(this.inside(i))}" fill="#f7ebc9" stroke="#f7ebc9" stroke-width="${u * 0.14}" stroke-linejoin="round"/>`); });
    v.zone.forEach((z, i) => { const c = ["#c9cf8b", "#dfcf8e", "#b6c98a", "#e6c888", "#c3d3a1", "#d6be86"][z % 6]!, q = this.inb(i), e = this.inside(i); out.push(`<path d="${chemin(e)}" fill="${mix(c, "#ffffff", 0.1 * alea(i))}" stroke="#8f8a55" stroke-width="1" stroke-opacity="0.5" stroke-linejoin="round"/>`); const kind = Math.floor(alea(i * 13) * 5), s = u * 0.01; if (v.city.includes(i) || v.capital.includes(i)) return; if (kind === 0) out.push(at(q.x + u * 0.08, q.y - u * 0.18, p("M-20 14-4-14 4 0 10-8 24 14Z", "#8d8f6a") + p("M-4-14 4 0-2 14-20 14Z", "#b9b88c") + p("M-4-14 0-7-4-5-8-7Z", "#fff"), { s })); if (kind === 1) out.push([[-12, 0], [2, -8], [12, 4]].map(([a, b]) => at(q.x + a! * s, q.y + (b! - 14) * s, ovale(1, 8, 8, 3, "#44592f", 0.4) + p("M-8 7 0-12 8 7Z", "#4f7a45") + p("M-8 7 0-12 1 7Z", "#78a35c"), { s })).join("")); });
    // un fleuve traverse le continent
    const w = this.bw, h = this.bh, river = `M${w * 0.47} ${u * 0.15}C${w * 0.56} ${h * 0.22} ${w * 0.4} ${h * 0.36} ${w * 0.52} ${h * 0.52}S${w * 0.46} ${h * 0.8} ${w * 0.55} ${h - u * 0.15}`; out.push(trait(river, "#f7ebc9", u * 0.17, 0.8), trait(river, "#4aa3b0", u * 0.1));
    return { key: `${v.zone.join("")}`, svg: svg(this.bw, this.bh, out.join("")) };
  }
  protected override under() {
    const v = this.v; v.own.forEach((o, i) => { if (o >= 0) this.fill(i, PIERRES[o]!.base, v.linked[i] ? 0.72 : 0.28, 30); }); this.borders(v.own, 3, 40, (a, b) => (a >= 0 && b !== a ? PIERRES[a]!.light : null)); this.names("#3d3a1e", { a: 0.85, size: Math.max(9.5, this.u * 0.25) });
    v.city.forEach((i) => { const q = this.at(i); this.img("ville", q.x, q.y - this.u * 0.05, (this.u * 0.72) / 100).setDepth(120); }); v.capital.forEach((i) => { const q = this.at(i); this.img("fort", q.x, q.y - this.u * 0.08, (this.u * 0.92) / 100).setDepth(125); });
    // les pierres déjà envoyées, qui ne suffisent pas encore
    v.push.forEach((n, i) => { const q = this.at(i); [0, 1].forEach((c) => { for (let k = 0; k < Math.min(4, n[c as 0 | 1]); k++) this.stone(c, q.x + (c ? 1 : -1) * this.u * (0.12 + 0.13 * k), q.y + this.u * 0.26, this.u * 0.24, k).setDepth(130); }); });
  }
  protected override stones() { this.v.own.forEach((o, i) => { if (o < 0 || this.v.city.includes(i) || this.v.capital.includes(i)) return; const q = this.at(i); this.stone(o, q.x, q.y - this.u * 0.06, this.u * 0.4, i).setDepth(110).setAlpha(this.v.linked[i] ? 1 : 0.45); }); }
  protected override stoneSize() { return 0.5; }
  protected override dot(x: number, y: number, i: number) { const c = this.v.own[i]! >= 0; const g = this.fill(i, c ? S.braise : "#ffffff", c ? 0.34 : 0.4, 45, 0.86); if (!this.o.reduced) this.tweens.add({ targets: g, alpha: 0.45, duration: 900, yoyo: true, repeat: -1 }); void x; void y; }
  protected override laid() { return []; }
  protected override async tell(ev: PlateauEvent[]) {
    const all = ev.filter((e) => e.k === "renfort").sort((a, b) => Number(b.s === this.m.me) - Number(a.s === this.m.me)), few = all.length <= 10; await Promise.all(all.map(async (e, k) => { const c = this.colOf(e.s) ?? 0, q = this.at(e.t!), from = this.pile(c), s = this.stone(c, from.x, from.y, this.u * 0.4, k).setDepth(640).setAlpha(0); await this.wait((e.s === this.m.me ? 0 : 200) + k * (few ? 90 : 28)); s.setAlpha(1); await this.move(s, { x: q.x, y: q.y }, 340, "Sine.easeInOut"); if (few || k % 4 === 0) this.o.sound("pierre"); this.puff(q.x, q.y, this.u * 0.3, S.lait, 5); if (few && e.s === this.m.me) this.say(q.x, q.y - this.u * 0.4, this.m.words.you, { ms: 560 }); }));
    const won = ev.filter((e) => e.k === "province" || e.k === "ville"); if (won.length) { this.o.sound("capture"); await Promise.all(won.map(async (e, k) => { await this.wait(k * 50); const g = this.fill(e.t!, PIERRES[e.o!]!.base, 0.8, 640).setAlpha(0); await this.move(g, { alpha: 1 }, 220); if (e.k === "ville") { const q = this.at(e.t!); this.puff(q.x, q.y, this.u * 0.6, S.or, 12); this.o.sound("gong"); } })); await this.wait(260); }
    const cut = ev.filter((e) => e.k === "coupee"); for (const e of cut) { const q = this.pile(e.o); this.o.sound("corde"); this.say(q.x, q.y + 30, `${this.m.words.cut} ${e.n}`, { bg: PIERRES[e.o!]!.base, fg: PIERRES[e.o!]!.ink, ms: 1200 }); } if (cut.length) await this.wait(900);
  }
}

const BORNE = svg(100, 100, ovale(54, 84, 30, 9, "url(#o)") + p("M30 84V34C30 14 70 14 70 34V84Z", "url(#g)") + trait("M38 40H62M38 52H62M38 64H62", "#6b5a40", 3, 0.6), pente("g", "#fffaf0", "#b59d74") + halo("o", "#1a120c", 0.55));
/** La Guerre des frontières : des champs vus du ciel, des murets de pierre sèche, des cordes de traité. */
export class ChampsScene extends PaveScene<P.FrontieresView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#dfc98c", sombre: "#8f7a3f", pas: 8, tour: 40, relief: 0.12, onde: 6 }; }
  protected override art(): Art { return { borne: BORNE }; }
  protected override board() {
    const v = this.v, u = this.u, out = [`<defs>${[0, 1, 2, 3].map((k) => `<pattern id="s${k}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(${[20, 75, 130, -20][k]})"><path d="M0 2H7" stroke="#4d5a22" stroke-width="1.6" opacity="0.34"/></pattern>`).join("")}</defs>`]; v.zone.forEach((_, i) => { out.push(`<path d="${chemin(this.inside(i).map((a) => ({ x: a.x + 2, y: a.y + u * 0.1 })))}" fill="#4a3a1c" stroke="#4a3a1c" stroke-width="5" stroke-linejoin="round" opacity="0.55"/>`); });
    v.zone.forEach((z, i) => { const c = ["#a9b45a", "#c6b45c", "#8fa552", "#d2a85a", "#b5bf72"][z % 5]!, d = chemin(this.inside(i)); out.push(`<path d="${d}" fill="${mix(c, "#ffffff", 0.14 * alea(i))}" stroke="#7a6a38" stroke-width="1.4" stroke-linejoin="round"/>`, `<path d="${d}" fill="url(#s${i % 4})"/>`); });
    return { key: v.zone.join(""), svg: svg(this.bw, this.bh, out.join("")) };
  }
  protected override under() { const v = this.v; v.own.forEach((o, i) => { if (o >= 0) this.fill(i, PIERRES[o]!.base, 0.6, 30); }); this.borders(v.own, Math.max(2.4, this.u * 0.09), 40, (a, b) => (a >= 0 && a !== b ? "#f6ead0" : null)); this.names("#38350f", { a: 0.8 }); v.guard.forEach((g, i) => { if (g) { const q = this.at(i); this.img("borne", q.x + this.u * 0.24, q.y - this.u * 0.2, (this.u * 0.5) / 100).setDepth(215); } }); }
  protected override stoneSize() { return 0.52; }
  protected override over() {
    // les traités : une corde nouée entre deux cairns
    for (const x of this.v.pacts) this.rope(x.a, x.b, String(x.left)); const mine = this.v.mine; for (const h of this.v.hands) if (h.to === mine) { const q = this.pileOf(h.from); this.plate(q.x, q.y + (this.big ? 74 : 46), this.m.words.treaty, { size: this.big ? 13 : 9.5, bg: S.or, max: this.big ? 110 : 46 }).setDepth(520); }
  }
  private pileOf(c: number): XY { const cols = this.camps0(), k = cols.indexOf(c), n = Math.ceil(cols.length / 2), gap = (this.W - this.bw) / 2; return { x: k % 2 ? this.W - gap / 2 : gap / 2, y: this.H * ((Math.floor(k / 2) + 0.5) / n) }; }
  private rope(a: number, b: number, t: string, depth = 380) { const p1 = this.pileOf(a), q = this.pileOf(b), g = this.add.graphics().setDepth(depth), n = 26, pts = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return { x: p1.x + (q.x - p1.x) * k, y: p1.y + (q.y - p1.y) * k + Math.sin(k * Math.PI) * 26 }; }); g.lineStyle(7, 0x2b1d17, 0.35); for (let i = 1; i <= n; i++) g.lineBetween(pts[i - 1]!.x, pts[i - 1]!.y + 3, pts[i]!.x, pts[i]!.y + 3); g.lineStyle(5, 0xe9d3a0); for (let i = 1; i <= n; i++) g.lineBetween(pts[i - 1]!.x, pts[i - 1]!.y, pts[i]!.x, pts[i]!.y); g.lineStyle(1.6, 0x9c7a45); for (let i = 1; i <= n; i++) g.lineBetween(pts[i]!.x - 2, pts[i]!.y - 2.4, pts[i]!.x + 2, pts[i]!.y + 2.4); const m = pts[n / 2]!, l = this.plate(m.x, m.y, t, { size: this.big ? 15 : 11, bg: S.or }).setDepth(depth + 1); return [g, l] as const; }
  protected override async tell(ev: PlateauEvent[]) {
    for (const e of ev) {
      if (e.k === "garde" || e.k === "borne-tient") { const q = this.at(e.t!), s = this.img("borne", q.x, q.y, (this.u * 0.7) / 100).setDepth(640); this.o.sound(e.k === "garde" ? "pierre" : "touche"); await this.move(s, { y: q.y - this.u * 0.3 }, 200, "Back.easeOut"); this.puff(q.x, q.y, this.u * 0.4); await this.wait(120); }
      else if (e.k === "traite") { this.o.sound("corde"); const [g, l] = this.rope(e.o!, e.t!, String(e.n), 700); g.setAlpha(0); l.setAlpha(0); await this.move([g, l], { alpha: 1 }, 420); this.o.sound("gong"); await this.wait(620); }
      else if (e.k === "caravane") { const a = this.pileOf(e.o!), b = this.pileOf(e.t!); this.say(a.x, a.y, `+${e.n}`, { bg: S.or, ms: 700 }); this.say(b.x, b.y, `+${e.n}`, { bg: S.or, ms: 700 }); this.o.sound("gemme"); await this.wait(260); }
      else if (e.k === "main" && (e.o === this.v.mine || e.s === this.m.me)) { const q = this.pileOf(this.colOf(e.s) ?? 0); this.say(q.x, q.y, this.m.words.treaty, { bg: S.or }); await this.wait(420); }
    }
  }
}

const OEIL = svg(100, 60, p("M4 30C24 4 76 4 96 30 76 56 24 56 4 30Z", "#2b1d17", 0.75) + p("M10 30C28 10 72 10 90 30 72 50 28 50 10 30Z", "#fff6d8") + rond(50, 30, 15, "#d98a1e") + rond(50, 30, 7.5, "#1c110c") + rond(54, 25, 3.4, "#fff"));
/** Le Défi du maître : le plateau est la carapace du vieux Socle. */
export class CarapaceScene extends PlateauScene<P.MaitreView> {
  protected override ground(): Omit<Sol, "formes"> { return { clair: "#f4dfae", sombre: "#bd8d50", pas: 8, tour: 62, relief: 0.14 }; }
  protected override shapes(): Obstacle[] { const x = this.bx + this.bw / 2, y = this.by + this.bh / 2, r = this.bw / 2; return [{ k: "rond", x, y, r: r * 1.02 }, { k: "rond", x, y: y - r * 1.12, r: r * 0.24 }, ...[[-0.86, -0.72], [0.86, -0.72], [-0.84, 0.76], [0.84, 0.76]].map(([a, b]) => ({ k: "rond" as const, x: x + a! * r, y: y + b! * r, r: r * 0.23 }))]; }
  protected override art(): Art { return { tete: teteSocle, patte: patteSocle, oeil: OEIL }; }
  protected override margin() { return 0.55; }
  /** La tête du vieux Socle dépasse en haut : la carapace lui laisse toujours sa place. */
  protected override layout() { super.layout(); const r = this.bw / 2, fit = Math.min(r, (this.H - 10) / 2.56), cy = 5 + 1.52 * fit + (this.H - 10 - 2.56 * fit) / 2; this.squeeze(fit / r, this.bx + r, cy - (this.by + this.bh / 2)); }
  private squeeze(k: number, cx: number, d: number) { const cy = this.by + this.bh / 2; this.u *= k; this.bw *= k; this.bh *= k; this.bx = cx - this.bw / 2; this.by = cy - this.bh / 2 + d; this.recentre(k, cx, cy, d); }
  protected override board() {
    const u = this.u, W = this.bw, H = this.bh, cx = W / 2, cy = H / 2, out = [ovale(cx + 4, cy + 8, W * 0.49, H * 0.5, "#2b1d17", 0.4), ovale(cx, cy, W * 0.495, H * 0.5, "url(#c)"), ovale(cx, cy, W * 0.47, H * 0.475, "#5d5732")], xy = P.centres(this.carte);
    for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2; out.push(trait(`M${cx + Math.cos(a) * W * 0.47} ${cy + Math.sin(a) * H * 0.475}L${cx + Math.cos(a) * W * 0.495} ${cy + Math.sin(a) * H * 0.5}`, "#3a3620", 2.4, 0.6)); }
    xy.forEach((_, i) => { const q = this.inb(i), z = this.v.zone[i]!, c = ["#a19a5f", "#b0a566", "#918b57", "#bcae74", "#9c9a6c"][z % 5]!, r = u * R; out.push(p(chemin(six(q.x, q.y + 1.6, r * 0.97)), "#2f2c18"), p(chemin(six(q.x, q.y, r * 0.94)), c), p(chemin(six(q.x - 0.6, q.y - 1, r * 0.72)), mix(c, "#ffffff", 0.13)), p(chemin(six(q.x - 1, q.y - 1.600, r * 0.46)), mix(c, "#ffffff", 0.24 + 0.06 * alea(i)))); });
    return { key: this.v.zone.join(""), svg: svg(W, H, out.join(""), bombe("c", { base: "#7f7a46", light: "#c4bd84", dark: "#37341c", vein: "#fff", ink: "#000" })) };
  }
  protected override under() {
    const x = this.bx + this.bw / 2, y = this.by + this.bh / 2, r = this.bw / 2, k = (r * 0.62) / 90; [[-0.84, -0.7, -40], [0.84, -0.7, 40], [-0.82, 0.74, -140], [0.82, 0.74, 140]].forEach(([a, b, t]) => { this.img("patte", x + a! * r, y + b! * r, k * 1.02).setAngle(t!).setDepth(5); }); const head = this.img("tete", x, y - r * 0.86, k * 0.98, 0.5, 0.86).setDepth(6); if (!this.o.reduced) this.tweens.add({ targets: head, y: head.y - r * 0.05, duration: 2400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.names("#2f2c12", { a: 0.8 }); this.v.clear.forEach((c, i) => { if (c < 0) return; const q = this.at(i), g = this.add.graphics().setDepth(65); g.lineStyle(2.4, hex(PIERRES[c]!.base), 0.95).strokeCircle(q.x, q.y, this.u * 0.36); });
    this.v.eyes.forEach((i, n) => { const q = this.at(i), e = this.img("oeil", q.x, q.y, (this.u * 0.74) / 100).setDepth(72).setAlpha(0.96); if (!this.o.reduced) this.tweens.add({ targets: e, scaleY: e.scaleY * 0.15, duration: 110, yoyo: true, repeat: -1, repeatDelay: 2300 + n * 700 }); });
    const size = this.big ? 15 : 10.5, g = this.v.grade; this.plate(x + r * 0.62, y - r * 1.06, `${this.m.words.master} ${g}/${P.GRADES}`, { size, bg: "#5d5732", fg: "#fff6d8" }).setDepth(420); this.plate(x - r * 0.52, y - r * 1.06, String(this.v.scores[1]), { size: size * 1.35, bg: PIERRES[1]!.base, fg: PIERRES[1]!.ink }).setDepth(420);
  }
  /** Le maître n'a pas de cairn : les joueurs seuls, de chaque côté. */
  protected override camps() {
    const seats = [...this.m.seats].sort((a, b) => Number(b.me) - Number(a.me)), gap = (this.W - this.bw) / 2, rows = Math.max(1, Math.ceil(seats.length / 2)), h = Math.min(gap * 1.05, (this.H / rows) * 0.62, 130), size = this.big ? 14 : 10; seats.forEach((s: PlateauSeat, k) => { const left = k % 2 === 0, x = left ? gap / 2 : this.W - gap / 2, y = this.H * ((Math.floor(k / 2) + 0.5) / rows) + h * 0.45; this.person(s, x, y, h).setDepth(400); this.place(s.i, x, y - h / 2); this.plate(x, y + size * 0.4, s.me ? this.m.words.you : s.short, { size, max: gap - 4, bg: s.me ? S.or : S.lait }).setDepth(402); if (!k) this.plate(x, y - h - size * 0.4, String(this.v.scores[0]), { size: size * 1.45, bg: PIERRES[0]!.base, fg: PIERRES[0]!.ink }).setDepth(403); }); this.piles.set(0, { x: gap / 2, y: this.H / 2 }); this.piles.set(1, { x: this.W / 2, y: this.by });
  }
  protected override async tell(ev: PlateauEvent[]) {
    const head: XY = { x: this.bx + this.bw / 2, y: this.by - 4 }; for (const e of ev) {
      if (e.k === "devine") { const q = this.at(e.t!); this.o.sound("gemme"); this.say(q.x, q.y - this.u * 0.6, this.m.words.seen, { bg: S.or }); await this.wait(420); }
      else if (e.k === "capture" || e.k === "maitre-capture") { await this.carry((e.x ?? "").split(",").map(Number), 1 - e.o!, e.k === "capture" ? this.pile(0) : head); }
      else if (e.k === "maitre-pose") { await this.drop(head, e.t!, 1, { name: this.m.words.master }); }
      else if (e.k === "maitre-hesite") { this.say(head.x, head.y + 26, this.m.words.hesitates, { ms: 620 }); await this.wait(420); }
      else if (e.k === "grade-monte" || e.k === "grade-baisse") { this.o.sound("gong"); this.say(this.W / 2, this.by + this.bh / 2, `${this.m.words.master} ${e.n}/${P.GRADES}`, { bg: "#5d5732", fg: "#fff6d8", size: this.big ? 24 : 16 }); await this.wait(640); }
    }
  }
}
