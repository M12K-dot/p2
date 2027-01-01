import type { SceneModel, SoundName } from "../trois-epreuves/types";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import { FICHIERS } from "./fichiers";
import { ExamenScene } from "./examen";
import { PiegesScene } from "./pieges";
import { RelaisScene } from "./relais";
import type { DitEpreuves, OptionsEpreuves } from "./types";

export * from "./types";
/** Les modes des Trois Épreuves qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitEpreuves> = {
  univers: "epreuves", fichiers: FICHIERS,
  modes: {
    "champ-des-pieges": () => montage({ charge: { champ: "champ", pierres: "pierres", candidats: "candidats" }, poids: 700_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new PiegesScene(r, p, x, o) }),
    "examen-ecrit": () => montage({ charge: { salle: "salle", objets: "objets", candidats: "candidats" }, poids: 680_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new ExamenScene(r, p, x, o) }),
    "equipes-de-trois": () => montage({ charge: { crete: "crete", objets: "objets", pierres: "pierres", candidats: "candidats" }, poids: 820_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new RelaisScene(r, p, x, o) }),
  },
};
export const monteUnivers = (parent: HTMLElement, m: SceneModel, o: OptionsEpreuves) => monte(parent, CATALOGUE, m.mode, m, o);
