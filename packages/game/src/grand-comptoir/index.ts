import type { ComptoirOptions } from "./presse";
import type { SceneEvent, SceneModel } from "./planche";

export type { ComptoirMode, SceneEvent, SceneModel, SceneSeat, Son } from "./planche";
export type { ComptoirOptions } from "./presse";
export type ComptoirHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `apres`. */ play(ev: SceneEvent[], apres: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };

/** Monte la scène dans `parent`. Phaser n'est chargé qu'ici, à la demande. */
export async function mountComptoir(parent: HTMLElement, m: SceneModel, o: ComptoirOptions): Promise<ComptoirHandle> {
  const [Phaser, { Presse }] = await Promise.all([import("phaser"), import("./presse"), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Presse(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#22134f", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // le doigt fait défiler la page, même posé sur la scène
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
