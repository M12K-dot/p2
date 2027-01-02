import { ombres } from "@p2/pedagogy/client";
import { placeSvg } from "./decor";
import { INK as I } from "./encre";
import { suspectSvg } from "./gens";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

export const clock = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
/** Signalement fixe d'un habitué quand l'affaire n'en donne pas. */
export const plain = (who: number) => [who % 3, (who >> 1) % 3, (who + 1) % 3, (who * 2 + 1) % 3, (who >> 2) % 3];
/** Le plan de Port-Brume pour L'Alibi parfait : le trajet du suspect visé, tendu au fil rouge. */
export class VilleScene extends OmbreScene {
  private get w() { return this.m.world as ombres.AlibiView; }
  protected art(): Art { return { ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`lieu-${i}`, placeSvg(i)])), ...Object.fromEntries(this.w.people.map((p) => [`qui-${p.who}`, suspectSvg(p.who, plain(p.who))])) }; }
  private get foot() { return Math.min(this.big ? 150 : 92, this.H * 0.28); }
  private spotOf(i: number) { const [x, y] = ombres.MAP[i]!, h = this.H - this.foot; return { x: this.W * (0.06 + (x / 100) * 0.86), y: 20 + (y / 100) * (h - 44) }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, h = H - this.foot, pick = this.m.pick as { who?: number; open?: number; line?: number; accuse?: number; leg?: number } | null, on = pick?.open ?? pick?.accuse ?? pick?.who ?? (w.liar?.who ?? null);
    this.rect(0, 0, W, H, I.brume); this.poly([0, h * 0.6, W * 0.13, h * 0.66, W * 0.25, h * 0.9, W * 0.5, h * 0.985, W * 0.78, h * 0.97, W * 0.84, h * 0.8, W, h * 0.56, W, h, 0, h], I.petrole); for (const [x, y, l] of [[0.03, 0.8, 0.12], [0.08, 0.86, 0.1], [0.88, 0.9, 0.1], [0.92, 0.82, 0.07]] as const) this.line(W * x, h * y, W * (x + l), h * y, I.ardoise, 3); this.room({ alpha: 0.16, light: I.pale });
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const p = this.spotOf(a), q = this.spotOf(b); this.line(p.x, p.y, q.x, q.y, I.ardoise, this.big ? 3 : 2, 0.55); }
    const u = Math.min(this.big ? 1.5 : 0.72, h / 320), path = on === null ? [] : w.people[on]!.lines;
    for (let i = 0; i < 6; i++) { const p = this.spotOf(i), mad = w.clock?.at === i; this.img(`lieu-${i}`, p.x, p.y, u).setDepth(100); this.plate(p.x, p.y + 40 * u, `${this.m.words.places[i]}${mad ? ` +${w.clock!.late}` : ""}`, { size: this.big ? 13 : 9.5, bg: mad ? I.rouge : I.noir }).setDepth(101); }
    const known = path.map((l, k) => (l ? { ...this.spotOf(l.at), k, l } : null)), dy = -30 * u;
    for (let k = 0; k + 1 < known.length; k++) { const a = known[k], b = known[k + 1]; if (!a || !b) continue; const bad = (pick?.accuse !== undefined && pick.leg === k) || (w.liar?.who === on && w.liar?.leg === k); this.thread([{ x: a.x, y: a.y + dy }, { x: b.x, y: b.y + dy }], 200, bad ? 5 : 2.6); this.plate((a.x + b.x) / 2, (a.y + b.y) / 2 + dy, `${ombres.walk(a.l.at, b.l.at)} ${this.m.words.min}`, { size: this.big ? 16 : 11, bg: bad ? I.lampe : I.pale, fg: I.noir }).setDepth(230); }
    const stack = new Map<number, number>(); for (const q of known) if (q) { const n = stack.get(q.l.at) ?? 0; stack.set(q.l.at, n + 1); this.plate(q.x, q.y + dy - 14 - n * 18, `${q.k + 1}. ${clock(q.l.time)}`, { size: this.big ? 16 : 11.5, bg: I.pale, fg: I.noir, type: true }).setDepth(240); }
    this.rect(0, h, W, this.foot, I.brouillard).setDepth(300); this.rect(0, h, W, 4, I.noir).setDepth(300); const n = w.people.length, cw = Math.min(W / n, this.foot * 1.25);
    w.people.forEach((p, i) => { const x = W / 2 + (i - (n - 1) / 2) * cw, y = H - 14, k = (this.foot - 18) / 150, open = p.lines.filter(Boolean).length; if (on === i) this.spot(x, y - 70 * k, 66 * k, 305); this.img(`qui-${p.who}`, x, y, k, 0.5, 1).setDepth(310); this.plate(x, H - 9, this.m.words.names[p.who]!, { size: this.big ? 13 : 9.5, max: cw - 3, bg: on === i ? I.lampe : I.noir, fg: on === i ? I.noir : I.pale }).setDepth(320); for (let l = 0; l < p.lines.length; l++) this.add.circle(x + cw * 0.36, h + 14 + l * 12, 4, l < open ? 0xd3122a : 0x6f918c).setDepth(321); this.hot({ x: x - cw / 2, y: h, w: cw, h: this.foot }, { who: i }); });
  }
  protected override after() { const p = this.m.pick as { open?: number; accuse?: number } | null, who = p?.open ?? p?.accuse; return who === undefined ? null : { who }; }
  protected async tell(ev: OmbreEvent[], next: OmbreModel) {
    const to = next.world as ombres.AlibiView;
    for (const e of ev) {
      if (e.k === "scelle-ouvert") { const l = to.people[e.t!]!.lines[e.n!]; if (l) { const q = this.spotOf(l.at); this.o.sound("machine"); await this.show(`lieu-${l.at}`, `${clock(l.time)}, ${this.m.words.places[l.at]}`, { ms: 720 }); this.o.sound("punaise"); this.spot(q.x, q.y, 34, 90); await this.wait(280); } }
      if (e.k === "scelle-tient") { this.o.sound("faux"); this.say(this.W / 2, this.H * 0.4, "…", { bg: I.noir, fg: I.pale, size: 24 }); await this.wait(500); }
      if (e.k === "menteur") { const p = this.w.people[e.t!]!, n = this.w.people.length, cw = Math.min(this.W / n, this.foot * 1.25), x = this.W / 2 + (e.t! - (n - 1) / 2) * cw; await this.lightning(); await this.only(x, this.H - this.foot * 0.5, this.foot * 0.52); this.say(x, this.H - this.foot - 8, this.m.words.names[p.who]!, { bg: I.rouge, fg: I.pale, size: 18 }); await this.wait(1000); }
    }
    await this.wait(220);
  }
}
