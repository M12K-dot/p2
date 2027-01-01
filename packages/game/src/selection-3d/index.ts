import type { SceneModel, SoundName } from "../selection/plan";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import { DoubleScene } from "./double";
import { FICHIERS } from "./fichiers";
import type { DitSelection, OptionsSelection } from "./types";

export * from "./types";
/** Les modes de La Sélection qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitSelection> = {
  univers: "selection", fichiers: FICHIERS,
  modes: { "double-elimination": () => montage({ charge: { lieu: "cratere", joueurs: "joueurs" }, poids: 640_000, scene: (r, p, x: SceneModel, o: OptionsSelection) => new DoubleScene(r, p, x, o) }) },
};
export const monteSelection = (parent: HTMLElement, m: SceneModel, o: OptionsSelection) => monte(parent, CATALOGUE, m.mode, m, o);
