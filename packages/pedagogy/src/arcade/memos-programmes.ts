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
    cards: [["Asymptote verticale de 1/(x − 3)", "x = 3", "Vertical asymptote of 1/(x − 3)", "x = 3"], ["Asymptote horizontale de (2x + 1)/(x − 1)", "y = 2", "Horizontal asymptote of (2x + 1)/(x − 1)", "y = 2"], ["Centre de symétrie d'une homographie", "point où se coupent les asymptotes", "Centre of symmetry of (ax + b)/(cx + d)", "where the asymptotes meet"], ["Asymptote oblique de x + 2 + 1/x", "y = x + 2", "Oblique asymptote of x + 2 + 1/x", "y = x + 2"], ["Valeur interdite de 1/(x − a)", "x = a", "Excluded value of 1/(x − a)", "x = a"], ["Asymptote verticale de 1/(x − a)", "la droite x = a", "Vertical asymptote of 1/(x − a)", "the line x = a"], ["1/x quand x devient très grand", "tend vers 0", "1/x as x gets very large", "tends to 0"], ["Signe d'un quotient", "règle des signes", "Sign of a quotient", "rule of signs"]],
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
    cards: [["u dans le noyau", "f(u) = 0", "u in the kernel", "f(u) = 0"], ["Déterminant non nul", "f bijective", "Non-zero determinant", "f bijective"], ["Théorème du rang, plan", "dim Ker + dim Im = 2", "Rank theorem in the plane", "dim Ker + dim Im = 2"], ["Rang de f", "dim Im f", "Rank of f", "dim Im f"], ["Noyau de f", "vecteurs envoyés sur 0", "Kernel of f", "vectors sent to 0"], ["Image de f", "vecteurs atteints par f", "Image of f", "vectors reached by f"], ["dim noyau + dim image", "dimension de départ", "dim kernel + dim image", "starting dimension"], ["Noyau réduit à 0", "f injective", "Kernel is only 0", "f is one-to-one"]],
  },
  graphes: {
    tips: [["astuce", "Chaque arête a deux bouts : la somme des degrés vaut deux fois le nombre d'arêtes.", "Each edge has two ends: the degrees add up to twice the number of edges."], ["rythme", "Zéro sommet impair : un cycle. Deux sommets impairs : une chaîne. Plus : rien.", "No odd vertex: a circuit. Two odd vertices: a trail. More: neither."]],
    cards: [["Somme des degrés", "2 × nombre d'arêtes", "Sum of the degrees", "2 × number of edges"], ["Tous les degrés pairs (connexe)", "cycle eulérien", "Every degree even (connected)", "Euler circuit"], ["2 sommets impairs : une chaîne eulérienne part de", "l'un des deux sommets impairs", "2 odd vertices: an Euler trail starts at", "one of the two odd vertices"], ["Coefficient (i, j) de M²", "chaînes de longueur 2", "Entry (i, j) of M²", "walks of length 2"], ["Degré d'un sommet", "nombre d'arêtes qui en partent", "Degree of a vertex", "number of edges at it"], ["Graphe complet à n sommets", "n(n − 1)/2 arêtes", "Complete graph on n vertices", "n(n − 1)/2 edges"], ["Nombre de sommets impairs", "toujours pair", "Number of odd vertices", "always even"], ["Graphe connexe", "une chaîne entre deux sommets", "Connected graph", "a path between any two vertices"]],
  },
  "methodes-numeriques": {
    tips: [["image", "Dichotomie : on coupe en deux et on garde la moitié où la courbe traverse l'axe.", "Bisection: cut in half and keep the half where the curve crosses the axis."], ["phrase", "Newton : on glisse le long de la tangente jusqu'à l'axe, xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ).", "Newton: slide down the tangent to the axis, xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ)."]],
    cards: [["Dichotomie : on garde", "la moitié où f change de signe", "Bisection keeps", "the half where f changes sign"], ["Newton-Raphson", "xₙ − f(xₙ)/f′(xₙ)", "Newton-Raphson", "xₙ − f(xₙ)/f′(xₙ)"], ["Itération x = g(x)", "xₙ₊₁ = g(xₙ)", "Iteration x = g(x)", "xₙ₊₁ = g(xₙ)"], ["Changement de signe sur [a ; b]", "une racine dedans (f continue)", "Sign change on [a, b]", "a root inside (f continuous)"], ["Arrêt de la dichotomie", "intervalle assez petit", "Bisection stops when", "the interval is small enough"], ["Dichotomie : chaque étape", "divise l'intervalle par 2", "Bisection: each step", "halves the interval"], ["Newton part d'une valeur", "proche de la racine", "Newton starts from a value", "close to the root"], ["Point fixe de g", "x tel que g(x) = x", "Fixed point of g", "x with g(x) = x"]],
  },
  "plan-incline": {
    tips: [["image", "Penche la tête avec la pente : g sin α tire le long du plan, g cos α plaque contre lui.", "Tilt your head with the slope: g sin α pulls along it, g cos α presses into it."], ["astuce", "Le frottement vaut μR et s'oppose toujours au mouvement.", "Friction is μR and always acts against the motion."]],
    cards: [["Le long du plan (lisse)", "a = g sin α", "Along a smooth plane", "a = g sin α"], ["Réaction normale", "R = mg cos α", "Normal reaction", "R = mg cos α"], ["Frottement maximal", "F = μR", "Greatest friction", "F = μR"], ["Avec frottement, en descente", "a = g(sin α − μ cos α)", "Sliding down with friction", "a = g(sin α − μ cos α)"]],
  },
  projectile: {
    tips: [["image", "Deux films en même temps : à l'horizontale la vitesse ne change pas, à la verticale g freine.", "Two films at once: across, the speed never changes; up and down, g slows it."], ["rythme", "Monte, s'arrête, redescend : le vol dure deux fois la montée.", "Up, stop, down: the flight lasts twice the climb."]],
    cards: [["Durée du vol", "T = 2u sin α / g", "Time of flight", "T = 2u sin α / g"], ["Hauteur maximale", "H = (u sin α)² / 2g", "Greatest height", "H = (u sin α)² / 2g"], ["Portée", "R = u cos α × T", "Range", "R = u cos α × T"], ["Vitesse horizontale", "u cos α, constante", "Horizontal speed", "u cos α, constant"]],
  },
  "travail-energie": {
    tips: [["phrase", "Une force ne travaille que dans le sens où l'objet avance : W = Fd cos θ.", "A force only works in the direction the object moves: W = Fd cos θ."], ["astuce", "À vitesse constante, la force motrice égale la résistance, donc P = R × v.", "At constant speed the driving force equals the resistance, so P = R × v."]],
    cards: [["Énergie cinétique", "½mv²", "Kinetic energy", "½mv²"], ["Travail d'une force", "Fd cos θ", "Work done by a force", "Fd cos θ"], ["Puissance", "P = Fv", "Power", "P = Fv"], ["Énergie potentielle", "mgh", "Potential energy", "mgh"]],
  },
  "loi-normale": {
    tips: [["image", "La cloche est symétrique : ce qui dépasse à droite de z vaut ce qui dépasse à gauche de −z.", "The bell is symmetric: what lies right of z equals what lies left of −z."], ["phrase", "Centrer, réduire : z = (x − μ)/σ, et on lit la table.", "Centre, scale: z = (x − μ)/σ, then read the table."]],
    cards: [["Centrer-réduire", "z = (x − μ)/σ", "Standardise", "z = (x − μ)/σ"], ["P(Z > z)", "1 − P(Z < z)", "P(Z > z)", "1 − P(Z < z)"], ["P(−z < Z < z)", "2P(Z < z) − 1", "P(−z < Z < z)", "2P(Z < z) − 1"], ["P(Z < 0)", "0,5", "P(Z < 0)", "0.5"]],
  },
  logique: {
    tips: [["astuce", "Pour nier : « pour tout » devient « il existe », « et » devient « ou », et la fin se nie.", "To negate: \"for every\" becomes \"there is\", \"and\" becomes \"or\", and the end is negated."], ["contraste", "P ⇒ Q n'est fausse que dans un seul cas : P vraie et Q fausse.", "P ⇒ Q is false in one case only: P true and Q false."]],
    cards: [["Négation de « P et Q »", "non P ou non Q", "Negation of \"P and Q\"", "not P or not Q"], ["Négation de « pour tout x, P »", "il existe x, non P", "Negation of \"for every x, P\"", "there is x, not P"], ["P ⇒ Q fausse quand", "P vraie et Q fausse", "P ⇒ Q is false when", "P true and Q false"], ["Relation réflexive", "x R x pour tout x", "Reflexive relation", "x R x for every x"], ["Négation de « P ou Q »", "non P et non Q", "Negation of \"P or Q\"", "not P and not Q"], ["Contraposée de P ⇒ Q", "non Q ⇒ non P", "Contrapositive of P ⇒ Q", "not Q ⇒ not P"], ["Réciproque de P ⇒ Q", "Q ⇒ P", "Converse of P ⇒ Q", "Q ⇒ P"], ["Relation symétrique", "x R y donne y R x", "Symmetric relation", "x R y gives y R x"]],
  },
  poisson: {
    tips: [["phrase", "Poisson compte les événements rares : moyenne et variance valent toutes deux λ.", "Poisson counts rare events: the mean and the variance are both λ."], ["astuce", "Deux Poisson indépendantes s'ajoutent : leurs λ s'ajoutent aussi.", "Two independent Poisson variables add: so do their λs."]],
    cards: [["P(X = k), loi de Poisson", "e^(−λ) λᵏ / k!", "P(X = k), Poisson", "e^(−λ) λᵏ / k!"], ["Espérance de Po(λ)", "λ", "Mean of Po(λ)", "λ"], ["Variance de Po(λ)", "λ, aussi", "Variance of Po(λ)", "λ as well"], ["B(n ; p), n grand, p petit", "Po(np)", "B(n, p), large n, small p", "Po(np)"]],
  },
  "intervalle-confiance": {
    tips: [["phrase", "Plus l'échantillon est grand, plus l'erreur type σ/√n est petite.", "The larger the sample, the smaller the standard error σ/√n."], ["astuce", "À 95 %, on va à 1,96 erreur type de chaque côté de la moyenne.", "At 95%, go 1.96 standard errors either side of the mean."]],
    cards: [["Erreur type de la moyenne", "σ/√n", "Standard error of the mean", "σ/√n"], ["Intervalle à 95 %", "x̄ ± 1,96 σ/√n", "95% interval", "x̄ ± 1.96 σ/√n"], ["Statistique de test", "z = (x̄ − μ₀)/(σ/√n)", "Test statistic", "z = (x̄ − μ₀)/(σ/√n)"], ["|z| > 1,96 au seuil de 5 %", "on rejette H₀", "|z| > 1.96 at the 5% level", "reject H₀"]],
  },
  moments: {
    tips: [["image", "Une clé plus longue serre mieux : le moment grandit avec la distance.", "A longer spanner turns more easily: the moment grows with the distance."], ["astuce", "Prends les moments autour d'un appui : sa réaction disparaît du calcul.", "Take moments about a support: its reaction drops out of the sum."]],
    cards: [["Moment d'une force", "force × distance perpendiculaire", "Moment of a force", "force × perpendicular distance"], ["Poutre en équilibre", "moments horaires = antihoraires", "Beam in equilibrium", "clockwise = anticlockwise moments"], ["Centre de masse sur une tige", "Σmx / Σm", "Centre of mass on a rod", "Σmx / Σm"], ["Poids d'une poutre uniforme", "agit en son milieu", "Weight of a uniform beam", "acts at its midpoint"]],
  },
  "coordonnees-polaires": {
    tips: [["image", "r, c'est la longueur du bras ; θ, l'angle dont il a tourné depuis l'axe.", "r is the length of the arm; θ is the angle it has turned from the axis."], ["rythme", "e plus petit que 1 : ellipse ; égal : parabole ; plus grand : hyperbole.", "e less than 1: ellipse; equal: parabola; greater: hyperbola."]],
    cards: [["Polaire vers cartésien", "x = r cos θ ; y = r sin θ", "Polar to Cartesian", "x = r cos θ, y = r sin θ"], ["Cartésien vers polaire", "r = √(x² + y²)", "Cartesian to polar", "r = √(x² + y²)"], ["r = l/(1 + e cos θ), e < 1", "ellipse", "r = l/(1 + e cos θ), e < 1", "ellipse"], ["r = l/(1 + e cos θ), e = 1", "parabole", "r = l/(1 + e cos θ), e = 1", "parabola"]],
  },
  mhs: {
    tips: [["image", "Au centre la particule file le plus vite ; aux bouts elle s'arrête et repart.", "At the centre the particle moves fastest; at the ends it stops and turns."], ["phrase", "Vitesse aω, accélération aω² : un ω de plus pour l'accélération.", "Speed aω, acceleration aω²: one more ω for the acceleration."]],
    cards: [["Vitesse maximale", "aω", "Greatest speed", "aω"], ["Accélération maximale", "aω²", "Greatest acceleration", "aω²"], ["Vitesse à la distance x", "ω√(a² − x²)", "Speed at distance x", "ω√(a² − x²)"], ["Période", "2π/ω", "Period", "2π/ω"]],
  },
  escompte: {
    tips: [["phrase", "Escompte = V × t × n / 36 000 : la banque garde sa part pour les jours qui restent.", "Discount = V × t × n / 36,000: the bank keeps its share for the days left."], ["contraste", "Valeur actuelle = valeur nominale moins l'escompte ; valeur acquise = capital plus les intérêts.", "Present value = face value minus the discount; final value = capital plus the interest."]],
    cards: [["Escompte commercial", "V × t × n / 36 000", "Commercial discount", "V × t × n / 36,000"], ["Valeur actuelle", "V − escompte", "Present value", "V − discount"], ["Intérêt simple sur m mois", "C × t × m / 1 200", "Simple interest over m months", "C × t × m / 1,200"], ["Valeur acquise", "C + intérêts", "Final value", "C + interest"]],
  },
  emprunt: {
    tips: [["image", "Chaque annuité se coupe en deux : l'intérêt d'abord, le reste rembourse la dette.", "Each payment splits in two: interest first, the rest pays down the debt."], ["astuce", "Seul l'amortissement fait baisser le capital restant dû.", "Only the capital repaid lowers the outstanding debt."]],
    cards: [["Intérêt de l'année", "capital restant × taux", "Interest for the year", "outstanding × rate"], ["Amortissement", "annuité − intérêt", "Capital repaid", "payment − interest"], ["Capital restant dû", "capital − amortissement", "Still owed", "capital − capital repaid"], ["Annuité constante", "C × i / (1 − (1 + i)⁻ⁿ)", "Equal payment", "C × i / (1 − (1 + i)⁻ⁿ)"]],
  },
  douane: {
    tips: [["rythme", "CAF : coût, assurance, fret, dans cet ordre, additionnés.", "CIF: cost, insurance, freight, added together."], ["astuce", "La TVA à l'importation se calcule sur la valeur CAF augmentée des droits.", "Import VAT is charged on the CIF value plus the duty."]],
    cards: [["Valeur CAF", "FOB + assurance + fret", "CIF value", "FOB + insurance + freight"], ["Droit ad valorem", "CAF × taux", "Ad valorem duty", "CIF × rate"], ["Base de la TVA à l'import", "CAF + droits", "Import VAT base", "CIF + duty"], ["1 € en FCFA", "655,957 FCFA", "€1 in FCFA", "655.957 FCFA"]],
  },
  "doses-soins": {
    tips: [["phrase", "Dose = poids × dose par kg ; volume = dose ÷ concentration.", "Dose = weight × dose per kg; volume = dose ÷ concentration."], ["astuce", "Pour un débit en gouttes par minute, convertis toujours les heures en minutes.", "For a rate in drops per minute, always turn hours into minutes."]],
    cards: [["Dose à donner", "poids × dose par kg", "Dose to give", "weight × dose per kg"], ["Volume à prélever", "dose ÷ concentration", "Volume to draw up", "dose ÷ concentration"], ["Débit en gouttes/min", "volume × 20 ÷ minutes", "Rate in drops/min", "volume × 20 ÷ minutes"], ["1 h", "60 min", "1 hour", "60 minutes"]],
  },
};
