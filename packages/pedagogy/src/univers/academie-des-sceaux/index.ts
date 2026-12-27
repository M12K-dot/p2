import type { Engine } from "../moteur";
import { combat } from "./combat";
import { domaine } from "./domaine";
import { exorcisme } from "./exorcisme";
import { missions } from "./missions";
import { techniques } from "./techniques";
import { tournoi } from "./tournoi";

export * from "./souffle";
export type * from "./vues";

/** Les modes construits de L'Académie des Sceaux. */
export const SCEAUX_ENGINES = {
  "academie-des-sceaux/exorcisme": exorcisme,
  "academie-des-sceaux/tournoi-des-ecoles": tournoi,
  "academie-des-sceaux/missions-d-exorcisme": missions,
  "academie-des-sceaux/techniques-maudites": techniques,
  "academie-des-sceaux/domaine-absolu": domaine,
  "academie-des-sceaux/combat-des-fleaux": combat,
} as unknown as Readonly<Record<string, Engine>>;
