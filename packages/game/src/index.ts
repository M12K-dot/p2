import type { VisualEvent, VisualState } from "./model";

export * from "./model";

export type GameHandle = { update(state: VisualState, event?: VisualEvent): void; destroy(): void };

/**
 * Monte la scène dans `parent`. Phaser est chargé à la demande (import
 * dynamique) : il ne pèse que sur la page de jeu, jamais sur le reste du site.
 */
export async function mountGame(parent: HTMLElement, initial: VisualState, opts: { reducedMotion?: boolean } = {}): Promise<GameHandle> {
  const [Phaser, { ArenaScene, W, H }] = await Promise.all([import("phaser"), import("./arena")]);
  const scene = new ArenaScene(initial, opts.reducedMotion ?? false);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: W,
    height: H,
    backgroundColor: "#10153a",
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
    render: { antialias: true, roundPixels: false },
    scene: [scene],
  });
  return {
    update: (state, event) => scene.apply(state, event),
    destroy: () => game.destroy(true),
  };
}
