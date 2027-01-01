import type { SceneEvent, SceneModel } from "./plan";
import type { SelectionOptions } from "./stage";

export type { SceneEvent, SceneModel, SelectionMode, SoundName } from "./plan";
export type { SelectionOptions } from "./stage";
export type SelectionHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `next`. */ play(events: SceneEvent[], next: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };

/** Monte le stade dans `parent`. Phaser n'est chargé qu'ici, à la demande. */
export async function mountSelection(parent: HTMLElement, m: SceneModel, o: SelectionOptions): Promise<SelectionHandle> {
  const [Phaser, { SelectionScene }] = await Promise.all([import("phaser"), import("./stage"), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new SelectionScene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#10142e", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la scène se fait défiler au doigt comme le reste de la page
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
