import type { Plan } from "./plan";
import type { CitesModel } from "./types";
import { conseil, economie, gouvernement, guilde } from "./halles";
import { conquete, construction, menace, vivant } from "./iles";
import { diplomatie, guerres, marche, metiers, missions, revolution, saisons } from "./routes";

const PLANS: Record<string, (m: CitesModel, W: number, H: number) => Plan> = { "la-diplomatie": diplomatie, "les-guerres-de-guildes": guerres, "les-missions-collectives": missions, "le-marche-mondial": marche, "les-classes-de-personnages": metiers, "les-saisons-du-monde": saisons, "la-revolution": revolution, "la-guilde": guilde, "le-gouvernement": gouvernement, "le-conseil-des-guildes": conseil, "l-economie-du-monde": economie, "la-conquete-des-territoires": conquete, "la-construction-de-ville": construction, "la-grande-menace": menace, "le-monde-vivant": vivant };
/** Le plan d'une manche, pour une taille d'écran. */
export const planDe = (m: CitesModel, W: number, H: number): Plan => PLANS[m.mode]!(m, W, H);
export type { Plan, CitesModel };
