import type { OmbreHandle, OmbreModel, OmbreOptions } from "./types";
export * from "./types";

const SCENES: Record<string, () => Promise<unknown>> = {
  "la-liste-des-suspects": () => import("./parade").then((x) => x.ParadeScene), "la-guerre-des-detectives": () => import("./parade").then((x) => x.ParadeScene), "le-criminel-cache": () => import("./tableau").then((x) => x.TableauScene),
  "le-tribunal": () => import("./audience").then((x) => x.AudienceScene), "le-temoin-mystere": () => import("./vitre").then((x) => x.VitreScene), "l-alibi-parfait": () => import("./ville").then((x) => x.VilleScene),
  "les-informations-confidentielles": () => import("./classeur").then((x) => x.ClasseurScene), "le-faux-coupable": () => import("./rapport").then((x) => x.RapportScene), "le-dossier-incomplet": () => import("./reliure").then((x) => x.ReliureScene),
  "la-course-aux-preuves": () => import("./carte").then((x) => x.CarteScene), "le-code-secret": () => import("./chiffre").then((x) => x.ChiffreScene), "l-infiltre": () => import("./plan").then((x) => x.PlanScene),
  "la-conference-de-presse": () => import("./micros").then((x) => x.MicrosScene), "le-dernier-detective": () => import("./debout").then((x) => x.DeboutScene), "le-cas-impossible": () => import("./grille").then((x) => x.GrilleScene),
};
type SceneClass = new (m: OmbreModel, o: OmbreOptions, w: number, h: number, k: number) => Phaser.Scene & Omit<OmbreHandle, "destroy">;
/** Monte la scène d'un mode dans `parent`. Phaser et la scène ne se chargent qu'ici, à la demande. */
export async function mountOmbre(parent: HTMLElement, m: OmbreModel, o: OmbreOptions): Promise<OmbreHandle> {
  const [Phaser, Scene] = await Promise.all([import("phaser"), SCENES[m.mode]!() as Promise<SceneClass>, document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#081012", banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene] });
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
