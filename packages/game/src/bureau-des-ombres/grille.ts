import { ombres } from "@p2/pedagogy/client";
import { placeSvg, thingSvg } from "./decor";
import { ENVELOPE } from "./decor";
import { INK as I } from "./encre";
import { suspectSvg } from "./gens";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";
import { plain } from "./ville";

/** Le Cas impossible : le grand mur du casier. Une colonne par personne, une rangée par question, les enveloppes au pied. */
export class GrilleScene extends OmbreScene {
  private env: { x: number; y: number }[] = []; private box = { x: 0, y: 0, w: 0, h: 0 };
  private get w() { return this.m.world as ombres.ImpossibleView; }
  protected art(): Art { const o = this.w.options; return { enveloppe: ENVELOPE, ...Object.fromEntries(this.w.who.map((x) => [`qui-${x}`, suspectSvg(x, plain(x))])), ...Object.fromEntries((o[0] ?? []).map((i) => [`lieu-${i}`, placeSvg(i)])), ...Object.fromEntries((o[2] ?? []).map((i) => [`objet-${i}`, thingSvg(i)])) }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, n = w.who.length, cats = w.options.length, pick = this.m.pick as { open?: number; memo?: { v: (number | null)[][] }; solve?: number[][] } | null, per = Math.min(w.clues.length, W < 520 ? 6 : 12), er = Math.ceil(w.clues.length / per), eh = Math.min(this.big ? 70 : 44, H * 0.1), foot = er * (eh + 6) + 12, face = Math.min(H * 0.26, (W / n) * 1.2, this.big ? 170 : 110), cw = Math.min((W - 14) / n, this.big ? 200 : 140), x0 = (W - cw * n) / 2, rh = (H - foot - face - 14) / cats, grid = w.grid ?? pick?.memo?.v ?? pick?.solve ?? w.tried.at(-1)?.grid ?? null;
    this.room({ alpha: 0.15 }); this.box = { x: x0, y: face + 6, w: cw * n, h: rh * cats };
    w.who.forEach((who, p) => {
      const x = x0 + (p + 0.5) * cw, k = Math.min((face - 14) / 150, (cw - 4) / 122); this.img(`qui-${who}`, x, face - 4, k, 0.5, 1); this.plate(x, face - 2, this.m.words.names[who]!, { size: this.big ? 14 : 10.5, max: cw - 4 }).setDepth(60);
      const pins = [{ x, y: face + 12 }]; for (let c = 0; c < cats; c++) {
        const y = face + 8 + c * rh, v = grid?.[c]?.[p] ?? null, true_ = w.grid !== null, id = v === null ? null : w.options[c]![v]!; this.rect(x - cw / 2 + 3, y + 3, cw - 6, rh - 6, id === null ? I.noir : true_ ? I.lampe : I.pale, id === null ? 0.55 : 1);
        if (id === null) this.text(x, y + rh / 2, "?", Math.min(rh * 0.5, 34), I.brume, { type: true }); else if (c === 1) this.text(x, y + rh / 2, this.m.words.hours[id]!, Math.min(this.big ? 30 : 19, cw * 0.27), I.noir, { type: true }); else { const u = c === 0 ? Math.min((cw - 12) / 80, (rh - (this.big ? 34 : 22)) / 66) : Math.min((cw - 12) / 60, (rh - 14) / 62); this.img(c === 0 ? `lieu-${id}` : `objet-${id}`, x, y + rh / 2 - (c === 0 ? (this.big ? 9 : 6) : 0), u); if (c === 0) this.text(x, y + rh - (this.big ? 15 : 10), this.m.words.places[id]!, this.big ? 13 : 9.5, I.noir, { w: cw - 8 }); }
        if (id !== null) pins.push({ x: x + cw * 0.36, y: y + 10 }); this.hot({ x: x - cw / 2, y, w: cw, h: rh }, { mark: [c, p] });
      }
      if (w.grid && pins.length > 1) this.thread(pins.slice(1), 200, 3);
    });
    this.env = []; const gap = (W - 12) / per; w.clues.forEach((c, i) => { const r = Math.floor(i / per), row = Math.min(per, w.clues.length - r * per), x = W / 2 + ((i % per) - (row - 1) / 2) * gap, y = H - foot + 8 + r * (eh + 6) + eh / 2, on = pick?.open === i, u = Math.min((gap - 6) / 80, eh / 60); this.env.push({ x, y }); if (on) this.spot(x, y, eh * 0.6, 90); this.img("enveloppe", x, y, u).setDepth(100).setAlpha(c.link ? 0.35 : 1); this.text(x, y + eh * 0.12, String(i + 1), this.big ? 18 : 12.5, c.link ? I.lampe : I.noir, { type: true }).setDepth(101); if (!c.link) this.hot({ x: x - gap / 2, y: y - eh / 2, w: gap, h: eh }, { open: i }); });
  }
  protected override after() { return this.m.pick; }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const b = this.box, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    for (const e of ev) {
      const mine = e.s === this.m.me;
      if (e.k === "indice-ouvert") { const q = this.env[e.t!]!; this.o.sound("papier"); const c = this.img("enveloppe", q.x, q.y, this.big ? 1 : 0.7).setDepth(700); await this.move(c, { y: q.y - 60, angle: -8 }, 260, "Back.easeOut"); this.spot(q.x, q.y - 60, 30, 699); await this.wait(360); c.destroy(); }
      if (mine && (e.k === "indice-ferme" || e.k === "indice-deja")) { this.o.sound("faux"); this.say(this.W / 2, this.H * 0.8, "…", { bg: I.noir, fg: I.pale, size: 22 }); await this.wait(480); }
      if (mine && e.k === "tableau-faux") { this.o.sound("faux"); this.shake(6); this.say(cx, cy, `${e.n} / ${e.t}`, { bg: I.rouge, fg: I.pale, size: this.big ? 44 : 32 }); await this.wait(1100); }
      if (mine && e.k === "tableau-juste") { await this.lightning(); this.o.sound("victoire"); const st = this.img("tampon", cx, cy, 6).setDepth(850).setAngle(-12); await this.move(st, { scale: (this.big ? 3.4 : 2.2) / this.res }, 200, "Quad.easeIn"); this.shake(7); await this.wait(800); }
      if (e.k === "chapitre-clos") { this.o.sound("cloche"); await this.wait(260); }
    }
    await this.wait(200);
  }
}
