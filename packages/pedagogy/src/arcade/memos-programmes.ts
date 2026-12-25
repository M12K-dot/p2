/** Mémos des compétences ajoutées pour couvrir chaque leçon des programmes (gen-programmes.ts). */
import type { Memo } from "./memos";
import type { programmes } from "./gen-programmes";

export const PROG_MEMOS: Record<keyof typeof programmes, Memo> = {
  "figures-planes": {
    tips: [["image", "Range les quadrilatères en arbre : le parallélogramme en haut, le rectangle et le losange dessous, le carré tout en bas.", "Draw quadrilaterals as a family tree: parallelogram at the top, rectangle and rhombus below, square at the bottom."], ["contraste", "Losange : 4 côtés égaux. Rectangle : 4 angles droits. Le carré a les deux.", "Rhombus: 4 equal sides. Rectangle: 4 right angles. The square has both."]],
    cards: [["Parallélogramme : diagonales égales, non perpendiculaires", "rectangle", "Parallelogram: equal, non-perpendicular diagonals", "rectangle"], ["Parallélogramme : diagonales perpendiculaires, non égales", "losange", "Parallelogram: perpendicular, unequal diagonals", "rhombus"], ["Parallélogramme : diagonales égales et perpendiculaires", "carré", "Parallelogram: equal and perpendicular diagonals", "square"], ["3 côtés égaux", "triangle équilatéral", "3 equal sides", "equilateral triangle"], ["Exactement 2 côtés égaux", "triangle isocèle", "Exactly 2 equal sides", "isosceles triangle"]],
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

  "valeur-absolue": {
    tips: [["image", "|x − a| est la distance entre x et a sur la droite graduée : mesure-la avec tes doigts.", "|x − a| is the distance between x and a on the number line: measure it with your fingers."], ["contraste", "|x − a| ≤ r : un seul morceau autour de a. |x − a| ≥ r : deux morceaux, loin de a.", "|x − a| ≤ r: one piece around a. |x − a| ≥ r: two pieces, far from a."]],
    cards: [["|−7|", "7"], ["|x − 2| = 3", "x = −1 ou x = 5", "|x − 2| = 3", "x = −1 or x = 5"], ["|x| ≤ 4", "[−4 ; 4]"], ["|x − 1| < 2", "]−1 ; 3["], ["|x| = −1", "aucune solution", "|x| = −1", "no solution"]],
  },
  regionnement: {
    tips: [["test", "Teste l'origine O(0 ; 0) : si elle vérifie l'inégalité, son côté de la droite est le bon.", "Test the origin O(0, 0): if it satisfies the inequality, its side of the line is the right one."], ["image", "y > ax + b : la région au-dessus de la droite. y < ax + b : en dessous.", "y > ax + b: the region above the line. y < ax + b: below it."]],
    cards: [["y > 2x + 1", "au-dessus de la droite", "y > 2x + 1", "above the line"], ["y ≤ x", "sur ou sous la droite y = x", "y ≤ x", "on or below the line y = x"], ["x ≥ 0", "à droite de l'axe des ordonnées", "x ≥ 0", "right of the y-axis"], ["Point solution d'un système", "vérifie toutes les inégalités", "Point solving a system", "satisfies every inequality"]],
  },
  "ecart-type": {
    tips: [["phrase", "Variance : la moyenne des carrés des écarts. Écart type : sa racine.", "Variance: the mean of the squared deviations. Standard deviation: its square root."], ["test", "Les écarts à la moyenne s'annulent toujours : leur somme vaut 0.", "Deviations from the mean always cancel out: they add up to 0."]],
    cards: [["Écart type", "√variance", "Standard deviation", "√variance"], ["Somme des écarts à la moyenne", "0", "Sum of the deviations from the mean", "0"], ["Variance de 8 ; 10 ; 12", "8/3", "Variance of 8, 10, 12", "8/3"], ["Écart type nul : que dire des valeurs ?", "elles sont toutes égales", "Standard deviation zero: what about the values?", "they are all equal"]],
  },
  parite: {
    tips: [["image", "Paire : la courbe se plie le long de l'axe des ordonnées. Impaire : elle tourne d'un demi-tour autour de l'origine.", "Even: the graph folds onto itself along the y-axis. Odd: it maps onto itself by a half turn about the origin."], ["astuce", "Polynôme : que des puissances paires, il est pair ; que des impaires, il est impair.", "A polynomial with only even powers is even; with only odd powers it is odd."]],
    cards: [["f(−x) = f(x)", "f paire", "f(−x) = f(x)", "f even"], ["f(−x) = −f(x)", "f impaire", "f(−x) = −f(x)", "f odd"], ["f(x) = x² + 1 : f(−x)", "x² + 1", "f(x) = x² + 1: f(−x)", "x² + 1"], ["f(x) = x³ − x : f(−x)", "−x³ + x", "f(x) = x³ − x: f(−x)", "−x³ + x"], ["x² + x", "ni paire ni impaire", "x² + x", "neither"]],
  },
  barycentre: {
    tips: [["image", "Le barycentre est le point d'équilibre d'une balançoire : il penche vers le poids le plus lourd.", "The barycentre is the balance point of a seesaw: it leans towards the heavier weight."], ["phrase", "Coordonnées de G : la moyenne pondérée des coordonnées.", "G's coordinates: the weighted mean of the coordinates."]],
    cards: [["Barycentre de A(1) et B(1)", "milieu de [AB]", "Barycentre of A(1) and B(1)", "midpoint of [AB]"], ["x de G pour A(α), B(β)", "(αxA + βxB)/(α + β)", "x of G for A(α), B(β)", "(αxA + βxB)/(α + β)"], ["Condition d'existence", "α + β ≠ 0", "Condition for it to exist", "α + β ≠ 0"], ["A(3), B(1) : G est plus près de", "A", "A(3), B(1): G is nearer to", "A"]],
  },
  transformations: {
    tips: [["geste", "Pour un quart de tour, fais tourner ta feuille de 90° autour du centre et suis le point.", "For a quarter turn, rotate your sheet 90° about the centre and follow the point."], ["phrase", "Un quart de tour direct autour de O : (x ; y) devient (−y ; x).", "A quarter turn anticlockwise about O: (x, y) becomes (−y, x)."]],
    cards: [["Symétrie de centre O", "(x ; y) → (−x ; −y)", "Half turn about O", "(x ; y) → (−x ; −y)"], ["Quart de tour direct, centre O", "(x ; y) → (−y ; x)", "Quarter turn anticlockwise about O", "(x ; y) → (−y ; x)"], ["Symétrie d'axe x = 0", "(x ; y) → (−x ; y)", "Reflection in x = 0", "(x ; y) → (−x ; y)"], ["Translation de vecteur u(a ; b)", "(x ; y) → (x + a ; y + b)", "Translation by u(a ; b)", "(x ; y) → (x + a ; y + b)"]],
  },
  "fonction-rationnelle": {
    tips: [["contraste", "Asymptote verticale : là où le dénominateur s'annule. Horizontale : la limite à l'infini.", "Vertical asymptote: where the denominator is zero. Horizontal: the limit at infinity."], ["astuce", "Pour (ax + b)/(cx + d), l'asymptote horizontale est y = a/c : compare les termes en x.", "For (ax + b)/(cx + d), the horizontal asymptote is y = a/c: compare the x terms."]],
    cards: [["Asymptote verticale de 1/(x − 3)", "x = 3", "Vertical asymptote of 1/(x − 3)", "x = 3"], ["Asymptote horizontale de (2x + 1)/(x − 1)", "y = 2", "Horizontal asymptote of (2x + 1)/(x − 1)", "y = 2"], ["Centre de symétrie d'une homographie", "point où se coupent les asymptotes", "Centre of symmetry of (ax + b)/(cx + d)", "where the asymptotes meet"], ["Asymptote oblique de x + 2 + 1/x", "y = x + 2", "Oblique asymptote of x + 2 + 1/x", "y = x + 2"]],
  },
  sphere: {
    tips: [["lien", "Même idée que le cercle, avec une troisième coordonnée : (x − a)² + (y − b)² + (z − c)² = R².", "The same idea as a circle, with a third coordinate: (x − a)² + (y − b)² + (z − c)² = R²."], ["image", "Un plan coupe une orange en tranche ronde : rayon de la tranche par Pythagore, r² = R² − d².", "A plane slices an orange into a round slice: its radius by Pythagoras, r² = R² − d²."]],
    cards: [["Centre de (x − 1)² + y² + (z + 2)² = 9", "(1 ; 0 ; −2)", "Centre of (x − 1)² + y² + (z + 2)² = 9", "(1 ; 0 ; −2)"], ["Rayon de x² + y² + z² = 16", "4", "Radius of x² + y² + z² = 16", "4"], ["Rayon du cercle de section", "√(R² − d²)", "Radius of the cross-section circle", "√(R² − d²)"], ["Plan à distance d > R du centre", "ne coupe pas la sphère", "Plane further than R from the centre", "misses the sphere"]],
  },
  rentabilite: {
    tips: [["phrase", "Bénéfice = recette − coût. Au seuil de rentabilité, le bénéfice vaut zéro.", "Profit = revenue − cost. At the break-even point the profit is zero."], ["histoire", "La vendeuse de beignets paie d'abord sa place au marché : chaque beignet vendu en rembourse un peu, jusqu'au seuil.", "The doughnut seller first pays for her market stall: each doughnut sold pays back a little, until break-even."]],
    cards: [["Recette", "prix × quantité", "Revenue", "price × quantity"], ["Seuil de rentabilité", "frais fixes ÷ (prix − coût unitaire)", "Break-even quantity", "fixed costs ÷ (price − unit cost)"], ["Bénéfice maximal", "là où B′(q) = 0", "Greatest profit", "where B′(q) = 0"], ["Bénéfice négatif", "une perte", "Negative profit", "a loss"]],
  },
  tvi: {
    tips: [["image", "Une route continue qui part sous la rivière et arrive au-dessus traverse forcément le pont : f passe par la valeur k.", "A continuous road that starts below the river and ends above must cross it: f passes through the value k."], ["test", "Sur un morceau où f est monotone, regarde si k est entre les deux valeurs des bords.", "On a piece where f is monotonic, check whether k lies between the two end values."]],
    cards: [["f continue, f(a) < 0 < f(b)", "f s'annule entre a et b", "f continuous, f(a) < 0 < f(b)", "f has a root between a and b"], ["f strictement monotone en plus : combien de solutions ?", "une seule solution", "f strictly monotonic as well: how many solutions?", "exactly one solution"], ["k hors des valeurs de f", "aucune solution", "k outside the values of f", "no solution"], ["Encadrer α", "chercher un changement de signe", "To trap α", "look for a sign change"]],
  },
  "suite-limite": {
    tips: [["contraste", "qⁿ fond vers 0 quand −1 < q < 1, et s'envole quand q > 1.", "qⁿ shrinks to 0 when −1 < q < 1, and shoots up when q > 1."], ["astuce", "Une suite uₙ₊₁ = f(uₙ) qui converge tend vers un point fixe : résous ℓ = f(ℓ).", "A sequence uₙ₊₁ = f(uₙ) that converges tends to a fixed point: solve ℓ = f(ℓ)."]],
    cards: [["Limite de (1/2)ⁿ quand n → +∞", "0", "Limit of (1/2)ⁿ as n → +∞", "0"], ["Limite de 3ⁿ quand n → +∞", "+∞", "Limit of 3ⁿ as n → +∞", "+∞"], ["uₙ₊₁ − uₙ > 0", "suite croissante", "uₙ₊₁ − uₙ > 0", "increasing sequence"], ["Suite croissante et majorée", "converge", "Increasing and bounded above", "converges"]],
  },
  "racines-complexes": {
    tips: [["phrase", "Δ négatif ? Pas de panique : √(−Δ) devient i√(−Δ), et les deux solutions sont conjuguées.", "Negative Δ? No problem: √(−Δ) becomes i√(−Δ), and the two solutions are conjugates."], ["image", "Les racines n-ièmes forment un polygone régulier posé sur un cercle.", "The nth roots form a regular polygon sitting on a circle."]],
    cards: [["Solutions si Δ < 0", "(−b ± i√(−Δ))/2a", "Solutions if Δ < 0", "(−b ± i√(−Δ))/2a"], ["z² + 1 = 0", "z = i ou z = −i", "z² + 1 = 0", "z = i or z = −i"], ["Nombre de solutions de zⁿ = a, avec a ≠ 0", "n", "Number of solutions of zⁿ = a, with a ≠ 0", "n"], ["Module des solutions de z³ = 8", "2", "Modulus of the solutions of z³ = 8", "2"]],
  },
  similitude: {
    tips: [["phrase", "z′ = az + b : le module de a donne le rapport, son argument donne l'angle.", "z′ = az + b: the modulus of a gives the ratio, its argument gives the angle."], ["test", "Le centre ne bouge pas : vérifie que ω = aω + b.", "The centre does not move: check that ω = aω + b."]],
    cards: [["Rapport de z′ = 2iz", "2", "Ratio of z′ = 2iz", "2"], ["Angle de z′ = 2iz", "90°", "Angle of z′ = 2iz", "90°"], ["Centre de z′ = az + b", "b/(1 − a)", "Centre of z′ = az + b", "b/(1 − a)"], ["a réel positif, a ≠ 1", "homothétie", "a positive real, a ≠ 1", "enlargement"], ["|a| = 1, avec a ≠ 1", "rotation", "|a| = 1, with a ≠ 1", "rotation"]],
  },
  "plans-3d": {
    tips: [["lien", "Les coefficients de x, y et z dans l'équation du plan sont les coordonnées d'un vecteur normal.", "The coefficients of x, y and z in the equation of a plane are a normal vector."], ["astuce", "Distance d'un point au plan : remplace ses coordonnées, puis divise par la norme du vecteur normal.", "Distance from a point to a plane: substitute its coordinates, then divide by the length of the normal vector."]],
    cards: [["Vecteur normal de 2x − y + 3z = 5", "(2 ; −1 ; 3)", "Normal vector of 2x − y + 3z = 5", "(2 ; −1 ; 3)"], ["Distance de M au plan", "|axM + byM + czM + d|/√(a² + b² + c²)", "Distance from M to the plane", "|axM + byM + czM + d|/√(a² + b² + c²)"], ["Point dans le plan", "ses coordonnées vérifient l'équation", "Point in the plane", "its coordinates satisfy the equation"], ["Norme de (1 ; 2 ; 2)", "3", "Length of (1 ; 2 ; 2)", "3"]],
  },
  bezout: {
    tips: [["phrase", "Bézout : a et b sont premiers entre eux si et seulement si au + bv = 1 a une solution.", "Bezout: a and b are coprime exactly when au + bv = 1 has a solution."], ["rythme", "Gauss : si a divise bc et n'a rien en commun avec b, alors a divise c.", "Gauss: if a divides bc and shares no factor with b, then a divides c."]],
    cards: [["PGCD(a ; b) = 1", "a et b premiers entre eux", "HCF(a, b) = 1", "a and b coprime"], ["3u + 5v = 1", "u = 2, v = −1"], ["ax + by = 1 : x avance de", "b à chaque pas", "ax + by = 1: x moves by", "b each step"], ["PGCD(12 ; 18)", "6", "HCF(12, 18)", "6"]],
  },
  "noyau-image": {
    tips: [["phrase", "Noyau : tout ce que f écrase sur zéro. Image : tout ce que f peut atteindre.", "Kernel: everything f squashes to zero. Image: everything f can reach."], ["test", "Dans le plan : dim Ker f + dim Im f = 2. Déterminant non nul : noyau réduit à 0.", "In the plane: dim Ker f + dim Im f = 2. Non-zero determinant: the kernel is just 0."]],
    cards: [["u dans le noyau", "f(u) = 0", "u in the kernel", "f(u) = 0"], ["Déterminant non nul", "f bijective", "Non-zero determinant", "f bijective"], ["Théorème du rang, plan", "dim Ker + dim Im = 2", "Rank theorem in the plane", "dim Ker + dim Im = 2"], ["Rang de f", "dim Im f", "Rank of f", "dim Im f"]],
  },
  graphes: {
    tips: [["astuce", "Chaque arête a deux bouts : la somme des degrés vaut deux fois le nombre d'arêtes.", "Each edge has two ends: the degrees add up to twice the number of edges."], ["rythme", "Zéro sommet impair : un cycle. Deux sommets impairs : une chaîne. Plus : rien.", "No odd vertex: a circuit. Two odd vertices: a trail. More: neither."]],
    cards: [["Somme des degrés", "2 × nombre d'arêtes", "Sum of the degrees", "2 × number of edges"], ["Tous les degrés pairs (connexe)", "cycle eulérien", "Every degree even (connected)", "Euler circuit"], ["2 sommets impairs : une chaîne eulérienne part de", "l'un des deux sommets impairs", "2 odd vertices: an Euler trail starts at", "one of the two odd vertices"], ["Coefficient (i, j) de M²", "chaînes de longueur 2", "Entry (i, j) of M²", "walks of length 2"]],
  },
};
