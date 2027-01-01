import type { CartesOptions } from "./metier";
import type { SceneEvent, SceneModel } from "./trame";

export type { CarteMode, DefiScene, Geste, SceneEvent, SceneModel, SceneSeat, Son } from "./trame";
export type { CartesOptions } from "./metier";
export type CartesHandle = { set(m: SceneModel): void; /** Joue les faits de la manche, puis montre `apres`. */ play(ev: SceneEvent[], apres: SceneModel): Promise<void>; resize(w: number, h: number): void; destroy(): void };

/** Monte la scène dans `parent`. Phaser n'est chargé qu'ici, à la demande. */
export async function mountCartes(parent: HTMLElement, m: SceneModel, o: Omit<CartesOptions, "police">): Promise<CartesHandle> {
  const police = getComputedStyle(parent).fontFamily || "sans-serif", [Phaser, { Metier }] = await Promise.all([import("phaser"), import("./metier"), document.fonts?.load?.(`700 16px ${police}`, "Aé3")?.catch(() => null)]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Metier(m, { ...o, police }, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#f7f0e1", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // le doigt fait défiler la page, même posé sur la scène
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  // la consigne au-dessus change de hauteur : on relit la place de la scène avant chaque toucher
  const place = () => game.scale?.updateBounds(); parent.addEventListener("pointerdown", place, true);
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => { parent.removeEventListener("pointerdown", place, true); game.destroy(true); } };
}
