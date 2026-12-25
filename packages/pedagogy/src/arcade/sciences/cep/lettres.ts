/** CM2 : toutes les matières autres que les maths et les sciences, dans l'ordre du site. */
import { ANGLAIS } from "./anglais";
import { ARTS, SPORT } from "./arts-sport";
import { CIVISME, INFORMATIQUE } from "./civisme-tic";
import { CULTURES } from "./cultures";
import type { Fiches } from "./fiches";
import { FRANCAIS } from "./francais";
import { GEOGRAPHIE, HISTOIRE } from "./histoire-geo";

export const LETTRES: readonly Fiches[] = [FRANCAIS, HISTOIRE, GEOGRAPHIE, CIVISME, ANGLAIS, INFORMATIQUE, ARTS, SPORT, CULTURES];
