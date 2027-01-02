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
// sous-système anglophone
import { ENGLISH_F1 } from "./english-f1";
import { ENGLISH_F2 } from "./english-f2";
import { ENGLISH_F3 } from "./english-f3";
import { ENGLISH_F4 } from "./english-f4";
import { ENGLISH_F5 } from "./english-f5";
import { ENGLISH_L6 } from "./english-l6";
import { ENGLISH_U6 } from "./english-u6";
import { FRENCH_F1 } from "./french-f1";
import { FRENCH_F2 } from "./french-f2";
import { FRENCH_F3 } from "./french-f3";
import { FRENCH_F4 } from "./french-f4";
import { FRENCH_F5 } from "./french-f5";
import { FRENCH_L6 } from "./french-l6";
import { FRENCH_U6 } from "./french-u6";
import { HISTORY_F1 } from "./history-f1";
import { HISTORY_F2 } from "./history-f2";
import { HISTORY_F3 } from "./history-f3";
import { HISTORY_F4 } from "./history-f4";
import { HISTORY_F5 } from "./history-f5";
import { HISTORY_L6 } from "./history-l6";
import { HISTORY_U6 } from "./history-u6";
import { GEOGRAPHY_F1 } from "./geography-f1";
import { GEOGRAPHY_F2 } from "./geography-f2";
import { GEOGRAPHY_F3 } from "./geography-f3";
import { GEOGRAPHY_F4 } from "./geography-f4";
import { GEOGRAPHY_F5 } from "./geography-f5";
import { GEOGRAPHY_L6 } from "./geography-l6";
import { GEOGRAPHY_U6 } from "./geography-u6";
import { CITIZENSHIP_F1 } from "./citizenship-f1";
import { CITIZENSHIP_F2 } from "./citizenship-f2";
import { CITIZENSHIP_F3 } from "./citizenship-f3";
import { CITIZENSHIP_F4 } from "./citizenship-f4";
import { CITIZENSHIP_F5 } from "./citizenship-f5";
import { BIOLOGY_F1 } from "./biology-f1";
import { BIOLOGY_F2 } from "./biology-f2";
import { BIOLOGY_F3 } from "./biology-f3";
import { BIOLOGY_F4 } from "./biology-f4";
import { BIOLOGY_F5 } from "./biology-f5";
import { BIOLOGY_L6 } from "./biology-l6";
import { BIOLOGY_U6 } from "./biology-u6";
import { COMPUTER_F1 } from "./computer-f1";
import { COMPUTER_F2 } from "./computer-f2";
import { COMPUTER_F3 } from "./computer-f3";
import { COMPUTER_F4 } from "./computer-f4";
import { COMPUTER_F5 } from "./computer-f5";
import { COMPUTER_L6 } from "./computer-l6";
import { COMPUTER_U6 } from "./computer-u6";
import { ECONOMICS_F3 } from "./economics-f3";
import { ECONOMICS_F4 } from "./economics-f4";
import { ECONOMICS_F5 } from "./economics-f5";
import { ECONOMICS_L6 } from "./economics-l6";
import { ECONOMICS_U6 } from "./economics-u6";
import { LITERATURE_F3 } from "./literature-f3";
import { LITERATURE_F4 } from "./literature-f4";
import { LITERATURE_F5 } from "./literature-f5";
import { LITERATURE_L6 } from "./literature-l6";
import { LITERATURE_U6 } from "./literature-u6";
import { PHILOSOPHY_L6 } from "./philosophy-l6";
import { PHILOSOPHY_U6 } from "./philosophy-u6";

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
  ENGLISH_F1, ENGLISH_F2, ENGLISH_F3, ENGLISH_F4, ENGLISH_F5, ENGLISH_L6, ENGLISH_U6,
  FRENCH_F1, FRENCH_F2, FRENCH_F3, FRENCH_F4, FRENCH_F5, FRENCH_L6, FRENCH_U6,
  HISTORY_F1, HISTORY_F2, HISTORY_F3, HISTORY_F4, HISTORY_F5, HISTORY_L6, HISTORY_U6,
  GEOGRAPHY_F1, GEOGRAPHY_F2, GEOGRAPHY_F3, GEOGRAPHY_F4, GEOGRAPHY_F5, GEOGRAPHY_L6, GEOGRAPHY_U6,
  CITIZENSHIP_F1, CITIZENSHIP_F2, CITIZENSHIP_F3, CITIZENSHIP_F4, CITIZENSHIP_F5,
  BIOLOGY_F1, BIOLOGY_F2, BIOLOGY_F3, BIOLOGY_F4, BIOLOGY_F5, BIOLOGY_L6, BIOLOGY_U6,
  COMPUTER_F1, COMPUTER_F2, COMPUTER_F3, COMPUTER_F4, COMPUTER_F5, COMPUTER_L6, COMPUTER_U6,
  ECONOMICS_F3, ECONOMICS_F4, ECONOMICS_F5, ECONOMICS_L6, ECONOMICS_U6,
  LITERATURE_F3, LITERATURE_F4, LITERATURE_F5, LITERATURE_L6, LITERATURE_U6,
  PHILOSOPHY_L6, PHILOSOPHY_U6,
].filter((x) => Object.keys(x.defs).length);
