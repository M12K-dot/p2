/** Les listes fermées des quinze modes. Leurs noms sont dans l'interface, dans le même ordre. */
/** Les trois sommes qu'on peut placer. */
export const PLACES = [10, 25, 50] as const;
export const BATEAUX = ["barge", "voilier", "navire"] as const;
export const TACHES = ["trier", "porter", "reparer", "compter"] as const;
/** Les taux et les plafonds qu'un banquier peut afficher. */
export const TAUX = [10, 25, 40] as const, SOMMES = [20, 40, 60] as const;
export const VALEURS = [5, 10, 15, 25, 40, 60] as const;
export const PILIERS = ["port", "atelier", "marche"] as const;
/** Six maisons fictives. */
export const MAISONS = ["moulin", "pirogues", "verrerie", "fonderie", "imprimerie", "grenier"] as const;
/** À partir de ces dettes, le plus grand pas permis baisse d'un cran. */
export const CHARGES = [40, 75, 110] as const;
