/** Lecture d'une page d'épreuve en image. Chargé seulement quand un élève ajoute une photo ou un scan. */
export { type Boite, type Gris, agrandir, dessiner, forces, preparer } from "./image";
export { type Ligne, type Mot, lecteur } from "./lecteur";
export { type Modele, signes } from "./signes";
export { type Couche, type Doute, aRelire, couche, texteImage } from "./couche";
export { accorder, motsA } from "./accord";
export { NETTOYAGES, type Suites, choisir, vraisemblance } from "./choix";
export { type Source, lirePage } from "./lire";
