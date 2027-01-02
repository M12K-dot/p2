import { ombres } from "@p2/pedagogy/client";
import { placeSvg, thingSvg } from "./decor";
import { FOLDER, SEAL } from "./decor2";
import { INK as I } from "./encre";
import { suspectSvg } from "./gens";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";
import { plain } from "./ville";

/** Les tiroirs des Informations confidentielles : une question par tiroir, un cachet rouge sur ce que je suis seul à savoir. */
export class ClasseurScene extends OmbreScene {
  private seat = new Map<number, { x: number; y: number }>(); private cell = new Map<string, { x: number; y: number; s: number }>();
  private get w() { return this.m.world as ombres.ConfidentielView; }
  protected art(): Art {
    const o = this.w.options, out: Art = { pochette: FOLDER, cachet: SEAL };
    for (const who of o[0] ?? []) out[`qui-${who}`] = suspectSvg(who, plain(who)); for (const i of o[1] ?? []) out[`lieu-${i}`] = placeSvg(i); for (const i of o[3] ?? []) out[`objet-${i}`] = thingSvg(i);
    return out;
  }
  private get foot() { return Math.min(this.big ? 128 : 82, this.H * 0.26); }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, rows = w.options.length, h = H - this.foot, rh = (h - 10) / rows, solve = w.phase === "solution", pick = this.m.pick as { share?: number; ask?: number; d?: number; solve?: (number | null)[] } | null, row = pick?.share ?? pick?.d ?? null, grip = this.big ? 34 : 18, cw = (W - grip - 14) / 5;
    this.room({ alpha: 0.13, floor: 1 - this.foot / H }); this.cell.clear();
    w.options.forEach((opts, d) => {
      const y = 6 + d * rh, on = row === d; this.rect(5, y + 2, W - 10, rh - 4, on ? I.lampe : I.noir, on ? 1 : 0.75);
      // la poignée du tiroir
      this.rect(8, y + rh * 0.3, grip - 6, rh * 0.4, on ? I.rouge : I.ardoise); this.rect(8 + (grip - 6) * 0.3, y + rh * 0.42, (grip - 6) * 0.4, rh * 0.16, I.noir);
      opts.forEach((id, v) => {
        const x = grip + 6 + (v + 0.5) * cw, cy = y + rh / 2, mine = w.mine.find((f) => f.d === d && f.v === v), told = w.known.some((f) => f.d === d && f.v === v), out = !!mine || told, chosen = pick?.solve?.[d] === v || w.said?.[d] === v, right = w.truth?.[d] === v; this.cell.set(`${d}.${v}`, { x, y: cy, s: Math.min(cw, rh) });
        this.rect(x - cw / 2 + 2, y + 5, cw - 4, rh - 10, right ? I.rouge : chosen ? I.lampe : out ? I.nuit : I.brouillard); const a = out && !chosen && !right ? 0.3 : 1, big = this.big;
        if (d === 0) this.img(`qui-${id}`, x, y + rh - 6, Math.min((cw - 6) / 124, (rh - 12) / 152), 0.5, 1).setAlpha(a);
        else if (d === 2) this.text(x, cy, this.m.words.hours[id]!, Math.min(big ? 26 : 17, cw * 0.32), out && !chosen && !right ? I.ardoise : right ? I.pale : I.noir, { type: true, w: cw - 6 });
        else { const k = d === 1 ? Math.min((cw - 8) / 80, (rh - 14) / 66) : Math.min((cw - 8) / 60, (rh - 14) / 62); this.img(d === 1 ? `lieu-${id}` : `objet-${id}`, x, cy, k).setAlpha(a); }
        if (mine && !mine.shared && !solve) this.img("cachet", x + cw / 2 - (big ? 18 : 11), y + (big ? 20 : 14), big ? 0.8 : 0.46).setDepth(60); else if (out && !right) this.line(x - cw * 0.3, cy + rh * 0.24, x + cw * 0.3, cy - rh * 0.24, I.rouge, big ? 5 : 3.2, 0.9);
        if (solve) this.hot({ x: x - cw / 2, y, w: cw, h: rh }, { mark: [d, v] });
      });
      if (!solve) this.hot({ x: 5, y, w: W - 10, h: rh }, { row: d });
    });
    this.seat = this.crew(H - 6, this.foot, { max: W < 520 ? 6 : 12, lit: pick?.ask ?? null, hot: solve ? undefined : (s) => (s.me ? null : { mate: s.i }), label: (s) => ({ t: `${s.me ? this.m.words.you : s.short}`, bg: w.agents[s.i]!.right ? I.rouge : undefined }) });
    if (!solve) for (const [i, q] of this.seat) { const n = w.agents[i]!.sealed, k = this.big ? 0.62 : 0.36; if (n) { this.img("pochette", q.x + (this.big ? 34 : 19), q.y - (this.big ? 34 : 22), k).setDepth(430); this.text(q.x + (this.big ? 34 : 19), q.y - (this.big ? 32 : 21), String(n), this.big ? 15 : 10, I.rouge, { weight: 900 }).setDepth(431); } }
  }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const groups = new Map<string, OmbreEvent[]>(); for (const e of ev) if (e.k === "declasse" || e.k === "confidence") groups.set(`${e.k}.${e.s}.${e.o ?? ""}`, [...(groups.get(`${e.k}.${e.s}.${e.o ?? ""}`) ?? []), e]);
    for (const list of [...groups.values()].slice(0, 8)) {
      const e = list[0]!, a = this.seat.get(e.k === "confidence" ? e.o! : e.s!); if (!a) continue; this.o.sound(e.k === "confidence" ? "murmure" : "papier");
      await Promise.all(list.map(async (x, i) => { const c = this.cell.get(`${x.t}.${x.n}`); if (!c) return; await this.wait(i * 90); const f = this.img("pochette", a.x, a.y - 20, 0.4).setDepth(700); await this.move(f, { x: c.x, y: c.y }, 330); f.destroy(); this.line(c.x - c.s * 0.34, c.y + c.s * 0.26, c.x + c.s * 0.34, c.y - c.s * 0.26, I.rouge, this.big ? 6 : 4).setDepth(690); }));
      this.o.sound("punaise"); await this.wait(120);
    }
    if (ev.some((e) => (e.k === "cachet" || e.k === "sans-reponse" || e.k === "rien-de-plus") && e.s === this.m.me)) { this.o.sound("faux"); this.say(this.W / 2, this.H * 0.42, "…", { bg: I.noir, fg: I.pale, size: 22 }); await this.wait(520); }
    if (ev.some((e) => e.k === "heure-solution")) { this.o.sound("cloche"); await this.wait(300); }
    if (ev.some((e) => e.k === "solutions")) { await this.lightning(); await this.wait(250); }
    await this.wait(220);
  }
}
