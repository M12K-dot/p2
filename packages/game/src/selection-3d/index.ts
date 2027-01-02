import type { SceneModel, SoundName } from "../selection/plan";
import type { Pieces } from "../trois-d/lire";
import { monte, montage, precharge, type Catalogue } from "../trois-d/monte";
import type { Rendu } from "../trois-d/rendu";
import { CentScene } from "./cent";
import { CinqScene } from "./cinq";
import { ClassementScene } from "./classement";
import { ContratScene } from "./contrat";
import { DernierScene } from "./dernier";
import { DeuxScene } from "./deux";
import { DoubleScene } from "./double";
import { EgosScene } from "./egos";
import { EveilScene } from "./eveil";
import { FICHIERS } from "./fichiers";
import { GenieScene } from "./genie";
import { LigueScene } from "./ligue";
import type { NomLieu } from "./lieux";
import { PacteScene } from "./pacte";
import { PremiereScene } from "./premiere";
import { PuitsScene } from "./puits";
import { RevancheScene } from "./revanche";
import { RoiScene } from "./roi";
import type { SceneCratere } from "./scene";
import { TroisScene } from "./trois";
import type { DitSelection, OptionsSelection } from "./types";
import { VolScene } from "./vol";

export * from "./types";
type Scene = new (r: Rendu, p: { lieu: Pieces; joueurs: Pieces; objets?: Pieces }, m: SceneModel, o: OptionsSelection) => SceneCratere<never>;
/** Poids des lieux et des joueurs, en octets : la barre de chargement s'y fie. */
const LIEUX: Record<NomLieu, number> = { cratere: 398_000, salle: 175_000, arene: 237_000, puits: 260_000 }, JOUEURS = 322_000;
const mode = (S: unknown, lieu: NomLieu, objets?: string) => () => montage<SceneModel, SoundName, DitSelection, string>({ charge: { lieu, joueurs: "joueurs", ...(objets ? { objets: `o-${objets}` } : {}) } as Record<string, string>, poids: LIEUX[lieu] + JOUEURS + (objets ? 15_000 : 0), scene: (r, p, x, o) => new (S as Scene)(r, p as never, x, o) });
/** Les modes de La Sélection qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitSelection> = {
  univers: "selection", fichiers: FICHIERS,
  modes: {
    "premiere-selection": mode(PremiereScene, "salle", "gong"), "selection-des-100": mode(CentScene, "cratere", "mur"), "match-3-contre-3": mode(TroisScene, "cratere"), "duel-2-contre-2": mode(DeuxScene, "arene", "tablettes"), "duel-des-egos": mode(EgosScene, "arene", "tablettes"), "classement-des-egos": mode(ClassementScene, "cratere", "marches"),
    "roi-contre-tous": mode(RoiScene, "arene", "trone"), "zone-des-repeches": mode(PuitsScene, "puits", "grimpe"), "test-d-eveil": mode(EveilScene, "puits", "eveil"), "vol-de-talent": mode(VolScene, "arene", "talents"), "alliance-temporaire": mode(PacteScene, "salle", "pacte"), "ligue-des-academies": mode(LigueScene, "cratere", "ligue"), "contrat-des-academies": mode(ContratScene, "salle", "contrat"),
    "match-des-5-meilleurs": mode(CinqScene, "cratere"), "dernier-ego": mode(DernierScene, "arene", "final"), "defi-du-genie": mode(GenieScene, "arene", "masque"), revanche: mode(RevancheScene, "cratere", "revanche"),
    "double-elimination": mode(DoubleScene, "cratere"),
  },
};
export const monteSelection = (parent: HTMLElement, m: SceneModel, o: OptionsSelection) => monte(parent, CATALOGUE, m.mode, m, o);
export const prechargeSelection = (m: SceneModel) => precharge(CATALOGUE, m.mode, m);
