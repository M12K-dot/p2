import * as Phaser from "phaser";
import { C, bossLook, bossTint, endText, markColor, stepPositions, stepY, visibleSteps, type Stage, type VisualEvent, type VisualState } from "./model";

/**
 * Scène unique, douze décors. Tout est dessiné en formes vectorielles (aucune
 * image à télécharger : la scène reste légère pour les connexions lentes).
 * Motif de fond inspiré du tissu ndop : losanges et triangles clairs sur indigo.
 */

const FONT = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';

export class ArenaScene extends Phaser.Scene {
  private s: VisualState;
  private st: Stage;
  private reduced: boolean;
  private layer!: Phaser.GameObjects.Container;
  private fx!: Phaser.GameObjects.Container;
  private guardian: Phaser.GameObjects.Container | null = null;
  private pawn: Phaser.GameObjects.Container | null = null;
  private pending: { s: VisualState; e?: VisualEvent }[] = [];
  private ready = false;

  constructor(initial: VisualState, reducedMotion: boolean, stage: Stage) {
    super({ key: "arena" });
    this.s = initial;
    this.st = stage;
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

  /** Le masque se tient à droite du centre : le pion et les étapes restent dégagés. */
  private get bossAt() { return { x: this.st.w / 2, y: this.st.ground * 0.52, k: this.st.ground / 206 }; }

  /** Les étapes remplissent la scène ; pour un boss, de simples perles sous le masque. */
  private get stepK() { return this.s.scene === "boss" ? 1.1 : this.st.w < 560 ? 1.32 : 1.6; }

  private drawBackground() {
    const { w: W, h: H, ground: G } = this.st, k = W / 720;
    const g = this.add.graphics();
    g.fillStyle(C.ndop900, 1).fillRect(0, 0, W, H);
    // bandes de tissu, plus discrètes près du sol
    for (let row = 0; row * 52 + 18 < G; row++) {
      const y = 6 + row * 52;
      g.fillStyle(C.ndop800, 1).fillRect(0, y + 30, W, 14);
      for (let x = (row % 2) * 24; x < W; x += 48) {
        g.fillStyle(C.ndop300, 0.10);
        g.fillTriangle(x, y + 30, x + 12, y + 16, x + 24, y + 30);
        g.fillStyle(C.craie, 0.06);
        g.fillPoints([p(x + 24, y + 4), p(x + 32, y + 12), p(x + 24, y + 20), p(x + 16, y + 12)], true);
      }
    }
    // un astre derrière la scène : il donne de la profondeur et change de couleur selon le décor
    const glow = { forge: C.laterite500, marche: C.soleil400, danse: C.kola500, griot: C.laterite300, atelier: C.soleil300, quete: C.kola500, boss: C.piment700 }[this.s.scene as "forge"] ?? C.ndop500;
    if (this.s.scene === "atelier") {
      // papier quadrillé du géomètre, une parabole tracée à la craie
      g.lineStyle(1, C.ndop300, 0.16);
      for (let x = 0; x <= W; x += 24 * k) g.lineBetween(x, 0, x, G + 30);
      for (let y = G + 30; y >= 0; y -= 24 * k) g.lineBetween(0, y, W, y);
      g.lineStyle(3, C.soleil300, 0.22).beginPath();
      for (let t = 0; t <= 40; t++) { const x = (t / 40) * W, u = (x - W / 2) / (W / 2); g.lineTo(x, G * 0.18 + G * 0.7 * u * u); }
      g.strokePath();
    }
    g.fillStyle(glow, 0.16).fillCircle(W / 2, G - 16, G * 0.62).fillStyle(glow, 0.18).fillCircle(W / 2, G - 16, G * 0.42);
    if (this.s.scene === "pirogue") {
      // le fleuve : trois rangs de vagues
      g.fillStyle(C.ndop500, 1).fillRect(0, G + 6, W, H - G);
      for (let row = 0; row < 3; row++) {
        g.lineStyle(3, row ? C.ndop300 : C.ndop100, row ? 0.35 : 0.7);
        for (let x = -20 + row * 14; x < W; x += 40) g.beginPath().arc(x, G + 8 + row * 22, 20, 0.15 * Math.PI, 0.85 * Math.PI).strokePath();
      }
      return;
    }
    if (this.s.scene === "mont") {
      // la montagne : un versant et deux crêtes derrière
      const top = G * 0.38;
      g.fillStyle(C.ndop700, 1).fillPoints([p(330 * k, G + 30), p(520 * k, G * 0.3), p(596 * k, G * 0.52), p(640 * k, G * 0.42), p(W, G * 0.6), p(W, G + 30)], true);
      g.fillStyle(C.laterite700, 1).fillPoints([p(0, G + 24), p(56 * k, G + 20), p(W - 56 * k, G + 20 - top), p(W, G + 14 - top), p(W, H), p(0, H)], true);
      g.lineStyle(6, C.laterite500, 1).lineBetween(0, G + 26, 56 * k, G + 20).lineBetween(56 * k, G + 20, W - 56 * k, G + 20 - top).lineBetween(W - 56 * k, G + 20 - top, W, G + 14 - top);
      return;
    }
    if (this.s.scene === "quete") {
      // la piste : un ruban de terre qui ondule entre deux collines, et les pas déjà marqués
      g.fillStyle(C.ndop700, 1).fillEllipse(W * 0.2, G + 30, W * 0.62, G * 0.7).fillEllipse(W * 0.84, G + 30, W * 0.7, G * 0.92);
      g.fillStyle(0x17603a, 1).fillRect(0, G + 4, W, H - G);
      g.lineStyle(20, C.laterite700, 1).beginPath();
      for (let t = 0; t <= 48; t++) g.lineTo((t / 48) * W, G + 19 + 5 * Math.sin((t / 48) * Math.PI * 4));
      g.strokePath();
      g.fillStyle(C.laterite300, 0.55);
      for (let t = 1; t < 30; t++) g.fillEllipse((t / 30) * W, G + 19 + 5 * Math.sin((t / 30) * Math.PI * 4) + (t % 2 ? -4 : 4), 7, 4);
      return;
    }
    // sol en latérite
    g.fillStyle(C.laterite700, 1).fillRect(0, G + 30, W, H - G - 30);
    g.fillStyle(C.laterite500, 1).fillRect(0, G + 26, W, 6);
  }

  /** Le titre, les cœurs et la vie du boss sont affichés par la page, en vrai texte : ici, seulement le dessin. */
  private redraw() {
    this.tweens.killTweensOf([...this.layer.list]);
    this.layer.removeAll(true);
    this.guardian = null;
    this.pawn = null;
    if (this.s.scene === "boss" && this.s.boss) this.drawGuardian();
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

  private drawGuardian() {
    const b = this.s.boss!;
    const { x: cx, y: cy, k } = this.bossAt;
    const tint = bossTint(b.hp, b.maxHp);
    const c = this.add.container(cx, cy).setScale(k);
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
  }

  private drawTrack() {
    const s = this.s;
    const n = visibleSteps(s);
    const { w: W, ground: G } = this.st;
    const xs = stepPositions(n, W, W < 560 ? 40 : 56);
    const g = this.add.graphics();
    // chemin
    const y = (i: number) => stepY(s.scene, i, n, G);
    g.lineStyle(4, C.ndop700, 1);
    if (xs.length > 1 && s.scene !== "pirogue" && s.scene !== "mont") g.lineBetween(xs[0]!, G, xs[xs.length - 1]!, G);
    this.layer.add(g);
    xs.forEach((x, i) => {
      const mark = s.marks[i];
      const current = i === s.roundIndex && s.status === "IN_PROGRESS";
      const obj = this.stepShape(s.scene, x, y(i), i, mark, current);
      this.layer.add(obj);
      if (current && !this.reduced) this.tweens.add({ targets: obj, scale: this.stepK * 1.08, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    });
    // pion du joueur devant l'étape en cours
    const at = Math.min(s.roundIndex, n - 1);
    if (xs.length) {
      const pawn = this.add.container(xs[at]!, y(at) + 14);
      const pg = this.add.graphics();
      if (s.scene === "pirogue") {
        // l'élève est dans la pirogue, au pied du ponton
        pg.fillStyle(C.laterite700, 1).fillPoints([p(-34, 0), p(-26, 14), p(26, 14), p(34, 0), p(20, 5), p(-20, 5)], true);
        pg.fillStyle(C.soleil400, 1).fillRect(-18, 8, 36, 2.5);
      }
      pg.fillStyle(C.encre, 0.35).fillEllipse(0, 13, 22, 6);
      pg.fillStyle(C.soleil400, 1).fillCircle(0, 0, 11);
      pg.fillStyle(C.laterite500, 1).fillCircle(0, 0, 7);
      pg.fillStyle(C.craie, 1).fillCircle(-2, -2, 2);
      pawn.add(pg);
      this.layer.add(pawn);
      this.pawn = pawn;
    }
  }

  private stepShape(scene: VisualState["scene"], x: number, y: number, i: number, mark: VisualState["marks"][number] | undefined, current: boolean) {
    const c = this.add.container(x, y).setScale(this.stepK);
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
      case "cartes": {
        // carte à dos tissé ; retournée quand la manche est jouée
        g.fillStyle(mark ? C.craie : C.ndop700, 1).fillRoundedRect(-19, -58, 38, 54, 6);
        g.lineStyle(current ? 3.5 : 2, mark ? col : edge, 1).strokeRoundedRect(-19, -58, 38, 54, 6);
        if (!mark) { g.lineStyle(2.5, C.soleil400, 0.9).strokePoints([p(0, -48), p(11, -31), p(0, -14), p(-11, -31)], true); g.fillStyle(C.laterite500, 1).fillCircle(0, -31, 3); }
        else if (mark === "ko") g.lineStyle(5, col, 1).lineBetween(-8, -39, 8, -23).lineBetween(8, -39, -8, -23);
        else g.lineStyle(5, col, 1).lineBetween(-9, -31, -3, -24).lineBetween(-3, -24, 10, -40);
        break;
      }
      case "danse": {
        // danseur : bras le long du corps, puis levés quand la manche est gagnée
        const up = mark === "ok" || mark === "partial", skin = 0x6b3a1e;
        g.lineStyle(5, skin, 1).lineBetween(0, -46, 0, -26).lineBetween(-5, -14, -8, 2).lineBetween(5, -14, 8, 2);
        if (up) g.lineBetween(0, -42, -17, -58).lineBetween(0, -42, 17, -58); else g.lineBetween(0, -42, -13, -28).lineBetween(0, -42, 13, -28);
        g.fillStyle(skin, 1).fillCircle(0, -56, 8);
        g.fillStyle(mark ? col : current ? C.soleil400 : C.ndop500, 1).fillPoints([p(-6, -30), p(6, -30), p(17, -9), p(-17, -9)], true);
        g.lineStyle(3, C.craie, mark || current ? 0.9 : 0.35).lineBetween(-7, -61, 7, -61);
        break;
      }
      case "griot": {
        // kora : calebasse, manche et cordes
        g.lineStyle(5, C.laterite300, 1).lineBetween(4, -22, 11, -64);
        g.fillStyle(mark ? col : C.laterite700, 1).fillCircle(0, -18, 18);
        g.lineStyle(current ? 3.5 : 2, edge, 1).strokeCircle(0, -18, 18);
        g.fillStyle(C.craie2, 1).fillEllipse(0, -24, 28, 11);
        g.lineStyle(1.5, C.craie, 0.85).lineBetween(-7, -15, 9, -58).lineBetween(-1, -14, 10, -50).lineBetween(5, -14, 10, -42);
        if (current || mark === "ok") g.lineStyle(2.5, C.soleil400, 0.9).beginPath().arc(4, -34, 28, -0.45, 0.35).strokePath();
        break;
      }
      case "atelier": {
        // équerre posée ; la poignée se remplit à la couleur du résultat
        g.fillStyle(C.craie2, 1).fillTriangle(-22, -2, 22, -2, -22, -50);
        g.fillStyle(C.ndop800, 1).fillTriangle(-15, -9, 4, -9, -15, -32);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeTriangle(-22, -2, 22, -2, -22, -50);
        g.lineStyle(1.5, C.ndop500, 0.9);
        for (let t = 0; t < 4; t++) g.lineBetween(-22 + 9 * (t + 1), -2, -22 + 9 * (t + 1), -6);
        g.fillStyle(mark ? col : current ? C.soleil400 : C.ndop500, 1).fillCircle(14, -40, 7);
        g.lineStyle(2, C.craie, 0.9).strokeCircle(14, -40, 7);
        break;
      }
      case "quete": {
        // un piquet et son fanion : il se lève et prend la couleur du résultat
        const up = Boolean(mark) || current;
        g.fillStyle(C.ndop950, 0.35).fillEllipse(0, 0, 34, 9);
        g.lineStyle(5, C.craie2, 1).lineBetween(0, 0, 0, -58);
        g.fillStyle(C.soleil400, 1).fillCircle(0, -60, 4);
        const top = up ? -56 : -32;
        g.fillStyle(mark ? col : current ? C.soleil400 : C.ndop500, 1).fillPoints([p(2, top), p(28, top + 5), p(20, top + 12), p(28, top + 20), p(2, top + 22)], true);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokePoints([p(2, top), p(28, top + 5), p(20, top + 12), p(28, top + 20), p(2, top + 22)], true);
        break;
      }
      case "boss": {
        g.fillStyle(mark ? col : C.ndop700, 1).fillCircle(0, -14, 10);
        g.lineStyle(current ? 3 : 1.5, edge, 1).strokeCircle(0, -14, 10);
        break;
      }
    }
    c.add(g);
    c.add(this.add.text(0, 5, String(i + 1), { fontFamily: FONT, fontSize: "10px", resolution: 3, fontStyle: "bold", color: "#d9ddf5" }).setOrigin(0.5, 0));
    return c;
  }

  // ───────── animations ─────────

  private animateRound(prev: VisualState, e: Extract<VisualEvent, { kind: "round" }>) {
    if (this.reduced) return;
    const xs = stepPositions(visibleSteps(prev), this.st.w, this.st.w < 560 ? 40 : 56);
    const at = Math.min(prev.roundIndex, xs.length - 1), x = xs[at] ?? this.st.w / 2, y = stepY(prev.scene, at, xs.length, this.st.ground);
    if (e.lifeLost) {
      this.cameras.main.shake(220, 0.006);
      const lost = this.heart(x, y - 46, true, 13);
      this.fx.add(lost);
      this.tweens.add({ targets: lost, y: y - 88, alpha: 0, scale: 1.5, duration: 760, ease: "Cubic.out", onComplete: () => lost.destroy() });
      this.burst(x, y - 30, [C.piment500, C.piment700], 10);
      if (this.guardian) this.tweens.add({ targets: this.guardian, scale: this.bossAt.k * 1.12, duration: 160, yoyo: true });
      return;
    }
    this.burst(x, y - 30, e.mark === "ok" ? [C.kola500, C.soleil400, C.craie] : [C.soleil400, C.soleil300], e.mark === "ok" ? 18 : 10);
    if (this.pawn) this.tweens.add({ targets: this.pawn, y: y + 4, duration: 180, yoyo: true, ease: "Quad.out" });
    if (this.guardian && e.damage > 0) {
      this.tweens.add({ targets: this.guardian, x: this.bossAt.x + 8, duration: 50, yoyo: true, repeat: 3 });
      this.tweens.add({ targets: this.guardian, alpha: 0.4, duration: 80, yoyo: true, repeat: 1 });
      const t = this.add.text(this.bossAt.x + 100 * this.bossAt.k, this.bossAt.y - 14, `−${e.damage}`, { fontFamily: FONT, fontSize: "28px", color: "#ffdc66", fontStyle: "bold" }).setOrigin(0.5);
      this.fx.add(t);
      this.tweens.add({ targets: t, y: this.bossAt.y - 60, alpha: 0, duration: 900, ease: "Cubic.out", onComplete: () => t.destroy() });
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
    const { w: W, h: H } = this.st, small = W < 560;
    const veil = this.add.graphics().fillStyle(C.ndop950, won ? 0.35 : 0.6).fillRect(0, 0, W, H);
    this.fx.add(veil);
    const words = endText(this.s, won);
    const t = this.add.text(W / 2, H / 2 - 10, words.title, { fontFamily: FONT, fontSize: small ? "30px" : "36px", color: won ? "#ffdc66" : "#fbf7ef", fontStyle: "bold" }).setOrigin(0.5);
    this.fx.add(t);
    if (words.note) this.fx.add(this.add.text(W / 2, H / 2 + 26, words.note, { fontFamily: FONT, fontSize: "15px", color: "#d9ddf5", align: "center", wordWrap: { width: W - 40 } }).setOrigin(0.5));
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
