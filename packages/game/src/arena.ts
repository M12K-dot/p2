import * as Phaser from "phaser";
import { C, bossTint, markColor, stepPositions, visibleSteps, type VisualEvent, type VisualState } from "./model";

/**
 * Scène unique, cinq décors. Tout est dessiné en formes vectorielles (aucune
 * image à télécharger : la scène reste légère pour les connexions lentes).
 * Motif de fond inspiré du tissu ndop : losanges et triangles clairs sur indigo.
 */

export const W = 720;
export const H = 320;
const TRACK_Y = 232;
const FONT = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';

export class ArenaScene extends Phaser.Scene {
  private s: VisualState;
  private reduced: boolean;
  private layer!: Phaser.GameObjects.Container;
  private fx!: Phaser.GameObjects.Container;
  private guardian: Phaser.GameObjects.Container | null = null;
  private pawn: Phaser.GameObjects.Container | null = null;
  private pending: { s: VisualState; e?: VisualEvent }[] = [];
  private ready = false;

  constructor(initial: VisualState, reducedMotion: boolean) {
    super({ key: "arena" });
    this.s = initial;
    this.reduced = reducedMotion;
  }

  create() {
    this.drawBackground();
    this.layer = this.add.container(0, 0);
    this.fx = this.add.container(0, 0).setDepth(10);
    this.redraw();
    this.ready = true;
    for (const p of this.pending.splice(0)) this.apply(p.s, p.e);
  }

  apply(next: VisualState, event?: VisualEvent) {
    if (!this.ready) { this.pending.push({ s: next, ...(event ? { e: event } : {}) }); return; }
    const prev = this.s;
    this.s = next;
    if (event?.kind === "round") this.animateRound(prev, event);
    this.time.delayedCall(this.reduced || !event ? 0 : 420, () => {
      this.redraw();
      if (event?.kind === "end" || (next.status !== "IN_PROGRESS" && prev.status === "IN_PROGRESS")) this.animateEnd(next.status === "WON");
    });
  }

  // ───────── décor ─────────

  private drawBackground() {
    const g = this.add.graphics();
    g.fillStyle(C.ndop900, 1).fillRect(0, 0, W, H);
    // bandes de tissu
    for (let row = 0; row < 6; row++) {
      const y = 18 + row * 52;
      g.fillStyle(C.ndop800, 1).fillRect(0, y + 30, W, 14);
      for (let x = (row % 2) * 24; x < W; x += 48) {
        g.fillStyle(C.ndop300, 0.10);
        g.fillTriangle(x, y + 30, x + 12, y + 16, x + 24, y + 30);
        g.fillStyle(C.craie, 0.06);
        g.fillPoints([new Phaser.Math.Vector2(x + 24, y + 4), new Phaser.Math.Vector2(x + 32, y + 12), new Phaser.Math.Vector2(x + 24, y + 20), new Phaser.Math.Vector2(x + 16, y + 12)], true);
      }
    }
    // sol en latérite
    g.fillStyle(C.laterite700, 1).fillRect(0, TRACK_Y + 34, W, H - TRACK_Y - 34);
    g.fillStyle(C.laterite500, 1).fillRect(0, TRACK_Y + 30, W, 6);
  }

  private redraw() {
    this.tweens.killTweensOf([...this.layer.list]);
    this.layer.removeAll(true);
    this.guardian = null;
    this.pawn = null;
    const s = this.s;
    const title = this.add.text(20, 14, s.title, { fontFamily: FONT, fontSize: "20px", color: "#fbf7ef", fontStyle: "bold" });
    this.layer.add(title);
    this.drawHearts();
    if (s.scene === "boss" && s.boss) this.drawGuardian();
    this.drawTrack();
  }

  private heart(x: number, y: number, filled: boolean, size = 9) {
    const g = this.add.graphics({ x, y });
    // contour de cœur paramétrique : même silhouette pleine ou vide
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3;
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push(new Phaser.Math.Vector2((hx * size) / 16, (-hy * size) / 16 + 2));
    }
    if (filled) g.fillStyle(C.piment500, 1).fillPoints(pts, true);
    else g.fillStyle(C.ndop950, 0.6).fillPoints(pts, true).lineStyle(1.5, C.ndop300, 0.9).strokePoints(pts, true);
    return g;
  }

  private drawHearts() {
    const { lives, maxLives } = this.s;
    for (let i = 0; i < maxLives; i++) this.layer.add(this.heart(W - 28 - i * 28, 26, i < lives).setName(`heart-${i}`));
  }

  private drawGuardian() {
    const b = this.s.boss!;
    const cx = W / 2, cy = 112;
    const tint = bossTint(b.hp, b.maxHp);
    const c = this.add.container(cx, cy);
    const g = this.add.graphics();
    // corps : masque à gradins (silhouette originale, géométrique)
    g.fillStyle(C.ndop950, 0.5).fillEllipse(0, 70, 150, 18);
    g.fillStyle(tint, 1).fillPoints([p(-58, 60), p(-44, -10), p(-26, -52), p(0, -70), p(26, -52), p(44, -10), p(58, 60)], true);
    g.fillStyle(C.ndop950, 1).fillPoints([p(-34, 4), p(-14, -12), p(-6, 4)], true).fillPoints([p(34, 4), p(14, -12), p(6, 4)], true);
    g.fillStyle(C.soleil400, 1).fillCircle(-17, -2, 4).fillCircle(17, -2, 4);
    // bouche : symbole Δ
    g.lineStyle(3, C.craie, 0.95).strokeTriangle(-12, 36, 12, 36, 0, 16);
    // couronne
    for (let i = -2; i <= 2; i++) g.fillStyle(i % 2 ? C.soleil300 : C.soleil400, 1).fillTriangle(i * 12 - 6, -62, i * 12 + 6, -62, i * 12, -84 + Math.abs(i) * 6);
    // motifs latéraux
    g.fillStyle(C.craie, 0.25);
    for (let k = 0; k < 4; k++) { g.fillRect(-50 + k * 3, 14 + k * 10, 10, 3); g.fillRect(40 - k * 3, 14 + k * 10, 10, 3); }
    c.add(g);
    this.layer.add(c);
    this.guardian = c;
    if (!this.reduced && this.s.status === "IN_PROGRESS") this.tweens.add({ targets: c, y: cy - 5, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    // barre de vie
    const bw = 260, bx = cx - bw / 2, by = 16 + 34;
    const bar = this.add.graphics();
    bar.fillStyle(C.ndop950, 1).fillRoundedRect(bx - 3, by - 3, bw + 6, 16, 6);
    bar.fillStyle(tint, 1).fillRoundedRect(bx, by, Math.max(0, (bw * b.hp) / b.maxHp), 10, 4);
    this.layer.add(bar);
    this.layer.add(this.add.text(cx, by + 22, `${b.name} · ${b.hp}/${b.maxHp} PV${b.phase ? ` · ${b.phase}` : ""}`, { fontFamily: FONT, fontSize: "13px", color: "#d9ddf5" }).setOrigin(0.5, 0));
  }

  private drawTrack() {
    const s = this.s;
    const n = visibleSteps(s);
    const xs = stepPositions(n, W);
    const g = this.add.graphics();
    // chemin
    g.lineStyle(4, C.ndop700, 1);
    if (xs.length > 1) g.lineBetween(xs[0]!, TRACK_Y, xs[xs.length - 1]!, TRACK_Y);
    this.layer.add(g);
    xs.forEach((x, i) => {
      const mark = s.marks[i];
      const current = i === s.roundIndex && s.status === "IN_PROGRESS";
      const obj = this.stepShape(s.scene, x, i, mark, current);
      this.layer.add(obj);
      if (current && !this.reduced) this.tweens.add({ targets: obj, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    });
    // pion du joueur devant l'étape en cours
    const at = Math.min(s.roundIndex, n - 1);
    if (xs.length) {
      const pawn = this.add.container(xs[at]!, TRACK_Y + 18);
      const pg = this.add.graphics();
      pg.fillStyle(C.soleil400, 1).fillCircle(0, 0, 11);
      pg.fillStyle(C.laterite500, 1).fillCircle(0, 0, 7);
      pg.fillStyle(C.craie, 1).fillCircle(-2, -2, 2);
      pawn.add(pg);
      this.layer.add(pawn);
      this.pawn = pawn;
    }
  }

  private stepShape(scene: VisualState["scene"], x: number, i: number, mark: VisualState["marks"][number] | undefined, current: boolean) {
    const c = this.add.container(x, TRACK_Y);
    const g = this.add.graphics();
    const col = markColor(mark);
    const edge = current ? C.soleil400 : C.ndop300;
    switch (scene) {
      case "portes": {
        // porte en arche ; ouverte (intérieur clair) si réussie
        g.fillStyle(C.ndop800, 1).fillRoundedRect(-20, -62, 40, 62, { tl: 20, tr: 20, bl: 0, br: 0 });
        g.fillStyle(mark ? col : C.ndop700, 1).fillRoundedRect(-14, -54, 28, 54, { tl: 14, tr: 14, bl: 0, br: 0 });
        if (mark === "ok" || mark === "partial") g.fillStyle(C.soleil300, 0.55).fillRect(-14, -24, 28, 24);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeRoundedRect(-20, -62, 40, 62, { tl: 20, tr: 20, bl: 0, br: 0 });
        break;
      }
      case "loupe": {
        g.fillStyle(C.craie, 1).fillRect(-18, -56, 36, 48);
        g.lineStyle(1, C.trait, 1);
        for (let k = 0; k < 5; k++) g.lineBetween(-12, -48 + k * 8, 12, -48 + k * 8);
        if (mark) g.lineStyle(3, col, 1).strokeCircle(8, -18, 10);
        g.lineStyle(current ? 3 : 1, edge, 1).strokeRect(-18, -56, 36, 48);
        break;
      }
      case "paires": {
        for (const dx of [-13, 13]) {
          g.fillStyle(mark ? col : C.ndop700, 1).fillRoundedRect(dx - 10, -52, 20, 30, 4);
          g.lineStyle(current ? 2.5 : 1, edge, 1).strokeRoundedRect(dx - 10, -52, 20, 30, 4);
        }
        g.lineStyle(2, mark ? col : C.ndop500, 1).lineBetween(-3, -37, 3, -37);
        break;
      }
      case "forge": {
        g.fillStyle(C.ndop950, 1).fillPoints([p(-22, -10), p(22, -10), p(14, -40), p(-14, -40)], true);
        if (mark) g.fillStyle(col, 1).fillPoints([p(-16, -14), p(16, -14), p(11, -34), p(-11, -34)], true);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokePoints([p(-22, -10), p(22, -10), p(14, -40), p(-14, -40)], true);
        break;
      }
      case "boss": {
        g.fillStyle(mark ? col : C.ndop700, 1).fillCircle(0, -14, 10);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeCircle(0, -14, 10);
        break;
      }
    }
    c.add(g);
    c.add(this.add.text(0, 8, String(i + 1), { fontFamily: FONT, fontSize: "12px", color: "#b3bbea" }).setOrigin(0.5, 0));
    return c;
  }

  // ───────── animations ─────────

  private animateRound(prev: VisualState, e: Extract<VisualEvent, { kind: "round" }>) {
    if (this.reduced) return;
    const xs = stepPositions(visibleSteps(prev), W);
    const x = xs[Math.min(prev.roundIndex, xs.length - 1)] ?? W / 2;
    if (e.lifeLost) {
      this.cameras.main.shake(220, 0.006);
      const lost = this.layer.getByName(`heart-${prev.lives - 1}`) as Phaser.GameObjects.Graphics | null;
      if (lost) this.tweens.add({ targets: lost, scale: 1.6, alpha: 0, duration: 380, ease: "Back.in" });
      this.burst(x, TRACK_Y - 30, [C.piment500, C.piment700], 10);
      if (this.guardian) this.tweens.add({ targets: this.guardian, scale: 1.12, duration: 160, yoyo: true });
      return;
    }
    this.burst(x, TRACK_Y - 30, e.mark === "ok" ? [C.kola500, C.soleil400, C.craie] : [C.soleil400, C.soleil300], e.mark === "ok" ? 18 : 10);
    if (this.pawn) this.tweens.add({ targets: this.pawn, y: TRACK_Y + 4, duration: 180, yoyo: true, ease: "Quad.out" });
    if (this.guardian && e.damage > 0) {
      this.tweens.add({ targets: this.guardian, x: W / 2 + 8, duration: 50, yoyo: true, repeat: 3 });
      this.tweens.add({ targets: this.guardian, alpha: 0.4, duration: 80, yoyo: true, repeat: 1 });
      const t = this.add.text(W / 2 + 70, 90, `−${e.damage}`, { fontFamily: FONT, fontSize: "28px", color: "#ffdc66", fontStyle: "bold" }).setOrigin(0.5);
      this.fx.add(t);
      this.tweens.add({ targets: t, y: 50, alpha: 0, duration: 900, ease: "Cubic.out", onComplete: () => t.destroy() });
    }
  }

  private burst(x: number, y: number, colors: number[], count: number) {
    for (let i = 0; i < count; i++) {
      const d = this.add.graphics({ x, y });
      d.fillStyle(colors[i % colors.length]!, 1).fillPoints([p(0, -4), p(4, 0), p(0, 4), p(-4, 0)], true);
      this.fx.add(d);
      const a = (Math.PI * 2 * i) / count;
      this.tweens.add({ targets: d, x: x + Math.cos(a) * 46, y: y + Math.sin(a) * 34, alpha: 0, angle: 180, duration: 620, ease: "Cubic.out", onComplete: () => d.destroy() });
    }
  }

  private animateEnd(won: boolean) {
    const veil = this.add.graphics().fillStyle(C.ndop950, won ? 0.35 : 0.6).fillRect(0, 0, W, H);
    this.fx.add(veil);
    const msg = won ? (this.s.boss ? "Le Gardien est vaincu !" : "Victoire !") : "Partie perdue";
    const t = this.add.text(W / 2, H / 2 - 10, msg, { fontFamily: FONT, fontSize: "34px", color: won ? "#ffdc66" : "#fbf7ef", fontStyle: "bold" }).setOrigin(0.5);
    this.fx.add(t);
    if (!won) {
      this.fx.add(this.add.text(W / 2, H / 2 + 26, "Lis le bilan sous la scène : il dit quoi revoir.", { fontFamily: FONT, fontSize: "15px", color: "#d9ddf5" }).setOrigin(0.5));
      return;
    }
    if (this.reduced) return;
    t.setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 500, ease: "Back.out" });
    const colors = [C.soleil400, C.kola500, C.laterite500, C.craie, C.ndop300];
    for (let i = 0; i < 40; i++) {
      const d = this.add.graphics({ x: Phaser.Math.Between(20, W - 20), y: -10 });
      d.fillStyle(colors[i % colors.length]!, 1).fillPoints([p(0, -5), p(4, 0), p(0, 5), p(-4, 0)], true);
      this.fx.add(d);
      this.tweens.add({ targets: d, y: H + 10, angle: Phaser.Math.Between(90, 540), duration: Phaser.Math.Between(1100, 2200), delay: Phaser.Math.Between(0, 500), ease: "Sine.in", onComplete: () => d.destroy() });
    }
  }
}

function p(x: number, y: number) { return new Phaser.Math.Vector2(x, y); }
