import type { Engine } from "../moteur";
import { barrieres } from "./barrieres/partie";
import { breches } from "./breches";
import { combat } from "./combat";
import { domaine } from "./domaine";
import { eclair } from "./eclair";
import { exorcisme } from "./exorcisme";
import { missions } from "./missions";
import { reliques } from "./reliques";
import { techniques } from "./techniques";
import { tournoi } from "./tournoi";
import { transfiguration } from "./transfiguration";

export * from "./souffle";
export * as loi from "./barrieres";
export type * from "./vues";

/** Les modes construits de L'Académie des Sceaux. */
export const SCEAUX_ENGINES = {
  "academie-des-sceaux/exorcisme": exorcisme,
  "academie-des-sceaux/tournoi-des-ecoles": tournoi,
  "academie-des-sceaux/missions-d-exorcisme": missions,
  "academie-des-sceaux/techniques-maudites": techniques,
  "academie-des-sceaux/domaine-absolu": domaine,
  "academie-des-sceaux/combat-des-fleaux": combat,
  "academie-des-sceaux/reliques-maudites": reliques,
  "academie-des-sceaux/eclair-noir": eclair,
  "academie-des-sceaux/transfiguration": transfiguration,
  "academie-des-sceaux/la-nuit-des-breches": breches,
  "academie-des-sceaux/la-loi-des-barrieres": barrieres,
} as unknown as Readonly<Record<string, Engine>>;
