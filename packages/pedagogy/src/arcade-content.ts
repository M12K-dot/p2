/** Contenu des jeux de classe, construit au chargement du module : pour le seed et les tests, pas pour l'application. */
export { ARCADE_CHAPTERS, arcadeSkillCode, type ArcadeChapter, type ArcadeExercise, type ArcadeGame } from "./arcade/build";
import { SCIENCE_CHAPTERS } from "./arcade/sciences/build";
export { SCIENCE_CHAPTERS };
/** Préparation au CEP (CM2, maths et sciences) : même moteur que la physique et la chimie, chargée à part. */
export const CEP_CHAPTERS = SCIENCE_CHAPTERS.filter((c) => c.level === "CM2");
/** Physique, chimie et PCT, de la 4e au supérieur : tout le reste. */
const EXACTES = new Set(["PHYSICS", "CHEMISTRY", "PCT"]);
export const PHYSIQUE_CHIMIE = SCIENCE_CHAPTERS.filter((c) => EXACTES.has(c.subject));
/** Français, langues, histoire, géographie, citoyenneté, SVT, informatique… du collège et du lycée. */
export const SECONDAIRE_CHAPTERS = SCIENCE_CHAPTERS.filter((c) => c.level !== "CM2" && c.level !== "CLASS_6" && !EXACTES.has(c.subject));
/** Class 6, sous-système anglophone : maths, sciences et matières de lettres, chargées à part. */
export const FSLC_CHAPTERS = SCIENCE_CHAPTERS.filter((c) => c.level === "CLASS_6");
export { PROGRAMMES as SCIENCE_PROGRAMMES, type SciClass, type SciLesson } from "./arcade/sciences/programmes";
export { PREPA_HORS_SCIENCES, PREPA_SCIENCES } from "./arcade/sciences/prepa";
