import type { SceneModel, SoundName } from "../trois-epreuves/types";
import { monte, montage, precharge, type Catalogue } from "../trois-d/monte";
import { FICHIERS } from "./fichiers";
import { CielScene } from "./ciel";
import { DuelScene } from "./duel";
import { ExamenScene } from "./examen";
import { ForetScene } from "./foret";
import { GuetScene } from "./guet";
import { PiegesScene } from "./pieges";
import { RelaisScene } from "./relais";
import { SommetScene } from "./sommet";
import { ConvoiScene } from "./convoi";
import { TribuneScene } from "./promotion";
import { CollinesScene } from "./strategie";
import { VoileScene } from "./voile";
import type { DitEpreuves, OptionsEpreuves } from "./types";

export * from "./types";
/** Les modes des Trois Épreuves qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitEpreuves> = {
  univers: "epreuves", fichiers: FICHIERS,
  modes: {
    "champ-des-pieges": () => montage({ charge: { champ: "champ", pierres: "pierres", vegetal: "vegetal", candidats: "candidats" }, poids: 760_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new PiegesScene(r, p, x, o) }),
    "examen-ecrit": () => montage({ charge: { salle: "salle", objets: "copies", candidats: "candidats" }, poids: 570_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new ExamenScene(r, p, x, o) }),
    "equipes-de-trois": () => montage({ charge: { crete: "crete", objets: "course", vegetal: "vegetal", candidats: "candidats" }, poids: 650_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new RelaisScene(r, p, x, o) }),
    "mission-d-infiltration": () => montage({ charge: { rempart: "rempart", objets: "furtif", vegetal: "vegetal", candidats: "candidats" }, poids: 660_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new GuetScene(r, p, x, o) }),
    "voile-d-illusion": () => montage({ charge: { cour: "cour", choses: "choses", candidats: "candidats" }, poids: 680_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new VoileScene(r, p, x, o) }),
    "foret-de-la-mort": () => montage({ charge: { foret: "foret", fourres: "fourres", candidats: "candidats" }, poids: 770_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new ForetScene(r, p, x, o) }),
    "parchemins-sacres": () => montage({ charge: { ciel: "ciel", nacelles: "nacelles", candidats: "candidats" }, poids: 510_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new CielScene(r, p, x, o) }),
    eliminatoires: () => montage({ charge: { arene: "arene", disques: "disques", candidats: "candidats" }, poids: 520_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new DuelScene(r, p, x, o) }),
    "tournoi-final": () => montage({ charge: { cime: "cime", totems: "totems", candidats: "candidats" }, poids: 490_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new SommetScene(r, p, x, o) }),
    "test-de-strategie": () => montage({ charge: { collines: "collines", bannieres: "bannieres", candidats: "candidats" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new CollinesScene(r, p, x, o) }),
    "mission-de-livraison": () => montage({ charge: { convoi: "convoi", porcelaine: "porcelaine", candidats: "candidats" }, poids: 680_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new ConvoiScene(r, p, x, o) }),
    "la-grande-promotion": () => montage({ charge: { tribune: "tribune", recits: "recits", candidats: "candidats" }, poids: 490_000, scene: (r, p, x: SceneModel, o: OptionsEpreuves) => new TribuneScene(r, p, x, o) }),
  },
};
export const monteUnivers = (parent: HTMLElement, m: SceneModel, o: OptionsEpreuves) => monte(parent, CATALOGUE, m.mode, m, o);
/** Au salon : charge d'avance les fichiers du mode. */
export const prechargeUnivers = (m: SceneModel) => precharge(CATALOGUE, m.mode, m);
