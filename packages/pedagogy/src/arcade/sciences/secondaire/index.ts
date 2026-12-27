/** Matières du secondaire autres que les maths, la physique et la chimie : une fiche par classe et par matière. */
import type { Fiches } from "../cep/fiches";
import { FRANCAIS_6E } from "./francais-6e";
import { FRANCAIS_5E } from "./francais-5e";
import { FRANCAIS_4E } from "./francais-4e";
import { FRANCAIS_3E } from "./francais-3e";
import { ANGLAIS_6E } from "./anglais-6e";
import { ANGLAIS_5E } from "./anglais-5e";
import { ANGLAIS_4E } from "./anglais-4e";
import { ANGLAIS_3E } from "./anglais-3e";
import { HISTOIRE_6E } from "./histoire-6e";
import { HISTOIRE_5E } from "./histoire-5e";
import { HISTOIRE_4E } from "./histoire-4e";
import { HISTOIRE_3E } from "./histoire-3e";
import { GEOGRAPHIE_6E } from "./geographie-6e";
import { GEOGRAPHIE_5E } from "./geographie-5e";
import { GEOGRAPHIE_4E } from "./geographie-4e";
import { GEOGRAPHIE_3E } from "./geographie-3e";
import { ECM_6E } from "./ecm-6e";
import { ECM_5E } from "./ecm-5e";
import { ECM_4E } from "./ecm-4e";
import { ECM_3E } from "./ecm-3e";
import { SVT_6E } from "./svt-6e";
import { SVT_5E } from "./svt-5e";
import { SVT_4E } from "./svt-4e";
import { SVT_3E } from "./svt-3e";
import { INFORMATIQUE_6E } from "./informatique-6e";
import { INFORMATIQUE_5E } from "./informatique-5e";
import { INFORMATIQUE_4E } from "./informatique-4e";
import { INFORMATIQUE_3E } from "./informatique-3e";
import { FRANCAIS_2NDE } from "./francais-2nde";
import { FRANCAIS_1RE } from "./francais-1re";
import { FRANCAIS_TLE } from "./francais-tle";
import { ANGLAIS_2NDE } from "./anglais-2nde";
import { ANGLAIS_1RE } from "./anglais-1re";
import { ANGLAIS_TLE } from "./anglais-tle";
import { HISTOIRE_2NDE } from "./histoire-2nde";
import { HISTOIRE_1RE } from "./histoire-1re";
import { HISTOIRE_TLE } from "./histoire-tle";
import { GEOGRAPHIE_2NDE } from "./geographie-2nde";
import { GEOGRAPHIE_1RE } from "./geographie-1re";
import { GEOGRAPHIE_TLE } from "./geographie-tle";
import { ECM_2NDE } from "./ecm-2nde";
import { ECM_1RE } from "./ecm-1re";
import { ECM_TLE } from "./ecm-tle";
import { SVT_2NDE } from "./svt-2nde";
import { SVT_1RE } from "./svt-1re";
import { SVT_1RE_A } from "./svt-1re-a";
import { SVT_TLE } from "./svt-tle";
import { INFORMATIQUE_2NDE } from "./informatique-2nde";
import { INFORMATIQUE_1RE } from "./informatique-1re";
import { INFORMATIQUE_TLE } from "./informatique-tle";
import { PHILOSOPHIE_TLE } from "./philosophie-tle";

export const SECONDAIRE: readonly Fiches[] = [
  FRANCAIS_6E, FRANCAIS_5E, FRANCAIS_4E, FRANCAIS_3E,
  ANGLAIS_6E, ANGLAIS_5E, ANGLAIS_4E, ANGLAIS_3E,
  HISTOIRE_6E, HISTOIRE_5E, HISTOIRE_4E, HISTOIRE_3E,
  GEOGRAPHIE_6E, GEOGRAPHIE_5E, GEOGRAPHIE_4E, GEOGRAPHIE_3E,
  ECM_6E, ECM_5E, ECM_4E, ECM_3E,
  SVT_6E, SVT_5E, SVT_4E, SVT_3E,
  INFORMATIQUE_6E, INFORMATIQUE_5E, INFORMATIQUE_4E, INFORMATIQUE_3E,
  FRANCAIS_2NDE, FRANCAIS_1RE, FRANCAIS_TLE,
  ANGLAIS_2NDE, ANGLAIS_1RE, ANGLAIS_TLE,
  HISTOIRE_2NDE, HISTOIRE_1RE, HISTOIRE_TLE,
  GEOGRAPHIE_2NDE, GEOGRAPHIE_1RE, GEOGRAPHIE_TLE,
  ECM_2NDE, ECM_1RE, ECM_TLE,
  SVT_2NDE, SVT_1RE, SVT_1RE_A, SVT_TLE,
  INFORMATIQUE_2NDE, INFORMATIQUE_1RE, INFORMATIQUE_TLE,
  PHILOSOPHIE_TLE,
].filter((x) => Object.keys(x.defs).length);
