import type { SceneModel, SoundName } from "../furtive/types";
import { monte, montage, precharge, type Catalogue } from "../trois-d/monte";
import { CibleScene } from "./cible";
import { CampsScene } from "./camps";
import { BatailleScene } from "./assaut";
import { VolScene } from "./vol";
import { ConseilScene } from "./conseil";
import { SurvivantScene } from "./survivant";
import { TraitreScene } from "./traitre";
import { ExamenScene } from "./examen";
import { OperationScene } from "./operation";
import { ProfesseurScene } from "./professeur";
import { TraqueScene } from "./traque";
import { InfiltrationScene } from "./infiltration";
import { MissionScene } from "./mission";
import { ClassesScene } from "./classes";
import { DefensesScene } from "./defenses";
import { FICHIERS } from "./fichiers";
import type { DitFurtif, OptionsFurtif } from "./types";

export * from "./types";
/** Les modes de La Classe Furtive qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitFurtif> = {
  univers: "furtive", fichiers: FICHIERS,
  modes: {
    "la-cible": (m) => montage({ charge: { salle: "gymnase", eleves: "eleves", automate: `automate-${(m.world as { kind: number }).kind}` }, poids: 760_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new CibleScene(r, p, x, o) }),
    "les-defenses": () => montage({ charge: { salle: "chaufferie", machine: "machine", eleves: "eleves" }, poids: 690_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new DefensesScene(r, p, x, o) }),
    "classe-contre-classe": () => montage({ charge: { salle: "cour", jeu: "bataille", eleves: "eleves" }, poids: 600_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new ClassesScene(r, p, x, o) }),
    "les-deux-camps": () => montage({ charge: { salle: "balance", jeu: "masques", eleves: "eleves" }, poids: 700_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new CampsScene(r, p, x, o) }),
    "la-mission-secrete": () => montage({ charge: { salle: "annexe", jeu: "mission", eleves: "eleves" }, poids: 780_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new MissionScene(r, p, x, o) }),
    infiltration: () => montage({ charge: { salle: "nuit", jeu: "galerie", eleves: "eleves" }, poids: 450_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new InfiltrationScene(r, p, x, o) }),
    "la-traque": (m) => montage({ charge: { salle: "quartier", jeu: "pistage", eleves: "eleves", automate: `automate-${(m.world as { kind: number }).kind}` }, poids: 790_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new TraqueScene(r, p, x, o) }),
    "protection-du-professeur": () => montage({ charge: { salle: "etude", jeu: "lecon", eleves: "eleves" }, poids: 490_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new ProfesseurScene(r, p, x, o) }),
    "operation-ile": () => montage({ charge: { salle: "ile", jeu: "voyage", eleves: "eleves" }, poids: 520_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new OperationScene(r, p, x, o) }),
    "examen-impossible": () => montage({ charge: { salle: "bureau", jeu: "copies", eleves: "eleves" }, poids: 460_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new ExamenScene(r, p, x, o) }),
    "eleve-traitre": () => montage({ charge: { salle: "toit", jeu: "planeur", eleves: "eleves" }, poids: 430_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new TraitreScene(r, p, x, o) }),
    "dernier-survivant": () => montage({ charge: { salle: "piscine", jeu: "flottants", eleves: "eleves" }, poids: 460_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new SurvivantScene(r, p, x, o) }),
    "conseil-des-elites": () => montage({ charge: { salle: "conseil", jeu: "escrime", eleves: "eleves" }, poids: 620_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new ConseilScene(r, p, x, o) }),
    "vol-des-notes": () => montage({ charge: { salle: "couloir", jeu: "butin", eleves: "eleves" }, poids: 500_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new VolScene(r, p, x, o) }),
    "bataille-generale": () => montage({ charge: { salle: "ecole", jeu: "poudre", eleves: "eleves" }, poids: 620_000, scene: (r, p, x: SceneModel, o: OptionsFurtif) => new BatailleScene(r, p, x, o) }),
  },
};
export const monteFurtif = (parent: HTMLElement, m: SceneModel, o: OptionsFurtif) => monte(parent, CATALOGUE, m.mode, m, o);
export const prechargeFurtif = (m: SceneModel) => precharge(CATALOGUE, m.mode, m);
