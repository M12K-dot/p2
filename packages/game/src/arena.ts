import * as Phaser from "phaser";
import { C, endText, markColor, stepPositions, sticks, visibleSteps, type RoundMark, type Stage, type VisualEvent, type VisualState } from "./model";

/**
 * Le tableau noir de la partie, à côté de la figure de la leçon. Les manches
 * avancent sur une droite graduée ; la vie d'un boss se compte en bâtons, par
 * paquets de cinq, qu'on efface un à un. Tout est tracé au trait : aucune image
 * à télécharger, et rien qui ne dise où en est la partie.
 */

const FONT = '"Archivo Variable", system-ui, sans-serif';
type Pt = [number, number];

export class ArenaScene extends Phaser.Scene {
  private layer!: Phaser.GameObjects.Container;
  private fx!: Phaser.GameObjects.Container;
  private pending: { s: VisualState; e?: VisualEvent }[] = [];
  private ready = false;

  constructor(private s: VisualState, private reduced: boolean, private st: Stage) { super({ key: "arena" }); }

  create() {
    this.layer = this.add.container(0, 0);
    this.fx = this.add.container(0, 0).setDepth(10);
    this.redraw(this.s);
    this.ready = true;
    for (const p of this.pending.splice(0)) this.apply(p.s, p.e);
  }

  apply(next: VisualState, event?: VisualEvent) {
    if (!this.ready) { this.pending.push({ s: next, ...(event ? { e: event } : {}) }); return; }
    const prev = this.s;
    this.s = next;
    if (event?.kind === "end") return this.end(event.won);
    this.redraw(next, event?.kind === "round" && !this.reduced ? prev : undefined);
    if (event?.kind === "round" && !this.reduced) this.play(prev, event);
  }

  private get small() { return this.st.w < 340; }
  private get xs() { return stepPositions(visibleSteps(this.s), this.st.w, this.small ? 18 : 28); }
  /** Pour un boss, la droite descend : les bâtons prennent le haut du tableau. */
  private get y() { return this.s.boss ? this.st.h - (this.small ? 26 : 34) : this.st.ground; }

  /** `prev` : l'état d'avant ; ce qui vient de changer est alors laissé à l'animation. */
  private redraw(s: VisualState, prev?: VisualState) {
    this.layer.removeAll(true);
    const { xs, y, small } = this, W = this.st.w, g = this.add.graphics();
    this.layer.add(g);
    g.lineStyle(2, C.blanche, 0.75).lineBetween(4, y, W - 6, y);
    g.lineBetween(W - 6, y, W - 13, y - 4).lineBetween(W - 6, y, W - 13, y + 4);
    xs.forEach((x, i) => {
      const mark = s.marks[i], now = i === s.marks.length && s.status === "IN_PROGRESS";
      g.lineStyle(now ? 3 : 2, now ? C.jaune : C.blanche, now ? 1 : 0.75).lineBetween(x, y - 5, x, y + 5);
      this.layer.add(this.label(x, y + 8, String(i + 1), small ? 11 : 13, now ? C.jaune : C.blanche, now || mark ? 1 : 0.6).setOrigin(0.5, 0));
      if (mark && !(prev && i >= prev.marks.length)) this.sign(g, x, y - (small ? 18 : 24), mark, 1);
      // la flèche dit où l'on en est
      if (now) g.lineStyle(2.5, C.jaune, 1).lineBetween(x, y - 26, x, y - 10).lineBetween(x - 4, y - 15, x, y - 10).lineBetween(x + 4, y - 15, x, y - 10);
    });
    if (s.boss) {
      const left = sticks(s.boss.hp, s.boss.maxHp), before = prev?.boss ? sticks(prev.boss.hp, prev.boss.maxHp) : left;
      for (let i = 0; i < 20; i++) {
        const [a, b] = this.stick(i);
        g.lineStyle(small ? 2.5 : 3.5, i < left ? (left <= 5 ? C.rose : C.blanche) : C.ardoise2, i < Math.max(left, before) && i >= left ? 0 : 1).lineBetween(a[0], a[1], b[0], b[1]);
      }
    }
  }

  /** Le bâton n° i : quatre debout, le cinquième barre le paquet. */
  private stick(i: number): [Pt, Pt] {
    const k = this.small ? 1 : 1.75, group = Math.floor(i / 5), n = i % 5, x0 = (this.st.w - 4 * 38 * k - 3 * 12 * k) / 2 + group * 50 * k, top = this.small ? 14 : 20, h = 34 * k;
    return n < 4 ? [[x0 + 5 * k + n * 9 * k, top], [x0 + 4 * k + n * 9 * k, top + h]] : [[x0 - 2 * k, top + h * 0.78], [x0 + 40 * k, top + h * 0.2]];
  }

  private label(x: number, y: number, t: string, size: number, color: number, alpha = 1) {
    return this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", resolution: 3, color: `#${color.toString(16).padStart(6, "0")}` }).setAlpha(alpha);
  }

  private shape(x: number, y: number, m: RoundMark): Pt[][] {
    if (m === "ok") return [[[x - 7, y + 1], [x - 2, y + 7], [x + 9, y - 8]]];
    if (m === "ko") return [[[x - 6, y - 6], [x + 6, y + 6]], [[x + 6, y - 6], [x - 6, y + 6]]];
    return [[[x - 7, y + 2], [x - 4, y - 2], [x, y], [x + 4, y + 2], [x + 7, y - 2]]]; // « à peu près » : une vague
  }

  /** Trace une coche, une croix ou une vague jusqu'à la part `t` (0 à 1) de sa longueur. */
  private sign(g: Phaser.GameObjects.Graphics, x: number, y: number, m: RoundMark, t: number) {
    g.lineStyle(3.5, markColor(m), 1);
    this.trace(g, this.shape(x, y, m), t);
  }

  private trace(g: Phaser.GameObjects.Graphics, lines: Pt[][], t: number) {
    const segs = lines.flatMap((l) => l.slice(1).map((b, i) => [l[i]!, b] as const)), len = (s: readonly [Pt, Pt]) => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
    let left = segs.reduce((a, s) => a + len(s), 0) * t;
    for (const s of segs) {
      if (left <= 0) return;
      const L = len(s), k = Math.min(1, left / L);
      g.lineBetween(s[0][0], s[0][1], s[0][0] + (s[1][0] - s[0][0]) * k, s[0][1] + (s[1][1] - s[0][1]) * k);
      left -= L;
    }
  }

  private play(prev: VisualState, e: Extract<VisualEvent, { kind: "round" }>) {
    const i = prev.marks.length, x = this.xs[i] ?? this.st.w / 2, y = this.y - (this.small ? 18 : 24);
    const g = this.add.graphics(), pen = { t: 0 };
    this.fx.add(g);
    this.tweens.add({ targets: pen, t: 1, duration: 320, ease: "Sine.inOut", onUpdate: () => { g.clear(); this.sign(g, x, y, e.mark, pen.t); } });
    if (!e.lifeLost) this.dust(x, y + 8, markColor(e.mark), 8);
    if (!this.s.boss || !prev.boss || e.damage <= 0) return;
    // les bâtons perdus s'effacent, de la fin vers le début
    const from = sticks(this.s.boss.hp, this.s.boss.maxHp), to = sticks(prev.boss.hp, prev.boss.maxHp);
    for (let n = from; n < to; n++) {
      const [a, b] = this.stick(n), bar = this.add.graphics().lineStyle(this.small ? 2.5 : 3.5, C.jaune, 1).lineBetween(a[0], a[1], b[0], b[1]), delay = 260 + (to - 1 - n) * 70;
      this.fx.add(bar);
      this.tweens.add({ targets: bar, alpha: 0.12, delay, duration: 180, onStart: () => this.dust((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, C.jaune, 4), onComplete: () => bar.destroy() });
    }
  }

  /** La poussière de craie : quelques grains qui tombent. */
  private dust(x: number, y: number, color: number, n: number) {
    for (let i = 0; i < n; i++) {
      const d = this.add.rectangle(x + Phaser.Math.Between(-9, 9), y + Phaser.Math.Between(-6, 6), 2, 2, color, 0.9);
      this.fx.add(d);
      this.tweens.add({ targets: d, y: y + Phaser.Math.Between(16, 34), alpha: 0, delay: 200, duration: Phaser.Math.Between(350, 650), ease: "Quad.in", onComplete: () => d.destroy() });
    }
  }

  /** La fin s'écrit au tableau, soulignée deux fois si la partie est gagnée. */
  private end(won: boolean) {
    this.time.delayedCall(this.reduced ? 0 : 900, () => {
      this.layer.removeAll(true); this.fx.removeAll(true);
      const { w: W, h: H } = this.st, words = endText(this.s, won), t = this.label(W / 2, H / 2 - 12, words.title, this.small ? 25 : 40, won ? C.jaune : C.blanche).setOrigin(0.5), g = this.add.graphics();
      if (t.width > W - 16) t.setScale((W - 16) / t.width);
      this.layer.add([t, g]);
      const half = Math.min(W / 2 - 8, t.displayWidth / 2 + 4), y = t.y + t.displayHeight / 2 + 2, pen = { t: 0 };
      const lines: Pt[][] = won ? [[[W / 2 - half, y], [W / 2 + half, y - 1]], [[W / 2 - half, y + 6], [W / 2 + half, y + 5]]] : [];
      const draw = () => { g.clear().lineStyle(3, C.jaune, 1); this.trace(g, lines, pen.t); };
      if (this.reduced) { pen.t = 1; draw(); } else this.tweens.add({ targets: pen, t: 1, duration: 600, ease: "Sine.inOut", onUpdate: draw });
      if (words.note) this.layer.add(this.label(W / 2, y + 14, words.note, this.small ? 11 : 15, C.blanche, 0.9).setOrigin(0.5, 0).setAlign("center").setWordWrapWidth(W - 16));
    });
  }
}
