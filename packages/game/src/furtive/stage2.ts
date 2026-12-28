import { headSvg } from "./decor2";
import { PAPER as P } from "./paper";
import { FurtiveScene, type Art } from "./stage";
import type { SceneEvent, SceneSeat } from "./types";
type Img = Phaser.GameObjects.Image;
export type Spot = { x: number; y: number };

/**
 * Base des neuf derniers modes. Ce qu'ils ont en commun : on montre d'abord sa propre erreur,
 * seule et sans aucun projectile, puis celles des autres d'un bloc, puis les gestes réussis, signés.
 */
export abstract class SecondScene extends FurtiveScene {
  protected get big() { return this.W > 640; }
  protected say(k: string) { return this.m.words.more?.[k] ?? ""; }
  protected name(i: number) { return i === this.m.me ? this.m.words.you : this.m.seats[i]?.short ?? ""; }
  protected sub(code: string) { return this.m.subjects[code] ?? code; }
  protected heads(team = false): Art { return Object.fromEntries(this.m.seats.map((s) => [this.headKey(s, team), headSvg(s.look, team ? (s.team ? P.jade : P.rouge) : undefined)])); }
  private headKey(s: SceneSeat, team: boolean) { return `tete-${team ? s.team : "n"}-${Object.values(s.look).join(".")}`; }
  /** Tête d'un agent, large de `w`, centrée. */
  protected head(i: number, x: number, y: number, w: number, team = false): Img { return this.img(this.headKey(this.m.seats[i]!, team), x, y, w / 84); }
  /** Les images des dernières têtes posées par `pack`, pour les faire bouger sans les doubler. */
  protected lastFaces = new Map<number, Img>();
  /** Têtes serrées : au-delà de `max`, un compte. */
  protected pack(list: number[], x: number, y: number, w: number, max: number, o: { team?: boolean; depth?: number; ox?: number } = {}): Map<number, Spot> {
    const mine = list.filter((i) => i === this.m.me), all = [...mine, ...list.filter((i) => i !== this.m.me)], show = all.length > max ? all.slice(0, max - 1) : all, gap = w * 0.66, n = show.length + (all.length > max ? 1 : 0), x0 = x - (o.ox ?? 0.5) * (n - 1) * gap, out = new Map<number, Spot>();
    show.forEach((i, k) => { const f = this.head(i, x0 + k * gap, y, i === this.m.me ? w * 1.14 : w, o.team).setDepth((o.depth ?? 400) + (i === this.m.me ? 30 : n - k)); this.lastFaces.set(i, f); out.set(i, { x: x0 + k * gap, y }); });
    if (all.length > max) this.tag(x0 + show.length * gap + w * 0.1, y, `+${all.length - show.length}`, { size: Math.max(9, w * 0.32), bg: P.encre, fg: P.blanc }).setDepth((o.depth ?? 400) + 1);
    for (const i of all) if (!out.has(i)) out.set(i, { x: x0 + show.length * gap, y });
    return out;
  }
  protected override poses(): { pose: "face" | "dos"; team: boolean }[] { return []; }
  protected async misses(ev: SceneEvent[], at: (s: number) => Spot | undefined) {
    const bad = ev.filter((e) => e.k === "rate"), show = (s: number, big: boolean) => { const c = at(s); if (c) this.pop(c.x, c.y - 12, "x", P.rouge, big ? 24 : 14); };
    if (bad.some((e) => e.s === this.m.me)) { this.o.sound("rate"); show(this.m.me!, true); await this.wait(520); }
    const rest = bad.filter((e) => e.s !== this.m.me); if (rest.length) { rest.forEach((e) => show(e.s!, false)); await this.wait(240); }
  }
  /** Les gestes d'une même sorte, l'un après l'autre mais sans traîner : jamais plus de deux secondes et demie. */
  protected async each(list: SceneEvent[], f: (e: SceneEvent, i: number) => Promise<unknown>, gap = 150) { await Promise.all(list.map(async (e, i) => { await this.wait(Math.min(gap, 1600 / Math.max(1, list.length)) * i); await f(e, i); })); }
  protected sign(e: SceneEvent, x: number, y: number, t = "", c: string = P.jaune, size = this.big ? 17 : 12) { this.pop(x, y, `${this.name(e.s!)}${t ? ` ${t}` : ""}`, c, size); }
  protected quad(x: number, y: number, w: number, h: number, c: string, j = 3, a = 1) { return this.poly([x + j * 0.6, y, x + w, y + j * 0.4, x + w - j, y + h, x, y + h - j * 0.7], c, a); }
  /** Rien ne sort de l'écran : ni en haut, ni sur les côtés. */
  protected override pop(x: number, y: number, t: string, c?: string, size = 20) { const half = Math.min(this.W / 2 - 4, (t.length * size * 0.62 + size) / 2 + 3); super.pop(Math.max(half, Math.min(this.W - half, x)), Math.max(26 + size * 0.85, y), t, c, size); }
  /** Bande de texte en tête du décor. */
  protected ribbon(t: string, o: { y?: number; bg?: string; fg?: string } = {}) { return this.tag(this.W / 2, o.y ?? (this.big ? 24 : 15), t, { size: this.big ? 18 : 12, max: this.W * 0.86, bg: o.bg ?? P.jaune, fg: o.fg ?? P.encre }).setDepth(760); }
}
