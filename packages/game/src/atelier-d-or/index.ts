import type { AtelierHandle, AtelierModel, AtelierOptions } from "./types";
export * from "./types";

const SCENES: Record<string, () => Promise<unknown>> = {
  "le-defi-de-creation": () => import("./etabli").then((x) => x.DefiScene), "le-panier-impose": () => import("./etabli").then((x) => x.PanierScene), "la-commande-impossible": () => import("./etabli").then((x) => x.CommandeScene),
  "le-jury": () => import("./jugement").then((x) => x.JuryScene), "le-duel-de-production": () => import("./jugement").then((x) => x.DuelScene), "le-grand-duel-d-or": () => import("./jugement").then((x) => x.GrandDuelScene),
  "la-production-sous-pression": () => import("./fabrique").then((x) => x.PressionScene), "le-chef-d-equipe": () => import("./fabrique").then((x) => x.ChefScene), "le-changement-de-consigne": () => import("./fabrique").then((x) => x.ConsigneScene),
  "le-produit-mystere": () => import("./labo").then((x) => x.MystereScene), "la-recette-secrete": () => import("./labo").then((x) => x.RecetteScene), "l-innovation": () => import("./labo").then((x) => x.InnovationScene),
  "le-marche-des-creations": () => import("./salon").then((x) => x.MarcheScene), "la-bataille-des-specialites": () => import("./salon").then((x) => x.SpecialitesScene), "le-championnat-des-createurs": () => import("./salon").then((x) => x.ChampionnatScene),
};
export const MODES_ATELIER = Object.keys(SCENES);
type SceneClass = new (m: AtelierModel, o: AtelierOptions, w: number, h: number, k: number) => Phaser.Scene & Omit<AtelierHandle, "destroy">;
/** Monte la scène d'un mode dans `parent`. Phaser et la scène ne se chargent qu'ici, à la demande. */
export async function mountAtelier(parent: HTMLElement, m: AtelierModel, o: AtelierOptions): Promise<AtelierHandle> {
  const fonts = (async () => { try { await document.fonts?.load?.('20px "P2 Filigrane"'); } catch { /* la police de secours suffit */ } await document.fonts?.ready; })();
  const [Phaser, Scene] = await Promise.all([import("phaser"), SCENES[m.mode]!() as Promise<SceneClass>, fonts]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#eee9fb", banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene] });
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}
