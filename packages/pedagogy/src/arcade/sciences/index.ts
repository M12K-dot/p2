/** Tous les types de jeux de physique et de chimie, par nom court. */
import type { SciDef } from "./kit";
import { mesureMeca } from "./gen-mesure-meca";
import { elec } from "./gen-elec";
import { ondesOptique } from "./gen-ondes-optique";
import { thermoModerne } from "./gen-thermo-moderne";
import { techno } from "./gen-techno";
import { chimieMatiere } from "./gen-chimie-matiere";
import { chimieReactions } from "./gen-chimie-reactions";
import { chimiePhysique } from "./gen-chimie-physique";
import { chimieOrganique } from "./gen-chimie-organique";
import { complements } from "./gen-complements";

const ALL = { ...mesureMeca, ...elec, ...ondesOptique, ...thermoModerne, ...techno, ...chimieMatiere, ...chimieReactions, ...chimiePhysique, ...chimieOrganique, ...complements } satisfies Record<string, SciDef>;
export type ScienceName = keyof typeof ALL & string;
export const SCIENCES: Record<ScienceName, SciDef> = ALL;
export const SCIENCE_NAMES = Object.keys(ALL) as ScienceName[];
