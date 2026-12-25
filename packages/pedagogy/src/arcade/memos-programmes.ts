/** Mémos des compétences ajoutées pour couvrir chaque leçon des programmes (gen-programmes.ts). */
import type { Memo } from "./memos";
import type { programmes } from "./gen-programmes";

export const PROG_MEMOS: Record<keyof typeof programmes, Memo> = {
  "figures-planes": {
    tips: [["image", "Range les quadrilatères en arbre : le parallélogramme en haut, le rectangle et le losange dessous, le carré tout en bas.", "Draw quadrilaterals as a family tree: parallelogram at the top, rectangle and rhombus below, square at the bottom."], ["contraste", "Losange : 4 côtés égaux. Rectangle : 4 angles droits. Le carré a les deux.", "Rhombus: 4 equal sides. Rectangle: 4 right angles. The square has both."]],
    cards: [["Diagonales de même longueur", "rectangle", "Diagonals of equal length", "rectangle"], ["Diagonales perpendiculaires", "losange", "Perpendicular diagonals", "rhombus"], ["Diagonales égales et perpendiculaires", "carré", "Equal and perpendicular diagonals", "square"], ["3 côtés égaux", "triangle équilatéral", "3 equal sides", "equilateral triangle"], ["Exactement 2 côtés égaux", "triangle isocèle", "Exactly 2 equal sides", "isosceles triangle"]],
  },
  "fraction-rationnelle": {
    tips: [["phrase", "On ne divise jamais par zéro : le dénominateur interdit une valeur, le numérateur jamais.", "Never divide by zero: the denominator rules out a value, the numerator never does."], ["astuce", "Avant de simplifier, factorise le haut : on ne barre que des facteurs, jamais des termes.", "Before cancelling, factorise the top: you only cross out factors, never terms."]],
    cards: [["(x² − 9)/(x − 3)", "x + 3, pour x ≠ 3", "(x² − 9)/(x − 3)", "x + 3, for x ≠ 3"], ["Valeur interdite de 1/(x + 2)", "x = −2", "Excluded value of 1/(x + 2)", "x = −2"], ["(x + 1)²/(x + 1)", "x + 1, pour x ≠ −1", "(x + 1)²/(x + 1)", "x + 1, for x ≠ −1"], ["(2x + 4)/(x + 2)", "2, pour x ≠ −2", "(2x + 4)/(x + 2)", "2, for x ≠ −2"]],
  },
  frequences: {
    tips: [["phrase", "Effectif : combien. Fréquence : quelle part du total.", "Frequency: how many. Relative frequency: what share of the total."], ["test", "La somme des fréquences vaut toujours 100 % : vérifie-le en fin de tableau.", "Relative frequencies always add up to 100%: check it at the end of the table."]],
    cards: [["Fréquence d'une valeur", "effectif ÷ effectif total", "Relative frequency of a value", "frequency ÷ total"], ["Somme des fréquences", "100 %", "Sum of relative frequencies", "100 %"], ["Dernier effectif cumulé croissant", "l'effectif total", "Last cumulative frequency", "the total"], ["Fréquence de 5 sur 20", "25 %", "Relative frequency of 5 out of 20", "25 %"]],
  },
  "droites-remarquables": {
    tips: [["contraste", "Médiane : un sommet et un milieu. Hauteur : un sommet et un angle droit. Médiatrice : un milieu et un angle droit.", "Median: a vertex and a midpoint. Altitude: a vertex and a right angle. Perpendicular bisector: a midpoint and a right angle."], ["image", "Le centre de gravité est le point d'équilibre : pose le triangle sur un crayon à cet endroit, il tient.", "The centroid is the balancing point: rest the triangle on a pencil there and it stays level."]],
    cards: [["Les médianes se coupent au", "centre de gravité", "The medians meet at the", "centroid"], ["Les médiatrices se coupent au", "centre du cercle circonscrit", "The perpendicular bisectors meet at the", "circumcentre"], ["Les hauteurs se coupent à l'", "orthocentre", "The altitudes meet at the", "orthocentre"], ["Segment des milieux de deux côtés", "moitié du troisième côté", "Segment joining two midpoints", "half the third side"], ["Position de G sur la médiane [AI]", "AG = 2/3 de AI", "Where G is on median [AI]", "AG = 2/3 of AI"]],
  },
  homothetie: {
    tips: [["geste", "Pose une règle sur O et A, puis reporte k fois la longueur OA ; si k est négatif, passe de l'autre côté de O.", "Lay a ruler through O and A, then mark k times the length OA; if k is negative, go past O to the other side."], ["lien", "Une homothétie de rapport −1, c'est une symétrie de centre O.", "An enlargement with scale factor −1 is a half turn about O."]],
    cards: [["Rapport k = 2 : longueurs", "× 2", "Scale factor 2: lengths", "× 2"], ["Rapport k = 2 : aires", "× 4", "Scale factor 2: areas", "× 4"], ["Rapport k = −1", "symétrie de centre O", "Scale factor −1", "half turn about O"], ["Vecteur OA′", "k × vecteur OA", "Vector OA′", "k × vector OA"]],
  },
  reduction: {
    tips: [["rythme", "Longueur k, aire k au carré, volume k au cube : une dimension, deux, trois.", "Length k, area k squared, volume k cubed: one dimension, two, three."], ["test", "Une réduction donne toujours un résultat plus petit : si ta réponse grandit, tu as divisé au lieu de multiplier.", "A reduction always gives something smaller: if your answer grows, you divided instead of multiplying."]],
    cards: [["Longueurs, rapport k", "× k", "Lengths, scale factor k", "× k"], ["Aires, rapport k", "× k²", "Areas, scale factor k", "× k²"], ["Volumes, rapport k", "× k³", "Volumes, scale factor k", "× k³"], ["Volume, rapport 1/2", "÷ 8", "Volume, scale factor 1/2", "÷ 8"], ["Aire, rapport 1/3", "÷ 9", "Area, scale factor 1/3", "÷ 9"]],
  },
  "positions-espace": {
    tips: [["image", "Pense à deux crayons qui ne se touchent jamais : soit ils sont côte à côte (parallèles), soit l'un passe au-dessus de l'autre (non coplanaires).", "Picture two pencils that never touch: either side by side (parallel) or one passing over the other (skew)."], ["test", "Cherche un plan qui contient les deux droites : s'il n'existe pas, elles sont non coplanaires.", "Look for a plane holding both lines: if there is none, they are skew."]],
    cards: [["Deux droites coplanaires sans point commun", "parallèles", "Coplanar lines with no common point", "parallel"], ["Deux droites avec un seul point commun", "sécantes", "Lines with exactly one common point", "intersecting"], ["Aucun plan ne contient les deux droites", "non coplanaires", "No plane holds both lines", "skew"], ["Parallèle à une droite du plan", "parallèle au plan, ou dedans", "Parallel to a line of the plane", "parallel to the plane, or in it"], ["Un seul point commun avec un plan", "sécante au plan", "Exactly one point in common with a plane", "meets the plane"]],
  },
  relevements: {
    tips: [["geste", "Pose ton doigt sur le nord et tourne dans le sens des aiguilles d'une montre jusqu'à la direction voulue.", "Put your finger on north and turn clockwise until you reach the direction."], ["phrase", "Toujours trois chiffres : 45° s'écrit 045°.", "Always three figures: 45° is written 045°."]],
    cards: [["Est", "090°", "East", "090°"], ["Sud-ouest", "225°", "South-west", "225°"], ["Relèvement retour de 070°", "250°", "Back bearing of 070°", "250°"], ["Relèvement retour de 300°", "120°", "Back bearing of 300°", "120°"], ["Nord-ouest", "315°", "North-west", "315°"]],
  },
  "arc-secteur": {
    tips: [["phrase", "Un secteur, c'est une part de pizza : angle sur 360, fois le cercle entier.", "A sector is a slice of pizza: angle over 360, times the whole circle."], ["contraste", "Arc : une longueur, avec 2πr. Aire : une surface, avec πr².", "Arc: a length, using 2πr. Area: a surface, using πr²."]],
    cards: [["Longueur d'un arc d'angle θ", "θ/360 × 2πr", "Arc length, angle θ", "θ/360 × 2πr"], ["Aire d'un secteur d'angle θ", "θ/360 × πr²", "Area of a sector, angle θ", "θ/360 × πr²"], ["Quart de cercle", "angle de 90°", "Quarter circle", "angle of 90°"], ["Périmètre d'un secteur", "arc + 2 rayons", "Perimeter of a sector", "arc + 2 radii"]],
  },
};
