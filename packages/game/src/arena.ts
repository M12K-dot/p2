import * as Phaser from "phaser";
import { C, TRACK_Y, bossLook, bossTint, endText, markColor, stepPositions, stepY, visibleSteps, type VisualEvent, type VisualState } from "./model";

/**
 * Scène unique, neuf décors. Tout est dessiné en formes vectorielles (aucune
 * image à télécharger : la scène reste légère pour les connexions lentes).
 * Motif de fond inspiré du tissu ndop : losanges et triangles clairs sur indigo.
 */

export const W = 720;
export const H = 320;
/** Un peu à droite du centre : le titre et la barre de vie restent dégagés. */
const BOSS_X = W / 2 + 44;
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
    if (this.s.scene === "pirogue") {
      // le fleuve : trois rangs de vagues
      g.fillStyle(C.ndop500, 1).fillRect(0, TRACK_Y + 6, W, H - TRACK_Y);
      for (let row = 0; row < 3; row++) {
        g.lineStyle(3, row ? C.ndop300 : C.ndop100, row ? 0.35 : 0.7);
        for (let x = -20 + row * 14; x < W; x += 40) g.beginPath().arc(x, TRACK_Y + 8 + row * 24, 20, 0.15 * Math.PI, 0.85 * Math.PI).strokePath();
      }
      return;
    }
    if (this.s.scene === "mont") {
      // la montagne : un versant et deux crêtes derrière
      g.fillStyle(C.ndop700, 1).fillPoints([p(330, TRACK_Y + 34), p(520, 96), p(596, 150), p(640, 118), p(W, 186), p(W, TRACK_Y + 34)], true);
      g.fillStyle(C.craie, 0.85).fillPoints([p(520, 96), p(500, 112), p(514, 118), p(524, 108), p(538, 116), p(545, 114)], true);
      g.fillStyle(C.laterite700, 1).fillPoints([p(0, TRACK_Y + 24), p(56, TRACK_Y + 20), p(W - 56, TRACK_Y - 64), p(W, TRACK_Y - 72), p(W, H), p(0, H)], true);
      g.lineStyle(6, C.laterite500, 1).lineBetween(0, TRACK_Y + 26, 56, TRACK_Y + 20).lineBetween(56, TRACK_Y + 20, W - 56, TRACK_Y - 64).lineBetween(W - 56, TRACK_Y - 64, W, TRACK_Y - 72);
      return;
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
    const cx = BOSS_X, cy = 122;
    const tint = bossTint(b.hp, b.maxHp);
    const c = this.add.container(cx, cy);
    const g = this.add.graphics();
    // corps : masque à gradins (silhouette originale, géométrique)
    g.fillStyle(C.ndop950, 0.5).fillEllipse(0, 70, 150, 18);
    g.fillStyle(tint, 1).fillPoints([p(-58, 60), p(-44, -10), p(-26, -52), p(0, -70), p(26, -52), p(44, -10), p(58, 60)], true);
    g.fillStyle(C.ndop950, 1).fillPoints([p(-34, 4), p(-14, -12), p(-6, 4)], true).fillPoints([p(34, 4), p(14, -12), p(6, 4)], true);
    g.fillStyle(C.soleil400, 1).fillCircle(-17, -2, 4).fillCircle(17, -2, 4);
    const look = bossLook(b.name);
    // bouche
    if (look.mouth === 0) g.lineStyle(3, C.craie, 0.95).strokeTriangle(-12, 36, 12, 36, 0, 16);
    else if (look.mouth === 1) { g.fillStyle(C.craie, 1).fillRoundedRect(-20, 20, 40, 14, 4); g.lineStyle(2, C.ndop950, 1); for (let k = -1; k <= 1; k++) g.lineBetween(k * 10, 20, k * 10, 34); }
    else if (look.mouth === 2) { g.fillStyle(C.ndop950, 1).fillEllipse(0, 28, 30, 20); g.fillStyle(C.craie, 1).fillTriangle(-11, 22, -4, 22, -7.5, 33).fillTriangle(4, 22, 11, 22, 7.5, 33); }
    else { g.lineStyle(4, C.craie, 0.95).lineBetween(-16, 26, -8, 32).lineBetween(-8, 32, 0, 26).lineBetween(0, 26, 8, 32).lineBetween(8, 32, 16, 26); }
    // coiffe : couronne de perles, cornes ou plumes
    if (look.crown === 0) for (let i = -2; i <= 2; i++) g.fillStyle(i % 2 ? C.soleil300 : C.soleil400, 1).fillTriangle(i * 12 - 6, -62, i * 12 + 6, -62, i * 12, -84 + Math.abs(i) * 6);
    else if (look.crown === 1) for (const d of [-1, 1]) g.fillStyle(C.craie, 1).fillPoints([p(d * 20, -56), p(d * 34, -44), p(d * 56, -66), p(d * 54, -90), p(d * 42, -72)], true);
    else for (let i = -3; i <= 3; i++) { g.fillStyle(i % 2 ? C.laterite300 : C.soleil400, 1).fillPoints([p(i * 6 - 3, -60), p(i * 6 + 3, -60), p(i * 11 + 5, -84), p(i * 11, -92 + Math.abs(i) * 4), p(i * 11 - 5, -84)], true); }
    // oreilles : anneaux, éventails ou aucune
    if (look.ears === 1) for (const d of [-1, 1]) g.lineStyle(4, C.soleil400, 1).strokeCircle(d * 55, 14, 9);
    if (look.ears === 2) for (const d of [-1, 1]) g.fillStyle(tint, 1).fillPoints([p(d * 42, -20), p(d * 78, -30), p(d * 80, 6), p(d * 50, 22)], true).lineStyle(2, C.craie, 0.35).lineBetween(d * 52, -8, d * 72, -20).lineBetween(d * 54, 6, d * 74, -4);
    // motifs latéraux
    g.fillStyle(C.craie, 0.25);
    for (let k = 0; k < 4; k++) {
      if (look.scars === 2) { g.fillTriangle(-50 + k * 3, 24 + k * 9, -42 + k * 3, 16 + k * 9, -36 + k * 3, 24 + k * 9).fillTriangle(50 - k * 3, 24 + k * 9, 42 - k * 3, 16 + k * 9, 36 - k * 3, 24 + k * 9); continue; }
      g.fillRect(-50 + k * 3, 14 + k * 10, look.scars ? 14 : 10, 3); g.fillRect((look.scars ? 36 : 40) - k * 3, 14 + k * 10, look.scars ? 14 : 10, 3);
    }
    c.add(g);
    this.layer.add(c);
    this.guardian = c;
    if (this.s.status === "WON") c.setAlpha(0.2).setAngle(-14); // vaincu : le masque bascule et s'efface
    if (!this.reduced && this.s.status === "IN_PROGRESS") this.tweens.add({ targets: c, y: cy - 5, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    // barre de vie
    // sous le titre, à gauche : elle ne cache jamais le masque
    const bw = 210, bx = 23, by = 50;
    const bar = this.add.graphics();
    bar.fillStyle(C.ndop950, 1).fillRoundedRect(bx - 3, by - 3, bw + 6, 16, 6);
    bar.fillStyle(tint, 1).fillRoundedRect(bx, by, Math.max(0, (bw * b.hp) / b.maxHp), 10, 4);
    this.layer.add(bar);
    this.layer.add(this.add.text(bx, by + 18, `${b.hp}/${b.maxHp} ${this.s.lang === "en" ? "HP" : "PV"}${b.phase ? ` · ${b.phase}` : ""}`, { fontFamily: FONT, fontSize: "14px", color: "#d9ddf5" }));
  }

  private drawTrack() {
    const s = this.s;
    const n = visibleSteps(s);
    const xs = stepPositions(n, W);
    const g = this.add.graphics();
    // chemin
    const y = (i: number) => stepY(s.scene, i, n);
    g.lineStyle(4, C.ndop700, 1);
    if (xs.length > 1 && s.scene !== "pirogue" && s.scene !== "mont") g.lineBetween(xs[0]!, TRACK_Y, xs[xs.length - 1]!, TRACK_Y);
    this.layer.add(g);
    xs.forEach((x, i) => {
      const mark = s.marks[i];
      const current = i === s.roundIndex && s.status === "IN_PROGRESS";
      const obj = this.stepShape(s.scene, x, y(i), i, mark, current);
      this.layer.add(obj);
      if (current && !this.reduced) this.tweens.add({ targets: obj, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    });
    // pion du joueur devant l'étape en cours
    const at = Math.min(s.roundIndex, n - 1);
    if (xs.length) {
      const pawn = this.add.container(xs[at]!, y(at) + 18);
      const pg = this.add.graphics();
      if (s.scene === "pirogue") {
        // l'élève est dans la pirogue, au pied du ponton
        pg.fillStyle(C.laterite700, 1).fillPoints([p(-34, 0), p(-26, 14), p(26, 14), p(34, 0), p(20, 5), p(-20, 5)], true);
        pg.fillStyle(C.soleil400, 1).fillRect(-18, 8, 36, 2.5);
      }
      pg.fillStyle(C.soleil400, 1).fillCircle(0, 0, 11);
      pg.fillStyle(C.laterite500, 1).fillCircle(0, 0, 7);
      pg.fillStyle(C.craie, 1).fillCircle(-2, -2, 2);
      pawn.add(pg);
      this.layer.add(pawn);
      this.pawn = pawn;
    }
  }

  private stepShape(scene: VisualState["scene"], x: number, y: number, i: number, mark: VisualState["marks"][number] | undefined, current: boolean) {
    const c = this.add.container(x, y);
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
      case "marche": {
        // étal : auvent rayé, comptoir garni quand la manche est jouée
        g.fillStyle(C.laterite300, 1).fillRect(-24, -50, 3, 48).fillRect(21, -50, 3, 48);
        for (let k = 0; k < 5; k++) g.fillStyle(k % 2 ? C.craie : current ? C.soleil400 : C.laterite500, 1).fillPoints([p(-28 + k * 11.2, -44), p(-22 + k * 8.8, -62), p(-13.2 + k * 8.8, -62), p(-16.8 + k * 11.2, -44)], true).fillCircle(-22.4 + k * 11.2, -44, 5.6);
        g.fillStyle(C.ndop800, 1).fillRect(-27, -20, 54, 18);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeRect(-27, -20, 54, 18);
        if (mark) for (const d of [-14, 0, 14]) g.fillStyle(col, 1).fillCircle(d, -25, 6);
        break;
      }
      case "pirogue": {
        // balise plantée dans le fleuve, fanion à la couleur du résultat
        g.fillStyle(C.laterite300, 1).fillRect(-2.5, -58, 5, 62);
        g.fillStyle(mark ? col : C.ndop700, 1).fillPoints([p(2, -58), p(30, -48), p(2, -38)], true);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokePoints([p(2, -58), p(30, -48), p(2, -38)], true);
        break;
      }
      case "mont": {
        // camp : tente et drapeau
        g.fillStyle(mark ? col : C.ndop700, 1).fillTriangle(-22, 8, 22, 8, 0, -26);
        g.fillStyle(C.ndop950, 1).fillTriangle(-7, 8, 7, 8, 0, -10);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeTriangle(-22, 8, 22, 8, 0, -26);
        if (mark && mark !== "ko") { g.lineStyle(2, C.craie, 1).lineBetween(0, -26, 0, -46); g.fillStyle(C.soleil400, 1).fillTriangle(0, -46, 14, -41, 0, -36); }
        break;
      }
      case "tambours": {
        // tambour à cordes croisées
        g.fillStyle(mark ? col : C.laterite700, 1).fillPoints([p(-20, -48), p(20, -48), p(13, -2), p(-13, -2)], true);
        g.lineStyle(2, C.craie, 0.7);
        for (let k = 0; k < 3; k++) g.lineBetween(-18 + k * 12, -44, -10 + k * 9, -4).lineBetween(-6 + k * 12, -44, -14 + k * 9, -4);
        g.fillStyle(C.craie2, 1).fillEllipse(0, -48, 42, 13);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeEllipse(0, -48, 42, 13);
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
    const at = Math.min(prev.roundIndex, xs.length - 1), x = xs[at] ?? W / 2, y = stepY(prev.scene, at, xs.length);
    if (e.lifeLost) {
      this.cameras.main.shake(220, 0.006);
      const lost = this.layer.getByName(`heart-${prev.lives - 1}`) as Phaser.GameObjects.Graphics | null;
      if (lost) this.tweens.add({ targets: lost, scale: 1.6, alpha: 0, duration: 380, ease: "Back.in" });
      this.burst(x, y - 30, [C.piment500, C.piment700], 10);
      if (this.guardian) this.tweens.add({ targets: this.guardian, scale: 1.12, duration: 160, yoyo: true });
      return;
    }
    this.burst(x, y - 30, e.mark === "ok" ? [C.kola500, C.soleil400, C.craie] : [C.soleil400, C.soleil300], e.mark === "ok" ? 18 : 10);
    if (this.pawn) this.tweens.add({ targets: this.pawn, y: y + 4, duration: 180, yoyo: true, ease: "Quad.out" });
    if (this.guardian && e.damage > 0) {
      this.tweens.add({ targets: this.guardian, x: BOSS_X + 8, duration: 50, yoyo: true, repeat: 3 });
      this.tweens.add({ targets: this.guardian, alpha: 0.4, duration: 80, yoyo: true, repeat: 1 });
      const t = this.add.text(BOSS_X + 100, 100, `−${e.damage}`, { fontFamily: FONT, fontSize: "28px", color: "#ffdc66", fontStyle: "bold" }).setOrigin(0.5);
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
    const words = endText(this.s, won);
    const t = this.add.text(W / 2, H / 2 - 10, words.title, { fontFamily: FONT, fontSize: "34px", color: won ? "#ffdc66" : "#fbf7ef", fontStyle: "bold" }).setOrigin(0.5);
    this.fx.add(t);
    if (words.note) this.fx.add(this.add.text(W / 2, H / 2 + 26, words.note, { fontFamily: FONT, fontSize: "15px", color: "#d9ddf5" }).setOrigin(0.5));
    if (!won || this.reduced) return;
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
