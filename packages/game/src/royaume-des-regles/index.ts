import type { FurtiveHandle, FurtiveMode, SceneModel as FurtifModel } from "../furtive/types";
import type { royaume } from "@p2/pedagogy/client";
import type { RegleEvent, RegleHandle, RegleModel, RegleOptions } from "./types";
export * from "./types";

const SCENES: Record<string, () => Promise<unknown>> = {
  "le-jeu-inconnu": () => import("./inconnu").then((x) => x.InconnuScene), "la-regle-cachee": () => import("./cachee").then((x) => x.CacheeScene), "le-contrat": () => import("./contrat").then((x) => x.ContratScene), "le-pari-intellectuel": () => import("./pari").then((x) => x.PariScene), "le-createur-de-jeu": () => import("./createur").then((x) => x.CreateurScene),
  "le-jeu-inverse": () => import("./inverse").then((x) => x.InverseScene), "la-partie-a-handicap": () => import("./handicap").then((x) => x.HandicapScene), "le-jeu-des-alliances": () => import("./alliances").then((x) => x.AlliancesScene), "le-marche-des-regles": () => import("./marche").then((x) => x.MarcheScene), "la-double-verite": () => import("./verite").then((x) => x.VeriteScene),
  "le-jeu-a-information-incomplete": () => import("./incomplete").then((x) => x.IncompleteScene), "le-defi-du-maitre-du-jeu": () => import("./maitre").then((x) => x.MaitreScene), "la-realite-inversee": () => import("./realite").then((x) => x.RealiteScene), "le-jeu-sans-hasard": () => import("./hasard").then((x) => x.HasardScene), "le-grand-tournoi-des-jeux": () => import("./tournoi").then((x) => x.TournoiScene),
};
const TOURNOI = "le-grand-tournoi-des-jeux";
type SceneClass = new (m: RegleModel, o: RegleOptions, w: number, h: number, k: number) => Phaser.Scene & Omit<RegleHandle, "destroy">;
/** Monte la scène d'un mode dans `parent`. Phaser et la scène ne se chargent qu'ici, à la demande. */
export async function mountRegle(parent: HTMLElement, m: RegleModel, o: RegleOptions): Promise<RegleHandle> { return m.mode === TOURNOI ? monterTournoi(parent, m, o) : monter(parent, m, o); }
async function monter(parent: HTMLElement, m: RegleModel, o: RegleOptions): Promise<RegleHandle> {
  const [Phaser, Scene] = await Promise.all([import("phaser"), SCENES[m.mode]!() as Promise<SceneClass>, document.fonts?.ready]);
  const w = parent.clientWidth, h = parent.clientHeight, k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), scene = new Scene(m, o, w, h, k);
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: w * k, height: h * k, backgroundColor: "#ff9ec4", banner: false, audio: { noAudio: true }, scale: { mode: Phaser.Scale.NONE, zoom: 1 / k }, render: { antialias: true, roundPixels: false }, input: { mouse: { preventDefaultWheel: false }, touch: { capture: false } }, fps: { target: 60, smoothStep: true }, scene: [scene] });
  game.canvas.style.touchAction = "manipulation"; game.canvas.setAttribute("aria-hidden", "true");
  return { set: (x) => scene.set(x), play: (e, n) => scene.play(e, n), resize: (a, b) => scene.resize(a, b), destroy: () => game.destroy(true) };
}

// ───── Le Grand tournoi : chaque épreuve garde la scène de son propre jeu ─────
const vue = (m: RegleModel) => m.world as royaume.TournoiView;
const code = (m: RegleModel) => vue(m).jeu.split("/")[1]!;
const enEquipe = (m: RegleModel) => m.seats.map((s) => ({ ...s, team: vue(m).team[s.i] ?? 0 }));
/** Le modèle que la scène de l'épreuve en cours sait lire. */
export const epreuve = (m: RegleModel): RegleModel => ({ ...m, mode: code(m), world: vue(m).monde, seats: enEquipe(m) });
const furtif = (m: RegleModel): FurtifModel => ({ mode: code(m) as FurtiveMode, world: vue(m).monde, seats: enEquipe(m), me: m.me, can: m.can, pick: m.pick, picks: m.picks, subjects: m.subjects, words: m.words.furtif });
const finie = (r: RegleEvent[][]) => r.findIndex((ev) => ev.some((e) => e.k === "epreuve-finie"));
const PROPRES = new Set(["epreuve-finie", "epreuve-ouvre", "couronnes"]);
async function monterTournoi(parent: HTMLElement, m0: RegleModel, o: RegleOptions): Promise<RegleHandle> {
  let ici = m0, cle = "", h: { set(m: RegleModel): void; play(r: RegleEvent[][], n: RegleModel): Promise<void>; resize(w: number, h: number): void; destroy(): void } | null = null, parti = false, clos = false, file: Promise<void> = Promise.resolve();
  const suite = (f: () => Promise<void>) => (file = file.then(f).catch((e) => { console.error(e); }));
  const ouvrir = async (m: RegleModel, podium: boolean) => {
    const k = podium ? "podium" : `${vue(m).k}/${vue(m).jeu}`; if (k === cle) return; h?.destroy(); h = null; cle = k; if (parti) return;
    if (podium) h = await monter(parent, m, o);
    else if (vue(m).jeu.startsWith("classe-furtive/")) { const { mountFurtive } = await import("../furtive"), f: FurtiveHandle = await mountFurtive(parent, furtif(m), { reduced: o.reduced, onPick: o.onPick, sound: (n) => o.sound(n === "tir" || n === "touche" ? "pose" : n === "rate" ? "faux" : n === "balance" ? "levier" : "bois") }); h = { set: (x) => f.set(furtif(x)), play: async (r, n) => { for (const e of r) await f.play(e, furtif(n)); }, resize: (a, b) => f.resize(a, b), destroy: () => f.destroy() }; }
    else { const s = await monter(parent, epreuve(m), o); h = { set: (x) => s.set(epreuve(x)), play: (r, n) => s.play(r, epreuve(n)), resize: s.resize, destroy: s.destroy }; }
    if (parti) h.destroy();
  };
  await ouvrir(m0, false);
  return {
    set: (m) => { void suite(async () => { if (clos) return; ici = m; await ouvrir(m, false); h?.set(m); }); },
    play: (rounds, next) => suite(async () => {
      let r = rounds;
      for (let k = finie(r); k >= 0 && !clos; k = finie(r)) {
        // on finit l'épreuve dans son décor, on monte au podium, puis on ouvre la suivante
        await h?.play(r.slice(0, k + 1).map((ev) => ev.filter((e) => !PROPRES.has(e.k))), { ...ici, can: false }); await ouvrir(ici, true); await h?.play([r[k]!.filter((e) => PROPRES.has(e.k))], { ...next, can: false });
        clos = !r[k]!.some((e) => e.k === "epreuve-ouvre"); r = r.slice(k + 1); ici = next;
      }
      if (clos) return; // le dernier podium reste à l'écran
      await ouvrir(next, false); if (r.length) await h?.play(r, next); else h?.set(next); ici = next;
    }),
    resize: (a, b) => { void suite(async () => { h?.resize(a, b); }); },
    destroy: () => { parti = true; h?.destroy(); h = null; },
  };
}
