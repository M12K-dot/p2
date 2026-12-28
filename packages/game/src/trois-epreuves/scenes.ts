import { EliminatoiresScene, TournoiScene } from "./arene";
import { CampsScene } from "./camps";
import { CollinesScene } from "./collines";
import { CourScene } from "./cour";
import { CreteScene } from "./crete";
import { ForetScene } from "./foret";
import { PierresScene } from "./pierres";
import { PisteScene } from "./piste";
import { RempartScene } from "./rempart";
import { SalleScene } from "./salle";
import { TribuneScene } from "./tribune";

export const SCENES = { "examen-ecrit": SalleScene, "foret-de-la-mort": ForetScene, "parchemins-sacres": CampsScene, eliminatoires: EliminatoiresScene, "tournoi-final": TournoiScene, "equipes-de-trois": CreteScene, "champ-des-pieges": PierresScene, "mission-d-infiltration": RempartScene, "test-de-strategie": CollinesScene, "mission-de-livraison": PisteScene, "voile-d-illusion": CourScene, "la-grande-promotion": TribuneScene } as const;
