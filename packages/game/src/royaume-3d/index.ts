import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { monte, montage, type Catalogue } from "../trois-d/monte";
import { FICHIERS } from "./fichiers";
import { CacheeScene } from "./cachee";
import { HasardScene } from "./hasard";
import { InconnuScene } from "./inconnu";
import { InverseScene } from "./inverse";
import type { DitRoyaume, OptionsRoyaume } from "./types";
import { VeriteScene } from "./verite";

export * from "./types";
/** Les modes du Royaume des Règles qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<RegleModel, RegleSound, DitRoyaume> = {
  univers: "royaume", fichiers: FICHIERS,
  modes: {
    "le-jeu-inconnu": () => montage({ charge: { salle: "salle", jeu: "inconnu", cour: "cour", fete: "public" }, poids: 710_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new InconnuScene(r, p, x, o) }),
    "la-double-verite": () => montage({ charge: { couloir: "couloir", portes: "portes", cour: "cour", fete: "public" }, poids: 740_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new VeriteScene(r, p, x, o) }),
    "la-regle-cachee": () => montage({ charge: { lieu: "remparts", jeu: "porte", cour: "cour", fete: "public" }, poids: 650_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new CacheeScene(r, p, x, o) }),
    "le-jeu-inverse": () => montage({ charge: { lieu: "tour", jeu: "inverse", cour: "cour", fete: "public" }, poids: 680_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new InverseScene(r, p, x, o) }),
    "le-jeu-sans-hasard": () => montage({ charge: { salle: "jardin", jeu: "semailles", cour: "cour", fete: "public" }, poids: 690_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new HasardScene(r, p, x, o) }),
  },
};
export const monteRoyaume = (parent: HTMLElement, m: RegleModel, o: OptionsRoyaume) => monte(parent, CATALOGUE, m.mode, m, o);
