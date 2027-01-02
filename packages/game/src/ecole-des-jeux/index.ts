import type { EcoleHandle, EcoleOptions, ModeEcole, SceneModel } from "./types";
import type { SceneEcole } from "./scene";

export * from "./types";
type Ctor = new (m: SceneModel, o: EcoleOptions, w: number, h: number, k: number) => SceneEcole;
const SALLES: Record<ModeEcole, () => Promise<Ctor>> = {
  "la-table-des-engagements": () => import("./salle-table").then((x) => x.SceneTable), "le-bluff": () => import("./salle-table").then((x) => x.SceneBluff), "la-main-secrete": () => import("./salle-table").then((x) => x.SceneMain),
  "le-systeme-des-dettes": () => import("./salle-bureau").then((x) => x.SceneDettes), "le-conseil-des-eleves": () => import("./salle-bureau").then((x) => x.SceneConseil), "la-revolution": () => import("./salle-bureau").then((x) => x.SceneRevolution),
  "le-jeu-des-mensonges": () => import("./salle-galerie").then((x) => x.SceneMensonges), "la-roue-des-contraintes": () => import("./salle-galerie").then((x) => x.SceneRoue), "les-encheres": () => import("./salle-galerie").then((x) => x.SceneEncheres), "le-match-a-handicap": () => import("./salle-galerie").then((x) => x.SceneHandicap),
  "la-bataille-des-alliances": () => import("./salle-duels").then((x) => x.SceneAlliances), "le-jeu-a-information-cachee": () => import("./salle-duels").then((x) => x.SceneCachee), "double-ou-rien": () => import("./salle-duels").then((x) => x.SceneDouble), "le-defi-du-conseil": () => import("./salle-duels").then((x) => x.SceneDefi), "la-reine-du-jeu": () => import("./salle-duels").then((x) => x.SceneReine),
};

/** Monte la scène d'un mode du lycée dans `parent`. Phaser n'est chargé qu'ici, à la demande. */
export async function mountEcole(parent: HTMLElement, m: SceneModel, o: EcoleOptions): Promise<EcoleHandle> {
  const [Phaser, Scene] = await Promise.all([import("phaser"), SALLES[m.mode](), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#0a1f1c", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la scène se fait défiler au doigt comme le reste de la page
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
