import type { SixOptions } from "./atelier";
import type { SceneEvent, SceneModel } from "./planche";

export type { SceneEvent, SceneModel, SceneSeat, SixMode, Son } from "./planche";
export type { SixOptions } from "./atelier";
export type SixHandle = { set(m: SceneModel): void; /** Joue les faits de l'échange, puis montre `apres`. */ play(ev: SceneEvent[], apres: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };

/** Monte la scène dans `parent`. Phaser n'est chargé qu'ici, à la demande. */
export async function mountSix(parent: HTMLElement, m: SceneModel, o: SixOptions): Promise<SixHandle> {
  const [Phaser, { Atelier }] = await Promise.all([import("phaser"), import("./atelier"), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Atelier(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#f6f8fb", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // le doigt fait défiler la page, même posé sur la scène
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
