import type { plateau as P } from "@p2/pedagogy/client";
import type { PlateauHandle, PlateauModel, PlateauOptions } from "./types";
export * from "./types";

const carres = () => import("./carres"), hexas = () => import("./hexas"), autres = () => import("./autres");
const SCENES: Record<string, () => Promise<unknown>> = {
  "la-conquete": () => carres().then((x) => x.TerrasseScene), "les-zones-speciales": () => carres().then((x) => x.MousseScene), "le-plateau-mysterieux": () => carres().then((x) => x.NuitScene), "le-plateau-vivant": () => carres().then((x) => x.MecaScene),
  "la-conquete-chronometree": () => carres().then((x) => x.SablierScene), "le-territoire-partage": () => carres().then((x) => x.EtangScene), "le-duel-des-strateges": () => carres().then((x) => x.DuelScene), "le-territoire-conteste": () => hexas().then((x) => x.OrguesScene),
  "le-sacrifice-strategique": () => hexas().then((x) => x.CanyonScene), "la-grande-carte": () => hexas().then((x) => x.ContinentScene), "la-guerre-des-frontieres": () => hexas().then((x) => x.ChampsScene), "le-defi-du-maitre": () => hexas().then((x) => x.CarapaceScene),
  "l-encerclement": () => autres().then((x) => x.NatteScene), "la-reconstruction": () => autres().then((x) => x.PorteScene),
};
export const CHAMPIONNAT = "le-grand-maitre-du-territoire";
type Scene = Phaser.Scene & Omit<PlateauHandle, "destroy">;
type SceneClass = new (m: PlateauModel, o: PlateauOptions, w: number, h: number, k: number) => Scene;
/** Au championnat, la scène est celle du mode de l'étape, avec le bandeau du tournoi. */
export function etape(m: PlateauModel): PlateauModel {
  if (m.mode !== CHAMPIONNAT) return m; const w = m.world as P.ChampionView;
  return { ...m, mode: w.sub.mode, world: w.sub.world, stage: { at: w.leg, of: w.legs.length, total: w.total, name: m.words.last && w.last ? m.words.last : "" } };
}
/** Monte la scène d'un mode dans `parent`. Phaser et la scène ne se chargent qu'ici, à la demande. */
export async function mountPlateau(parent: HTMLElement, first: PlateauModel, o: PlateauOptions): Promise<PlateauHandle> {
  let m = etape(first), leg = m.stage?.at ?? 0; const load = (mode: string) => SCENES[mode]!() as Promise<SceneClass>, [Phaser, First] = await Promise.all([import("phaser"), load(m.mode), document.fonts?.ready]);
  let w = parent.clientWidth, h = parent.clientHeight; const k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); let scene = new First(m, o, w, h, k);
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#c4935a", banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene] });
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true"); let gone = false;
  /** Une étape finie laisse la place au plateau de la suivante. */
  const change = async (n: PlateauModel) => { const Next = await load(n.mode); if (gone) return; m = n; leg = n.stage?.at ?? 0; game.scene.remove("plateau"); scene = new Next(n, o, w, h, k); game.scene.add("plateau", scene, true); };
  const moved = (n: PlateauModel) => n.mode !== m.mode || (n.stage?.at ?? 0) !== leg; let queue: Promise<void> = Promise.resolve();
  return {
    set: (x) => { const n = etape(x); queue = queue.then(async () => { if (moved(n)) await change(n); else { m = n; scene.set(n); } }).catch(() => {}); },
    // la fin d'une étape se raconte sur son plateau, puis on passe au suivant
    play: (e, x) => { const n = etape(x); return (queue = queue.then(async () => { if (moved(n)) { await scene.play(e, { ...m, can: false, pick: null, picks: [] }); await change(n); } else { m = n; await scene.play(e, n); } }).catch(() => {})); },
    resize: (a, b) => { w = a; h = b; scene.resize(a, b); }, destroy: () => { gone = true; game.destroy(true); },
  };
}
