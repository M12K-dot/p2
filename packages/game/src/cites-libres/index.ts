import type { CitesHandle, CitesModel, CitesOptions } from "./types";
export * from "./types";

/** Monte la scène d'une partie dans `parent`. Phaser et les dessins ne se chargent qu'ici, à la demande. */
export async function mountCites(parent: HTMLElement, first: CitesModel, o: CitesOptions): Promise<CitesHandle> {
  const [Phaser, { CitesScene }] = await Promise.all([import("phaser"), import("./scene"), document.fonts?.ready]); const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new CitesScene(first, o, w, h, k);
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#2b2150", banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene] });
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (m) => scene.set(m), play: (e, m) => scene.play(e, m), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
