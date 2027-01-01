import type { EpreuveHandle, EpreuveOptions, SceneModel } from "./types";

export * from "./types";

/**
 * Monte la scène d'un mode des Trois Épreuves dans `parent`. Phaser et la scène ne se chargent
 * qu'ici, à la demande : les pages de l'univers n'emploient que les dessins.
 */
export async function mountEpreuve(parent: HTMLElement, m: SceneModel, o: EpreuveOptions): Promise<EpreuveHandle> {
  const load = {
    "examen-ecrit": () => import("./salle").then((x) => x.SalleScene), "foret-de-la-mort": () => import("./foret").then((x) => x.ForetScene), "parchemins-sacres": () => import("./camps").then((x) => x.CampsScene),
    eliminatoires: () => import("./arene").then((x) => x.EliminatoiresScene), "tournoi-final": () => import("./arene").then((x) => x.TournoiScene), "equipes-de-trois": () => import("./crete").then((x) => x.CreteScene),
    "champ-des-pieges": () => import("./pierres").then((x) => x.PierresScene), "mission-d-infiltration": () => import("./rempart").then((x) => x.RempartScene), "test-de-strategie": () => import("./collines").then((x) => x.CollinesScene),
    "mission-de-livraison": () => import("./piste").then((x) => x.PisteScene), "voile-d-illusion": () => import("./cour").then((x) => x.CourScene), "la-grande-promotion": () => import("./tribune").then((x) => x.TribuneScene),
  }[m.mode];
  const [Phaser, Scene] = await Promise.all([import("phaser"), load(), document.fonts?.load('20px "P2 Pinceau"').then(() => document.fonts.ready).catch(() => null)]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#dfeadb", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la scène se fait défiler au doigt comme le reste de la page
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
