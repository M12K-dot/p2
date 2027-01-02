/** Class 6 : les fiches écrites en anglais, dans l'ordre du site. */
import { EN_CITIZENSHIP, EN_GEOGRAPHY, EN_HISTORY } from "./en-social";
import { EN_SCIENCES } from "./en-sciences";
import { EN_FRENCH } from "./en-french";
import { EN_ARTS, EN_CULTURE, EN_ICT, EN_SPORT } from "./en-ict-arts";
import { EN_ENGLISH } from "./en-english";
import type { Fiches } from "./fiches";

export const FSLC: readonly Fiches[] = [EN_SCIENCES, EN_ENGLISH, EN_FRENCH, EN_HISTORY, EN_GEOGRAPHY, EN_CITIZENSHIP, EN_ICT, EN_ARTS, EN_SPORT, EN_CULTURE];
