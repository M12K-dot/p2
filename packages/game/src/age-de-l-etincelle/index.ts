import type { SceneModel, SparkHandle, SparkOptions } from "./types";

export * from "./types";

const SCENES = {
  "la-renaissance": () => import("./village").then((x) => x.VillageScene),
  "le-laboratoire": () => import("./paillasse").then((x) => x.PaillasseScene),
  "la-course-aux-ressources": () => import("./carte").then((x) => x.CarteScene),
  "la-grande-expedition": () => import("./route").then((x) => x.RouteScene),
  "la-crise-energetique": () => import("./reseau").then((x) => x.ReseauScene),
  "la-guerre-des-inventions": () => import("./duel").then((x) => x.DuelScene),
  "la-revolution-scientifique": () => import("./arbre").then((x) => x.ArbreScene),
  "la-grande-invention": () => import("./machine").then((x) => x.MachineScene),
  "la-chaine-de-production": () => import("./chaine").then((x) => x.ChaineScene),
  "le-commerce-des-civilisations": () => import("./port").then((x) => x.PortScene),
  "le-conseil-scientifique": () => import("./conseil").then((x) => x.ConseilScene),
  "la-catastrophe": () => import("./ville").then((x) => x.VilleScene),
  "l-industrialisation": () => import("./vallee").then((x) => x.ValleeScene),
  "le-marche-des-inventions": () => import("./halle").then((x) => x.HalleScene),
  "la-civilisation-ultime": () => import("./cite").then((x) => x.CiteScene),
} as const;

/** Monte la scène d'un mode dans `parent`. Phaser et la scène ne sont chargés qu'ici, à la demande. */
export async function mountSpark(parent: HTMLElement, m: SceneModel, o: SparkOptions): Promise<SparkHandle> {
  const load = SCENES[m.mode as keyof typeof SCENES]; if (!load) throw new Error(`aucune scène pour ${m.mode}`);
  const [Phaser, Scene] = await Promise.all([import("phaser"), load(), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#bfe0d4", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la page doit pouvoir défiler sous le doigt, même parti de la scène
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, z) => scene.resize(a, z), destroy: () => game.destroy(true) };
}
