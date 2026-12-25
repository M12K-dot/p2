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
import type { Scenes } from "./cas-kit";
import { CAS_MODELE } from "./cas/modele";
import { CAS_PH1 } from "./cas/ph1";
import { CAS_PH2 } from "./cas/ph2";
import { CAS_PH3 } from "./cas/ph3";
import { CAS_PH4 } from "./cas/ph4";
import { CAS_PH5 } from "./cas/ph5";
import { CAS_PH6 } from "./cas/ph6";
import { CAS_PH7 } from "./cas/ph7";
import { CAS_PH8 } from "./cas/ph8";
import { CAS_PH9 } from "./cas/ph9";
import { CAS_CH1 } from "./cas/ch1";
import { CAS_CH2 } from "./cas/ch2";
import { CAS_CH3 } from "./cas/ch3";
import { CAS_CH4 } from "./cas/ch4";
import { CAS_CH5 } from "./cas/ch5";
import { type SciQuest } from "./quetes/kit";
import { QUETES_PHYSIQUE } from "./quetes/physique";
import { QUETES_CHIMIE } from "./quetes/chimie";

const ALL = { ...mesureMeca, ...elec, ...ondesOptique, ...thermoModerne, ...techno, ...chimieMatiere, ...chimieReactions, ...chimiePhysique, ...chimieOrganique, ...complements } satisfies Record<string, SciDef>;
type BaseScience = keyof typeof ALL & string;
/** Les scènes « en situation » (cas/*.ts) et les étapes de quête (quetes/*.ts) ont un nom formé sur leur notion ou leur histoire. */
export type ScienceName = BaseScience | `cas-${string}` | `quete-sc-${string}`;
export const isNotion = (n: string): n is BaseScience => Object.hasOwn(ALL, n);
export const NOTION_NAMES = Object.keys(ALL) as BaseScience[];

const CAS: Scenes = { ...CAS_MODELE, ...CAS_PH1, ...CAS_PH2, ...CAS_PH3, ...CAS_PH4, ...CAS_PH5, ...CAS_PH6, ...CAS_PH7, ...CAS_PH8, ...CAS_PH9, ...CAS_CH1, ...CAS_CH2, ...CAS_CH3, ...CAS_CH4, ...CAS_CH5 };
/** Scènes d'une notion, dans l'ordre où elles ont été écrites. */
export const casOf = (n: ScienceName): ScienceName[] => (CAS[n] ?? []).map((_, i) => `cas-${n}-${i + 1}` as const);
const cas = Object.fromEntries(Object.entries(CAS).flatMap(([n, list]) => {
  if (!isNotion(n)) throw new Error(`Scènes d'une notion inconnue : ${n}`);
  return list.map((gen, i): [string, SciDef] => [`cas-${n}-${i + 1}`, { fr: ALL[n].fr, en: ALL[n].en, gen }]);
}));

export const SCI_QUESTS: Readonly<Record<string, SciQuest>> = { ...QUETES_PHYSIQUE, ...QUETES_CHIMIE };
/** Les cinq étapes d'une quête : « quete-sc-puits-1 » à « quete-sc-puits-5 ». */
export const questStep = (q: string, i: number): ScienceName => `quete-sc-${q}-${i}`;
const quetes = Object.fromEntries(Object.entries(SCI_QUESTS).flatMap(([q, x]) => ([0, 1, 2, 3, 4] as const).map((i): [string, SciDef] => {
  const n = x.notions[i];
  if (!isNotion(n)) throw new Error(`Quête ${q} : notion inconnue ${n}`);
  return [questStep(q, i + 1), { fr: ALL[n].fr, en: ALL[n].en, gen: (r, d, c) => x.steps(r, d, c)[i] }];
})));

export const SCIENCES: Record<ScienceName, SciDef> = { ...ALL, ...cas, ...quetes };
export const SCIENCE_NAMES = Object.keys(SCIENCES) as ScienceName[];
