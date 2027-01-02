import type { sceaux } from "@p2/pedagogy/client";
import type { SceneModel, SoundName } from "../academie-des-sceaux/types";
import { monte, montage, precharge, type Catalogue } from "../trois-d/monte";
import type { SceneVolume } from "../trois-d/scene";
import { ExorcismeScene, silhouette } from "./exorcisme";
import { FICHIERS } from "./fichiers";
import { CombatScene } from "./combat";
import { DomaineScene } from "./domaine";
import { TechniquesScene } from "./techniques";
import { EclairScene } from "./eclair";
import { ReliquesScene } from "./reliques";
import { BrechesScene } from "./breches";
import { TransfigurationScene } from "./transfiguration";
import { ChasseScene } from "./chasse";
import { EchangeScene } from "./echange";
import { EntrainementScene } from "./entrainement";
import { FragmentsScene } from "./fragments";
import { LoiScene } from "./loi";
import { MissionsScene } from "./missions";
import { TournoiScene } from "./tournoi";
import type { PacksMode } from "./mode";
import type { Rendu } from "../trois-d/rendu";
import type { DitAcademie, OptionsAcademie } from "./types";

export * from "./types";
type Scene = new (r: Rendu, packs: PacksMode, m: SceneModel, o: OptionsAcademie) => SceneVolume<SceneModel, SoundName, DitAcademie>;
/** Un mode : son lieu, ses objets, et ce qu'il charge en plus. */
const mode = (salle: string, jeu: string, S: Scene, poids = 620_000, plus: string[] = []) => () => montage({ charge: { salle, jeu, eleves: "eleves", sceaux: "sceaux", ...Object.fromEntries(plus.map((k) => [k, k])) } as Record<string, string>, poids, scene: (r, p, x: SceneModel, o: OptionsAcademie) => new S(r, p as PacksMode, x, o) });
/** Les modes de L'Académie des Sceaux qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitAcademie> = {
  univers: "academie", fichiers: FICHIERS,
  modes: {
    exorcisme: (m) => { const w = m.world as sceaux.ExorcismeView; return montage({ charge: { salle: "crypte", eleves: "eleves", sceaux: "sceaux", ...Object.fromEntries([...new Set(Array.from({ length: w.total }, (_, i) => silhouette(w, i)))].map((k) => [`fleau-${k}`, `fleau-${k}`])) } as Record<string, string>, poids: 760_000, scene: (r, p, x: SceneModel, o: OptionsAcademie) => new ExorcismeScene(r, p as ConstructorParameters<typeof ExorcismeScene>[1], x, o) }); },
    "tournoi-des-ecoles": mode("cour", "jeu-cour", TournoiScene), "missions-d-exorcisme": mode("salle-cartes", "jeu-cartes", MissionsScene),
    "techniques-maudites": mode("terrasse", "jeu-techniques", TechniquesScene, 550_000), "domaine-absolu": mode("vide", "jeu-domaine", DomaineScene, 480_000),
    "combat-des-fleaux": mode("porte", "jeu-porte", CombatScene, 760_000, ["fleau-bosse", "fleau-echasse", "fleau-nuee"]),
    "reliques-maudites": mode("reliquaire", "jeu-reliques", ReliquesScene, 640_000), "eclair-noir": mode("toits", "jeu-eclair", EclairScene, 550_000),
    transfiguration: mode("galerie", "jeu-miroirs", TransfigurationScene, 780_000, ["fleau-bosse", "fleau-echasse", "fleau-gueule", "fleau-nuee"]), "la-nuit-des-breches": mode("belvedere", "jeu-breches", BrechesScene, 560_000),
    "echange-entre-ecoles": mode("gorge", "jeu-pont", EchangeScene, 720_000), "entrainement-des-exorcistes": mode("salle-armes", "jeu-salle", EntrainementScene, 600_000), "chasse-aux-fleaux": mode("foret", "jeu-foret", ChasseScene, 760_000, ["fleau-nuee"]), "les-vingt-fragments": mode("beffroi", "jeu-cloche", FragmentsScene, 650_000, ["fleau-gueule"]), "la-loi-des-barrieres": mode("nues", "jeu-colonies", LoiScene, 700_000),
  },
};
export const monteAcademie = (parent: HTMLElement, m: SceneModel, o: OptionsAcademie) => monte(parent, CATALOGUE, m.mode, m, o);
export const prechargeAcademie = (m: SceneModel) => precharge(CATALOGUE, m.mode, m);
