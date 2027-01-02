import { ombres } from "@p2/pedagogy/client";
import { lootSvg } from "./decor";
import { INK as I } from "./encre";
import { suspectSvg } from "./gens";
import { OmbreScene, type Art } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";
import { plain } from "./ville";

/** Le Faux coupable : six notes reliées par le fil rouge, de l'objet volé jusqu'à la personne accusée. */
export class RapportScene extends OmbreScene {
  private node: { x: number; y: number; s: number }[] = [];
  private get w() { return this.m.world as ombres.FauxView; }
  protected art(): Art { const r = this.w.report; return { [`qui-${r.who}`]: suspectSvg(r.who, plain(r.who)), [`vol-${r.loot}`]: lootSvg(r.loot) }; }
  protected draw() {
    const w = this.w, W = this.W, H = this.H, r = w.report, pick = this.m.pick as { step?: number; examine?: number; denounce?: number } | null, on = pick?.denounce ?? pick?.examine ?? pick?.step ?? null, u = Math.min(W, H * 1.15), wide = W > H * 1.25;
    this.room({ alpha: 0.16 });
    // l'accusé, dans le rond de la lampe : trop de lumière sur lui
    const fx = W * (wide ? 0.8 : 0.77), fy = H * 0.98, k = Math.min(H * 0.56, W * 0.42) / 150; this.spot(fx, fy - 78 * k, 72 * k, 10); this.img(`qui-${r.who}`, fx, fy, k, 0.5, 1).setDepth(20); this.plate(fx, H - (this.big ? 14 : 10), this.m.words.names[r.who]!, { size: this.big ? 17 : 12, max: W * 0.44 }).setDepth(30);
    const lx = W * 0.1, ly = H * 0.13; this.rect(lx - u * 0.075, ly - u * 0.075, u * 0.15, u * 0.15, I.pale); this.img(`vol-${r.loot}`, lx, ly, (u * 0.125) / 60);
    const pts: [number, number][] = wide ? [[0.27, 0.17], [0.46, 0.3], [0.26, 0.45], [0.47, 0.59], [0.24, 0.75], [0.46, 0.86]] : [[0.36, 0.13], [0.63, 0.13], [0.85, 0.24], [0.47, 0.39], [0.17, 0.52], [0.35, 0.78]]; this.node = pts.map(([x, y]) => ({ x: W * x, y: H * y, s: u * 0.155 }));
    this.thread([{ x: lx, y: ly }, ...this.node.map((n) => ({ x: n.x, y: n.y - n.s * 0.42 })), { x: fx - 30 * k, y: fy - 120 * k }], 40);
    this.node.forEach((n, i) => {
      const note = w.notes[i], sel = on === i, tried = w.tried.some((t) => t.step === i); if (sel) this.spot(n.x, n.y, n.s * 0.78, 45);
      this.rect(n.x - n.s / 2 + 3, n.y - n.s / 2 + 4, n.s, n.s, I.noir, 0.55).setDepth(50); this.rect(n.x - n.s / 2, n.y - n.s / 2, n.s, n.s, note === false ? "#e9b9b4" : I.pale).setDepth(51);
      this.text(n.x, n.y - n.s * 0.08, String(i + 1), n.s * 0.42, I.noir, { type: true }).setDepth(52); for (const l of [0.24, 0.35]) this.rect(n.x - n.s * 0.34, n.y + n.s * l, n.s * (l === 0.24 ? 0.68 : 0.46), Math.max(1.5, n.s * 0.045), I.brume).setDepth(52);
      if (note !== null) this.img(note ? "tampon" : "oeil", n.x + n.s * 0.36, n.y - n.s * 0.32, (n.s * 0.62) / 80).setDepth(54); if (tried && note === null) this.img("croix", n.x, n.y, (n.s * 0.8) / 80).setDepth(54);
      this.hot({ x: n.x - n.s * 0.65, y: n.y - n.s * 0.65, w: n.s * 1.3, h: n.s * 1.3 }, { step: i });
    });
    // la crédibilité, en lampes
    for (let i = 0; i < w.max; i++) this.add.circle(14 + i * (this.big ? 30 : 20), H - (this.big ? 24 : 16), this.big ? 11 : 7, i < w.trust ? 0xdcef8e : 0x34565a).setDepth(60);
  }
  protected override after() { const p = this.m.pick as { examine?: number; denounce?: number } | null, step = p?.denounce ?? p?.examine; return step === undefined ? null : { step }; }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next;
    for (const e of ev) {
      if (e.s !== this.m.me) continue; const n = e.t === undefined ? null : this.node[e.t];
      if (n && (e.k === "etape-tient" || e.k === "etape-cloche" || e.k === "presque" || e.k === "mal-vu" || e.k === "erreur-trouvee")) {
        await this.only(n.x, n.y, n.s * 0.95); const good = e.k === "etape-tient" || e.k === "erreur-trouvee"; this.o.sound(good ? "marteau" : "faux"); const st = this.img(e.k === "mal-vu" ? "croix" : good ? "tampon" : "oeil", n.x, n.y, (n.s * 1.1) / 80).setDepth(870).setAngle(-9), z = st.scale; st.setScale(z * 2); await this.move(st, { scale: z }, 160, "Quad.easeIn"); this.shake(4); await this.wait(640);
      }
      if (e.k === "marge-vide" || e.k === "pas-ecoute") { this.o.sound("faux"); this.say(this.W / 2, this.H * 0.45, "…", { bg: I.noir, fg: I.pale, size: 22 }); await this.wait(520); }
      if (e.k === "innocente") { this.o.sound("cloche"); this.say(this.W * 0.77, this.H * 0.42, this.m.words.names[e.n!]!, { bg: I.lampe, size: 17 }); await this.wait(900); }
    }
    await this.wait(220);
  }
}
