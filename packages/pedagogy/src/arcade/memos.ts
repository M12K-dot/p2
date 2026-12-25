/**
 * Mémo : pour chaque compétence, deux techniques de mémorisation de nature
 * différente et quelques cartes « question → réponse » à savoir par cœur.
 *
 * Deux usages : le Carnet mémo de l'élève (techniques et cartes à retourner)
 * et les jeux de mémo (memo-…, voir gen-memo.ts). Une carte à deux textes se lit
 * pareil dans les deux langues ; à quatre textes : [fr, fr, en, en].
 * `plus` contient ce qui sort du programme quand la classe s'arrête au niveau 2.
 */
import { ASK, MORE } from "./memos-more";
import { fondOf, isShort } from "./memos-fond";
import type { BaseName } from "./registry";
import { PROG_MEMOS } from "./memos-programmes";

export const MEMO_KINDS = {
  phrase: ["Phrase à retenir", "Catchphrase"], image: ["Image mentale", "Mental picture"], histoire: ["Petite histoire", "Little story"],
  geste: ["Geste", "Gesture"], rythme: ["Rythme", "Rhythm"], astuce: ["Astuce de calcul", "Quick trick"],
  lien: ["Lien avec ce que tu sais", "Link to what you know"], contraste: ["Ne pas confondre", "Spot the difference"], test: ["Vérification éclair", "Quick check"],
} as const satisfies Record<string, readonly [fr: string, en: string]>;
export type MemoKind = keyof typeof MEMO_KINDS;

export type MemoTip = readonly [kind: MemoKind, fr: string, en: string];
export type MemoCard = readonly [cue: string, answer: string] | readonly [cueFr: string, answerFr: string, cueEn: string, answerEn: string];
export type Memo = { tips: readonly MemoTip[]; cards: readonly MemoCard[]; plus?: { tips?: readonly MemoTip[]; cards: readonly MemoCard[] } };

export const MEMOS: Record<BaseName, Memo> = {
  // ───────────── Nombres et mesures ─────────────
  numeration: {
    tips: [["image", "Coupe le nombre en tranches de 3 chiffres en partant de la droite : unités, mille, millions.", "Cut the number into blocks of 3 digits from the right: units, thousands, millions."], ["rythme", "Lis une tranche, puis dis son nom de famille : 12 | 500 se lit « douze… mille… cinq cents ».", "Read one block, then say its family name: 12 | 500 is \"twelve… thousand… five hundred\"."]],
    cards: [["1 suivi de 3 zéros", "mille", "1 followed by 3 zeros", "one thousand"], ["1 suivi de 6 zéros", "un million", "1 followed by 6 zeros", "one million"], ["1 suivi de 9 zéros", "un milliard", "1 followed by 9 zeros", "one billion"], ["10 dizaines", "une centaine", "10 tens", "one hundred"], ["100 centaines", "dix mille", "100 hundreds", "ten thousand"]],
  },
  operations: {
    tips: [["astuce", "Pour × 25, multiplie par 100 puis divise par 4 : 16 × 25 = 1 600 ÷ 4 = 400.", "For × 25, multiply by 100 then divide by 4: 16 × 25 = 1,600 ÷ 4 = 400."], ["test", "Une soustraction se vérifie par une addition, une division par une multiplication.", "Check a subtraction with an addition, and a division with a multiplication."]],
    cards: [["× 25", "× 100, puis ÷ 4", "× 25", "× 100, then ÷ 4"], ["× 5", "× 10, puis ÷ 2", "× 5", "× 10, then ÷ 2"], ["÷ 5", "× 2, puis ÷ 10", "÷ 5", "× 2, then ÷ 10"], ["× 9", "× 10, puis on enlève le nombre", "× 9", "× 10, then take the number away"], ["a divisé par b : quotient q, reste r", "a = b × q + r", "a divided by b: quotient q, remainder r", "a = b × q + r"]],
  },
  priorites: {
    tips: [["phrase", "« Par Mon Amie » : Parenthèses (et carrés), puis Multiplications et divisions, puis Additions et soustractions.", "BODMAS: Brackets, Orders, Division and Multiplication, Addition and Subtraction."], ["image", "× et ÷ collent les nombres, + et − les séparent : d'abord ce qui est collé. À égalité, va de gauche à droite.", "× and ÷ glue numbers together, + and − keep them apart: glued parts first. If they are equal, go from left to right."]],
    cards: [["2 + 3 × 4", "14"], ["(2 + 3) × 4", "20"], ["20 − 6 + 4", "18"], ["24 ÷ 4 × 2", "12"], ["10 − 2 × 3", "4"]],
  },
  "decimaux-ranger": {
    tips: [["astuce", "Ajoute des zéros pour avoir autant de chiffres après la virgule : 2,5 devient 2,50, plus grand que 2,45.", "Add zeros so both have the same number of decimals: 2.5 becomes 2.50, larger than 2.45."], ["geste", "Avance chiffre par chiffre avec le doigt, de gauche à droite : le premier qui diffère décide.", "Move your finger digit by digit from the left: the first difference decides."]],
    cards: [["Le plus grand : 2,5 ou 2,45 ?", "2,5", "The larger: 2.5 or 2.45?", "2.5"], ["Le plus grand : 0,8 ou 0,12 ?", "0,8", "The larger: 0.8 or 0.12?", "0.8"], ["Le plus petit : 3,09 ou 3,1 ?", "3,09", "The smaller: 3.09 or 3.1?", "3.09"], ["1 dixième", "0,1", "1 tenth", "0.1"], ["1 centième", "0,01", "1 hundredth", "0.01"]],
  },
  "decimaux-calcul": {
    tips: [["lien", "Pense en parts : 0,5 c'est la moitié, 0,25 le quart, 0,1 le dixième.", "Think in parts: 0.5 is a half, 0.25 a quarter, 0.1 a tenth."], ["geste", "× 10 : la virgule saute d'un rang vers la droite. ÷ 10 : d'un rang vers la gauche.", "× 10: the point jumps one place to the right. ÷ 10: one place to the left."]],
    cards: [["× 0,5", "÷ 2", "× 0.5", "÷ 2"], ["× 0,25", "÷ 4", "× 0.25", "÷ 4"], ["× 0,1", "÷ 10", "× 0.1", "÷ 10"], ["÷ 0,5", "× 2", "÷ 0.5", "× 2"], ["÷ 0,1", "× 10", "÷ 0.1", "× 10"]],
  },
  "fraction-figure": {
    tips: [["phrase", "D comme Dénominateur, D comme Dessous : il dit en combien de parts égales on coupe.", "D for Denominator, D for Down below: it says how many equal parts there are."], ["image", "Pense à une orange : le bas compte tous les quartiers, le haut ceux que tu manges.", "Picture an orange: the bottom counts all the pieces, the top the ones you eat."]],
    cards: [["Le nombre du bas", "le dénominateur", "The bottom number", "the denominator"], ["Le nombre du haut", "le numérateur", "The top number", "the numerator"], ["1 part sur 4 parts égales", "1/4", "1 part out of 4 equal parts", "1/4"], ["La moitié", "1/2", "One half", "1/2"], ["Tout est colorié", "1", "Everything is shaded", "1"]],
  },
  "fraction-egales": {
    tips: [["image", "Coupe chaque part de gâteau en deux : il y a deux fois plus de parts, mais autant de gâteau. 1/2 = 2/4.", "Cut every slice of cake in two: twice as many slices, same cake. 1/2 = 2/4."], ["geste", "Même geste en haut et en bas : × ou ÷ par le même nombre (pas 0).", "Do the same on top and below: × or ÷ by the same number (not 0)."]],
    cards: [["2/4", "1/2"], ["6/9", "2/3"], ["15/20", "3/4"], ["10/50", "1/5"], ["18/15", "6/5"]],
  },
  "fraction-calcul": {
    tips: [["contraste", "Pour additionner, il faut le même dénominateur. Pour multiplier, non : haut × haut, bas × bas.", "To add, you need the same denominator. To multiply, you don't: top × top, bottom × bottom."], ["rythme", "Diviser en trois temps : garde la première, change ÷ en ×, retourne la seconde.", "Divide in three beats: keep the first, change ÷ to ×, flip the second."]],
    cards: [["1/2 + 1/3", "5/6"], ["1/2 × 1/3", "1/6"], ["1/2 ÷ 1/3", "3/2"], ["1 − 1/4", "3/4"], ["2/3 × 3/4", "1/2"]],
  },
  "fraction-ranger": {
    tips: [["image", "Plus on est nombreux à partager, plus la part est petite : 1/8 < 1/5.", "The more people share, the smaller each share: 1/8 < 1/5."], ["lien", "Sers-toi de 1/2 comme repère : 3/7 est en dessous, 5/9 au-dessus.", "Use 1/2 as a landmark: 3/7 is below it, 5/9 is above it."]],
    cards: [["La plus grande : 1/5 ou 1/8 ?", "1/5", "The larger: 1/5 or 1/8?", "1/5"], ["La plus grande : 3/7 ou 5/9 ?", "5/9", "The larger: 3/7 or 5/9?", "5/9"], ["La plus grande : 7/8 ou 9/10 ?", "9/10", "The larger: 7/8 or 9/10?", "9/10"], ["La plus petite : 2/3 ou 3/4 ?", "2/3", "The smaller: 2/3 or 3/4?", "2/3"], ["Une fraction dépasse 1 quand", "le haut dépasse le bas", "A fraction is greater than 1 when", "the top is bigger than the bottom"]],
  },
  "fraction-quantite": {
    tips: [["phrase", "« De » veut dire « fois » : 3/4 de 200, c'est 3/4 × 200.", "\"Of\" means \"times\": 3/4 of 200 is 3/4 × 200."], ["geste", "Divise par le bas pour avoir une part, multiplie par le haut pour en prendre plusieurs.", "Divide by the bottom to get one part, multiply by the top to take several."]],
    cards: [["1/2 de 500", "250", "1/2 of 500", "250"], ["3/4 de 1 000", "750", "3/4 of 1,000", "750"], ["2/5 de 100", "40", "2/5 of 100", "40"], ["1/3 de 90", "30", "1/3 of 90", "30"], ["5/6 de 60", "50", "5/6 of 60", "50"]],
  },
  conversion: {
    tips: [["phrase", "« Kiki habite dans ma demeure chaque matin » : km, hm, dam, m, dm, cm, mm.", "\"King Henry Danced Merrily Down Central Market\": km, hm, dam, m, dm, cm, mm."], ["image", "Un escalier : une marche vaut 10 pour une longueur, 100 pour une aire, 1 000 pour un volume.", "A staircase: one step is worth 10 for a length, 100 for an area, 1,000 for a volume."]],
    cards: [["1 km", "1 000 m", "1 km", "1,000 m"], ["1 m", "100 cm", "1 m", "100 cm"], ["1 m²", "10 000 cm²", "1 m²", "10,000 cm²"], ["1 dm³", "1 L", "1 dm³", "1 L"], ["1 tonne", "1 000 kg", "1 tonne", "1,000 kg"]],
  },
  duree: {
    tips: [["contraste", "L'heure se compte par 60, pas par 100 : 1 h 30 = 90 min, et non 130 min.", "Hours go by 60, not by 100: 1 h 30 = 90 min, not 130 min."], ["geste", "Saute à l'heure ronde : de 7 h 45 à 9 h 10, fais 15 min, puis 1 h, puis 10 min.", "Hop to the full hour: from 7:45 to 9:10, go 15 min, then 1 h, then 10 min."]],
    cards: [["Un quart d'heure", "15 min", "A quarter of an hour", "15 min"], ["Trois quarts d'heure", "45 min", "Three quarters of an hour", "45 min"], ["1 h 20", "80 min", "1 h 20 min", "80 min"], ["De 7 h 45 à 9 h 10", "1 h 25 min", "From 7:45 to 9:10", "1 h 25 min"], ["1 h, en secondes", "3 600 s", "1 h, in seconds", "3,600 s"]],
  },
  "perimetre-aire": {
    tips: [["geste", "Périmètre : suis le bord avec le doigt. Aire : pose la main à plat sur toute la surface.", "Perimeter: follow the edge with your finger. Area: lay your hand flat on the whole surface."], ["image", "Un triangle occupe la moitié du rectangle de même base et de même hauteur : voilà pourquoi on divise par 2.", "A triangle fills half of the rectangle with the same base and height: that is why you divide by 2."]],
    cards: [["Périmètre d'un rectangle", "2 × (longueur + largeur)", "Perimeter of a rectangle", "2 × (length + width)"], ["Aire d'un rectangle", "longueur × largeur", "Area of a rectangle", "length × width"], ["Aire d'un triangle", "base × hauteur ÷ 2", "Area of a triangle", "base × height ÷ 2"], ["Côté d'un carré de 36 cm²", "6 cm", "Side of a square of area 36 cm²", "6 cm"], ["Côté d'un carré de 36 cm de tour", "9 cm", "Side of a square of perimeter 36 cm", "9 cm"]],
  },
  commerce: {
    tips: [["phrase", "Bénéfice : je vends plus cher que ça ne m'a coûté. Perte : je vends moins cher.", "Profit: I sell for more than it cost me. Loss: I sell for less."], ["image", "Imagine ta caisse : l'argent qui entre (vente) moins l'argent qui sort (achat et frais).", "Picture your cash box: money in (sales) minus money out (buying and expenses)."]],
    cards: [["Bénéfice", "prix de vente − prix de revient", "Profit", "selling price − cost price"], ["Perte", "prix de revient − prix de vente", "Loss", "cost price − selling price"], ["Prix de revient", "prix d'achat + frais", "Cost price", "buying price + expenses"], ["Prix de vente avec bénéfice", "prix de revient + bénéfice", "Selling price with a profit", "cost price + profit"]],
  },
  pourcentage: {
    tips: [["astuce", "Construis tout avec 10 % : 5 % c'est la moitié, 20 % le double, 1 % dix fois moins.", "Build everything from 10%: 5% is half of it, 20% is double, 1% is ten times less."], ["contraste", "Ajouter 20 %, puis enlever 20 %, ne ramène pas au départ : 100 devient 120, puis 96.", "Adding 20%, then taking 20% off, does not bring you back: 100 becomes 120, then 96."]],
    cards: [["50 %", "1/2"], ["25 %", "1/4"], ["20 %", "1/5"], ["10 %", "1/10"], ["75 %", "3/4"]],
  },
  partage: {
    tips: [["image", "La moyenne : on verse tout dans un seul panier, puis on redonne la même part à chacun.", "The mean: tip everything into one basket, then hand back equal shares."], ["geste", "Partage 2 pour 3 : compte d'abord toutes les parts sur tes doigts, 2 + 3 = 5.", "Share 2 to 3: first count all the parts on your fingers, 2 + 3 = 5."]],
    cards: [["Moyenne", "total ÷ nombre de valeurs", "Mean", "total ÷ number of values"], ["Total, quand on connaît la moyenne", "moyenne × nombre de valeurs", "Total, when you know the mean", "mean × number of values"], ["Partage dans le rapport 2 : 3", "5 parts en tout", "Share in the ratio 2 : 3", "5 parts in all"], ["100 F partagés dans le rapport 2 : 3 : une part vaut", "20 F", "100 F shared in the ratio 2 : 3: one part is worth", "20 F"]],
  },
  relatifs: {
    tips: [["phrase", "Les ennemis de mes ennemis sont mes amis : − × − = +.", "The enemy of my enemy is my friend: − × − = +."], ["image", "Un thermomètre : ajouter fait monter, soustraire fait descendre. Enlever du froid réchauffe : 5 − (−3) = 8.", "A thermometer: adding goes up, subtracting goes down. Taking cold away warms you up: 5 − (−3) = 8."]],
    cards: [["Signe de − × −", "+", "Sign of − × −", "+"], ["Signe de + × −", "−", "Sign of + × −", "−"], ["−5 + 3", "−2"], ["5 − (−3)", "8"], ["−4 − 6", "−10"]],
  },
  "relatifs-ranger": {
    tips: [["image", "Au thermomètre, −10 °C est plus froid que −2 °C : donc −10 < −2.", "On a thermometer, −10 °C is colder than −2 °C: so −10 < −2."], ["contraste", "Chez les négatifs, l'ordre se retourne : 8 > 3, mais −8 < −3.", "Among negatives the order flips: 8 > 3, but −8 < −3."]],
    cards: [["Le plus petit : −8 ou −3 ?", "−8", "The smaller: −8 or −3?", "−8"], ["Le plus grand : −6 ou −1 ?", "−1", "The larger: −6 or −1?", "−1"], ["Le plus grand : −5 ou 0 ?", "0", "The larger: −5 or 0?", "0"], ["L'opposé de −7", "7", "The opposite of −7", "7"], ["L'entier juste avant −4", "−5", "The integer just before −4", "−5"]],
  },
  divisibilite: {
    tips: [["geste", "Pour 2, 5 et 10, regarde la fin du nombre. Pour 3 et 9, additionne ses chiffres.", "For 2, 5 and 10, look at the end of the number. For 3 and 9, add its digits."], ["test", "Entraîne-toi sur les plaques des taxis : ce nombre est-il divisible par 3 ?", "Practise on taxi number plates: is this number divisible by 3?"]],
    cards: [["Divisible par 2, exactement quand", "il finit par 0, 2, 4, 6 ou 8", "Divisible by 2 exactly when", "it ends in 0, 2, 4, 6 or 8"], ["Divisible par 3, exactement quand", "la somme des chiffres est un multiple de 3", "Divisible by 3 exactly when", "its digit sum is a multiple of 3"], ["Divisible par 5, exactement quand", "il finit par 0 ou 5", "Divisible by 5 exactly when", "it ends in 0 or 5"], ["Divisible par 9, exactement quand", "la somme des chiffres est un multiple de 9", "Divisible by 9 exactly when", "its digit sum is a multiple of 9"], ["Divisible par 10, exactement quand", "il finit par 0", "Divisible by 10 exactly when", "it ends in 0"]],
  },
  premiers: {
    tips: [["histoire", "Le tamis d'Ératosthène : écris les nombres à partir de 2. Garde 2, barre ses autres multiples ; garde 3, barre les siens… Ce qui reste est premier.", "The sieve of Eratosthenes: write the numbers from 2. Keep 2, cross out its other multiples; keep 3, cross out its own… What is left is prime."], ["contraste", "1 n'est pas premier : il n'a qu'un seul diviseur. Un nombre premier en a exactement deux.", "1 is not prime: it has only one factor. A prime has exactly two."]],
    cards: [["1 est-il premier ?", "non, un seul diviseur", "Is 1 prime?", "no, only one factor"], ["Le seul nombre premier pair", "2", "The only even prime", "2"], ["51 = 3 × ?", "17"], ["57 = 3 × ?", "19"], ["91 = 7 × ?", "13"]],
  },
  "pgcd-ppcm": {
    tips: [["image", "PPCM : deux tambours, l'un bat tous les 4 temps, l'autre tous les 6. Ils tombent ensemble au temps 12.", "LCM: two drums, one beats every 4 counts, the other every 6. They meet on count 12."], ["contraste", "PGCD : le plus Grand qui divise les deux, il est petit. PPCM : le plus Petit multiple des deux, il est grand.", "HCF: the Highest that divides both, it is small. LCM: the Lowest multiple of both, it is large."]],
    cards: [["PGCD de 12 et 18", "6", "HCF of 12 and 18", "6"], ["PPCM de 4 et 6", "12", "LCM of 4 and 6", "12"], ["PPCM de 6 et 8", "24", "LCM of 6 and 8", "24"], ["PGCD de deux nombres premiers différents", "1", "HCF of two different primes", "1"], ["PGCD × PPCM", "produit des deux nombres", "HCF × LCM", "product of the two numbers"]],
  },
  proportion: {
    tips: [["geste", "Passe toujours par 1 : le prix d'un seul, puis multiplie.", "Always go through 1: the price of one, then multiply."], ["image", "Deux files qui avancent ensemble : si la quantité double, le prix double.", "Two lines moving together: if the quantity doubles, the price doubles."]],
    cards: [["3 cahiers coûtent 600 F : 1 cahier coûte", "200 F", "3 exercise books cost 600 F: 1 costs", "200 F"], ["3 cahiers coûtent 600 F : 5 cahiers coûtent", "1 000 F", "3 exercise books cost 600 F: 5 cost", "1,000 F"], ["Échelle 1/100 : 1 cm représente", "1 m", "Scale 1/100: 1 cm stands for", "1 m"], ["Échelle 1/1 000 : 1 cm représente", "10 m", "Scale 1/1,000: 1 cm stands for", "10 m"], ["Échelle 1/100 000 : 1 cm représente", "1 km", "Scale 1/100,000: 1 cm stands for", "1 km"]],
  },
  angles: {
    tips: [["geste", "Déchire les trois coins d'un triangle en papier et colle-les : ils forment un angle plat, 180°.", "Tear off the three corners of a paper triangle and put them together: they make a straight line, 180°."], ["image", "Un triangle isocèle plié en deux : ses deux angles à la base se superposent.", "Fold an isosceles triangle in half: its two base angles match."]],
    cards: [["Somme des angles d'un triangle", "180°", "Angles of a triangle add up to", "180°"], ["Un angle droit", "90°", "A right angle", "90°"], ["Mesure de chaque angle d'un triangle équilatéral", "60°", "Size of each angle of an equilateral triangle", "60°"], ["Un tour complet", "360°", "A full turn", "360°"], ["Isocèle, sommet 40° : mesure de chaque angle à la base", "70°", "Isosceles, top angle 40°: size of each base angle", "70°"]],
  },
  repere: {
    tips: [["phrase", "On marche avant de grimper : d'abord l'horizontale, ensuite la verticale.", "Along the corridor, then up the stairs: across first, then up."], ["lien", "Comme dans l'alphabet : x vient avant y.", "Just like the alphabet: x comes before y."]],
    cards: [["Premier nombre du couple", "l'abscisse", "First number of the pair", "the x-coordinate"], ["Deuxième nombre du couple", "l'ordonnée", "Second number of the pair", "the y-coordinate"], ["Coordonnées de l'origine", "(0 ; 0)", "Coordinates of the origin", "(0 ; 0)"], ["Où est le point (3 ; 0) ?", "sur l'axe horizontal", "Where is the point (3 ; 0)?", "on the horizontal axis"], ["Où est le point (0 ; 3) ?", "sur l'axe vertical", "Where is the point (0 ; 3)?", "on the vertical axis"]],
  },
  diagramme: {
    tips: [["geste", "Trois regards avant les barres : le titre, les axes, la graduation.", "Three looks before the bars: the title, the axes, the scale."], ["test", "Demande-toi combien vaut l'écart entre deux traits voisins : 1, 5, 10 ?", "Ask what the gap between two lines is worth: 1, 5, 10?"]],
    cards: [["La barre la plus haute", "la plus grande valeur", "The tallest bar", "the largest value"], ["Écart entre deux barres", "on soustrait leurs hauteurs", "Difference between two bars", "subtract their heights"], ["Total", "on additionne toutes les barres", "Total", "add all the bars"], ["Moyenne par jour, une barre par jour", "total ÷ nombre de barres", "Mean per day, one bar per day", "total ÷ number of bars"]],
  },
  "quelle-operation": {
    tips: [["phrase", "Cherche le mot qui agit : partager (÷), fois (×), il reste (−), en tout (+). Puis relis l'histoire pour vérifier.", "Look for the action word: share (÷), times (×), left (−), altogether (+). Then read the story again to check."], ["image", "Dessine l'histoire en trois traits avant de choisir le calcul.", "Sketch the story in three lines before you choose the calculation."]],
    cards: [["Partager en parts égales", "÷", "Share into equal parts", "÷"], ["Prendre 6 fois le même nombre, en un seul calcul", "×", "Take the same number 6 times, in one go", "×"], ["Trouver ce qui reste après une dépense", "−", "Find what is left after spending", "−"], ["Réunir deux quantités différentes", "+", "Put two different amounts together", "+"]],
  },
  "calcul-mental": {
    tips: [["rythme", "5, 6, 7, 8 : 56 = 7 × 8. Compte dans l'ordre et la table est retenue.", "5, 6, 7, 8: 56 = 7 × 8. Count in order and you have it."], ["geste", "Table de 9 sur les doigts : pour 9 × 4, baisse le 4e doigt. 3 à gauche, 6 à droite : 36.", "Nine times table on your fingers: for 9 × 4, fold the 4th finger. 3 on the left, 6 on the right: 36."]],
    cards: [["7 × 8", "56"], ["6 × 9", "54"], ["25 × 4", "100"], ["12 × 12", "144"], ["15 × 15", "225"]],
  },
  estimation: {
    tips: [["geste", "Garde un seul chiffre non nul par nombre, puis calcule de tête : 49 × 21 devient 50 × 20.", "Keep one non-zero digit in each number, then work it out in your head: 49 × 21 becomes 50 × 20."], ["test", "Avant d'accepter un résultat, demande-toi : est-ce la bonne taille ?", "Before you accept an answer, ask: is it the right size?"]],
    cards: [["398 + 203, environ", "600", "398 + 203, about", "600"], ["49 × 21, environ", "1 000", "49 × 21, about", "1,000"], ["602 ÷ 29, environ", "20", "602 ÷ 29, about", "20"], ["0,98 × 70, environ", "70", "0.98 × 70, about", "70"]],
  },

  // ───────────── Algèbre et géométrie du collège ─────────────
  puissances: {
    tips: [["rythme", "Multiplier ajoute, diviser retire, élever multiplie : c'est la chanson des exposants.", "Multiply: add. Divide: subtract. Raise: multiply. That is the song of the powers."], ["image", "Un exposant négatif prend l'ascenseur : il descend sous la barre et devient positif.", "A negative power takes the lift: it goes below the line and becomes positive."]],
    cards: [["aᵐ × aⁿ", "a puissance (m + n)", "aᵐ × aⁿ", "a to the power (m + n)"], ["aᵐ ÷ aⁿ, avec a ≠ 0", "a puissance (m − n)", "aᵐ ÷ aⁿ, with a ≠ 0", "a to the power (m − n)"], ["(aᵐ)ⁿ", "a puissance (m × n)", "(aᵐ)ⁿ", "a to the power (m × n)"], ["a⁰, avec a ≠ 0", "1", "a⁰, with a ≠ 0", "1"], ["a⁻ⁿ, avec a ≠ 0", "1/aⁿ", "a⁻ⁿ, with a ≠ 0", "1/aⁿ"]],
  },
  "notation-scientifique": {
    tips: [["phrase", "Un seul chiffre avant la virgule, et jamais zéro.", "One digit before the point, and never zero."], ["geste", "Compte les sauts de virgule : grand nombre, exposant positif ; petit nombre, exposant négatif.", "Count the jumps of the point: big number, positive power; small number, negative power."]],
    cards: [["3 000", "3 × 10³", "3,000", "3 × 10³"], ["0,03", "3 × 10⁻²", "0.03", "3 × 10⁻²"], ["45 000", "4,5 × 10⁴", "45,000", "4.5 × 10⁴"], ["10³ × 10⁴", "10⁷"], ["10⁰", "1"]],
  },
  radicaux: {
    tips: [["rythme", "Récite les carrés comme une comptine : 4, 9, 16, 25, 36, 49, 64, 81, 100.", "Chant the squares like a rhyme: 4, 9, 16, 25, 36, 49, 64, 81, 100."], ["contraste", "√ s'entend avec ×, pas avec + : √(9 + 16) = 5, mais √9 + √16 = 7.", "√ gets on with ×, not with +: √(9 + 16) = 5, but √9 + √16 = 7."]],
    cards: [["√a × √b, avec a et b positifs", "√(ab)", "√a × √b, with a and b positive", "√(ab)"], ["√(a²), avec a positif", "a", "√(a²), with a positive", "a"], ["√12", "2√3"], ["√18", "3√2"], ["√50", "5√2"]],
  },
  developper: {
    tips: [["geste", "Trace un arc de chaque terme de la première parenthèse vers chaque terme de la seconde.", "Draw an arc from every term of the first bracket to every term of the second."], ["test", "Remplace x par 1 dans les deux écritures : tu dois trouver le même nombre.", "Put x = 1 in both forms: you must get the same number."]],
    cards: [["k(a + b)", "ka + kb"], ["k(a − b)", "ka − kb"], ["(a + b)(c + d)", "ac + ad + bc + bd"], ["−(a − b)", "−a + b"]],
    plus: { tips: [["image", "(a + b)² est un grand carré : un carré a², un carré b² et DEUX rectangles ab.", "(a + b)² is one big square: a square a², a square b² and TWO rectangles ab."]], cards: [["(a + b)²", "a² + 2ab + b²"], ["(a − b)²", "a² − 2ab + b²"], ["(a + b)(a − b)", "a² − b²"]] },
  },
  factoriser: {
    tips: [["rythme", "Deux questions dans l'ordre : un facteur commun ? une différence de carrés ?", "Two questions, in this order: a common factor? a difference of squares?"], ["test", "Redéveloppe ta réponse : si tu retrouves le départ, c'est juste.", "Expand your answer again: if you are back at the start, it is right."]],
    cards: [["ka + kb", "k(a + b)"], ["a² − b²", "(a − b)(a + b)"], ["6x + 9", "3(2x + 3)"], ["x² + 5x", "x(x + 5)"], ["x² − 25", "(x − 5)(x + 5)"]],
    plus: { cards: [["a² + 2ab + b²", "(a + b)²"], ["a² − 2ab + b²", "(a − b)²"], ["x² + 5x + 6", "(x + 2)(x + 3)"]] },
  },
  "equation-1": {
    tips: [["image", "Une balance : ce que tu fais sur un plateau, fais-le aussi sur l'autre.", "A pair of scales: whatever you do on one side, do on the other."], ["test", "Remets ta valeur de x dans l'équation de départ : les deux côtés doivent être égaux.", "Put your x back into the starting equation: both sides must be equal."]],
    cards: [["x + 5 = 12", "x = 7"], ["x − 4 = 5", "x = 9"], ["3x = 12", "x = 4"], ["x/2 = 5", "x = 10"], ["2x + 1 = 7", "x = 3"]],
  },
  "erreur-equation": {
    tips: [["test", "Remplace x par la solution dans chaque ligne : la première ligne qui casse contient l'erreur.", "Put the solution into every line: the first line that breaks contains the mistake."], ["phrase", "Trois pièges à surveiller : la parenthèse, le signe, le calcul.", "Three traps to watch: the bracket, the sign, the arithmetic."]],
    cards: [["Corrige : 3(x + 2) = 3x + 2", "3x + 6", "Fix it: 3(x + 2) = 3x + 2", "3x + 6"], ["Corrige : x + 4 = 9, donc x = 13", "x = 5", "Fix it: x + 4 = 9, so x = 13", "x = 5"], ["Corrige : 2x = 12, donc x = 10", "x = 6", "Fix it: 2x = 12, so x = 10", "x = 6"], ["Corrige : −x = 3, donc x = 3", "x = −3", "Fix it: −x = 3, so x = 3", "x = −3"], ["Corrige : 5 − (x − 2) = 3 − x", "7 − x", "Fix it: 5 − (x − 2) = 3 − x", "7 − x"]],
  },
  "equation-produit": {
    tips: [["image", "Un seul zéro suffit à éteindre tout le produit : A × B = 0 dès que A = 0 ou B = 0.", "One zero is enough to switch off the whole product: A × B = 0 as soon as A = 0 or B = 0."], ["contraste", "x² = 5x : ne divise pas par x, tu perdrais la solution 0. Passe tout à gauche et factorise.", "x² = 5x: do not divide by x, you would lose the solution 0. Move everything left and factorise."]],
    cards: [["A × B = 0", "A = 0 ou B = 0", "A × B = 0", "A = 0 or B = 0"], ["(x − 3)(x + 1) = 0", "x = 3 ou x = −1", "(x − 3)(x + 1) = 0", "x = 3 or x = −1"], ["x² = 9", "x = 3 ou x = −3", "x² = 9", "x = 3 or x = −3"], ["x² = 5x", "x = 0 ou x = 5", "x² = 5x", "x = 0 or x = 5"], ["x² = −4", "aucune solution réelle", "x² = −4", "no real solution"]],
  },
  inequation: {
    tips: [["geste", "Tu divises par un négatif ? Retourne ta main, et retourne le signe avec elle.", "Dividing by a negative? Turn your hand over, and turn the sign with it."], ["image", "Le signe < est une bouche : elle s'ouvre toujours vers le plus grand.", "The sign < is a mouth: it always opens towards the bigger one."]],
    cards: [["2x > 6", "x > 3"], ["−2x > 6", "x < −3"], ["x + 4 < 3", "x < −1"], ["−x ≤ 5", "x ≥ −5"], ["× ou ÷ par un nombre négatif", "le sens de l'inégalité change", "× or ÷ by a negative number", "the inequality sign is reversed"]],
  },
  systeme: {
    tips: [["contraste", "Une inconnue est déjà seule : substitution. Sinon : combinaison.", "One unknown is already alone: substitution. Otherwise: elimination."], ["image", "Deux droites sur un repère : la solution du système est leur point de rencontre.", "Two lines on a grid: the solution is the point where they meet."]],
    cards: [["x + y = 10 et x − y = 2 : valeur de x", "6", "x + y = 10 and x − y = 2: value of x", "6"], ["y = 2x et x + y = 9 : valeur de x", "3", "y = 2x and x + y = 9: value of x", "3"], ["Deux droites sécantes", "une seule solution", "Two lines that cross", "exactly one solution"], ["Deux droites parallèles distinctes", "aucune solution", "Two separate parallel lines", "no solution"], ["Deux droites confondues", "une infinité de solutions", "Two coincident lines", "infinitely many solutions"]],
  },
  "systeme-marche": {
    tips: [["geste", "Cinq doigts, cinq étapes : je nomme, je traduis, je résous, je vérifie, je réponds.", "Five fingers, five steps: name, translate, solve, check, answer."], ["lien", "Traduis comme d'une langue à l'autre : une phrase du problème, une équation.", "Translate as from one language to another: one sentence, one equation."]],
    cards: [["Le double de x", "2x", "Twice x", "2x"], ["3 de plus que x", "x + 3", "3 more than x", "x + 3"], ["3 de moins que x", "x − 3", "3 less than x", "x − 3"], ["La moitié de x", "x/2", "Half of x", "x/2"], ["2 mangues à x F et 3 ananas à y F", "2x + 3y", "2 mangoes at x F and 3 pineapples at y F", "2x + 3y"]],
  },
  pythagore: {
    tips: [["rythme", "Récite les trois familles : 3-4-5, 5-12-13, 8-15-17.", "Chant the three families: 3-4-5, 5-12-13, 8-15-17."], ["image", "Un carré posé sur chaque côté : les deux petits remplissent exactement le grand.", "A square built on each side: the two small ones exactly fill the big one."]],
    cards: [["Le carré de l'hypoténuse", "somme des carrés des deux autres côtés", "The square of the hypotenuse", "sum of the squares of the other two sides"], ["Le carré d'un côté de l'angle droit", "hypoténuse² − autre côté²", "The square of a shorter side", "hypotenuse² − other side²"], ["Côtés 3 et 4 : hypoténuse", "5", "Sides 3 and 4: hypotenuse", "5"], ["Côtés 5 et 12 : hypoténuse", "13", "Sides 5 and 12: hypotenuse", "13"], ["Côtés 8 et 15 : hypoténuse", "17", "Sides 8 and 15: hypotenuse", "17"]],
  },
  thales: {
    tips: [["phrase", "Petit sur grand, partout pareil : AM/AB = AN/AC = MN/BC.", "Small over big, the same everywhere: AM/AB = AN/AC = MN/BC."], ["histoire", "On raconte que Thalès a mesuré une pyramide avec son ombre : même soleil, donc mêmes proportions.", "The story goes that Thales measured a pyramid from its shadow: same sun, so same proportions."]],
    cards: [["AM/AB = AN/AC = ?", "MN/BC"], ["Condition pour utiliser Thalès", "(MN) parallèle à (BC)", "Condition for the equal ratios", "MN parallel to BC"], ["AM = 2 et AB = 6 : AM/AB en fraction simplifiée", "1/3", "AM = 2 and AB = 6: AM/AB as a simplified fraction", "1/3"], ["Rapport 1/3 et MN = 4 : BC", "12", "Ratio 1/3 and MN = 4: BC", "12"]],
  },
  "trigo-rapport": {
    tips: [["phrase", "CAH SOH TOA : Cosinus = Adjacent/Hypoténuse, Sinus = Opposé/Hypoténuse, Tangente = Opposé/Adjacent.", "SOH CAH TOA: Sine = Opposite/Hypotenuse, Cosine = Adjacent/Hypotenuse, Tangent = Opposite/Adjacent."], ["geste", "Pose le doigt sur l'angle : l'adjacent touche ton doigt, l'opposé est en face, l'hypoténuse est la plus longue.", "Put your finger on the angle: the adjacent side touches it, the opposite faces it, the hypotenuse is the longest."]],
    cards: [["cos α", "adjacent/hypoténuse", "cos α", "adjacent/hypotenuse"], ["sin α", "opposé/hypoténuse", "sin α", "opposite/hypotenuse"], ["tan α", "opposé/adjacent", "tan α", "opposite/adjacent"], ["cos² α + sin² α", "1"]],
  },
  "angle-cercle": {
    tips: [["phrase", "Le centre voit double : angle au centre = 2 × angle inscrit.", "The centre sees double: angle at the centre = 2 × angle at the circumference."], ["lien", "Sur un demi-cercle, le centre voit 180°, donc le bord voit 90° : un angle droit.", "In a semicircle the centre sees 180°, so the edge sees 90°: a right angle."]],
    cards: [["Angle inscrit de 35° : angle au centre, même arc", "70°", "35° at the circumference: at the centre, same arc", "70°"], ["Angle inscrit dans un demi-cercle", "90°", "Angle in a semicircle", "90°"], ["Deux angles inscrits, même arc", "ils sont égaux", "Two angles on the same arc", "they are equal"], ["Angle au centre d'un polygone régulier à n côtés", "360° ÷ n", "Angle at the centre of a regular n-sided polygon", "360° ÷ n"], ["Angle au centre de 80° : angle inscrit", "40°", "80° at the centre: at the circumference", "40°"]],
  },
  stats: {
    tips: [["geste", "Médiane : range les valeurs, puis barre-en une à chaque bout jusqu'au milieu. S'il en reste deux, prends leur moyenne.", "Median: put the values in order, cross one off at each end until the middle. If two are left, take their mean."], ["image", "La moyenne est le point d'équilibre d'une planche où chaque note est un poids.", "The mean is the balance point of a plank on which every mark is a weight."]],
    cards: [["Moyenne", "total ÷ effectif", "Mean", "total ÷ how many"], ["Médiane", "valeur du milieu, une fois rangées", "Median", "middle value, once in order"], ["Étendue", "plus grande − plus petite", "Range", "largest − smallest"], ["Mode", "valeur la plus fréquente", "Mode", "most frequent value"]],
  },
  proba: {
    tips: [["phrase", "Favorables sur possibles : ce que je veux, divisé par tout ce qui peut arriver.", "Favourable over possible: what I want, divided by everything that can happen."], ["astuce", "« Au moins un » ou « ne… pas » : calcule le contraire, puis fais 1 − P.", "\"At least one\" or \"not\": work out the opposite, then do 1 − P."]],
    cards: [["Événement impossible", "0", "Impossible event", "0"], ["Événement certain", "1", "Certain event", "1"], ["P(contraire de A)", "1 − P(A)", "P(not A)", "1 − P(A)"], ["P(A), cas équiprobables", "cas favorables ÷ cas possibles", "P(A), equally likely outcomes", "favourable ÷ possible outcomes"]],
  },
  "affine-image": {
    tips: [["image", "Une machine : x entre, f(x) sort. Image : dans le sens de la machine. Antécédent : à l'envers.", "A machine: x goes in, f(x) comes out. Finding f(x): forwards. Finding x: backwards."], ["lien", "Une course en taxi : b est la prise en charge, a le prix de chaque kilomètre.", "A taxi ride: b is the starting fee, a the price of each kilometre."]],
    cards: [["f(x) = 2x + 1 : image de 3", "7", "f(x) = 2x + 1: f(3)", "7"], ["f(x) = 2x + 1 : antécédent de 9", "4", "f(x) = 2x + 1 = 9: x", "4"], ["f(x) = ax + b : f(0)", "b"], ["Coefficient a, connaissant f(u) et f(v)", "(f(v) − f(u)) ÷ (v − u)", "The gradient a, from f(u) and f(v)", "(f(v) − f(u)) ÷ (v − u)"]],
  },
  "droite-lecture": {
    tips: [["geste", "Pars de b sur l'axe vertical, avance de 1, monte de a (ou descends si a est négatif).", "Start at c on the vertical axis, go 1 across, then up by m (or down if m is negative)."], ["phrase", "b comme base de départ, a comme allure de la pente.", "c for where it crosses the axis, m for how much it mounts at each step."]],
    cards: [["y = ax + b avec a > 0", "la droite monte", "y = mx + c with m > 0", "the line goes up"], ["y = ax + b avec a < 0", "la droite descend", "y = mx + c with m < 0", "the line goes down"], ["y = ax + b avec a = 0", "la droite est horizontale", "y = mx + c with m = 0", "the line is horizontal"], ["Valeur de la pente de y = 2x − 3", "2", "Value of the gradient of y = 2x − 3", "2"], ["Ordonnée à l'origine de y = 2x − 3", "−3", "y-intercept of y = 2x − 3", "−3"]],
  },
  volume: {
    tips: [["image", "Aire du fond × hauteur : on empile des tranches identiques, comme des assiettes.", "Area of the base × height: you stack identical slices, like plates."], ["lien", "Un litre, c'est un cube de 10 cm de côté : 1 L = 1 dm³.", "One litre is a cube with 10 cm sides: 1 L = 1 dm³."]],
    cards: [["Cube de 2 cm d'arête", "8 cm³", "Cube with 2 cm edges", "8 cm³"], ["Pavé de 2 cm × 3 cm × 5 cm", "30 cm³", "Cuboid 2 cm × 3 cm × 5 cm", "30 cm³"], ["Cylindre de rayon R et de hauteur h", "π × R² × h", "Cylinder, radius R, height h", "π × R² × h"], ["1 L", "1 dm³"], ["1 m³", "1 000 L", "1 m³", "1,000 L"]],
    plus: { tips: [["histoire", "Verse un cône d'eau dans le cylindre de même base et de même hauteur : il en faut trois pour le remplir.", "Fill a cylinder using a cone with the same base and height: it takes three cones of water."]], cards: [["Cône de rayon R et de hauteur h", "π × R² × h ÷ 3", "Cone, radius R, height h", "π × R² × h ÷ 3"], ["Pyramide : aire de base 12 cm², hauteur 5 cm", "20 cm³", "Pyramid: base area 12 cm², height 5 cm", "20 cm³"]] },
  },
  bases: {
    tips: [["image", "Des boîtes rangées de droite à gauche : en base 2, elles contiennent 1, 2, 4, 8, 16.", "Boxes in a row from right to left: in base 2 they hold 1, 2, 4, 8, 16."], ["geste", "De la base dix vers une autre : divise, note le reste, recommence, puis lis de bas en haut.", "From base ten to another: divide, write the remainder, repeat, then read from the bottom up."]],
    cards: [["Valeur des rangs en base 2", "1, 2, 4, 8, 16", "Place values in base 2", "1, 2, 4, 8, 16"], ["Valeur des rangs en base 5", "1, 5, 25, 125", "Place values in base 5", "1, 5, 25, 125"], ["101 en base 2, écrit en base dix", "5", "101 in base 2, written in base ten", "5"], ["Chiffres permis en base 3", "0, 1 et 2", "Digits allowed in base 3", "0, 1 and 2"], ["10 écrit en base b vaut", "b", "10 written in base b is worth", "b"]],
  },
  ensembles: {
    tips: [["phrase", "∪ ressemble au U de Union : l'un OU l'autre. ∩ est un pont entre les deux : l'un ET l'autre.", "∪ looks like the U of Union: one OR the other. ∩ is a bridge between them: one AND the other."], ["image", "Deux cercles qui se chevauchent : l'amande du milieu est comptée deux fois, donc on l'enlève une fois.", "Two overlapping circles: the middle is counted twice, so take it away once."]],
    cards: [["x ∈ A ∪ B, exactement quand x est", "dans A ou dans B", "x ∈ A ∪ B exactly when x is", "in A or in B"], ["x ∈ A ∩ B, exactement quand x est", "dans A et dans B", "x ∈ A ∩ B exactly when x is", "in A and in B"], ["n(A ∪ B)", "n(A) + n(B) − n(A ∩ B)"], ["Complémentaire de A", "tout ce qui n'est pas dans A", "Complement of A", "everything not in A"], ["∅", "l'ensemble vide", "∅", "the empty set"]],
  },
  variation: {
    tips: [["contraste", "Directe : les deux montent ensemble, le quotient reste. Inverse : l'un monte, l'autre descend, le produit reste.", "Direct: both go up together, the quotient stays. Inverse: one goes up, the other down, the product stays."], ["histoire", "Plus d'ouvriers sur le chantier, moins de jours de travail : c'est l'inverse.", "More workers on site, fewer days of work: that is inverse variation."]],
    cards: [["y proportionnel à x", "y = kx", "y varies directly as x", "y = kx"], ["y inversement proportionnel à x", "y = k/x", "y varies inversely as x", "y = k/x"], ["y proportionnel au carré de x", "y = kx²", "y varies as the square of x", "y = kx²"], ["Proportion directe : ce qui reste constant", "y ÷ x", "Direct variation: what stays constant", "y ÷ x"], ["Proportion inverse : ce qui reste constant", "x × y", "Inverse variation: what stays constant", "x × y"]],
  },
  formule: {
    tips: [["image", "Les chaussures avant les chaussettes : défais d'abord la dernière opération faite.", "Shoes before socks: undo the last operation first."], ["lien", "Chaque opération a son contraire : + et −, × et ÷, carré et racine.", "Every operation has its opposite: + and −, × and ÷, square and root."]],
    cards: [["Pour défaire « + a »", "− a", "To undo \"+ a\"", "− a"], ["Pour défaire « × a »", "÷ a", "To undo \"× a\"", "÷ a"], ["Pour défaire « au carré » (positif)", "racine carrée", "To undo \"squared\" (positive)", "square root"], ["A = L × h : isole L", "L = A/h", "A = L × h: make L the subject", "L = A/h"], ["v = d/t : isole t", "t = d/v", "v = d/t: make t the subject", "t = d/v"]],
  },
  "distance-milieu": {
    tips: [["lien", "La distance, c'est Pythagore caché : un pas horizontal, un pas vertical, et l'hypoténuse.", "Distance is Pythagoras in disguise: one step across, one step up, and the hypotenuse."], ["phrase", "Le milieu est une moyenne, la distance est une racine.", "The midpoint is an average, the distance is a root."]],
    cards: [["Abscisse du milieu de [AB]", "(xA + xB)/2", "x-coordinate of the midpoint of AB", "(xA + xB)/2"], ["AB²", "(xB − xA)² + (yB − yA)²"], ["Milieu de (0 ; 0) et (4 ; 6)", "(2 ; 3)", "Midpoint of (0 ; 0) and (4 ; 6)", "(2 ; 3)"], ["Distance de (0 ; 0) à (3 ; 4)", "5", "Distance from (0 ; 0) to (3 ; 4)", "5"]],
  },
  "vecteur-point": {
    tips: [["phrase", "Arrivée moins départ : le vecteur AB, c'est B moins A.", "End minus start: the vector AB is B minus A."], ["geste", "Un vecteur est une consigne de marche : tant de pas à droite, tant de pas en haut.", "A vector is a walking instruction: so many steps right, so many steps up."]],
    cards: [["Coordonnées du vecteur AB", "(xB − xA ; yB − yA)", "Components of the vector AB", "(xB − xA ; yB − yA)"], ["Vecteur (2 ; −3)", "2 à droite, 3 vers le bas", "Vector (2 ; −3)", "2 right, 3 down"], ["Le vecteur −u", "même longueur, sens contraire", "The vector −u", "same length, opposite direction"], ["Vecteur AB + vecteur BC", "vecteur AC", "Vector AB + vector BC", "vector AC"], ["A(1 ; 2) et AB(3 ; 1) : le point B", "(4 ; 3)", "A(1 ; 2) and AB(3 ; 1): the point B", "(4 ; 3)"]],
  },
  "reels-ranger": {
    tips: [["rythme", "Quatre repères à réciter : √2 ≈ 1,41 ; √3 ≈ 1,73 ; √5 ≈ 2,24 ; π ≈ 3,14.", "Four landmarks to chant: √2 ≈ 1.41, √3 ≈ 1.73, √5 ≈ 2.24, π ≈ 3.14."], ["astuce", "Entre deux nombres positifs, compare les carrés : 2√3 (carré 12) bat √10 (carré 10).", "Between two positive numbers, compare the squares: 2√3 (square 12) beats √10 (square 10)."]],
    cards: [["√2, environ", "1,41", "√2, about", "1.41"], ["√3, environ", "1,73", "√3, about", "1.73"], ["√5, environ", "2,24", "√5, about", "2.24"], ["π, environ", "3,14", "π, about", "3.14"], ["√10, environ", "3,16", "√10, about", "3.16"]],
  },
  "tri-fonctions": {
    tips: [["contraste", "Linéaire : ax, la droite passe par l'origine. Affine : ax + b, elle démarre à la hauteur b.", "Proportional: ax, the line goes through the origin. Linear: ax + b, it starts at height b."], ["test", "Tu vois x², 1/x ou √x une fois tout développé ? Alors ni l'une ni l'autre.", "Do you see x², 1/x or √x once everything is expanded? Then it is neither."]],
    cards: [["Écriture d'une fonction linéaire", "f(x) = ax", "Form of a proportional function", "f(x) = ax"], ["Écriture d'une fonction affine non linéaire", "f(x) = ax + b, avec b ≠ 0", "Form of a linear, non-proportional function", "f(x) = ax + b, with b ≠ 0"], ["Dessin d'une fonction linéaire", "droite passant par l'origine", "Graph of a proportional function", "line through the origin"], ["Nature de f(x) = x²", "ni linéaire ni affine", "Type of f(x) = x²", "neither proportional nor linear"]],
  },
  expression: {
    tips: [["geste", "Mets toujours la valeur de x entre parenthèses avant de calculer.", "Always put the value of x in brackets before you calculate."], ["contraste", "(−3)² = 9, mais −3² = −9 : sans parenthèses, le carré ne touche pas le signe.", "(−3)² = 9, but −3² = −9: without brackets the square leaves the sign alone."]],
    cards: [["2x + 3 pour x = 5", "13", "2x + 3 when x = 5", "13"], ["3 − x pour x = −2", "5", "3 − x when x = −2", "5"], ["4x pour x = −2", "−8", "4x when x = −2", "−8"], ["(−3)²", "9"], ["−3²", "−9"]],
  },
  reduire: {
    tips: [["image", "Des mangues avec des mangues : 3x + 2x = 5x. Mais 3x + 2, ce sont des mangues et des pierres : on laisse.", "Mangoes with mangoes: 3x + 2x = 5x. But 3x + 2 is mangoes and stones: leave it."], ["contraste", "x + x = 2x, mais x × x = x².", "x + x = 2x, but x × x = x²."]],
    cards: [["x + x", "2x"], ["x × x", "x²"], ["5x − x", "4x"], ["3x + 2", "déjà réduit", "3x + 2", "already simplified"], ["3x + (2x − 1)", "5x − 1"]],
  },
  interets: {
    tips: [["image", "Simple : le même billet chaque année. Composé : les intérêts font des petits, qui en font à leur tour.", "Simple: the same note every year. Compound: the interest has children, and they earn too."], ["astuce", "Règle de 72 : à t % d'intérêts composés, un capital double en environ 72 ÷ t années.", "Rule of 72: at t% compound interest, money doubles in about 72 ÷ t years."]],
    cards: [["Intérêts simples pendant n années", "C × t × n ÷ 100", "Simple interest for n years", "P × r × n ÷ 100"], ["Valeur acquise à intérêts composés", "C × (1 + t/100)ⁿ", "Amount with compound interest", "P × (1 + r/100)ⁿ"], ["+ 5 % par an : chaque année, on multiplie par", "1,05", "+ 5% per year: every year, multiply by", "1.05"], ["10 % de 50 000 F pendant 1 an", "5 000 F", "10% of 50,000 F for 1 year", "5,000 F"]],
  },

  // ───────────── Lycée et Sixth Form ─────────────
  intervalles: {
    tips: [["geste", "Le crochet est un bras : tourné vers les nombres, il attrape la borne ; tourné dehors, il la laisse.", "The bracket is an arm: turned towards the numbers it grabs the end; turned outwards it lets it go."], ["phrase", "L'infini ne s'attrape jamais : son crochet est toujours ouvert.", "You can never catch ∞: its bracket is always open."]],
    cards: [["x ≥ 2", "[2 ; +∞["], ["x < 2", "]−∞ ; 2["], ["1 ≤ x < 4", "[1 ; 4["], ["1 < x ≤ 4", "]1 ; 4]"], ["[0 ; 3] ∩ [2 ; 5]", "[2 ; 3]"]],
  },
  "courbe-reference": {
    tips: [["image", "x² sourit, −x² fait la grimace, x³ glisse comme un S, 1/x a deux branches qui se fuient.", "x² smiles, −x² frowns, x³ slides like an S, 1/x has two branches running apart."], ["contraste", "(x − 3)² a son sommet en +3 : à l'intérieur de la parenthèse, le décalage est à l'envers.", "(x − 3)² has its vertex at +3: inside the bracket the shift is reversed."]],
    cards: [["y = x²", "parabole ouverte vers le haut", "y = x²", "parabola opening upwards"], ["y = −x²", "parabole ouverte vers le bas", "y = −x²", "parabola opening downwards"], ["y = x³", "courbe en S, toujours croissante", "y = x³", "S-shaped curve, always increasing"], ["y = 1/x", "hyperbole", "y = 1/x", "hyperbola"], ["Sommet de y = (x − h)² + k", "(h ; k)", "Vertex of y = (x − h)² + k", "(h ; k)"]],
  },
  colinearite: {
    tips: [["geste", "Croise deux doigts (produit en croix) : a × d d'un côté, b × c de l'autre. Égaux ? Colinéaires.", "Cross with two fingers: a × d one way, b × c the other. Equal? Parallel."], ["image", "Deux pirogues sur la même ligne : même sens ou sens contraire, elles restent colinéaires.", "Two canoes along the same line: same way or opposite ways, they are still parallel."]],
    cards: [["u(a ; b) et v(c ; d) colinéaires", "ad − bc = 0", "u(a ; b) and v(c ; d) parallel", "ad − bc = 0"], ["(2 ; 3) et (4 ; y) colinéaires : valeur de y", "6", "(2 ; 3) and (4 ; y) parallel: value of y", "6"], ["A, B et C alignés", "vecteurs AB et AC colinéaires", "A, B and C on one line", "vectors AB and AC parallel"], ["(AB) et (CD) parallèles", "vecteurs AB et CD colinéaires", "Lines AB and CD parallel", "vectors AB and CD parallel"]],
  },
  "suite-terme": {
    tips: [["contraste", "Arithmétique : on ajoute r à chaque pas. Géométrique : on multiplie par q à chaque pas.", "Arithmetic: add the difference at every step. Geometric: multiply by the ratio at every step."], ["geste", "Compte les pas, pas les termes : de u₁ à uₙ, il y a n − 1 pas.", "Count the steps, not the terms: from u₁ to uₙ there are n − 1 steps."]],
    cards: [["Arithmétique : uₙ en fonction de u₀", "uₙ = u₀ + n × r", "Arithmetic: uₙ in terms of u₀", "uₙ = u₀ + n × d"], ["Arithmétique : uₙ en fonction de u₁", "uₙ = u₁ + (n − 1) × r", "Arithmetic: uₙ in terms of u₁", "uₙ = u₁ + (n − 1) × d"], ["Géométrique : uₙ en fonction de u₀", "uₙ = u₀ × qⁿ", "Geometric: uₙ in terms of u₀", "uₙ = u₀ × rⁿ"], ["Géométrique : uₙ en fonction de u₁", "uₙ = u₁ × qⁿ⁻¹", "Geometric: uₙ in terms of u₁", "uₙ = u₁ × rⁿ⁻¹"]],
  },
  "suite-nature": {
    tips: [["test", "Soustrais deux termes voisins, puis divise-les : ce qui reste constant donne la nature.", "Subtract neighbouring terms, then divide them: whatever stays constant tells you the type."], ["lien", "Arithmétique avance comme une droite, géométrique explose (ou s'éteint) comme une exponentielle.", "Arithmetic moves like a straight line, geometric explodes (or fades) like an exponential."]],
    cards: [["uₙ₊₁ − uₙ constant", "arithmétique", "uₙ₊₁ − uₙ constant", "arithmetic"], ["uₙ₊₁ ÷ uₙ constant", "géométrique", "uₙ₊₁ ÷ uₙ constant", "geometric"], ["uₙ = n² : arithmétique ou géométrique ?", "ni l'une ni l'autre", "uₙ = n²: arithmetic or geometric?", "neither"], ["uₙ = 3n + 2 : raison", "3", "uₙ = 3n + 2: common difference", "3"], ["uₙ = 5 × 2ⁿ : raison", "2", "uₙ = 5 × 2ⁿ: common ratio", "2"]],
  },
  "suite-somme": {
    tips: [["histoire", "On raconte que Gauss, écolier, a plié 1 + 2 + … + 100 en deux : 50 paires qui valent 101, soit 5 050.", "The story goes that young Gauss folded 1 + 2 + … + 100 in two: 50 pairs worth 101, so 5,050."], ["phrase", "Suite arithmétique : nombre de termes × moyenne du premier et du dernier.", "Arithmetic sequence: number of terms × average of the first and the last."]],
    cards: [["Somme de termes arithmétiques", "nombre × (premier + dernier)/2", "Sum of arithmetic terms", "number × (first + last)/2"], ["Somme de N termes géométriques, q ≠ 1", "premier × (1 − qᴺ)/(1 − q)", "Sum of N geometric terms, r ≠ 1", "first × (1 − rᴺ)/(1 − r)"], ["Nombre de termes de u₀ à uₙ", "n + 1", "Number of terms from u₀ to uₙ", "n + 1"], ["Nombre de termes de u₁ à uₙ", "n", "Number of terms from u₁ to uₙ", "n"]],
  },
  "derivee-poly": {
    tips: [["geste", "L'exposant descend devant, puis il perd 1 : xⁿ donne nxⁿ⁻¹, donc x³ donne 3x².", "The power comes down in front, then drops by 1: xⁿ gives nxⁿ⁻¹, so x³ gives 3x²."], ["image", "La dérivée est le compteur de pente : une constante est plate, donc sa dérivée est 0.", "The derivative is a slope meter: a constant is flat, so its derivative is 0."]],
    cards: [["Dérivée de x⁴", "4x³", "Derivative of x⁴", "4x³"], ["Dérivée de 5", "0", "Derivative of 5", "0"], ["Dérivée de 3x", "3", "Derivative of 3x", "3"], ["Dérivée de x²", "2x", "Derivative of x²", "2x"], ["Dérivée de x³", "3x²", "Derivative of x³", "3x²"]],
  },
  tangente: {
    tips: [["phrase", "f(a) donne la hauteur, f′(a) donne la pente : il suffit de ces deux nombres.", "f(a) gives the height, f′(a) gives the slope: those two numbers are enough."], ["image", "Zoome très fort sur la courbe : elle finit par se confondre avec sa tangente.", "Zoom in hard on the curve: in the end it looks just like its tangent."]],
    cards: [["Équation de la tangente en a", "y = f′(a)(x − a) + f(a)", "Equation of the tangent at a", "y = f′(a)(x − a) + f(a)"], ["Pente de la tangente en a", "f′(a)", "Gradient of the tangent at a", "f′(a)"], ["Point de contact en a", "(a ; f(a))", "Point of contact at a", "(a ; f(a))"], ["Tangente horizontale en a", "f′(a) = 0", "Horizontal tangent at a", "f′(a) = 0"]],
  },
  extremum: {
    tips: [["image", "Une colline : tu montes (f′ > 0), c'est plat au sommet (f′ = 0), tu descends (f′ < 0).", "A hill: you climb (f′ > 0), it is flat at the top (f′ = 0), you go down (f′ < 0)."], ["contraste", "f′ = 0 ne suffit pas : pour x³ en 0, c'est plat sans sommet. Il faut un changement de signe.", "f′ = 0 is not enough: x³ is flat at 0 with no peak. The sign must change."]],
    cards: [["f′ passe de + à −", "maximum local", "f′ goes from + to −", "local maximum"], ["f′ passe de − à +", "minimum local", "f′ goes from − to +", "local minimum"], ["f′ > 0 sur un intervalle", "f est croissante", "f′ > 0 on an interval", "f is increasing"], ["f′ < 0 sur un intervalle", "f est décroissante", "f′ < 0 on an interval", "f is decreasing"], ["Abscisse du sommet de y = ax² + bx + c", "−b/(2a)", "x-coordinate of the vertex of y = ax² + bx + c", "−b/(2a)"]],
  },
  "derivee-composee": {
    tips: [["rythme", "Produit : « dérive l'un, garde l'autre ; garde l'un, dérive l'autre ».", "Product: \"differentiate one, keep the other; keep one, differentiate the other\"."], ["image", "Fonction composée : une poupée russe. Dérive la grande, puis multiplie par la dérivée de la petite.", "Function of a function: a nesting doll. Differentiate the outer one, then multiply by the derivative of the inner one."]],
    cards: [["(uv)′", "u′v + uv′"], ["(u/v)′", "(u′v − uv′)/v²"], ["(eᵘ)′", "u′eᵘ"], ["(ln u)′", "u′/u"], ["(uⁿ)′", "n × u′ × uⁿ⁻¹"]],
  },
  denombrement: {
    tips: [["image", "Des cases à remplir : écris le nombre de choix dans chacune, puis multiplie.", "Boxes to fill: write the number of choices in each, then multiply."], ["phrase", "Une équipe, c'est un podium dont on efface l'ordre : C(n, k) = A(n, k) ÷ k!", "A team is a podium with the order wiped out: C(n, k) = P(n, k) ÷ k!"]],
    cards: [["4!", "24"], ["5!", "120"], ["0!", "1"], ["C(5, 2)", "10"], ["C(5, 1)", "5"]],
  },
  "denombrement-outil": {
    tips: [["test", "Deux questions, toujours les mêmes : l'ordre compte-t-il ? peut-on répéter ?", "Always the same two questions: does the order matter? can we repeat?"], ["image", "Un podium (l'ordre compte) contre un sac de mangues (l'ordre ne compte pas).", "A podium (order matters) against a bag of mangoes (order does not)."]],
    cards: [["Ordre et répétitions : un code", "nᵏ", "Order and repeats: a code", "nᵏ"], ["Ordre sans répétition : un podium", "A(n, k)", "Order, no repeats: a podium", "P(n, k)"], ["Ni ordre ni répétition : une équipe", "C(n, k)", "No order, no repeats: a team", "C(n, k)"], ["Ranger n livres différents", "n!", "Arrange n different books", "n!"]],
  },
  "cercle-trigo": {
    tips: [["lien", "π, c'est un demi-tour. Tout le reste en découle : π/2 un quart de tour, 2π un tour.", "π is half a turn. Everything follows: π/2 is a quarter turn, 2π a full turn."], ["image", "Une horloge à l'envers : on part de 3 h et on tourne vers midi.", "A clock running backwards: start at 3 o'clock and turn towards 12."]],
    cards: [["π", "180°"], ["π/2", "90°"], ["π/3", "60°"], ["π/4", "45°"], ["π/6", "30°"]],
  },
  "valeurs-trigo": {
    tips: [["rythme", "Sinus de 0, 30, 45, 60, 90° : √0/2, √1/2, √2/2, √3/2, √4/2. On compte 0, 1, 2, 3, 4 sous la racine.", "Sine of 0, 30, 45, 60, 90°: √0/2, √1/2, √2/2, √3/2, √4/2. Count 0, 1, 2, 3, 4 under the root."], ["lien", "Le cosinus est le même refrain à l'envers : cos 30° = sin 60°.", "Cosine is the same tune backwards: cos 30° = sin 60°."]],
    cards: [["sin(π/6)", "1/2"], ["cos(π/6)", "√3/2"], ["sin(π/4)", "√2/2"], ["sin(π/2)", "1"], ["cos(π/2)", "0"]],
  },
  scalaire: {
    tips: [["phrase", "Produit scalaire nul, angle droit entre les vecteurs (non nuls).", "Scalar product zero, right angle between the (non-zero) vectors."], ["image", "L'ombre de v sur u, multipliée par la longueur de u : positive devant, négative derrière.", "The shadow of v on u, times the length of u: positive in front, negative behind."]],
    cards: [["u · v avec les coordonnées", "xx′ + yy′", "u · v from the components", "xx′ + yy′"], ["u · v avec l'angle", "‖u‖ × ‖v‖ × cos(u, v)", "u · v from the angle", "‖u‖ × ‖v‖ × cos(u, v)"], ["u · v = 0", "vecteurs orthogonaux", "u · v = 0", "perpendicular vectors"], ["u · v < 0", "angle de plus de 90°", "u · v < 0", "angle of more than 90°"]],
  },
  "signe-trinome": {
    tips: [["phrase", "Du signe de a à l'extérieur des racines, du signe contraire entre elles. Pas de racine : toujours du signe de a.", "The sign of a outside the roots, the opposite sign between them. No roots: always the sign of a."], ["image", "a > 0 : la parabole sourit, ses deux ailes sont en l'air, son ventre passe sous l'axe.", "a > 0: the parabola smiles, both wings are up, its belly dips below the axis."]],
    cards: [["a > 0, entre les deux racines", "négatif", "a > 0, between the two roots", "negative"], ["a > 0, à l'extérieur des racines", "positif", "a > 0, outside the roots", "positive"], ["Nombre de racines réelles quand Δ < 0", "aucune", "Number of real roots when Δ < 0", "none"], ["Nombre de racines réelles quand Δ = 0", "une seule (double)", "Number of real roots when Δ = 0", "one (repeated)"], ["Racines quand Δ > 0", "(−b ± √Δ)/(2a)", "Roots when Δ > 0", "(−b ± √Δ)/(2a)"]],
  },
  "somme-produit": {
    tips: [["phrase", "La somme prend un moins, le produit n'en prend pas : S = −b/a et P = c/a.", "The sum takes a minus, the product does not: S = −b/a and P = c/a."], ["astuce", "Cherche d'abord les couples qui donnent le produit, puis garde celui qui donne la somme.", "First list the pairs that give the product, then keep the one that gives the sum."]],
    cards: [["Somme des racines de ax² + bx + c", "−b/a", "Sum of the roots of ax² + bx + c", "−b/a"], ["Produit des racines de ax² + bx + c", "c/a", "Product of the roots of ax² + bx + c", "c/a"], ["Équation dont les racines ont pour somme S, pour produit P", "x² − Sx + P = 0", "Equation whose roots have sum S and product P", "x² − Sx + P = 0"], ["Les deux nombres de somme 5 et de produit 6", "2 et 3", "The two numbers with sum 5 and product 6", "2 and 3"], ["a + b + c = 0", "1 est une racine", "a + b + c = 0", "1 is a root"]],
  },
  evolutions: {
    tips: [["contraste", "+ 20 % puis − 20 % ne ramène pas au départ : 1,2 × 0,8 = 0,96, soit − 4 %.", "+20% then −20% does not take you back: 1.2 × 0.8 = 0.96, which is −4%."], ["geste", "Transforme chaque pourcentage en « fois » : les évolutions qui se suivent se multiplient.", "Turn every percentage into a multiplier: changes in a row are multiplied."]],
    cards: [["Augmenter de 20 %", "× 1,2", "Increase by 20%", "× 1.2"], ["Diminuer de 20 %", "× 0,8", "Decrease by 20%", "× 0.8"], ["Augmenter de 5 %", "× 1,05", "Increase by 5%", "× 1.05"], ["Augmenter de 100 %", "× 2", "Increase by 100%", "× 2"], ["Diminuer de 50 %", "× 0,5", "Decrease by 50%", "× 0.5"]],
  },
  limites: {
    tips: [["phrase", "Polynôme ou quotient de polynômes : à l'infini, le plus haut degré commande, oublie les autres termes.", "Polynomial or quotient of polynomials: at infinity the highest power is the boss, forget the other terms."], ["image", "Partager 1 mangue entre une infinité de personnes : presque 0. Diviser par presque rien : immense.", "Share 1 mango among infinitely many people: almost 0. Divide by almost nothing: huge."]],
    cards: [["Limite de 1/x quand x tend vers +∞", "0", "Limit of 1/x as x tends to +∞", "0"], ["Limite de 1/x quand x tend vers 0⁺", "+∞", "Limit of 1/x as x tends to 0⁺", "+∞"], ["Limite de 1/x quand x tend vers 0⁻", "−∞", "Limit of 1/x as x tends to 0⁻", "−∞"], ["Limite de (2x + 1)/(x − 3) quand x tend vers +∞", "2", "Limit of (2x + 1)/(x − 3) as x tends to +∞", "2"], ["Quatre formes indéterminées à connaître", "∞ − ∞, 0 × ∞, ∞/∞, 0/0", "Four indeterminate forms to know", "∞ − ∞, 0 × ∞, ∞/∞, 0/0"]],
  },
  "ln-simplifier": {
    tips: [["phrase", "ln simplifie la vie : × devient +, ÷ devient −, puissance devient ×.", "ln makes life easier: × becomes +, ÷ becomes −, a power becomes ×."], ["contraste", "ln(a + b) ne se coupe pas : seul ln(a × b) donne ln a + ln b.", "ln(a + b) cannot be split: only ln(a × b) gives ln a + ln b."]],
    cards: [["ln(ab), avec a et b positifs", "ln a + ln b", "ln(ab), with a and b positive", "ln a + ln b"], ["ln(a/b), avec a et b positifs", "ln a − ln b", "ln(a/b), with a and b positive", "ln a − ln b"], ["ln(aⁿ), avec a positif", "n × ln a", "ln(aⁿ), with a positive", "n × ln a"], ["ln 1", "0"], ["ln e", "1"]],
  },
  "ln-exp-equation": {
    tips: [["geste", "Avant tout calcul, écris le domaine : l'intérieur d'un ln doit être strictement positif.", "Before any calculation, write the domain: what is inside ln must be positive."], ["lien", "ln et exp sont deux portes face à face : passer l'une puis l'autre te ramène au départ.", "ln and exp are two facing doors: go through one then the other and you are back."]],
    cards: [["eˣ = 1", "x = 0"], ["ln x = 0", "x = 1"], ["eˣ = −2", "aucune solution", "eˣ = −2", "no solution"], ["eˣ = 5", "x = ln 5"], ["ln x = 2", "x = e²"]],
  },
  primitive: {
    tips: [["geste", "L'exposant gagne 1, puis on divise par lui : l'inverse exact de la dérivée.", "The power goes up by 1, then divide by it: exactly the reverse of differentiating."], ["test", "Dérive ta réponse : tu dois retomber sur la fonction de départ.", "Differentiate your answer: you must land back on the starting function."]],
    cards: [["Une primitive de xⁿ (n ≠ −1)", "xⁿ⁺¹/(n + 1)", "An antiderivative of xⁿ (n ≠ −1)", "xⁿ⁺¹/(n + 1)"], ["Une primitive de 1/x (x > 0)", "ln x", "An antiderivative of 1/x (x > 0)", "ln x"], ["Une primitive de eᵃˣ (a ≠ 0)", "eᵃˣ/a", "An antiderivative of eᵃˣ (a ≠ 0)", "eᵃˣ/a"], ["Une primitive de cos x", "sin x", "An antiderivative of cos x", "sin x"], ["Une primitive de sin x", "−cos x", "An antiderivative of sin x", "−cos x"]],
  },
  integrale: {
    tips: [["phrase", "F du haut moins F du bas.", "F at the top minus F at the bottom."], ["image", "L'aire sous la courbe : au-dessus de l'axe elle compte en plus, en dessous elle compte en moins.", "The area under the curve: above the axis it counts as plus, below it counts as minus."]],
    cards: [["Intégrale de f de a à b, avec une primitive F", "F(b) − F(a)", "Integral of f from a to b, with an antiderivative F", "F(b) − F(a)"], ["Intégrale de f de a à a", "0", "Integral of f from a to a", "0"], ["On échange les deux bornes", "l'intégrale change de signe", "Swap the two limits", "the integral changes sign"], ["Valeur moyenne de f sur [a ; b]", "intégrale ÷ (b − a)", "Mean value of f on [a ; b]", "integral ÷ (b − a)"]],
  },
  "complexe-point": {
    tips: [["lien", "a + bi, c'est le point (a ; b) : partie réelle à l'horizontale, partie imaginaire à la verticale.", "a + bi is the point (a ; b): real part across, imaginary part up."], ["image", "Le conjugué est le reflet dans l'eau : l'axe réel est la surface.", "The conjugate is the reflection in water: the real axis is the surface."]],
    cards: [["Partie réelle de 3 − 2i", "3", "Real part of 3 − 2i", "3"], ["Partie imaginaire de 3 − 2i", "−2", "Imaginary part of 3 − 2i", "−2"], ["Conjugué de 3 − 2i", "3 + 2i", "Conjugate of 3 − 2i", "3 + 2i"], ["Point qui représente i", "(0 ; 1)", "Point that represents i", "(0 ; 1)"], ["Passer au conjugué, sur le dessin", "symétrie par rapport à l'axe réel", "Taking the conjugate, on the Argand diagram", "reflection in the real axis"]],
  },
  "complexe-calcul": {
    tips: [["rythme", "Quatre temps qui tournent : i, −1, −i, 1, et on recommence.", "Four beats going round: i, −1, −i, 1, and start again."], ["geste", "Un i au dénominateur ? Multiplie en haut et en bas par le conjugué.", "An i in the denominator? Multiply top and bottom by the conjugate."]],
    cards: [["i²", "−1"], ["i³", "−i"], ["i⁴", "1"], ["(a + bi)(a − bi)", "a² + b²"], ["(1 + i)²", "2i"]],
  },
  "module-argument": {
    tips: [["image", "Le module dit à quelle distance de O, l'argument dit dans quelle direction : comme un guide.", "The modulus says how far from O, the argument says in which direction: like a guide."], ["phrase", "Quand on multiplie, les modules se multiplient et les arguments s'ajoutent.", "When you multiply, the moduli multiply and the arguments add."]],
    cards: [["Module de a + bi", "√(a² + b²)", "Modulus of a + bi", "√(a² + b²)"], ["Argument de i", "π/2", "Argument of i", "π/2"], ["Argument de −1", "π", "Argument of −1", "π"], ["Module de z × w", "produit des modules", "Modulus of z × w", "product of the moduli"], ["Argument de z × w", "somme des arguments", "Argument of z × w", "sum of the arguments"]],
  },
  "arbre-proba": {
    tips: [["rythme", "Le long du chemin, on multiplie ; d'un chemin à l'autre, on additionne.", "Along the path, multiply; from path to path, add."], ["contraste", "« B sachant A » : on se place déjà sur la branche A. « A et B » : on parcourt tout le chemin.", "\"B given A\": you are already on branch A. \"A and B\": you walk the whole path."]],
    cards: [["P(A ∩ B)", "P(A) × P(B sachant A)", "P(A ∩ B)", "P(A) × P(B given A)"], ["P(B), avec l'arbre", "P(A ∩ B) + P(Ā ∩ B)", "P(B), from the tree", "P(A ∩ B) + P(Ā ∩ B)"], ["P(A sachant B)", "P(A ∩ B) ÷ P(B)", "P(A given B)", "P(A ∩ B) ÷ P(B)"], ["Branches qui partent d'un même nœud", "leur somme vaut 1", "Branches from the same node", "they add up to 1"], ["A et B indépendants", "P(A ∩ B) = P(A) × P(B)", "A and B independent", "P(A ∩ B) = P(A) × P(B)"]],
  },
  binomiale: {
    tips: [["phrase", "Trois morceaux : choisir les places C(n, k), payer les succès pᵏ, payer les échecs (1 − p)ⁿ⁻ᵏ.", "Three pieces: choose the places C(n, k), pay for the successes pᵏ, pay for the failures (1 − p)ⁿ⁻ᵏ."], ["test", "Trois conditions : même épreuve répétée, répétitions indépendantes, deux issues seulement.", "Three conditions: the same trial repeated, independent repeats, only two outcomes."]],
    cards: [["P(X = k)", "C(n, k) × pᵏ × (1 − p)ⁿ⁻ᵏ"], ["Espérance", "np", "Mean", "np"], ["Variance", "np(1 − p)"], ["P(X ≥ 1)", "1 − (1 − p)ⁿ"]],
  },
  esperance: {
    tips: [["image", "L'espérance : ce que tu gagnerais en moyenne par partie si tu jouais des milliers de fois.", "The mean: what you would win on average per game if you played thousands of times."], ["phrase", "La variance : la moyenne des carrés moins le carré de la moyenne.", "The variance: the mean of the squares minus the square of the mean."]],
    cards: [["E(X)", "somme des produits valeur × probabilité", "E(X)", "sum of (value × probability)"], ["V(X)", "E(X²) − [E(X)]²", "Var(X)", "E(X²) − [E(X)]²"], ["Écart type", "√V(X)", "Standard deviation", "√Var(X)"], ["Somme des probabilités", "1", "Sum of the probabilities", "1"], ["E(aX + b)", "aE(X) + b"]],
  },
  "point-moyen": {
    tips: [["image", "Le nuage de points est un essaim : G est son centre, et la droite d'ajustement passe par lui.", "The cloud of points is a swarm: G is its centre, and the best-fit line goes through it."], ["geste", "Méthode de Mayer : coupe le nuage en deux moitiés, prends le point moyen de chacune, relie-les.", "Two-group method: cut the cloud into two halves, take the mean point of each, join them."]],
    cards: [["Point moyen G", "(moyenne des x ; moyenne des y)", "Mean point G", "(mean of x ; mean of y)"], ["Les 2 points qui définissent la droite de Mayer", "G₁ et G₂, points moyens des deux groupes", "The 2 points that define the two-group line", "G₁ and G₂, mean points of the two groups"], ["Pente de la droite (G₁G₂)", "(y₂ − y₁)/(x₂ − x₁)", "Gradient of the line G₁G₂", "(y₂ − y₁)/(x₂ − x₁)"], ["Prévoir y pour un x donné", "remplacer x dans l'équation", "Predict y for a given x", "put x into the equation"]],
  },
  congruences: {
    tips: [["image", "Une horloge : 15 h, c'est 3 h. Donc 15 ≡ 3 [12].", "A clock: 15:00 is 3 o'clock. So 15 ≡ 3 (mod 12)."], ["geste", "Grande puissance ? Calcule les premières et guette le premier reste qui revient (souvent 1) : le cycle est trouvé.", "Big power? Work out the first few and wait for a remainder to come back (often 1): you have the cycle."]],
    cards: [["a ≡ b [n]", "n divise a − b", "a ≡ b (mod n)", "n divides a − b"], ["15 ≡ ? [12]", "3", "15 ≡ ? (mod 12)", "3"], ["−1 ≡ ? [7]", "6", "−1 ≡ ? (mod 7)", "6"], ["a ≡ b et c ≡ d : produit ac", "ac ≡ bd", "a ≡ b and c ≡ d: product ac", "ac ≡ bd"], ["10 ≡ ? [9]", "1", "10 ≡ ? (mod 9)", "1"]],
  },
  "equa-diff": {
    tips: [["lien", "y′ = ay : la vitesse est proportionnelle à la quantité. C'est la signature de l'exponentielle.", "y′ = ay: the speed is proportional to the amount. That is the signature of the exponential."], ["test", "Dérive ta solution et remplace dans l'équation : les deux côtés doivent coïncider.", "Differentiate your solution and put it into the equation: both sides must agree."]],
    cards: [["y′ = ay : toutes les solutions", "y = Ceᵃˣ", "y′ = ay: all the solutions", "y = Ceᵃˣ"], ["y′ = ay + b (a ≠ 0) : la solution constante", "y = −b/a", "y′ = ay + b (a ≠ 0): the constant solution", "y = −b/a"], ["y′ = ay + b (a ≠ 0) : toutes les solutions", "y = Ceᵃˣ − b/a", "y′ = ay + b (a ≠ 0): all the solutions", "y = Ceᵃˣ − b/a"], ["À quoi sert y(0) ?", "à trouver C", "What is y(0) for?", "to find C"], ["y = Ceᵃˣ avec a < 0, en +∞", "y tend vers 0", "y = Ceᵃˣ with a < 0, at +∞", "y tends to 0"]],
    plus: { tips: [["contraste", "Ordre 1 (y′) : exponentielle. Ordre 2 avec + (y″ + ω²y = 0) : un ressort, donc cos et sin.", "First order (y′): exponential. Second order with + (y″ + ω²y = 0): a spring, so cos and sin."]], cards: [["y″ + ω²y = 0 (ω ≠ 0)", "y = A cos(ωx) + B sin(ωx)"]] },
  },
  radians: {
    tips: [["phrase", "π radians, 180 degrés, un demi-tour : trois noms pour la même chose.", "π radians, 180 degrees, half a turn: three names for the same thing."], ["image", "1 radian : l'arc a exactement la longueur du rayon.", "1 radian: the arc is exactly as long as the radius."]],
    cards: [["Des degrés vers les radians", "× π/180", "From degrees to radians", "× π/180"], ["Des radians vers les degrés", "× 180/π", "From radians to degrees", "× 180/π"], ["Un tour complet", "2π rad", "A full turn", "2π rad"], ["60° = ? rad", "π/3"], ["180° = ? rad", "π"]],
    plus: { cards: [["Longueur d'un arc (θ en radians)", "rθ", "Arc length (θ in radians)", "rθ"], ["Aire d'un secteur (θ en radians)", "½r²θ", "Area of a sector (θ in radians)", "½r²θ"]] },
  },
  "binome-newton": {
    tips: [["image", "Le triangle de Pascal : des 1 sur les bords, chaque case est la somme des deux au-dessus.", "Pascal's triangle: 1s along the edges, every box is the sum of the two above it."], ["rythme", "Les exposants de a descendent, ceux de b montent, et leur somme fait toujours n.", "The powers of a go down, those of b go up, and they always add up to n."]],
    cards: [["Coefficients de (a + b)²", "1, 2, 1", "Coefficients of (a + b)²", "1, 2, 1"], ["Coefficients de (a + b)³", "1, 3, 3, 1", "Coefficients of (a + b)³", "1, 3, 3, 1"], ["Coefficients de (a + b)⁴", "1, 4, 6, 4, 1", "Coefficients of (a + b)⁴", "1, 4, 6, 4, 1"], ["Terme général de (a + b)ⁿ", "C(n, k) × aⁿ⁻ᵏ × bᵏ", "General term of (a + b)ⁿ", "C(n, k) × aⁿ⁻ᵏ × bᵏ"], ["Somme des coefficients de (a + b)ⁿ", "2ⁿ", "Sum of the coefficients of (a + b)ⁿ", "2ⁿ"]],
  },
  "reste-polynome": {
    tips: [["phrase", "Le reste de la division de P(x) par x − a, c'est P(a) : une valeur, aucune division.", "The remainder when P(x) is divided by x − a is P(a): one value, no division."], ["contraste", "x + 3, c'est x − (−3) : on calcule P(−3), pas P(3).", "x + 3 is x − (−3): work out P(−3), not P(3)."]],
    cards: [["Reste de la division de P(x) par x − 2", "P(2)", "Remainder when P(x) is divided by x − 2", "P(2)"], ["Reste de la division de P(x) par x + 3", "P(−3)", "Remainder when P(x) is divided by x + 3", "P(−3)"], ["P(a) = 0", "x − a divise P(x)", "P(a) = 0", "x − a is a factor of P(x)"], ["Reste de la division de x² par x − 4", "16", "Remainder when x² is divided by x − 4", "16"]],
  },
  logarithmes: {
    tips: [["phrase", "Un log répond à une seule question : « quel exposant ? » log₂ 8 = 3 car 2³ = 8.", "A log answers one question: \"what power?\" log₂ 8 = 3 because 2³ = 8."], ["rythme", "× devient +, ÷ devient −, puissance passe devant.", "× becomes +, ÷ becomes −, a power moves to the front."]],
    cards: [["log₂ 8", "3"], ["log₁₀ 100", "2"], ["log₅ 5", "1"], ["log₅ 1", "0"], ["log a + log b, avec a et b positifs", "log(ab)", "log a + log b, with a and b positive", "log(ab)"]],
  },
  "equation-trigo": {
    tips: [["geste", "Même cosinus : points sur une même verticale. Même sinus : points sur une même horizontale.", "Same cosine: points on one vertical line. Same sine: points on one horizontal line."], ["contraste", "cos donne a et −a ; sin donne a et π − a. Ajoute 2kπ, k entier.", "cos gives a and −a; sin gives a and π − a. Add 2kπ, k an integer."]],
    cards: [["cos x = cos a", "x = a + 2kπ ou x = −a + 2kπ", "cos x = cos a", "x = a + 2kπ or x = −a + 2kπ"], ["sin x = sin a", "x = a + 2kπ ou x = π − a + 2kπ", "sin x = sin a", "x = a + 2kπ or x = π − a + 2kπ"], ["cos x = 0", "x = π/2 + kπ"], ["sin x = 0", "x = kπ"]],
  },
  "vecteurs-3d": {
    tips: [["lien", "Mêmes formules qu'en plan, avec un troisième morceau pour z.", "The same formulas as in the plane, with a third piece for z."], ["image", "Le coin d'une salle : deux arêtes au sol pour x et y, une arête qui monte pour z.", "The corner of a room: two edges on the floor for x and y, one edge going up for z."]],
    cards: [["Norme de (a ; b ; c)", "√(a² + b² + c²)", "Length of (a ; b ; c)", "√(a² + b² + c²)"], ["u · v dans l'espace", "xx′ + yy′ + zz′", "u · v in 3D", "xx′ + yy′ + zz′"], ["Produit scalaire nul", "vecteurs orthogonaux", "Scalar product zero", "perpendicular vectors"], ["Coordonnées d'un milieu", "moyennes des coordonnées", "Coordinates of a midpoint", "averages of the coordinates"]],
    plus: { tips: [["geste", "Main droite : pouce u, index v, le majeur montre le produit vectoriel.", "Right hand: thumb u, index v, the middle finger shows the vector product."]], cards: [["Produit vectoriel de u et v", "un vecteur orthogonal à u et à v", "Vector product of u and v", "a vector perpendicular to both u and v"]] },
  },
  "matrice-produit": {
    tips: [["geste", "Main gauche sur une ligne de A, main droite sur une colonne de B : multiplie et additionne en avançant.", "Left hand along a row of A, right hand down a column of B: multiply and add as you go."], ["rythme", "Déterminant : « a d moins b c ». La diagonale qui descend, moins celle qui monte.", "Determinant: \"a d minus b c\". The diagonal going down, minus the one going up."]],
    cards: [["Déterminant de [a  b | c  d]", "ad − bc", "Determinant of [a  b | c  d]", "ad − bc"], ["AB et BA", "différents en général", "AB and BA", "different in general"], ["A a un inverse", "déterminant non nul", "A has an inverse", "determinant not zero"], ["Inverse de [a  b | c  d]", "[d  −b | −c  a] ÷ (ad − bc)", "Inverse of [a  b | c  d]", "[d  −b | −c  a] ÷ (ad − bc)"], ["A × matrice identité", "A", "A × identity matrix", "A"]],
  },
  "serie-somme": {
    tips: [["image", "Marche vers un mur en faisant toujours la moitié du reste : 1/2 + 1/4 + 1/8 + … s'approche de 1.", "Walk towards a wall, always half of what is left: 1/2 + 1/4 + 1/8 + … gets closer and closer to 1."], ["test", "S∞ = a/(1 − r), mais vérifie d'abord que r est entre −1 et 1. Sinon, la somme infinie n'existe pas.", "S∞ = a/(1 − r), but first check that r is between −1 and 1. Otherwise there is no sum."]],
    cards: [["1/2 + 1/4 + 1/8 + …", "1"], ["1 + 1/2 + 1/4 + …", "2"], ["1 + 1/3 + 1/9 + …", "3/2"], ["Condition pour que S∞ existe", "−1 < r < 1", "Condition for S∞ to exist", "−1 < r < 1"]],
    plus: { cards: [["1 + 2 + … + n", "n(n + 1)/2"], ["1² + 2² + … + n²", "n(n + 1)(2n + 1)/6"]] },
  },
  cinematique: {
    tips: [["phrase", "SUVAT, accélération constante : S déplacement, U vitesse de départ, V vitesse finale, A accélération, T temps.", "SUVAT, constant acceleration: S displacement, U start velocity, V final velocity, A acceleration, T time."], ["test", "Quelle lettre manque dans l'énoncé ? Prends la formule qui s'en passe.", "Which letter is missing from the question? Take the formula without it."]],
    cards: [["Vitesse finale, sans connaître s", "v = u + at", "Final velocity, s unknown", "v = u + at"], ["Déplacement, sans connaître v", "s = ut + ½at²", "Displacement, v unknown", "s = ut + ½at²"], ["Relation où t n'apparaît pas", "v² = u² + 2as", "The formula without t", "v² = u² + 2as"], ["Déplacement, sans connaître a", "s = ½(u + v)t", "Displacement, a unknown", "s = ½(u + v)t"]],
  },
  "quantite-mouvement": {
    tips: [["image", "Deux chariots qui se cognent : ce que l'un perd, l'autre le gagne. Le total ne bouge pas.", "Two trolleys bump: what one loses, the other gains. The total does not change."], ["geste", "Choisis un sens positif avec une flèche avant d'écrire : l'autre sens prend un signe −.", "Draw an arrow for the positive direction first: the other way takes a − sign."]],
    cards: [["Quantité de mouvement", "masse × vitesse", "Momentum", "mass × velocity"], ["Impulsion, à partir de la force F et de la durée t", "F × t", "Impulse, from the force F and the time t", "F × t"], ["Choc sans force extérieure : la somme des mv après", "la même qu'avant", "Collision, no outside force: total mv afterwards", "the same as before"], ["Vitesses de deux chariots qui restent accrochés", "une seule vitesse commune", "Velocities of two trolleys that stick together", "one common velocity"], ["Coefficient de restitution e", "vitesse d'éloignement ÷ vitesse d'approche", "Coefficient of restitution e", "separation speed ÷ approach speed"]],
  },
  coniques: {
    tips: [["contraste", "Un + entre les carrés : ellipse. Un − : hyperbole. Un seul carré : parabole.", "A + between the squares: ellipse. A −: hyperbola. Only one square: parabola."], ["image", "Coupe un cône : en biais, une ellipse ; bien droit vers le bas, une hyperbole ; parallèlement au bord, une parabole.", "Slice a cone: at a slant, an ellipse; straight down, a hyperbola; parallel to the sloping edge, a parabola."]],
    cards: [["x²/a² + y²/b² = 1, avec a ≠ b", "ellipse", "x²/a² + y²/b² = 1, with a ≠ b", "ellipse"], ["x²/a² − y²/b² = 1", "hyperbole", "x²/a² − y²/b² = 1", "hyperbola"], ["y² = 2px", "parabole", "y² = 2px", "parabola"], ["Ellipse avec a > b : c²", "a² − b²", "Ellipse with a > b: c²", "a² − b²"], ["Hyperbole : c²", "a² + b²", "Hyperbola: c²", "a² + b²"]],
  },
  amortissement: {
    tips: [["image", "La machine perd une marche de même hauteur chaque année, jusqu'au sol : c'est l'amortissement linéaire.", "The machine drops one equal step every year until it reaches the floor: that is straight-line depreciation."], ["contraste", "Linéaire : la même somme chaque année. Dégressif : le même pourcentage de ce qui reste.", "Straight line: the same amount every year. Reducing balance: the same percentage of what is left."]],
    cards: [["Annuité linéaire, sans valeur résiduelle", "valeur d'achat ÷ durée", "Straight-line charge per year, no scrap value", "cost ÷ useful life"], ["Valeur nette comptable", "valeur d'achat − amortissements cumulés", "Net book value", "cost − accumulated depreciation"], ["Taux linéaire sur 5 ans", "20 %", "Straight-line rate over 5 years", "20%"], ["Taux linéaire sur 4 ans", "25 %", "Straight-line rate over 4 years", "25%"]],
  },
  "croissance-ranger": {
    tips: [["contraste", "Au-delà de 1, les puissances grandissent. Entre 0 et 1, elles rapetissent : 0,5² = 0,25.", "Beyond 1, powers grow. Between 0 and 1, they shrink: 0.5² = 0.25."], ["image", "Le nombre 1 est un carrefour : √x, x, x² et x³ s'y croisent tous.", "The number 1 is a crossroads: √x, x, x² and x³ all meet there."]],
    cards: [["Ordre de x, x², x³ et √x pour 0 < x < 1", "x³ < x² < x < √x", "Order of x, x², x³ and √x for 0 < x < 1", "x³ < x² < x < √x"], ["Ordre de x, x², x³ et √x pour x > 1", "√x < x < x² < x³", "Order of x, x², x³ and √x for x > 1", "√x < x < x² < x³"], ["Quand x = 1", "tous égaux", "When x = 1", "all equal"], ["0,5²", "0,25", "0.5²", "0.25"], ["√0,25", "0,5", "√0.25", "0.5"]],
  },
  ...PROG_MEMOS,
};

/** Compétences dont une partie des cartes dépasse le niveau 2 : la version « base » sert aux classes plafonnées. */
export const memoOf = (name: BaseName, base = false): { tips: readonly MemoTip[]; cards: readonly MemoCard[] } => {
  const m = MEMOS[name], more = MORE[name] ?? [], plus = base ? undefined : m.plus;
  return { tips: [...m.tips, ...(plus?.tips ?? [])], cards: [...m.cards, ...(plus?.cards ?? []), ...more, ...fondOf(name)] };
};
/** Les cartes qu'un jeu peut mélanger : réponses courtes, une seule bonne par question. */
export const gameCards = (name: BaseName, base = false): readonly MemoCard[] => memoOf(name, base).cards.filter(isShort);
/** Consigne d'un paquet, quand la question seule ne dit pas quoi faire. */
export const askOf = (name: BaseName, l: "fr" | "en"): string | null => ASK[name]?.[l === "fr" ? 0 : 1] ?? null;
/**
 * Identifiant stable d'une carte : il dépend de sa question, pas de sa place.
 * Ajouter ou déplacer une carte ne mélange donc plus les révisions d'un élève.
 */
export function cardId(name: BaseName, c: MemoCard): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < c[0].length; i++) h = Math.imul(h ^ c[0].charCodeAt(i), 0x01000193) >>> 0;
  return `${name}.c${h.toString(36)}`;
}
/** En anglais, « (3 ; 0) » s'écrit « (3, 0) ». */
const comma = (s: string) => s.replace(/ ; /g, ", ").replace(/ %/g, "%");
/** Une carte dans la langue demandée. */
export const cardText = (c: MemoCard, l: "fr" | "en"): readonly [cue: string, answer: string] => (l === "fr" ? [c[0], c[1]] : c.length === 4 ? [comma(c[2]), comma(c[3])] : [comma(c[0]), comma(c[1])]);
export const tipText = (t: MemoTip, l: "fr" | "en") => (l === "fr" ? t[1] : comma(t[2]));
