import type { LaboratoireView } from "@p2/pedagogy/client";
import { M } from "./mineral";
import type { Objet } from "./objets";
import { SparkScene, type Pose } from "./stage";
import type { SceneEvent } from "./types";

/** L'objet gravé sur chaque geste. Il illustre le geste, jamais sa place dans l'ordre. */
export const GESTES: Record<string, Objet> = {
  reposer: "jarre", "plier-filtre": "carnet", "verser-filtre": "eau", bouillir: "foyer", refroidir: "nuage", "fermer-jarre": "verrou",
  "tamiser-cendre": "fumee", "mouiller-cendre": "pluie", "chauffer-huile": "foyer", "meler-huile": "mortier", mouler: "argile", secher: "soleil",
  "puiser-mer": "eau", "filtrer-sable": "pierre", "etaler-bassin": "lac", "attendre-soleil": "soleil", "racler-cristaux": "sel", "peser-sel": "balance",
  "couper-plaques": "outils", "poncer-plaques": "cuivre", "presser-citron": "mortier", "planter-plaques": "argile", "relier-fils": "cordes", "lire-aiguille": "vapeur",
  "trier-sable": "pierre", "allumer-four": "four", "fondre-sable": "etincelite", "souffler-verre": "vent", recuire: "charbon", polir: "etoile",
  "cueillir-ecorce": "foret", "broyer-ecorce": "mortier", infuser: "fiole", "passer-tissu": "carnet", "ajouter-fer": "cuivre", "mettre-flacon": "remedes",
};
/** Le Laboratoire : la paillasse devant soi, six gestes mélangés, et l'appareil qui se remplit. */
export class PaillasseScene extends SparkScene {
  private get w() { return this.m.world as LaboratoireView; }
  private cards: { x: number; y: number; w: number; h: number }[] = []; private pot = { x: 0, y: 0 };
  protected needs() { return [...new Set([...this.w.cards.map((c) => GESTES[c.key] ?? "fiole"), "fiole", "fioleVide", "carnet", "verrou"])] as Objet[]; }
  protected override poses(): Pose[] { return [{ kind: "fiole", tool: "fiole" }]; }
  protected override sky() { return "#dfe9dc"; }
  protected draw() {
    const w = this.w, { W, H } = this, top = H * (this.big ? 0.36 : 0.33), mine = w.mine, pick = this.m.pick as { pose?: number; lire?: boolean } | null;
    // le mur de l'atelier : des briques gravées, puis la paillasse de pierre
    const q = this.add.graphics(); q.fillStyle(0xbdd3c0, 0.8); for (let r = 0; r < 9; r++) for (let i = 0; i < W / 44 + 1; i++) if ((r * 5 + i * 3) % 4) q.fillRect(i * 44 - (r % 2) * 22, r * 20 - 6, 40, 16);
    this.poly([-4, top, W + 4, top, W + 4, top + 14, -4, top + 14], M.terre, { line: 3 }); this.poly([-4, top + 14, W + 4, top + 14, W + 4, H + 4, -4, H + 4], M.fonte, { line: 3 });
    // l'appareil : un grand ballon qui se remplit à chaque geste réussi
    const bx = this.big ? W * 0.5 : W * 0.5, bh = top - 12, done = mine?.placed.length ?? 0, r = bh * 0.4, by = top - r - 4; this.pot = { x: bx, y: by };
    const pot = this.add.graphics(); pot.fillStyle(0xf1f4ea, 0.9); pot.fillCircle(bx, by, r); pot.fillRect(bx - r * 0.28, by - r - bh * 0.18, r * 0.56, r * 0.6);
    if (done) { const a = Math.PI * (0.5 - (done / 6) * 0.92), pts: number[] = []; for (let i = 0; i <= 24; i++) { const z = a + ((Math.PI - 2 * a) * i) / 24; pts.push(bx + Math.cos(z) * r * 0.92, by + Math.sin(z) * r * 0.92); } if (pts.length > 4) this.poly(pts, ["#6fa3d8", "#5fb3a1", "#a8bd4f", "#f3cf3c", "#c9622a", "#f3cf3c"][done - 1]!); for (let i = 0; i < done + 1; i++) this.loop(this.add.circle(bx - r * 0.4 + ((i * 29) % (r * 0.9)), by + r * 0.5, 3 + (i % 3), 0xf1f4ea, 0.8), { y: by - r * 0.1, alpha: 0 }, 1100 + i * 170, { yoyo: false }); }
    const line = this.add.graphics(); line.lineStyle(4, 0x20242d); line.strokeCircle(bx, by, r); line.strokeRect(bx - r * 0.28, by - r - bh * 0.16, r * 0.56, r * 0.3); line.lineStyle(7, 0x20242d); line.lineBetween(bx - r * 0.42, by - r - bh * 0.16, bx + r * 0.42, by - r - bh * 0.16);
    // les fioles qui restent, à gauche ; les compagnons et leur avance, à droite
    if (mine) for (let i = 0; i < w.flaskMax; i++) this.thing(i < mine.flasks ? "fiole" : "fioleVide", 26 + i * (this.big ? 46 : 30), top - (this.big ? 32 : 22), this.big ? 60 : 40);
    const others = this.m.seats.filter((s) => !s.me), wide = this.big ? 62 : 38, room = Math.min(others.length, Math.max(1, Math.floor((W - bx - r - 14) / wide))), mates = others.slice(0, room);
    mates.forEach((s, i) => { const x = W - wide * 0.55 - (room - 1 - i) * wide, h = this.big ? 92 : 56, img = this.artisan(s, x, top + 2, h, { kind: "fiole" }), b = w.benches[s.i]!; this.crew.set(s.i, { x, y: top - h * 0.6, img }); this.gauge(x - wide * 0.4, top - h - 12, wide * 0.8, 9, b.placed / 6, b.done ? M.soufre : M.vert, 6); });
    // les six gestes
    const cols = this.big && W > H * 1.15 ? 3 : 3, rows = 2, gap = this.big ? 14 : 8, x0 = Math.max(gap, (W - 900) / 2), cw = (Math.min(W, 900 + gap * 2) - gap * (cols + 1)) / cols, area = H - top - 22, ch = (area - gap * (rows + 0.4)) / rows, first = (W - cw * cols - gap * (cols - 1)) / 2; void x0;
    this.cards = w.cards.map((c, i) => {
      const x = first + (i % cols) * (cw + gap), y = top + 24 + Math.floor(i / cols) * (ch + gap), n = mine ? mine.placed.indexOf(i) : -1, warn = !!mine && n < 0 && mine.known.some(([a, z]) => z === i && !mine.placed.includes(a)), on = pick?.pose === i;
      const d = 9, pts = [x + d, y, x + cw - d, y, x + cw, y + d, x + cw, y + ch - d, x + cw - d, y + ch, x + d, y + ch, x, y + ch - d, x, y + d]; this.poly(pts.map((v, k) => v + (k % 2 ? 4 : 0)), M.basalte); this.poly(pts, n >= 0 ? M.vert : on ? M.soufre : warn ? "#e8c9b4" : M.craie, { line: on ? 4 : 2.5 });
      const ls = this.big ? 16 : 11.500, sub = this.big ? 13 : 10.500, icon = this.thing(GESTES[c.key] ?? "fiole", x + cw / 2, y + (ch - ls * 3.7) / 2 + 2, Math.min(cw * 0.6, ch - ls * 3.9)); if (n >= 0) icon.setAlpha(0.55);
      const lab = this.add.text(x + cw / 2, y + ch - ls * 1.5 - sub, this.m.words[c.key] ?? c.key, { fontFamily: '"Archivo Variable", system-ui, sans-serif', fontSize: `${ls}px`, fontStyle: "750", color: M.basalte, resolution: this.k, align: "center", lineSpacing: -3, wordWrap: { width: cw - 8 }, padding: { top: 2, bottom: 3 } }).setOrigin(0.5); for (let z = ls; lab.height > ls * 2.7 && z > 9; ) lab.setFontSize(`${(z -= 0.5)}px`);
      if (n < 0) this.text(x + cw / 2, y + ch - sub * 1.05, this.m.subjects[c.subject] ?? c.subject, sub, "#17604f", { w: cw - 8 }); else this.plate(x + 16, y + 14, String(n + 1), { size: sub + 3, bg: M.basalte, fg: M.soufre }).setDepth(50);
      if (warn) this.thing("verrou", x + cw - 14, y + 16, this.big ? 30 : 22).setDepth(50);
      if (n < 0) this.hot(x + cw / 2, y + ch / 2, cw, ch, { pose: i });
      return { x: x + cw / 2, y: y + ch / 2, w: cw, h: ch };
    });
    if (mine && !mine.done && !mine.full) { const s = this.big ? 70 : 46, x = this.big ? W * 0.27 : 24 + s * 0.4, y = this.big ? top - 36 : top - 66; this.thing("carnet", x, y, s); if (pick?.lire) this.poly([x - 8, y - s * 0.62, x + 8, y - s * 0.62, x, y - s * 0.45], M.soufre, { line: 3 }); this.hot(x, y, s, s, { lire: true }); }
    const me = this.m.seats.find((s) => s.me); if (me && this.big) { const img = this.artisan(me, W * 0.38, top + 2, 112, { kind: "fiole" }); this.crew.set(me.i, { x: W * 0.38, y: top - 60, img }); } else if (me) this.crew.set(me.i, { x: bx, y: by - r, img: this.artisan(me, bx - r - 16, top + 2, 62, { kind: "fiole" }) });
  }
  protected async tell(ev: SceneEvent[]) {
    const mine = ev.filter((e) => e.s === this.m.me), rest = ev.filter((e) => e.s !== this.m.me);
    for (const e of mine) {
      if (e.k === "geste") { const c = this.cards[e.t!]!; this.o.sound("goutte"); await this.toss(GESTES[this.w.cards[e.t!]!.key] ?? "fiole", c, { x: this.pot.x, y: this.pot.y - 40 }, 46, 460); this.sparks(this.pot.x, this.pot.y, 14, M.vert); this.pop(this.pot.x, this.pot.y - 26, `${e.n}/6`, M.soufre, 20); await this.wait(420); }
      if (e.k === "deborde") { this.o.sound("casse"); this.shake(10); this.veil(M.cinabre, 0.45); for (let i = 0; i < 9; i++) { const q = this.add.circle(this.pot.x, this.pot.y - 40, 6 + (i % 4) * 2, 0x5fb3a1).setStrokeStyle(2.5, 0x20242d).setDepth(700); void this.move(q, { x: this.pot.x + (i - 4) * 26, y: this.pot.y + 30 + (i % 3) * 16, alpha: 0 }, 640, "Quad.easeIn"); } await this.wait(620); }
      if (e.k === "relation") { const a = this.cards[e.o!]!, z = this.cards[e.t!]!; const q = this.add.graphics().setDepth(800); q.lineStyle(9, 0x20242d); q.lineBetween(a.x, a.y, z.x, z.y); q.lineStyle(4, 0xf3cf3c); q.lineBetween(a.x, a.y, z.x, z.y); this.plate(a.x, a.y, "1", { size: 20, bg: M.soufre }).setDepth(810); this.plate(z.x, z.y, "2", { size: 20, bg: M.soufre }).setDepth(810); this.o.sound("compte"); await this.wait(1100); }
      if (e.k === "lecture") { this.o.sound("compte"); await this.wait(160); }
      if (e.k === "recule") { this.pop(this.pot.x, this.pot.y, "-2", M.cinabre, 24); await this.wait(420); }
      if (e.k === "reussite") { this.o.sound("etincelle"); this.veil(M.soufre, 0.7); this.sparks(this.pot.x, this.pot.y, 28); await this.wait(720); }
      if (e.k === "geste-rate" || e.k === "lecture-ratee") { this.o.sound("rate"); this.pop(this.pot.x, this.pot.y - 20, "×", M.cinabre, 20); await this.wait(360); }
    }
    await this.cascade(rest.filter((e) => ["geste", "deborde", "reussite", "geste-rate"].includes(e.k)).slice(0, 10), (e) => { const c = this.crew.get(e.s!); if (!c) return; if (e.k !== "geste-rate") this.hop(e.s); this.pop(c.x, c.y - 26, e.k === "geste" ? `${e.n}/6` : e.k === "reussite" ? "6/6" : e.k === "deborde" ? "!" : "×", e.k === "geste" || e.k === "reussite" ? M.vert : M.cinabre, 12); });
    await this.wait(420);
  }
}
