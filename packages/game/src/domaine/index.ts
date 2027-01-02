import type { DuskHandle, DuskOptions, SceneModel } from "./types";

export * from "./types";

const SCENES = {
  "le-plan-d-evasion": () => import("./terrasses").then((x) => x.TerrassesScene),
  "la-collecte-d-informations": () => import("./facade").then((x) => x.FacadeScene),
  "le-compte-a-rebours": () => import("./enfilade").then((x) => x.EnfiladeScene),
  "le-gardien": () => import("./jardin").then((x) => x.JardinScene),
  "les-ressources-limitees": () => import("./expedition").then((x) => x.ExpeditionScene),
  "le-plan-secret": () => import("./grenier").then((x) => x.GrenierScene),
  "la-taupe": () => import("./galeries").then((x) => x.GaleriesScene),
  "la-porte-interdite": () => import("./portail").then((x) => x.PortailScene),
  "la-carte-incomplete": () => import("./caves").then((x) => x.CavesScene),
  "le-sauvetage": () => import("./couloirs").then((x) => x.CouloirsScene),
  "la-double-mission": () => import("./toits").then((x) => x.ToitsScene),
  "la-fausse-sortie": () => import("./arches").then((x) => x.ArchesScene),
  "la-nuit-de-l-evasion": () => import("./ronde").then((x) => x.RondeScene),
  "la-survie-en-foret": () => import("./clairiere").then((x) => x.ClairiereScene),
  "l-evasion-ultime": () => import("./grandsoir").then((x) => x.GrandSoirScene),
} as const;

/** Monte la scène d'un mode dans `parent`. Phaser et la scène ne sont chargés qu'ici, à la demande. */
export async function mountDomaine(parent: HTMLElement, m: SceneModel, o: DuskOptions): Promise<DuskHandle> {
  const load = SCENES[m.mode as keyof typeof SCENES]; if (!load) throw new Error(`aucune scène pour ${m.mode}`);
  const [Phaser, Scene] = await Promise.all([import("phaser"), load(), document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#3a2f6e", banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene],
  });
  // la page doit pouvoir défiler sous le doigt, même parti de la scène
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, z) => scene.resize(a, z), destroy: () => game.destroy(true) };
}
