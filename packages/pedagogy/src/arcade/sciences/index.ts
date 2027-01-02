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
import { SUITE_PH1 } from "./cas/suite-ph1";
import { SUITE_PH2 } from "./cas/suite-ph2";
import { SUITE_PH3 } from "./cas/suite-ph3";
import { SUITE_PH4 } from "./cas/suite-ph4";
import { SUITE_PH5 } from "./cas/suite-ph5";
import { SUITE_PH6 } from "./cas/suite-ph6";
import { SUITE_PH7 } from "./cas/suite-ph7";
import { SUITE_PH8 } from "./cas/suite-ph8";
import { SUITE_PH9 } from "./cas/suite-ph9";
import { SUITE_CH1 } from "./cas/suite-ch1";
import { SUITE_CH2 } from "./cas/suite-ch2";
import { SUITE_CH3 } from "./cas/suite-ch3";
import { SUITE_CH4 } from "./cas/suite-ch4";
import { SUITE_CH5 } from "./cas/suite-ch5";
import { type SciQuest } from "./quetes/kit";
import { QUETES_PHYSIQUE } from "./quetes/physique";
import { QUETES_CHIMIE } from "./quetes/chimie";
import { QUETES_PHYSIQUE_SUITE } from "./quetes/physique-suite";
import { QUETES_CHIMIE_SUITE } from "./quetes/chimie-suite";
import { CM1, CM1_CAS } from "./cep/cm1";
import { CM2, CM2_CAS } from "./cep/cm2";
import { CM3, CM3_CAS } from "./cep/cm3";
import { CM4, CM4_CAS } from "./cep/cm4";
import { CM5, CM5_CAS } from "./cep/cm5";
import { CM6, CM6_CAS } from "./cep/cm6";
import { SV1, SV1_CAS } from "./cep/sv1";
import { SV2, SV2_CAS } from "./cep/sv2";
import { SV3, SV3_CAS } from "./cep/sv3";
import { SV4, SV4_CAS } from "./cep/sv4";
import { SV5, SV5_CAS } from "./cep/sv5";
import { SV6, SV6_CAS } from "./cep/sv6";
import { CM7, CM7_CAS } from "./cep/cm7";
import { SV7, SV7_CAS } from "./cep/sv7";
import { MT1, MT1_CAS } from "./cep/mt1";
import { MT2, MT2_CAS } from "./cep/mt2";
import { CX1, CX1_CAS } from "./cep/cx1";
import { CX2, CX2_CAS } from "./cep/cx2";
import { SC1, SC1_CAS } from "./cep/sc1";
import { SC2, SC2_CAS } from "./cep/sc2";
import { SC3, SC3_CAS } from "./cep/sc3";
import { FSLC } from "./cep/fslc";
import { LETTRES } from "./cep/lettres";
import { SECONDAIRE } from "./secondaire";
import { QUETES_CEP_MATHS } from "./cep/quetes-maths";
import { QUETES_CEP_SCIENCES } from "./cep/quetes-sciences";

const LETTRES_DEFS: Record<string, SciDef> = Object.assign({}, ...LETTRES.map((x) => x.defs)), LETTRES_CAS: Scenes = Object.assign({}, ...LETTRES.map((x) => x.scenes));
/** Notion de français, d'histoire, de géographie… : l'exercice est en français (ou dans la langue étudiée) quelle que soit la langue demandée. */
export const isLettres = (n: string): boolean => { const x = n.replace(/^cas-(.+)-\d+$/, "$1"); return Object.hasOwn(LETTRES_DEFS, x) || Object.hasOwn(SECONDAIRE_DEFS, x); };
/** Français, histoire, SVT, informatique… de la 6e à la Terminale : fiches écrites dans une seule langue. */
const SECONDAIRE_DEFS: Record<string, SciDef> = Object.assign({}, ...SECONDAIRE.map((x) => x.defs)), SECONDAIRE_CAS: Scenes = Object.assign({}, ...SECONDAIRE.map((x) => x.scenes));
export const isSecondaire = (n: string): boolean => Object.hasOwn(SECONDAIRE_DEFS, n.replace(/^cas-(.+)-\d+$/, "$1"));
if (Object.keys(SECONDAIRE_DEFS).length !== SECONDAIRE.reduce((n, x) => n + Object.keys(x.defs).length, 0)) throw new Error("Secondaire : deux notions portent le même nom");
/** Class 6, sous-système anglophone : notions que le CM2 ne travaille pas, et fiches écrites en anglais. */
const FSLC_DEFS: Record<string, SciDef> = Object.assign({ ...MT1, ...MT2, ...CX1, ...CX2, ...SC1, ...SC2, ...SC3 }, ...FSLC.map((x) => x.defs)), FSLC_CAS: Scenes = Object.assign({ ...MT1_CAS, ...MT2_CAS, ...CX1_CAS, ...CX2_CAS, ...SC1_CAS, ...SC2_CAS, ...SC3_CAS }, ...FSLC.map((x) => x.scenes));
/** Notion (ou scène) écrite pour Class 6. */
export const isFslc = (n: string): boolean => Object.hasOwn(FSLC_DEFS, n.replace(/^cas-(.+)-\d+$/, "$1"));
/** CM2, préparation au CEP : notions de maths et de sciences du primaire. */
const CEP = { ...CM1, ...CM2, ...CM3, ...CM4, ...CM5, ...CM6, ...SV1, ...SV2, ...SV3, ...SV4, ...SV5, ...SV6, ...LETTRES_DEFS, ...CM7, ...SV7, ...FSLC_DEFS } satisfies Record<string, SciDef>;
const ALL = { ...mesureMeca, ...elec, ...ondesOptique, ...thermoModerne, ...techno, ...chimieMatiere, ...chimieReactions, ...chimiePhysique, ...chimieOrganique, ...complements, ...CEP, ...SECONDAIRE_DEFS } satisfies Record<string, SciDef>;
type BaseScience = keyof typeof ALL & string;
/** Les scènes « en situation » (cas/*.ts) et les étapes de quête (quetes/*.ts) ont un nom formé sur leur notion ou leur histoire. */
export type ScienceName = BaseScience | `cas-${string}` | `quete-sc-${string}`;
export const isNotion = (n: string): n is BaseScience => Object.hasOwn(ALL, n);
export const NOTION_NAMES = Object.keys(ALL) as BaseScience[];

const PREMIERES: Scenes = { ...CAS_MODELE, ...CAS_PH1, ...CAS_PH2, ...CAS_PH3, ...CAS_PH4, ...CAS_PH5, ...CAS_PH6, ...CAS_PH7, ...CAS_PH8, ...CAS_PH9, ...CAS_CH1, ...CAS_CH2, ...CAS_CH3, ...CAS_CH4, ...CAS_CH5, ...CM1_CAS, ...CM2_CAS, ...CM3_CAS, ...CM4_CAS, ...CM5_CAS, ...CM6_CAS, ...SV1_CAS, ...SV2_CAS, ...SV3_CAS, ...SV4_CAS, ...SV5_CAS, ...SV6_CAS, ...LETTRES_CAS, ...CM7_CAS, ...SV7_CAS, ...FSLC_CAS, ...SECONDAIRE_CAS };
/** La suite vient toujours après : le rang d'une scène fait partie de son nom, et les premières sont déjà en ligne. */
const SUITE: Scenes = { ...SUITE_PH1, ...SUITE_PH2, ...SUITE_PH3, ...SUITE_PH4, ...SUITE_PH5, ...SUITE_PH6, ...SUITE_PH7, ...SUITE_PH8, ...SUITE_PH9, ...SUITE_CH1, ...SUITE_CH2, ...SUITE_CH3, ...SUITE_CH4, ...SUITE_CH5 };
const CAS: Scenes = Object.fromEntries([...new Set([...Object.keys(PREMIERES), ...Object.keys(SUITE)])].map((n) => [n, [...(PREMIERES[n] ?? []), ...(SUITE[n] ?? [])]]));
/** Combien de scènes d'une notion étaient dans le premier envoi : le premier jeu « en situation » n'en prend pas d'autres. */
export const premieresOf = (n: ScienceName): number => (PREMIERES[n] ?? []).length;
/** Scènes d'une notion, dans l'ordre où elles ont été écrites. */
export const casOf = (n: ScienceName): ScienceName[] => (CAS[n] ?? []).map((_, i) => `cas-${n}-${i + 1}` as const);
const cas = Object.fromEntries(Object.entries(CAS).flatMap(([n, list]) => {
  if (!isNotion(n)) throw new Error(`Scènes d'une notion inconnue : ${n}`);
  return list.map((gen, i): [string, SciDef] => [`cas-${n}-${i + 1}`, { fr: ALL[n].fr, en: ALL[n].en, gen }]);
}));

export const SCI_QUESTS: Readonly<Record<string, SciQuest>> = { ...QUETES_PHYSIQUE, ...QUETES_CHIMIE, ...QUETES_PHYSIQUE_SUITE, ...QUETES_CHIMIE_SUITE, ...QUETES_CEP_MATHS, ...QUETES_CEP_SCIENCES };
/** Une quête du deuxième envoi : elle se range après tout ce qui est déjà en ligne. */
export const isNewQuest = (q: string): boolean => Object.hasOwn(QUETES_PHYSIQUE_SUITE, q) || Object.hasOwn(QUETES_CHIMIE_SUITE, q);
/** Les cinq étapes d'une quête : « quete-sc-puits-1 » à « quete-sc-puits-5 ». */
export const questStep = (q: string, i: number): ScienceName => `quete-sc-${q}-${i}`;
const quetes = Object.fromEntries(Object.entries(SCI_QUESTS).flatMap(([q, x]) => ([0, 1, 2, 3, 4] as const).map((i): [string, SciDef] => {
  const n = x.notions[i];
  if (!isNotion(n)) throw new Error(`Quête ${q} : notion inconnue ${n}`);
  return [questStep(q, i + 1), { fr: ALL[n].fr, en: ALL[n].en, gen: (r, d, c) => x.steps(r, d, c)[i] }];
})));

export const SCIENCES: Record<ScienceName, SciDef> = { ...ALL, ...cas, ...quetes };
export const SCIENCE_NAMES = Object.keys(SCIENCES) as ScienceName[];
const SUITE_NAMES = new Set<string>([...NOTION_NAMES.flatMap((n) => casOf(n).slice(premieresOf(n))), ...Object.keys(SCI_QUESTS).filter(isNewQuest).flatMap((q) => [1, 2, 3, 4, 5].map((i) => questStep(q, i)))]);
/** Scène ou étape de quête du deuxième envoi. */
export const isSuite = (n: string): boolean => SUITE_NAMES.has(n);
const CEP_NAMES = new Set<string>([...Object.keys(CEP).flatMap((n) => [n, ...casOf(n as ScienceName)]), ...[...Object.keys(QUETES_CEP_MATHS), ...Object.keys(QUETES_CEP_SCIENCES)].flatMap((q) => [1, 2, 3, 4, 5].map((i) => questStep(q, i)))]);
/** Classes du primaire : une école anglophone compte de Class 1 à Class 6. Seuls les textes anglais changent. */
const CLASSES: Record<string, string> = { SIL: "Class 1", CP: "Class 2", CE1: "Class 3", CE2: "Class 4", CM1: "Class 5", CM2: "Class 6" };
const anglophone = <V>(x: V): V => (typeof x === "string" ? x.replace(/\b(SIL|CP|CE1|CE2|CM1|CM2)\b/g, (m) => CLASSES[m]!) : Array.isArray(x) ? x.map(anglophone) : x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, anglophone(v)])) : x) as V;
for (const n of CEP_NAMES) if (!isLettres(n)) { const x = SCIENCES[n as ScienceName]!; SCIENCES[n as ScienceName] = { ...x, gen: (r, d, c) => (c.l === "en" ? anglophone(x.gen(r, d, c)) : x.gen(r, d, c)) }; }
/** Notion, scène ou étape de quête du primaire : CM2 (préparation au CEP) et Class 6. */
export const isCep = (n: string): boolean => CEP_NAMES.has(n);
