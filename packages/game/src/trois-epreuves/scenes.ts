import { EliminatoiresScene, TournoiScene } from "./arene";
import { CampsScene } from "./camps";
import { CreteScene } from "./crete";
import { ForetScene } from "./foret";
import { SalleScene } from "./salle";

export const SCENES = { "examen-ecrit": SalleScene, "foret-de-la-mort": ForetScene, "parchemins-sacres": CampsScene, eliminatoires: EliminatoiresScene, "tournoi-final": TournoiScene, "equipes-de-trois": CreteScene } as const;
