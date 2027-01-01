import type { SceneModel, SoundName } from "../trois-epreuves/types";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import { FICHIERS } from "./fichiers";
import { PiegesScene } from "./pieges";
import type { DitEpreuves, OptionsEpreuves } from "./types";

export * from "./types";
/** Les modes des Trois Épreuves qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitEpreuves> = {
  univers: "epreuves", fichiers: FICHIERS,
  modes: {
    "champ-des-pieges": () => montage({ charge: { champ: "champ", pierres: "pierres", candidats: "candidats" }, poids: 700_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new PiegesScene(r, p, x, o) }),
  },
};
export const monteUnivers = (parent: HTMLElement, m: SceneModel, o: OptionsEpreuves) => monte(parent, CATALOGUE, m.mode, m, o);
