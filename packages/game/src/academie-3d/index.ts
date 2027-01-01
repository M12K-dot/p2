import type { sceaux } from "@p2/pedagogy/client";
import type { SceneModel, SoundName } from "../academie-des-sceaux/types";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import { ExorcismeScene, silhouette } from "./exorcisme";
import { FICHIERS } from "./fichiers";
import type { DitAcademie, OptionsAcademie } from "./types";

export * from "./types";
/** Les modes de L'Académie des Sceaux qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<SceneModel, SoundName, DitAcademie> = {
  univers: "academie", fichiers: FICHIERS,
  modes: {
    exorcisme: (m) => { const w = m.world as sceaux.ExorcismeView; return montage({ charge: { salle: "crypte", eleves: "eleves", sceaux: "sceaux", ...Object.fromEntries([...new Set(Array.from({ length: w.total }, (_, i) => silhouette(w, i)))].map((k) => [`fleau-${k}`, `fleau-${k}`])) } as Record<string, string>, poids: 790_000, scene: (r, p, x: SceneModel, o: OptionsAcademie) => new ExorcismeScene(r, p as ConstructorParameters<typeof ExorcismeScene>[1], x, o) }); },
  },
};
export const monteAcademie = (parent: HTMLElement, m: SceneModel, o: OptionsAcademie) => monte(parent, CATALOGUE, m.mode, m, o);
