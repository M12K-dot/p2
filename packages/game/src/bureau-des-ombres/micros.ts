import { ombres } from "@p2/pedagogy/client";
import { MIC } from "./decor2";
import { INK as I } from "./encre";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

/** La Conférence de presse : trois micros sur le pupitre, trois fiches à classer, la salle en face. */
export class MicrosScene extends OmbreScene {
  private mic: { x: number; y: number }[] = [];
  private get w() { return this.m.world as ombres.PresseView; }
  protected art(): Art { return { micro: MIC }; }
  private get base() { return this.H * 0.68; }
  /** Hauteur et place des fiches : toujours au-dessus des micros. */
  private card(cw: number) { const cy = this.base * 0.21; return { cy, ch: Math.min(this.base * 0.36, cw * 0.86) }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, base = this.base, pick = this.m.pick as { mic?: number; sort?: (number | null)[] } | null, tint = [I.lampe, I.brume, "#e9b9b4", I.pale];
    this.room({ alpha: 0.18 }); this.poly([W * 0.5 - 30, 0, W * 0.5 + 30, 0, W * 0.98, base, W * 0.02, base], I.lampe, 0.12);
    // la jauge de confiance : un compteur à lames, la barre du but
    const gw = W * 0.8, gx = W * 0.1, gy = this.big ? 24 : 14, gh = this.big ? 24 : 16; this.rect(gx, gy, gw, gh, I.noir); const cells = 20; for (let i = 0; i < cells; i++) this.rect(gx + 2 + (i * (gw - 4)) / cells, gy + 3, (gw - 4) / cells - 2, gh - 6, i < Math.round((w.trust / w.max) * cells) ? (w.trust >= w.goal ? I.lampe : I.brouillard) : I.petrole); const mark = gx + (w.goal / w.max) * gw; this.rect(mark - 1.5, gy - 5, 3, gh + 10, I.rouge); this.text(mark, gy + gh + (this.big ? 16 : 13), String(w.goal), this.big ? 16 : 12, I.pale, { type: true });
    const cw = Math.min(W / 3 - 8, 230), { ch, cy } = this.card(cw); for (let i = 0; i < 3; i++) { const x = W / 2 + (i - 1) * (cw + 8), v = pick?.sort?.[i]; this.rect(x - cw / 2 + 3, cy + 5, cw, ch, I.noir, 0.5); this.rect(x - cw / 2, cy, cw, ch, v === undefined || v === null ? I.pale : tint[v]!); this.text(x, cy + ch * 0.42, String(i + 1), ch * 0.46, I.noir, { type: true }); if (v !== undefined && v !== null) this.text(x, cy + ch * 0.82, this.m.words.natures[v]!, this.big ? 16 : 11.5, I.noir, { w: cw - 8, weight: 800 }); else for (const l of [0.72, 0.84]) this.rect(x - cw * 0.34, cy + ch * l, cw * (l > 0.8 ? 0.44 : 0.68), 3, I.brume); }
    this.mic = []; const u = Math.min(this.big ? 2 : 1.1, (base * 0.38) / 92), gap = Math.min(W / 3, this.big ? 190 : 120); for (let i = 0; i < 3; i++) { const x = W / 2 + (i - 1) * gap, y = base + 8, on = pick?.mic === i; this.mic.push({ x, y: y - 60 * u }); if (on) this.spot(x, y - 62 * u, 32 * u, 190); this.img("micro", x, y, u, 0.5, 1).setDepth(200); this.hot({ x: x - gap / 2, y: y - 92 * u, w: gap, h: 92 * u }, { mic: i }); }
    this.poly([W * 0.06, base, W * 0.94, base, W * 0.88, base + 26, W * 0.12, base + 26], I.noir).setDepth(210); this.rect(0, base + 26, W, H - base, I.nuit).setDepth(205);
    // la salle : les autres agents et le public, de dos dans le noir
    for (let i = 0; i < 16; i++) { const x = ((i + 0.5) / 16) * W, y = base + 40 + (i % 3) * 5; this.add.circle(x, y, this.big ? 15 : 9, 0x1b3538).setDepth(206); }
    this.crew(H - 6, Math.min(this.big ? 116 : 72, H - base - 24), { max: W < 520 ? 8 : 12, label: (s) => ({ t: String(w.agents[s.i]!.trust), bg: s.me ? I.lampe : w.agents[s.i]!.out ? I.sang : w.agents[s.i]!.trust >= w.goal ? I.pale : I.noir, fg: s.me || (w.agents[s.i]!.trust >= w.goal && !w.agents[s.i]!.out) ? I.noir : I.pale }) });
  }
  protected override after() { return this.m.pick; }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const W = this.W, cw = Math.min(W / 3 - 8, 230), { ch, cy } = this.card(cw), lines = this.w.lines;
    for (const e of ev) {
      if (e.s !== this.m.me) continue;
      if (e.k === "bien-classe" || e.k === "mal-classe") { const i = lines.indexOf(e.t!); if (i < 0) continue; const x = W / 2 + (i - 1) * (cw + 8), ok = e.k === "bien-classe"; this.o.sound(ok ? "machine" : "faux"); const st = this.img(ok ? "tampon" : "croix", x + cw * 0.25, cy + ch * 0.25, (ch * 0.62) / 80).setDepth(700).setAngle(-10), z = st.scale; st.setScale(z * 2); await this.move(st, { scale: z }, 150, "Quad.easeIn"); this.plate(x, cy + ch + 4, this.m.words.natures[e.n!]!, { size: this.big ? 15 : 11, bg: ok ? I.lampe : I.rouge, fg: ok ? I.noir : I.pale }).setDepth(701); await this.wait(420); }
      if (e.k === "confiance") { this.o.sound("compte"); this.say(W / 2, this.big ? 84 : 58, String(e.n), { bg: I.lampe, size: this.big ? 34 : 24 }); await this.wait(760); }
      if (e.k === "micro-coupe") { const q = this.mic[(this.m.pick as { mic?: number } | null)?.mic ?? 1]!; this.o.sound("faux"); this.img("croix", q.x, q.y, 1.2).setDepth(700); await this.wait(620); }
      if (e.k === "salle-vide") { await this.only(W / 2, this.base * 0.7, 60); await this.wait(700); }
    }
    await this.wait(220);
  }
}
