import type { sceaux } from "@p2/pedagogy/client";
import type { SceneModel, SoundName } from "../academie-des-sceaux/types";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import type { SceneVolume } from "../trois-d/scene";
import { ExorcismeScene, silhouette } from "./exorcisme";
import { FICHIERS } from "./fichiers";
import { DomaineScene } from "./domaine";
import { TechniquesScene } from "./techniques";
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
    exorcisme: (m) => { const w = m.world as sceaux.ExorcismeView; return montage({ charge: { salle: "crypte", eleves: "eleves", sceaux: "sceaux", ...Object.fromEntries([...new Set(Array.from({ length: w.total }, (_, i) => silhouette(w, i)))].map((k) => [`fleau-${k}`, `fleau-${k}`])) } as Record<string, string>, poids: 790_000, scene: (r, p, x: SceneModel, o: OptionsAcademie) => new ExorcismeScene(r, p as ConstructorParameters<typeof ExorcismeScene>[1], x, o) }); },
    "tournoi-des-ecoles": mode("cour", "jeu-cour", TournoiScene), "missions-d-exorcisme": mode("salle-cartes", "jeu-cartes", MissionsScene),
    "techniques-maudites": mode("terrasse", "jeu-techniques", TechniquesScene, 550_000), "domaine-absolu": mode("vide", "jeu-domaine", DomaineScene, 480_000),
  },
};
export const monteAcademie = (parent: HTMLElement, m: SceneModel, o: OptionsAcademie) => monte(parent, CATALOGUE, m.mode, m, o);
