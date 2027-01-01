import type { SceneModel, SoundName } from "../furtive/types";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import { CibleScene } from "./cible";
import { FICHIERS } from "./fichiers";
import type { DitFurtif, OptionsFurtif } from "./types";

export * from "./types";
/** Les modes de La Classe Furtive qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitFurtif> = {
  univers: "furtive", fichiers: FICHIERS,
  modes: {
    "la-cible": (m) => montage({ charge: { salle: "gymnase", eleves: "eleves", automate: `automate-${(m.world as { kind: number }).kind}` }, poids: 760_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new CibleScene(r, p, x, o) }),
  },
};
export const monteFurtif = (parent: HTMLElement, m: SceneModel, o: OptionsFurtif) => monte(parent, CATALOGUE, m.mode, m, o);
