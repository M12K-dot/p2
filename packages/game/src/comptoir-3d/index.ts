import type { SceneModel, Son } from "../grand-comptoir/planche";
import { monte, precharge, montage, type Catalogue } from "../trois-d/monte";
import { FICHIERS } from "./fichiers";
import type { DitComptoir, OptionsComptoir } from "./types";
import { AllumettesScene } from "./allumettes";
import { BanqueScene } from "./banque";
import { CapitalScene } from "./capital";
import { DetteScene } from "./dette";
import { MarcheScene } from "./marche";
import { ContratScene } from "./contrat";
import { BourseScene } from "./bourse";
import { CriseScene } from "./crise";
import { DoubleScene } from "./double";
import { MillionScene } from "./million";
import { NoirScene } from "./noir";
import { RisqueScene } from "./risque";
import { SolvableScene } from "./solvable";
import { TravailScene } from "./travail";
import { VenteScene } from "./vente";

export * from "./types";
/** Les modes du Grand Comptoir qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, Son, DitComptoir> = {
  univers: "comptoir", fichiers: FICHIERS,
  modes: {
    "la-vente-aux-encheres": () => montage({ charge: { lieu: "salle", gens: "gens", objets: "vente" }, poids: 780_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new VenteScene(r, p, x, o) }),
    "l-investissement-risque": () => montage({ charge: { lieu: "port", gens: "gens", objets: "bateaux" }, poids: 690_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new RisqueScene(r, p, x, o) }),
    "le-marche-fluctuant": () => montage({ charge: { lieu: "marche", gens: "gens", objets: "etal" }, poids: 780_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new MarcheScene(r, p, x, o) }),
    "la-dette": () => montage({ charge: { lieu: "gorge", gens: "gens", objets: "pont" }, poids: 590_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new DetteScene(r, p, x, o) }),
    "le-capital-initial": () => montage({ charge: { lieu: "menuiserie", gens: "gens", objets: "etals" }, poids: 510_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new CapitalScene(r, p, x, o) }),
    "le-travail-force": () => montage({ charge: { lieu: "puits", gens: "gens", objets: "nacelle" }, poids: 790_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new TravailScene(r, p, x, o) }),
    "la-banque": () => montage({ charge: { lieu: "poste", gens: "gens", objets: "guichet" }, poids: 540_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new BanqueScene(r, p, x, o) }),
    "le-jeu-des-allumettes": () => montage({ charge: { lieu: "wagon", gens: "gens", objets: "allumettes" }, poids: 520_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new AllumettesScene(r, p, x, o) }),
    "le-marche-noir": () => montage({ charge: { lieu: "flottant", gens: "gens", objets: "billets" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new NoirScene(r, p, x, o) }),
    "la-crise-economique": () => montage({ charge: { lieu: "halle", gens: "gens", objets: "crue" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new CriseScene(r, p, x, o) }),
    "le-dernier-solvable": () => montage({ charge: { lieu: "tri", gens: "gens", objets: "courrier" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new SolvableScene(r, p, x, o) }),
    "le-grand-jeu-financier": () => montage({ charge: { lieu: "terrasse", gens: "gens", objets: "maquette" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new BourseScene(r, p, x, o) }),
    "la-double-ou-rien": () => montage({ charge: { lieu: "entrepot", gens: "gens", objets: "colis" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new DoubleScene(r, p, x, o) }),
    "le-contrat-dangereux": () => montage({ charge: { lieu: "etude", gens: "gens", objets: "contrats" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new ContratScene(r, p, x, o) }),
    "la-course-au-million": () => montage({ charge: { lieu: "tour", gens: "gens", objets: "paliers" }, poids: 490_000, scene: (r, p, x: SceneModel, o: OptionsComptoir) => new MillionScene(r, p, x, o) }),
  },
};
export const prechargeComptoir = (m: SceneModel) => precharge(CATALOGUE, m.mode, m);
export const monteComptoir3D = (parent: HTMLElement, m: SceneModel, o: OptionsComptoir) => monte(parent, CATALOGUE, m.mode, m, o);
