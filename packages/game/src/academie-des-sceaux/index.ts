import type { SceauxHandle, SceauxOptions, SceneModel } from "./types";

export * from "./types";

/** Monte la scène d'un mode de L'Académie des Sceaux. Phaser n'est chargé qu'ici, à la demande. */
export async function mountSceaux(parent: HTMLElement, m: SceneModel, o: SceauxOptions): Promise<SceauxHandle> {
  const load = {
    exorcisme: () => import("./scenes/exorcisme").then((x) => x.ExorcismeScene),
    "tournoi-des-ecoles": () => import("./scenes/tournoi").then((x) => x.TournoiScene),
    "missions-d-exorcisme": () => import("./scenes/missions").then((x) => x.MissionsScene),
    "techniques-maudites": () => import("./scenes/techniques").then((x) => x.TechniquesScene),
    "domaine-absolu": () => import("./scenes/domaine").then((x) => x.DomaineScene),
    "combat-des-fleaux": () => import("./scenes/combat").then((x) => x.CombatScene),
    "reliques-maudites": () => import("./scenes/reliques").then((x) => x.ReliquesScene),
    "eclair-noir": () => import("./scenes/eclair").then((x) => x.EclairScene),
    transfiguration: () => import("./scenes/transfiguration").then((x) => x.TransfigurationScene),
    "la-nuit-des-breches": () => import("./scenes/breches").then((x) => x.BrechesScene),
    "echange-entre-ecoles": () => import("./scenes/echange").then((x) => x.EchangeScene),
    "entrainement-des-exorcistes": () => import("./scenes/entrainement").then((x) => x.EntrainementScene),
    "chasse-aux-fleaux": () => import("./scenes/chasse").then((x) => x.ChasseScene),
    "les-vingt-fragments": () => import("./scenes/fragments").then((x) => x.FragmentsScene),
    "la-loi-des-barrieres": () => import("./scenes/barrieres").then((x) => x.BarrieresScene),
  }[m.mode];
  const [Phaser, Scene] = await Promise.all([import("phaser"), load(), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, transparent: false, backgroundColor: "#0b2a2c", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la scène se fait défiler au doigt comme le reste de la page
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { prete: scene.prete, set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
