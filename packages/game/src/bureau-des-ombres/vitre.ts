import { ombres } from "@p2/pedagogy/client";
import { WITNESS, placeSvg, thingSvg } from "./decor";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

/** Le témoin derrière la vitre dépolie, et sur la table ce qu'il a pu voir : lieux, heures, objets. */
export class VitreScene extends OmbreScene {
  private get w() { return this.m.world as ombres.TemoinView; }
  protected art(): Art { return { temoin: WITNESS, ...Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i) => [[`lieu-${i}`, placeSvg(i)], [`objet-${i}`, thingSvg(i)]])) }; }
  private get table() { return this.w.dims.length === 3 ? 0.4 : 0.52; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, top = H * this.table, pick = this.m.pick as { say?: (number | null)[] } | null, gw = Math.min(W * 0.62, top * 2.1), gx = (W - gw) / 2, last = w.heard.at(-1);
    this.room({ alpha: 0.14 }); this.rect(gx - 8, 0, gw + 16, top - 4, I.noir); this.rect(gx, 6, gw, top - 16, I.brouillard); this.poly([gx, 6, gx + gw * 0.5, 6, gx + gw * 0.2, top - 10, gx, top - 10], I.pale, 0.4);
    const t = this.img("temoin", W / 2, top - 10, (top - 18) / 200, 0.5, 1).setAlpha(0.72); if (!this.o.reduced) this.tweens.add({ targets: t, x: W / 2 + 4, duration: 2600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    for (let i = 1; i < 9; i++) this.line(gx + (gw * i) / 9, 6, gx + (gw * i) / 9, top - 10, I.pale, 2, 0.22);
    if (last) this.plate(W / 2 + gw * 0.36, top * 0.28, last.yes ? this.m.words.yes : this.m.words.no, { size: this.big ? 22 : 15, bg: last.yes ? I.lampe : I.noir, fg: last.yes ? I.noir : I.pale });
    this.rect(0, top - 2, W, H - top + 2, I.noir); const rows = w.dims.length, rh = (H - top - 8) / rows, cell = Math.min((W - 10) / 6, rh * 1.55), x0 = (W - cell * 6) / 2;
    w.dims.forEach((d, r) => {
      const left = w.nervous ? null : new Set(ombres.possible(w.heard, d));
      for (let i = 0; i < 6; i++) {
        const x = x0 + (i + 0.5) * cell, y = top + 4 + (r + 0.5) * rh, on = pick?.say?.[r] === i || w.said?.[r] === i, out = left !== null && !left.has(i), true_ = w.truth?.[r] === i;
        this.rect(x - cell / 2 + 2, y - rh / 2 + 2, cell - 4, rh - 4, true_ ? I.rouge : on ? I.lampe : out ? I.nuit : I.brouillard).setAlpha(out && !on && !true_ ? 0.8 : 1);
        if (d === 1) this.text(x, y, this.m.words.hours[i]!, Math.min(this.big ? 26 : 17, cell * 0.3), out && !on && !true_ ? I.ardoise : true_ ? I.pale : I.noir, { type: true, w: cell - 6 });
        else { const u = d === 0 ? Math.min((cell - 8) / 80, (rh - (this.big ? 26 : 18)) / 64) : Math.min((cell - 10) / 60, (rh - 10) / 60); this.img(d === 0 ? `lieu-${i}` : `objet-${i}`, x, y - (d === 0 ? (this.big ? 8 : 5) : 0), u).setAlpha(out && !on && !true_ ? 0.28 : 1); if (d === 0) this.text(x, y + rh / 2 - (this.big ? 13 : 8), this.m.words.places[i]!, this.big ? 12.5 : 8.5, out && !on && !true_ ? I.ardoise : true_ ? I.pale : I.noir, { w: cell - 6 }); }
        this.hot({ x: x - cell / 2, y: y - rh / 2, w: cell, h: rh }, { mark: [r, i] });
      }
    });
  }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const x = this.W / 2, y = this.H * this.table * 0.5;
    for (const e of ev) {
      if (e.k === "oui" || e.k === "non") { this.o.sound("murmure"); await this.wait(420); this.o.sound(e.k === "oui" ? "juste" : "papier"); this.say(x, y, e.k === "oui" ? this.m.words.yes : this.m.words.no, { size: this.big ? 44 : 32, bg: e.k === "oui" ? I.lampe : I.noir, fg: e.k === "oui" ? I.noir : I.pale }); await this.wait(900); }
      if (e.k === "silence") { this.say(x, y, "…", { size: 34, bg: I.noir, fg: I.brouillard }); await this.wait(760); }
      if (e.k === "verite-temoin") { await this.lightning(); await this.wait(300); }
    }
    await this.wait(220);
  }
}
