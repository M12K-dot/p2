/** Des affirmations de cours, pour essayer les modes qui en demandent (`facts`). En ligne, elles viennent des exercices de la classe. */
type Fait = { subject: string; topic: string; ask: string; left: string; right: string; wrong: string[] };
const f = (subject: string, topic: string, ask: string, left: string, right: string, ...wrong: string[]): Fait => ({ subject, topic, ask, left, right, wrong });
export const FAITS: Fait[] = [
  f("SCIENCE", "La cellule", "À quoi sert cette partie de la cellule ?", "Le noyau", "Il contient l'information génétique", "Il produit l'énergie de la cellule", "Il protège la cellule du froid"),
  f("MATH", "Les puissances", "Quelle est la valeur de cette expression ?", "2^5", "32", "10", "25", "64"),
  f("HISTORY", "Le Cameroun indépendant", "En quelle année ?", "Indépendance du Cameroun oriental", "1960", "1961", "1972", "1955"),
  f("FRENCH", "La nature des mots", "Dans la phrase « Les enfants jouent souvent dehors », quelle est la nature de ce mot ?", "souvent", "Adverbe", "Adjectif", "Préposition"),
  f("MATH", "Les triangles", "Dans un triangle rectangle, que dit ce théorème ?", "Théorème de Pythagore", "Le carré de l'hypoténuse est la somme des carrés des deux autres côtés", "L'hypoténuse est la somme des deux autres côtés", "Les trois angles du triangle sont égaux"),
  f("SCIENCE", "Les états de la matière", "Comment appelle-t-on ce passage ?", "De l'état liquide à l'état gazeux", "La vaporisation", "La fusion", "La solidification"),
  f("ENGLISH", "Irregular verbs", "What is the past tense of this verb?", "to bring", "brought", "bringed", "brang"),
  f("CIVICS", "Les institutions", "Qui vote ce texte ?", "La loi", "Le Parlement", "Le tribunal", "La commune"),
  f("SCIENCE", "L'électricité", "Dans quelle unité se mesure cette grandeur ?", "L'intensité du courant", "L'ampère", "Le volt", "L'ohm"),
  f("MATH", "Les fractions", "Quel est le résultat ?", "1/2 + 1/4", "3/4", "2/6", "1/6"),
  f("HISTORY", "L'Afrique ancienne", "Qui a fait ce voyage célèbre à La Mecque en 1324 ?", "Empereur du Mali", "Mansa Moussa", "Soundiata Keïta", "Askia Mohammed"),
  f("FRENCH", "Les figures de style", "Quelle est cette figure de style ?", "« Tes yeux sont des étoiles »", "Une métaphore", "Une comparaison", "Une litote"),
  f("SCIENCE", "Le corps humain", "Quel organe fait ce travail ?", "Filtrer le sang", "Les reins", "Les poumons", "L'estomac"),
  f("MATH", "Les angles", "Combien mesure-t-il ?", "Un angle plat", "180°", "90°", "360°"),
  f("ENGLISH", "Opposites", "What is the opposite of this word?", "generous", "stingy", "kind", "brave"),
  f("HISTORY", "Le relief", "Quel est le plus haut sommet ?", "En Afrique de l'Ouest et centrale", "Le mont Cameroun", "Le mont Kenya", "Le pic d'Oku"),
];
