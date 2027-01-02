import type { FurtiveHandle, FurtiveOptions, SceneModel } from "./types";

export * from "./types";

/**
 * Monte la scène d'un mode de La Classe Furtive dans `parent`. Phaser n'est chargé qu'ici, à la
 * demande : les pages de l'univers, elles, n'emploient que les dessins (`art`).
 */
export async function mountFurtive(parent: HTMLElement, m: SceneModel, o: FurtiveOptions): Promise<FurtiveHandle> {
  const load = { "la-cible": () => import("./target").then((x) => x.TargetScene), "les-defenses": () => import("./target").then((x) => x.ShieldsScene), "classe-contre-classe": () => import("./bases").then((x) => x.BasesScene), "les-deux-camps": () => import("./camps").then((x) => x.CampsScene), "la-mission-secrete": () => import("./building").then((x) => x.BuildingScene), infiltration: () => import("./floorplan").then((x) => x.FloorScene),
    "la-traque": () => import("./traque").then((x) => x.HuntScene), "protection-du-professeur": () => import("./professeur").then((x) => x.LessonScene), "operation-ile": () => import("./ile").then((x) => x.IslandScene), "examen-impossible": () => import("./examen").then((x) => x.ExamScene), "eleve-traitre": () => import("./traitre").then((x) => x.GliderScene), "dernier-survivant": () => import("./survivant").then((x) => x.BridgeScene),
    "conseil-des-elites": () => import("./conseil").then((x) => x.CouncilScene), "vol-des-notes": () => import("./vol").then((x) => x.LockersScene), "bataille-generale": () => import("./bataille").then((x) => x.FrontsScene) }[m.mode];
  const [Phaser, Scene] = await Promise.all([import("phaser"), load(), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#1d1420", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la scène se fait défiler au doigt comme le reste de la page
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
