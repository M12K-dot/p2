/** Préfixe commun aux chapitres et aux jeux de l'arcade ; il évite toute collision avec le contenu déjà en base. */
export const ARCADE_PREFIX = "jeux-";
/** Chapitres d'entraînement ajoutés au programme (cartes mémo, étapes, calcul mental) : ils aident à ouvrir le boss, sans jamais relever le nombre de jeux à gagner. */
export const isExtraChapter = (slug: string) => /^jeux-(memo|defis)(-|$)/.test(slug);
export const isMemoChapter = (slug: string) => /^jeux-memo(-|$)/.test(slug);
