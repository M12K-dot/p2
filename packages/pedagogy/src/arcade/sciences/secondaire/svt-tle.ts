import { fiches } from "../cep/fiches";

export const SVT_TLE = fiches("SVTEEHB", String.raw`
# Le monde vivant : cellule, reproduction et hérédité
@ s01 La cellule échange et travaille
= s0-membrane Les échanges à travers la membrane
i La membrane plasmique est une double couche de phospholipides où flottent des protéines : c'est la mosaïque fluide.
i Transport passif, sans dépense d'énergie : diffusion simple (O₂, CO₂) ou facilitée par une protéine (glucose). Il va du plus concentré vers le moins concentré.
i Transport actif : une pompe consomme de l'ATP et fait passer un ion contre son gradient. Les grosses particules passent par des vésicules : endocytose, exocytose.
T Pour chaque substance, la cellule possède un mode de passage. | Range chaque exemple ou chaque caractère.
Diffusion simple :: le dioxygène traverse directement la double couche de lipides ; le dioxyde de carbone sort d'une cellule musculaire ; une hormone lipidique entre sans aide dans la cellule
Diffusion facilitée :: le glucose entre dans un globule rouge grâce à une protéine ; des ions potassium sortent par un canal ouvert ; elle a besoin d'une protéine, mais pas d'ATP
Transport actif :: une pompe rejette du sodium vers un milieu plus riche en sodium ; il s'arrête si la cellule manque d'ATP ; il maintient des différences de concentration
Passage par des vésicules :: un macrophage avale une bactérie ; un plasmocyte déverse des anticorps ; un neurone libère un neurotransmetteur
B On mesure le potassium contenu dans des globules rouges, en millimoles par litre. Sang frais : 150. Après 3 jours à 4 °C, 50 de moins. Après 6 jours à 4 °C, encore 30 de moins. On réchauffe alors à 37 °C en ajoutant du glucose : on retrouve presque le sang frais, à 10 près. Si l'on réchauffe sans glucose, 60. Si l'on réchauffe avec du glucose et un poison de la pompe, autant que sans glucose. | Monte chaque barre à la concentration.
Sang frais = 150
3 j à 4 °C = 100
6 j à 4 °C = 70
37 °C, glucose = 140
37 °C seul = 60
37 °C, poison = 60
G On compare des solutions en comptant les particules dissoutes, et non les grammes. | Règle le résultat de chaque calcul.
Glucose (180 g/mol) : 54 g dans 1 L. Concentration => 0.3 mol/L | 0 2 0.05
NaCl à 0,15 mol/L, entièrement séparé en ions. Particules dissoutes => 0.3 mol/L | 0 2 0.05
Ions Na⁺ rejetés par la pompe pour un ATP consommé => 3 | 0 10 1
Ions K⁺ que la pompe fait entrer pour un ATP consommé => 2 | 0 10 1
30 ions Na⁺ rejetés par la pompe. Molécules d'ATP consommées => 10 | 0 30 1
Pression π = R T C, avec R = 0,08, T = 300 K, C = 0,3 mol/L => 7.2 atm | 0 20 0.1
X Au microscope électronique, la membrane apparaît comme deux traits sombres séparés par une bande claire. | Complète l'interprétation.
La membrane est formée de deux couches de [phospholipides].
Leurs têtes, qui aiment l'eau, sont dites [hydrophiles] : elles sont tournées vers l'extérieur et vers le cytoplasme.
Leurs queues d'acides gras, qui fuient l'eau, se cachent au [centre] de la membrane.
Des [protéines] la traversent : elles servent de canaux, de pompes ou de récepteurs.
Tous ces éléments se déplacent sans cesse : on parle de mosaïque [fluide].
Des sucres fixés à la surface externe servent à la [reconnaissance] entre cellules.
+ rigide ; hydrophobes ~ Ce mot convient aux queues, qui fuient l'eau. ; nucléotides
= s0-muscle L'énergie de la contraction musculaire
i Dans un sarcomère, les filaments d'actine glissent entre les filaments de myosine : le muscle raccourcit, mais les filaments gardent leur longueur.
i La contraction exige du calcium, libéré par le réticulum, et de l'ATP.
i L'ATP en réserve dure quelques secondes. Il est refait par la phosphocréatine (tout de suite), la fermentation lactique (effort intense) et la respiration (effort long).
O Un gardien de but plonge : ses muscles répondent en quelques centièmes de seconde. | Remets les événements dans l'ordre.
Un message nerveux arrive à la plaque motrice > L'acétylcholine déclenche un potentiel d'action musculaire > Le réticulum libère des ions calcium > Le calcium se fixe sur les filaments d'actine > Les sites de fixation de la myosine sont découverts > Les têtes de myosine s'attachent à l'actine > Les têtes de myosine pivotent et tirent l'actine > Un nouvel ATP détache les têtes de myosine
T Un sprint de 100 m et un marathon n'utilisent pas les mêmes voies pour refaire l'ATP. | Range chaque caractère.
Phosphocréatine :: elle refait l'ATP en une seule réaction ; elle domine pendant les dix premières secondes ; elle sert à un haltérophile qui soulève sa barre
Fermentation lactique :: elle domine dans un 400 m couru à fond ; elle produit de l'acide lactique ; elle ne donne que 2 ATP par glucose
Respiration :: elle se met en place lentement, puis dure des heures ; elle peut utiliser les acides gras ; elle domine chez le marathonien ; elle rejette du CO₂ et de l'eau
B On mesure le dioxygène consommé par une coureuse, en décilitres par minute. Au repos, 3. Après 1 min de course, cinq fois plus. Après 3 min, 12 de plus qu'à 1 min. Après 5 min, 3 de plus qu'à 3 min. Après 10 min, le même niveau qu'à 5 min. Deux minutes après l'arrêt, 18 de moins qu'à 10 min : elle rembourse sa dette d'oxygène. | Monte chaque barre à la bonne valeur.
Repos = 3
1 min = 15
3 min = 27
5 min = 30
10 min = 30
Arrêt + 2 min = 12
G Un sarcomère au repos mesure environ 2,5 µm. | Règle le résultat de chaque calcul.
Le sarcomère passe de 2,5 à 2 µm. Raccourcissement => 20 % | 0 100 5
10 000 sarcomères de 2,5 µm bout à bout. Longueur => 25 mm | 0 100 1
Bande sombre de 1,6 µm au repos. Sa longueur pendant la contraction => 1.6 µm | 0 3 0.1
Fréquence cardiaque maximale à 18 ans, par la formule 220 − âge => 202 | 100 220 1
Un glucose donne 36 ATP avec O₂, 2 sans O₂. Rapport => 18 fois | 0 40 1
@ s02 Méiose et fécondation
= s0-meiose La méiose et la quantité d'ADN
i La méiose comporte une seule réplication de l'ADN, suivie de deux divisions. Une cellule à 2n chromosomes donne quatre cellules à n chromosomes.
i Première division, réductionnelle : les chromosomes homologues se séparent. Seconde division, équationnelle : les chromatides se séparent.
i Brassage intrachromosomique : échanges (crossing-over) en prophase I. Brassage interchromosomique : répartition au hasard des paires en anaphase I.
O Dans l'anthère d'une fleur d'hibiscus, on observe des cellules mères des grains de pollen. | Remets les étapes de la méiose dans l'ordre.
L'ADN de la cellule mère est répliqué > Les chromosomes homologues s'associent par paires > Des fragments sont échangés entre chromatides homologues > Les paires se placent à l'équateur de la cellule > Les chromosomes homologues se séparent > Deux cellules à n chromosomes doubles se forment > Les centromères des chromosomes doubles se coupent > Quatre cellules à n chromosomes simples sont formées
B On suit la quantité d'ADN d'une cellule, en unités. Avant toute réplication, 8. Après la réplication, le double. Dans chaque cellule issue de la première division, la moitié de la valeur précédente. Dans un gamète, après la seconde division, encore la moitié. Dans la cellule-œuf, deux gamètes sont réunis. Juste avant la première mitose de cet œuf, son ADN est répliqué. | Monte chaque barre à la quantité d'ADN.
Au départ = 8
Répliquée = 16
Division I = 8
Gamète = 4
Cellule-œuf = 8
Avant mitose = 16
G Compter les chromosomes demande de savoir à quel moment on regarde. | Règle le nombre attendu.
Espèce humaine : paires d'homologues visibles en prophase I => 23 | 0 100 1
Espèce humaine : chromosomes d'une cellule en métaphase II => 23 | 0 100 1
Espèce humaine : chromatides d'une cellule en métaphase II => 46 | 0 100 1
Espèce à 2n = 6 : gamètes différents possibles, sans crossing-over => 8 | 0 100 1
Espèce à 2n = 8 : gamètes différents possibles, sans crossing-over => 16 | 0 100 1
Un spermatozoïde de coq a 39 chromosomes. Cellule de peau du coq => 78 | 0 100 1
T Un candidat doit reconnaître la division observée sur des photographies. | Range chaque observation.
Première division de méiose :: des chromosomes homologues groupés par paires ; des chiasmas entre chromatides ; des chromosomes doubles qui partent vers chaque pôle
Seconde division de méiose :: n chromosomes doubles alignés à l'équateur ; elle n'est pas précédée d'une réplication ; elle s'achève par des cellules à n chromosomes simples
Mitose :: 2n chromosomes doubles alignés, sans former de paires ; deux cellules filles identiques à la cellule mère ; elle assure la croissance d'une racine ; elle remplace les cellules de la peau
= s0-gametes Gamétogenèse et fécondation
i Spermatogenèse : continue de la puberté à un âge avancé ; un spermatocyte I donne quatre spermatozoïdes.
i Ovogenèse : commence avant la naissance, s'arrête, puis reprend à chaque cycle ; un ovocyte I donne un seul gros gamète et des globules polaires.
i La fécondation rétablit 2n chromosomes et réunit deux lots tirés au hasard : chaque enfant est unique.
T La fabrication des gamètes suit deux calendriers très différents. | Range chaque caractère.
Spermatogenèse :: elle débute à la puberté ; elle se poursuit sans interruption ; elle donne quatre gamètes égaux ; elle se déroule dans les tubes séminifères ; elle s'achève par une transformation en cellule mobile
Ovogenèse :: elle débute avant la naissance ; elle est bloquée en prophase I pendant des années ; elle partage très inégalement le cytoplasme ; elle ne se termine que si un spermatozoïde entre ; elle cesse à la ménopause
O Des millions de spermatozoïdes partent, un seul entrera. | Remets les étapes de la fécondation dans l'ordre.
Des spermatozoïdes traversent la glaire du col > Des spermatozoïdes arrivent dans la trompe > L'enveloppe de l'ovocyte II attire et fixe un spermatozoïde > L'acrosome du spermatozoïde libère des enzymes > Les membranes des deux gamètes fusionnent > L'ovocyte II bloque l'entrée des autres spermatozoïdes > L'ovocyte II achève sa méiose et expulse un globule polaire > Les deux pronoyaux se rapprochent et se réunissent > La première mitose de l'œuf commence
R Au cours d'un cycle, un follicule de l'ovaire change plusieurs fois de forme et de nom. | Relie chaque structure à sa description.
Le follicule primordial => un ovocyte I entouré de quelques cellules aplaties
Le follicule secondaire => un ovocyte I entouré de plusieurs couches de cellules, sans cavité
Le follicule tertiaire => un ovocyte I et une cavité qui commence à se remplir de liquide
Le follicule mûr => une grande cavité et un ovocyte II prêt à être expulsé
Le corps jaune => ce que devient le follicule rompu après l'ovulation
Le globule polaire => une minuscule cellule qui emporte un lot de chromosomes
G Une division inégale change tous les comptes. | Règle le nombre attendu.
Spermatozoïdes obtenus à partir de 10 spermatocytes I => 40 | 0 100 1
Gamètes femelles obtenus à partir de 10 ovocytes I => 10 | 0 100 1
Spermatozoïdes obtenus à partir de 10 spermatocytes II => 20 | 0 100 1
Chromosomes d'un spermatocyte II humain => 23 | 0 100 1
Un ovocyte par cycle, 13 cycles par an. Ovocytes libérés en 5 ans => 65 | 0 100 1
Chromosomes d'une spermatogonie humaine => 46 | 0 100 1
@ s03 Les lois de l'hérédité
= s0-mono La transmission d'un seul caractère
i Deux parents de lignées pures donnent une F1 homogène. Le caractère visible en F1 est dominant ; l'autre est récessif.
i F1 × F1 : 3/4 de dominants et 1/4 de récessifs. Si aucun allèle ne domine : 1/4, 1/2, 1/4.
i Croisement-test : on croise l'individu à étudier avec un homozygote récessif. Les phénotypes obtenus révèlent directement ses gamètes.
B Chez le maïs, « grain jaune » domine « grain blanc ». Chez la belle-de-nuit, une plante à fleurs rouges et une plante à fleurs blanches, toutes deux pures, donnent une F1 à fleurs roses. On récolte 400 grains de F1 × F1 chez le maïs, 400 grains d'un croisement-test de cette F1, et 400 plantes de F1 × F1 chez la belle-de-nuit. | Monte chaque barre à l'effectif attendu.
F2 jaunes = 300
F2 blancs = 100
Test jaunes = 200
Test blancs = 200
F2 roses = 200
F2 rouges = 100
R L'allèle A domine l'allèle a, sauf indication contraire. | Relie chaque croisement à sa descendance.
A//A × a//a => 100 % [A], tous hétérozygotes
A//a × A//a => 3/4 [A] et 1/4 [a]
A//a × a//a => 1/2 [A] et 1/2 [a]
A//A × A//a => 100 % [A], mais une moitié seulement d'hétérozygotes
a//a × a//a => 100 % [a]
A//a × A//a, sans dominance => 1/4, 1/2, 1/4 : trois phénotypes
A//a × A//a, si A//A meurt avant la naissance => 2/3 [A] et 1/3 [a]
X On croise une drosophile à ailes longues et une drosophile à ailes vestigiales, toutes deux de lignée pure. La F1 a des ailes longues. | Complète la rédaction du candidat.
La F1 est homogène : la première loi de [Mendel] est vérifiée.
L'allèle « ailes longues » est [dominant] sur l'allèle « ailes vestigiales ».
Le génotype de la F1 s'écrit vg⁺//vg : la F1 est [hétérozygote].
Croisée avec une mouche à ailes vestigiales, une mouche de F1 donne [50] % d'ailes longues : c'est un croisement-[test].
Ces proportions prouvent que la F1 produit deux sortes de [gamètes], en quantités égales.
+ homozygote ; 75 ~ Cette proportion s'obtient en croisant deux mouches de F1. ; récessif
G Un résultat de croisement est une probabilité, jamais une promesse. | Règle la valeur attendue.
800 plantes issues de A//a × A//a. Plantes [a] attendues => 200 | 0 1000 25
800 plantes issues de A//a × a//a. Plantes [a] attendues => 400 | 0 1000 25
800 plantes issues de A//A × a//a. Plantes [a] attendues => 0 | 0 1000 25
Part d'homozygotes, A//A et a//a réunis, dans une F2 => 50 % | 0 100 5
300 plantes [A] d'une F2 (A dominant). Hétérozygotes attendus parmi elles => 200 | 0 300 10
Deux parents A//a : probabilité que leurs deux enfants soient [a], arrondie => 6 % | 0 100 1 | 1
= s0-di Deux caractères : gènes indépendants ou liés
i Gènes indépendants, portés par deux paires de chromosomes : un double hétérozygote produit quatre types de gamètes à 25 %. F2 : 9/16, 3/16, 3/16, 1/16.
i Gènes liés, portés par le même chromosome : les gamètes parentaux dominent, les gamètes recombinés viennent d'un crossing-over.
i Distance entre deux gènes, en centimorgans (cM) = pourcentage de recombinés au croisement-test.
T Pour savoir si deux gènes sont liés, on regarde les proportions, pas les couleurs. | Range chaque résultat ou chaque affirmation.
Gènes indépendants :: un croisement-test donne quatre phénotypes à 25 % ; la F2 montre 9/16, 3/16, 3/16 et 1/16 ; les gènes sont sur deux paires de chromosomes ; leur brassage a lieu en anaphase I
Gènes liés, avec crossing-over :: un croisement-test donne 41 %, 41 %, 9 % et 9 % ; les phénotypes recombinés sont minoritaires ; leur distance se calcule en centimorgans ; leur brassage a lieu en prophase I
Gènes liés, sans crossing-over :: un croisement-test donne deux phénotypes à 50 % ; la F2 d'une lignée [A B] et d'une lignée [a b] ne montre que ces deux phénotypes ; aucun individu recombiné n'apparaît
B Un premier couple de gènes est indépendant : on récolte 800 plantes de F2, où A et B dominent. Un second couple de gènes, lié, est distant de 10 cM : le croisement-test, dont le double hétérozygote vient de parents [A B] et [a b], donne 500 plantes. Les deux types parentaux sont égaux entre eux, les deux types recombinés aussi. | Monte chaque barre à l'effectif attendu.
F2 [A B] = 450
F2 [A b] = 150
F2 [a B] = 150
F2 [a b] = 50
Test [A B] = 225
Test [A b] = 25
X Morgan croise des drosophiles femelles doubles hétérozygotes (corps gris, ailes longues) avec des mâles à corps noir et ailes vestigiales. Il obtient 41,5 % de grises à ailes longues, 41,5 % de noires à ailes vestigiales et 17 % d'autres mouches. | Complète l'interprétation.
Si les gènes étaient indépendants, chaque phénotype représenterait [25] % de la descendance.
Or, les phénotypes [parentaux] sont largement majoritaires : les deux gènes sont donc [liés].
Les autres mouches sont dites [recombinées].
Elles s'expliquent par un échange de fragments, le [crossing-over], pendant la prophase I chez la femelle.
La distance entre les deux gènes est de [17] centimorgans.
+ 41,5 ; dominés ; fécondation ~ La fécondation réunit les gamètes, elle n'échange pas de fragments de chromosome.
G On compte les recombinés pour dresser une carte des gènes. | Règle le résultat de chaque calcul.
Croisement-test : 1 000 mouches, dont 120 recombinées. Distance => 12 cM | 0 100 1
Gènes distants de 8 cM, 500 descendants au test. Recombinés attendus => 40 | 0 200 5
Gènes distants de 20 cM. Part de chacun des deux types parentaux => 40 % | 0 100 1
Ordre a, b, c : a-b = 6 cM, b-c = 9 cM. Distance a-c => 15 cM | 0 100 1
F2 de gènes indépendants : 1 600 plantes. Doubles récessives => 100 | 0 1600 50
Individu A//a B//b, gènes indépendants. Types de gamètes => 4 | 0 20 1
@ s04 L'hérédité humaine
= s0-pedigree Lire un arbre généalogique
i Allèle récessif : deux parents sains peuvent avoir un enfant malade. Allèle dominant : un enfant malade a au moins un parent malade.
i Si une fille est malade alors que son père est sain, un gène récessif porté par le chromosome X est exclu.
i Récessif lié à l'X (hémophilie, daltonisme) : les garçons sont surtout touchés ; la mère peut être conductrice sans être malade.
T Un arbre généalogique se lit comme une enquête : chaque lien élimine une hypothèse. | Range chaque indice ou chaque maladie.
Autosomique récessif :: deux parents sains ont une fille malade ; la drépanocytose ; l'albinisme oculocutané ; la maladie frappe souvent des enfants de cousins, garçons et filles à égalité
Autosomique dominant :: deux parents malades ont une fille saine ; un père malade la transmet à un fils sur deux environ ; aucune génération n'est sautée ; un seul allèle muté suffit, chez l'homme comme chez la femme
Récessif lié à l'X :: l'hémophilie A ; le daltonisme ; une mère malade n'a que des fils malades ; un grand-père malade a des petits-fils malades par sa fille saine
R Les groupes sanguins permettent souvent d'exclure une hypothèse. | Relie chaque couple aux enfants possibles.
Père AB, mère O => des enfants A ou B, jamais O ni AB
Père O, mère O => uniquement des enfants O
Père AB, mère AB => des enfants A, B ou AB, jamais O
Père A//O, mère B//O => des enfants des quatre groupes
Deux parents de Rhésus négatif => uniquement des enfants de Rhésus négatif
Mère Rh−, père Rh+ homozygote => uniquement des enfants Rh+, avec une grossesse à surveiller
G Avant de calculer, on écrit les génotypes possibles et leurs probabilités. | Règle la probabilité, arrondie si besoin.
Mère conductrice de l'hémophilie, père sain. Risque pour un fils => 50 % | 0 100 1
Mère conductrice de l'hémophilie, père sain. Risque pour une fille => 0 % | 0 100 1
Père daltonien, mère saine non conductrice. Filles conductrices => 100 % | 0 100 1
Parents sains, frère albinos. Probabilité qu'une sœur saine soit porteuse => 67 % | 0 100 1 | 1
Femme porteuse avec une probabilité de 2/3, mari porteur. Risque pour un enfant => 17 % | 0 100 1 | 1
Un parent atteint, hétérozygote, maladie dominante, conjoint sain. Risque => 50 % | 0 100 1
X M. et Mme K., tous deux sains, ont un fils et une fille atteints de la même maladie héréditaire. | Complète le raisonnement du généticien.
Les parents sont sains et leurs enfants malades : l'allèle de la maladie est [récessif].
Si le gène était porté par le chromosome Y, seul le [fils] pourrait être malade.
S'il était porté par le chromosome [X], la fille malade aurait reçu un allèle malade de son père.
Ce père serait alors lui-même [malade], ce qui n'est pas le cas.
Le gène est donc porté par un [autosome].
M. et Mme K. sont tous deux [hétérozygotes], et le risque est de 1/4 à chaque naissance.
+ dominant ; homozygotes ; gamète
= s0-mutations Mutations et diagnostic prénatal
i Une mutation est un changement de la séquence de l'ADN : substitution, délétion ou insertion. Elle crée de nouveaux allèles.
i Une mutation germinale (cellules des gonades) peut passer aux enfants ; une mutation somatique disparaît avec la personne.
i Diagnostic prénatal : échographie, prise de sang, puis, si un risque existe, prélèvement de cellules (choriocentèse, amniocentèse). Il se fait avec l'accord éclairé de la mère.
R Le même type d'accident peut être sans effet ou très grave : tout dépend de l'endroit. | Relie chaque mutation à son effet sur la protéine.
Un codon est remplacé par un codon synonyme => la protéine reste identique
GAG devient GTG dans le gène de la bêta-globine => un acide aminé est changé : c'est l'hémoglobine S
Un codon devient un codon stop => la protéine est raccourcie
Un seul nucléotide est perdu => tous les codons suivants sont décalés
Trois nucléotides voisins, un codon entier, sont perdus => un acide aminé manque, sans décalage
Tout le gène est copié une deuxième fois => la cellule possède deux exemplaires, dont l'un peut évoluer
O Le premier enfant d'un couple est drépanocytaire. Pour la nouvelle grossesse, le couple demande une amniocentèse. | Remets les étapes dans l'ordre.
Le médecin informe le couple sur l'examen et ses risques > La mère donne son accord écrit > L'échographie repère la position du fœtus > Une fine aiguille prélève un peu de liquide amniotique > Le laboratoire isole les cellules du fœtus > Les cellules isolées sont mises en culture > L'ADN des cellules cultivées est analysé > Le médecin explique le résultat au couple > Le couple prépare la suite avec l'équipe soignante
T Toutes les mutations n'ont ni la même cause ni le même avenir. | Range chaque exemple.
Mutation germinale, transmissible :: une erreur de réplication dans une spermatogonie ; un ovocyte dont un gène est altéré par des rayons X ; l'allèle S apparu autrefois chez un ancêtre
Mutation somatique, non transmise aux enfants :: une tache de peau née d'un coup de soleil ; une cellule de bronche modifiée par le tabac ; une cellule du foie altérée par une toxine de moisissure
Agent mutagène :: les rayons ultraviolets ; l'aflatoxine d'une arachide moisie ; le benzopyrène de la fumée ; la radioactivité
G Un codon compte trois nucléotides : on peut prévoir les dégâts d'une mutation. | Règle le résultat.
Délétion de 6 nucléotides, soit deux codons entiers. Acides aminés perdus => 2 | 0 100 1
Insertion d'un nucléotide juste après le 40e codon. Acides aminés inchangés => 40 | 0 100 1
Codon 51 sur 146 transformé en codon stop. Acides aminés de la protéine => 50 | 0 200 1
Nucléotides changés entre l'allèle A et l'allèle S de la bêta-globine => 1 | 0 20 1
Une mutation touche 1 gamète sur 50 000. Sur 200 000 gamètes => 4 | 0 20 1
@ s05 Les hormones de la reproduction
= s0-testosterone La commande hormonale chez l'homme
i L'hypothalamus libère la GnRH par à-coups ; l'hypophyse répond par la LH et la FSH ; le testicule produit testostérone et spermatozoïdes.
i La testostérone freine l'hypothalamus et l'hypophyse : ce rétrocontrôle négatif maintient son taux presque constant.
O Le taux de testostérone vient de baisser un peu chez un adulte. | Remets les étapes de sa correction dans l'ordre.
Le taux de testostérone baisse dans le sang > Le frein exercé sur l'hypothalamus se relâche > L'hypothalamus libère davantage de GnRH > L'hypophyse libère davantage de LH > Les cellules de Leydig sont plus stimulées > La sécrétion de testostérone augmente > Le taux de testostérone redevient normal > Le frein sur l'hypothalamus se rétablit
B Chez des rats adultes, on dose la LH du sang, en unités (valeurs simplifiées pour l'exercice). Rat témoin : 10. Rat castré : cinq fois plus. Rat castré qui reçoit un peu de testostérone : 20 de moins que le castré. Rat castré qui en reçoit une dose normale : comme le témoin. Rat dont l'hypothalamus est détruit : la moitié du témoin. Même rat, à qui l'on injecte de la GnRH par à-coups : comme le témoin. | Monte chaque barre au taux de LH.
Témoin = 10
Castré = 50
Peu de testo. = 30
Dose normale = 10
Hypothal. ôté = 5
GnRH pulsée = 10
R Dans cette chaîne de commande, chaque maillon a un messager et une cible. | Relie chaque élément à son rôle.
La GnRH => stimule l'hypophyse, par à-coups
La LH => stimule les cellules de Leydig
La FSH => stimule, avec la testostérone, les cellules de Sertoli
La testostérone => entretient les caractères sexuels secondaires et freine la LH
L'inhibine => freine surtout la sécrétion de FSH
Les cellules de Sertoli => soutiennent et nourrissent les futurs spermatozoïdes
X M. Tchoua, sportif, s'injecte de la testostérone achetée en cachette. Il consulte, car le couple n'arrive pas à avoir d'enfant. | Complète l'explication du médecin.
L'hormone injectée s'ajoute à celle du corps : son taux dans le sang devient trop [élevé].
Elle [freine] alors l'hypothalamus et l'hypophyse.
L'hypophyse libère moins de LH et moins de [FSH].
Privés de stimulation, les testicules [rétrécissent] et fabriquent beaucoup moins de [spermatozoïdes].
C'est un exemple de rétrocontrôle [négatif]. L'arrêt doit être suivi par un médecin.
+ positif ; stimule ; ovocytes
= s0-cycles Les cycles de la femme et leur maîtrise
i Avant l'ovulation, les follicules sécrètent surtout de l'œstradiol ; après elle, le corps jaune sécrète surtout de la progestérone.
i Un taux élevé et durable d'œstradiol exerce un rétrocontrôle positif : il provoque le pic de LH, qui déclenche l'ovulation. Le reste du temps, le rétrocontrôle est négatif.
i Pilule combinée : ses hormones freinent l'hypophyse, donc pas de pic de LH ni d'ovulation. Grossesse : l'hormone hCG maintient le corps jaune.
B Un laboratoire dose la progestérone d'une femme au cours d'un cycle de 28 jours, en nanogrammes par millilitre. Au jour 5, 1. Au jour 14, le double. Au jour 17, 6 de plus qu'au jour 14. Au jour 21, 6 de plus qu'au jour 17. Au jour 24, 4 de moins qu'au jour 21. Au jour 28, retour à la valeur du jour 5. | Monte chaque barre au taux de progestérone.
Jour 5 = 1
Jour 14 = 2
Jour 17 = 8
Jour 21 = 14
Jour 24 = 10
Jour 28 = 1
O Un cycle ovarien est une conversation entre le cerveau et l'ovaire. | Remets les événements dans l'ordre.
La FSH fait grandir plusieurs follicules > Un follicule prend l'avantage sur les autres > Le follicule dominant sécrète beaucoup d'œstradiol > L'œstradiol élevé stimule l'hypophyse > Un pic de LH se produit > Le follicule rompu libère l'ovocyte > Le corps jaune sécrète de la progestérone > Le corps jaune régresse faute de fécondation > La chute des hormones provoque les règles
T Le gynécologue situe chaque signe dans le cycle. | Range chaque événement.
Avant l'ovulation :: un follicule grossit ; l'œstradiol domine ; la muqueuse de l'utérus se reconstruit après les règles
Autour de l'ovulation :: la LH atteint son pic ; un ovocyte est expulsé ; la glaire du col devient claire et filante
Après l'ovulation :: le corps jaune est actif ; la progestérone domine ; la température du matin reste un peu plus haute ; la muqueuse de l'utérus devient sécrétrice
X Deux jeunes femmes ont des hormones ovariennes élevées, et ni l'une ni l'autre n'ovule. Mme A prend une pilule combinée, Mme B est enceinte. | Complète la comparaison.
Chez Mme A, les hormones de la pilule freinent l'[hypophyse].
Sans pic de [LH], aucun ovocyte n'est libéré.
La pilule épaissit aussi la [glaire] du col, ce qui gêne les spermatozoïdes.
Chez Mme B, l'embryon sécrète une hormone, l'[hCG], que détecte le test de grossesse.
Elle maintient en vie le [corps] jaune, qui continue de sécréter de la progestérone.
Plus tard, c'est le [placenta] qui prend le relais.
+ insuline ; cerveau ; ocytocine ~ L'ocytocine agit surtout au moment de l'accouchement et de l'allaitement.
# La communication nerveuse
@ s06 Le neurone et la synapse
= s0-potentiels Potentiel de repos et potentiel d'action
i Au repos, l'intérieur de la fibre est négatif par rapport à l'extérieur : environ −70 mV. La pompe Na⁺/K⁺ entretient les différences de concentration.
i Si la dépolarisation atteint le seuil (environ −50 mV), un potentiel d'action naît, toujours de même amplitude : c'est la loi du tout ou rien.
i Dépolarisation : entrée de Na⁺. Repolarisation : sortie de K⁺. La gaine de myéline accélère la conduction, qui saute d'un nœud de Ranvier à l'autre.
G Une microélectrode est enfoncée dans une fibre nerveuse, une autre reste à la surface. | Règle la valeur lue ou calculée.
Potentiel de repos d'un neurone => −70 mV | −120 60 5 | 1
Potentiel au sommet d'un potentiel d'action => 30 mV | −120 60 5 | 1
De −70 à +30 mV : amplitude du potentiel d'action => 100 mV | 0 200 5
Seuil de −50 mV, repos de −70 mV. Dépolarisation nécessaire => 20 mV | 0 100 5
Électrodes à 6 cm l'une de l'autre, retard de 1 ms. Vitesse => 60 m/s | 0 200 5
Stimulation deux fois plus forte que le seuil. Amplitude du potentiel => 100 mV | 0 200 5
B On dose les principaux ions de part et d'autre de la membrane d'un neurone, en millimoles par litre. Potassium : 140 dedans, 28 fois moins dehors. Sodium : 145 dehors, 15 dedans. Chlorure : 110 dehors, 100 de moins dedans. | Monte chaque barre à la concentration.
K⁺ dedans = 140
K⁺ dehors = 5
Na⁺ dedans = 15
Na⁺ dehors = 145
Cl⁻ dedans = 10
Cl⁻ dehors = 110
O Une stimulation atteint le seuil : tout se joue en deux millisecondes. | Remets les événements dans l'ordre.
La membrane est au repos, à −70 mV > La stimulation amène la membrane au seuil > Les canaux à sodium s'ouvrent en grand nombre > L'entrée de sodium rend l'intérieur positif > Les canaux à sodium se ferment > La sortie de potassium ramène l'intérieur au négatif > La membrane devient un court instant plus négative qu'au repos > La membrane retrouve −70 mV
T La courbe d'un potentiel d'action se lit morceau par morceau. | Range chaque événement ou chaque caractère.
Potentiel de repos :: la pompe Na⁺/K⁺ compense les fuites d'ions ; la valeur reste stable autour de −70 mV ; aucun message ne circule
Dépolarisation :: les canaux à sodium dépendants du voltage s'ouvrent ; le potentiel passe de −50 à +30 mV ; des ions sodium entrent
Repolarisation et retour au repos :: des ions potassium sortent ; les canaux à sodium sont inactivés ; la fibre est réfractaire : elle ne répond pas à une nouvelle stimulation ; le potentiel redescend sous −70 mV avant de se stabiliser
= s0-synapse La transmission synaptique
i À la synapse chimique, le message électrique devient chimique : un neurotransmetteur traverse la fente et se fixe sur des récepteurs.
i Une synapse excitatrice dépolarise le neurone suivant (PPSE) ; une synapse inhibitrice l'hyperpolarise (PPSI). Le neurone fait la somme : il ne répond que si le seuil est atteint.
i Beaucoup de drogues et de poisons agissent à la synapse, en imitant, en bloquant ou en prolongeant l'action d'un neurotransmetteur.
L Entre deux neurones, il n'y a pas de contact, mais un espace de vingt à cinquante millionièmes de millimètre. | Place chaque nom sur la synapse.
synapse
+ gaine de myéline ; plaque osseuse ; hémoglobine
O Le message franchit la synapse dans un seul sens, en une demi-milliseconde environ. | Remets les étapes dans l'ordre.
Un potentiel d'action arrive à la terminaison > Les canaux à calcium de la terminaison s'ouvrent > Les ions calcium entrent dans la terminaison > Les vésicules fusionnent avec la membrane présynaptique > Le neurotransmetteur est libéré dans la fente > Le neurotransmetteur se fixe sur les récepteurs > Des canaux ioniques s'ouvrent dans la membrane postsynaptique > Le potentiel du neurone postsynaptique change > Le neurotransmetteur est détruit ou recapturé
R Un pharmacologue peut deviner l'effet d'une substance s'il sait où elle agit. | Relie chaque substance à son mode d'action.
Le curare => occupe les récepteurs musculaires de l'acétylcholine : le muscle est paralysé
La toxine botulique => empêche la libération d'acétylcholine par la terminaison
La cocaïne => bloque la recapture de la dopamine, qui s'accumule dans la fente
La nicotine => imite l'acétylcholine sur certains récepteurs
Un insecticide organophosphoré => bloque l'enzyme qui détruit l'acétylcholine
La morphine => imite les endorphines et freine les messages de douleur
La toxine tétanique => supprime la libération des messagers inhibiteurs : le muscle se crispe
G Repos : −70 mV. Seuil : −50 mV. Le neurone additionne ce qu'il reçoit au même moment. | Règle le résultat.
Trois PPSE de 5 mV arrivent ensemble. Potentiel atteint => −55 mV | −100 40 5
Trois PPSE de 5 mV et un PPSI de 10 mV. Potentiel atteint => −65 mV | −100 40 5
Un seul PPSI de 10 mV. Potentiel atteint => −80 mV | −100 40 5
Nombre de PPSE de 5 mV simultanés pour atteindre le seuil => 4 | 0 20 1
Six PPSE et deux PPSI, tous de 5 mV. Potentiel atteint => −50 mV | −100 40 5
Trois synapses à franchir, 0,5 ms chacune. Retard total => 1.5 ms | 0 10 0.5
@ s07 Du réflexe au geste volontaire
= s0-reflexe Le réflexe myotatique
i Réflexe myotatique : un muscle qu'on étire se contracte aussitôt. Il maintient la posture.
i Son arc comprend deux neurones seulement et une synapse dans la moelle épinière : il est monosynaptique.
i En même temps, un interneurone inhibe le muscle antagoniste : c'est l'innervation réciproque.
O Le médecin frappe un petit coup sous la rotule, et la jambe se détend. | Remets les événements dans l'ordre.
Le marteau étire le tendon de la rotule > Le muscle extenseur de la cuisse est étiré > Le fuseau neuromusculaire produit des potentiels d'action > La fibre sensitive conduit ces potentiels par la racine dorsale > Une synapse dans la moelle excite le motoneurone > L'axone du motoneurone sort par la racine ventrale > La plaque motrice active les fibres musculaires > Le muscle extenseur se contracte et la jambe s'élève
B On étire un muscle de plus en plus et on compte les potentiels d'action de sa fibre sensitive, par seconde. Sans étirement, 10. À 1 mm, le double. À 2 mm, 20 de plus qu'à 1 mm. À 3 mm, 20 de plus qu'à 2 mm. À 4 mm, le double de 2 mm. À 5 mm, 20 de plus qu'à 4 mm. | Monte chaque barre à la fréquence. L'amplitude des potentiels, elle, ne change pas.
0 mm = 10
1 mm = 20
2 mm = 40
3 mm = 60
4 mm = 80
5 mm = 100
G Le temps de réponse d'un réflexe trahit le nombre de synapses traversées. | Règle le résultat de chaque calcul.
Trajet de 80 cm dans la fibre sensitive, à 80 m/s. Durée => 10 ms | 0 50 1
Trajet aller et retour de 1,6 m, à 80 m/s. Durée => 20 ms | 0 50 1
Réponse en 24 ms, dont 20 dans les fibres et 3,5 au muscle. Délai de synapse => 0.5 ms | 0 5 0.1
À 0,5 ms par synapse, délai de 0,5 ms dans la moelle. Synapses => 1 | 0 10 1
Dans un autre réflexe, délai de 2 ms dans la moelle. Synapses => 4 | 0 10 1
Neurones de l'arc réflexe myotatique, sans l'interneurone inhibiteur => 2 | 0 10 1
X Quand le triceps se contracte par réflexe, le biceps se relâche au même instant. | Complète l'explication.
Deux muscles qui font des mouvements opposés sont dits [antagonistes].
La fibre sensitive du triceps se ramifie dans la substance [grise] de la moelle.
Une branche excite [directement] le motoneurone du triceps, par une seule synapse.
Une autre excite un [interneurone], qui libère un messager inhibiteur sur le motoneurone du biceps.
Ce motoneurone est alors [hyperpolarisé] : il n'émet plus de message.
Le biceps, privé d'ordres, se [relâche] et ne gêne pas le mouvement.
+ contracte ; dépolarisé ; blanche ~ La substance blanche contient les fibres, pas les corps cellulaires.
= s0-cerveau Le cerveau et la motricité volontaire
i Le cortex est divisé en aires spécialisées : motrice (lobe frontal), de la sensibilité (lobe pariétal), visuelle (lobe occipital), auditive (lobe temporal).
i Les voies motrices se croisent : l'hémisphère gauche commande le côté droit du corps.
i Un AVC est une urgence. Visage qui tombe, bras sans force, parole troublée : on appelle les secours tout de suite, car chaque minute compte.
R L'imagerie montre quelles régions du cortex consomment le plus de dioxygène pendant une tâche. | Relie chaque région à ce qu'elle permet.
L'aire motrice primaire => envoyer l'ordre de mouvement vers la moelle
L'aire prémotrice => préparer l'enchaînement des gestes
L'aire de la sensibilité générale => sentir un objet posé sur la main
L'aire visuelle => percevoir les images venues des yeux
L'aire auditive => percevoir les sons
L'aire de Broca => articuler des mots
Le cervelet => coordonner le geste et garder l'équilibre
O Tu décides d'attraper un stylo de la main droite. | Remets les étapes dans l'ordre.
L'avant du cerveau prend la décision de saisir le stylo > L'aire prémotrice gauche prépare le geste > L'aire motrice primaire gauche émet la commande > Les fibres motrices descendent vers le bulbe rachidien > Les fibres motrices passent du côté droit > Les fibres motrices atteignent la moelle cervicale > Les motoneurones droits transmettent la commande > Les muscles de la main droite se contractent
T Le neurologue déduit la place d'une lésion à partir de ce que le malade ne peut plus faire. | Range chaque trouble selon la région touchée.
Hémisphère gauche, aire motrice :: le bras droit est paralysé ; la moitié droite du visage tombe ; la jambe droite ne porte plus
Hémisphère droit, aire motrice :: la main gauche ne serre plus ; le pied gauche traîne
Lobe occipital :: le malade ne voit plus, alors que ses yeux sont sains ; il perd la vue d'une moitié de l'image
Cervelet :: la démarche ressemble à celle d'une personne ivre ; le doigt manque la cible, malgré une force normale ; les gestes rapides sont mal coordonnés
Moelle épinière coupée au milieu du dos :: les deux jambes sont paralysées ; les deux jambes ne sentent plus rien
S Une famille raconte l'AVC du grand-père aux urgences. | Touche ce qu'il aurait fallu éviter.
{Son visage était de travers}, mais [on l'a laissé dormir jusqu'au matin].
{Il parlait mal}, et [on a cru qu'il plaisantait].
[On lui a donné à boire et à manger], alors que {il avalait de travers}.
{Sa tension était forte depuis des années}, mais [il avait arrêté son traitement].
{Le malaise a passé en dix minutes}, donc [on n'a prévenu personne].
[On l'a conduit d'abord chez un voyant], alors que {l'hôpital était ouvert}.
# La santé
@ s08 L'immunité : coopération et défaillances
= s0-cooperation Les cellules immunitaires coopèrent
i Tous les lymphocytes naissent dans la moelle osseuse. Les B y mûrissent ; les T mûrissent dans le thymus.
i Un lymphocyte B reconnaît l'antigène libre grâce à ses anticorps de membrane ; un lymphocyte T ne reconnaît qu'un fragment d'antigène présenté par une molécule du CMH.
i Les T4 (ou T CD4) libèrent des interleukines, indispensables à la multiplication des B et des T8.
B On met des cellules de souris en présence de globules rouges de mouton et on compte les plasmocytes formés, pour un million de cellules (valeurs simplifiées). Lymphocytes B seuls : 5. Lymphocytes T seuls : 5 aussi. Lymphocytes B et macrophages : le double. Lymphocytes B et T, sans macrophages : 5 de plus que ce dernier résultat. Lymphocytes B, T et macrophages ensemble : 200. Les trois sortes, mais avec des T4 détruits : 15. | Monte chaque barre au nombre de plasmocytes.
B seuls = 5
T seuls = 5
B + macro. = 10
B + T = 15
B + T + macro. = 200
Sans T4 = 15
R La reconnaissance dépend de molécules qui s'emboîtent avec précision. | Relie chaque molécule à son rôle.
L'anticorps de membrane du lymphocyte B => reconnaît l'antigène libre, sans aide
Le récepteur du lymphocyte T => reconnaît un fragment d'antigène posé sur le CMH
Le CMH de classe I => présente les peptides internes à la surface de toute cellule à noyau
Le CMH de classe II => présente l'antigène avalé aux lymphocytes T4
L'interleukine 2 => ordonne aux lymphocytes activés de se multiplier
La perforine => perce la membrane de la cellule à détruire
O Le virus de la grippe s'est installé dans une cellule de la trachée. | Remets dans l'ordre les étapes de la réponse cellulaire.
La cellule infectée présente un peptide viral sur son CMH > Un lymphocyte T8 reconnaît le peptide présenté > Le T8 activé acquiert des récepteurs d'interleukine 2 > L'interleukine 2 des T4 se fixe sur les récepteurs du T8 > Le lymphocyte T8 se multiplie > Les T8 issus de la multiplication deviennent cytotoxiques > Un T cytotoxique se colle à une cellule infectée > Le T cytotoxique libère de la perforine > La cellule infectée meurt et ses débris sont avalés
X Pourquoi nos lymphocytes n'attaquent-ils pas, en général, nos propres cellules ? | Complète l'explication.
Les futurs lymphocytes T quittent la [moelle] osseuse et gagnent le [thymus].
Ceux qui ne savent pas lire les molécules du [CMH] y meurent, car ils seraient inutiles.
Ceux qui réagissent trop fort aux peptides du [soi] sont éliminés, car ils seraient dangereux.
Moins de 5 % des cellules survivent à cette double [sélection].
Elles deviennent [immunocompétentes] et gagnent la rate et les ganglions.
+ non-soi ~ Réagir au non-soi est justement leur travail. ; foie ; mutation
= s0-dysfonctions Allergies, auto-immunité, immunodéficiences
i Allergie : réponse excessive à un antigène inoffensif. Maladie auto-immune : réponse dirigée contre le soi. Immunodéficience : réponse absente ou trop faible.
i Une immunodéficience peut être héréditaire ou acquise, comme le sida ; elle ouvre la porte aux maladies opportunistes.
i Une épidémie touche aussi la société : économie, école, familles, croyances. Une information juste fait partie du traitement.
T Trop fort, contre soi-même ou absent : l'immunité peut se dérégler de trois façons. | Range chaque cas.
Allergie :: l'éternuement déclenché par le pollen ; l'asthme dû aux acariens ; la libération brutale d'histamine par les mastocytes ; le choc après une piqûre d'abeille
Maladie auto-immune :: le diabète de type 1 ; la polyarthrite rhumatoïde ; des anticorps dirigés contre ses propres récepteurs ; la sclérose en plaques
Immunodéficience :: le stade sida de l'infection par le VIH ; un bébé né sans lymphocytes, élevé en milieu stérile ; l'effet d'un traitement antirejet ; une tuberculose qui profite de la chute des T4
R Dans une maladie auto-immune, le signe dépend de la cible attaquée. | Relie chaque maladie à sa cible.
Le diabète de type 1 => les cellules du pancréas qui sécrètent l'insuline
La myasthénie => les récepteurs de l'acétylcholine sur les muscles
La sclérose en plaques => la gaine de myéline des neurones du système nerveux central
La polyarthrite rhumatoïde => la membrane des articulations
La maladie de Basedow => les récepteurs de la thyroïde, qui travaille alors trop
La maladie cœliaque => la paroi de l'intestin, en présence de gluten
X En 2020, la covid-19 a bouleversé le monde entier en quelques mois. | Complète l'analyse d'une élève.
Une maladie qui touche plusieurs continents à la fois est une [pandémie].
Pour ralentir la transmission, des États ont fermé les [écoles] et les frontières.
Les commerçants du secteur informel, sans salaire fixe, ont perdu une partie de leurs [revenus].
Les rites de [deuil] ont été abrégés, ce qui a blessé beaucoup de familles.
De fausses informations ont détourné des malades de l'[hôpital].
La recherche a livré des [vaccins] en moins d'un an, mais leur partage entre pays a été inégal.
+ endémie ~ Une endémie reste installée dans une région. ; antibiotiques ; hôtels
S Des élèves préparent un exposé sur les dérèglements de l'immunité. | Touche l'erreur de chaque phrase.
{Le sida est une immunodéficience}, toujours [héréditaire].
{Le diabète de type 1 est auto-immun}, et [il s'attrape par la salive].
{L'allergie libère de l'histamine}, contenue dans [les globules rouges].
{Un traitement antirejet affaiblit l'immunité}, donc [le malade craint moins les infections].
{La sclérose en plaques touche la myéline}, qui entoure [les fibres musculaires].
{Une maladie auto-immune vise le soi}, comme [le rejet d'un rein étranger].
@ s09 Les constantes de l'organisme
= s0-glycemie La régulation de la glycémie
i À jeun, la glycémie normale est comprise entre 0,7 et 1,1 g/L environ.
i Insuline (cellules bêta du pancréas) : elle fait baisser la glycémie. Glucagon (cellules alpha) : il la fait remonter. Le foie stocke et libère le glucose.
i Diabète de type 1 : les cellules bêta sont détruites. Type 2 : les organes répondent mal à l'insuline ; il est favorisé par l'obésité et la sédentarité.
B Deux personnes à jeun boivent la même solution sucrée. On mesure leur glycémie en centigrammes par litre. Personne saine : à jeun, 90 ; une heure après, 50 de plus ; trois heures après, comme à jeun. Personne diabétique : à jeun, 60 de plus que la personne saine à jeun ; une heure après, le double de la personne saine au même moment ; trois heures après, 40 de moins qu'une heure après. | Monte chaque barre à la glycémie.
Saine, 0 h = 90
Saine, 1 h = 140
Saine, 3 h = 90
Diabète, 0 h = 150
Diabète, 1 h = 280
Diabète, 3 h = 240
R De Claude Bernard à la découverte de l'insuline, des expériences sur le chien ont tout éclairé. | Relie chaque expérience à ce qu'elle montre.
Retirer le pancréas donne un diabète et trouble la digestion => cet organe a deux rôles : digérer et régler la glycémie
Ligaturer le canal du pancréas ne trouble que la digestion => le suc pancréatique n'agit pas sur la glycémie
Un pancréas greffé sous la peau corrige la glycémie => l'action sur la glycémie passe par le sang : c'est une hormone
Dans un foie lavé et isolé, du glucose réapparaît => cet organe libère du glucose à partir de ses réserves
L'insuline injectée fait baisser la glycémie => cette hormone est hypoglycémiante
Le glucagon injecté fait monter la glycémie => cette hormone est hyperglycémiante
T Deux hormones du même organe tirent la glycémie dans des sens opposés. | Range chaque caractère.
Insuline :: elle est sécrétée par les cellules bêta ; sa sécrétion augmente après un repas ; elle favorise la mise en réserve du glucose en glycogène ; elle fait entrer le glucose dans les muscles et le tissu adipeux ; elle manque dans le diabète de type 1
Glucagon :: il est sécrété par les cellules alpha ; sa sécrétion augmente pendant le jeûne ; il déclenche la dégradation du glycogène du foie ; il élève la glycémie
O Ramatou vient de manger une grande assiette de riz. | Remets les étapes de la régulation dans l'ordre.
L'amidon du riz est digéré en glucose > Le glucose passe dans le sang > La glycémie dépasse sa valeur normale > Les cellules bêta détectent la hausse de la glycémie > Le pancréas libère de l'insuline > Le foie et les muscles stockent du glucose > La glycémie redescend vers 1 g/L > La sécrétion d'insuline diminue
= s0-secours Paramètres vitaux et premiers secours
i Repères d'un adulte au repos : pouls de 60 à 100 par minute, 12 à 20 respirations par minute, température proche de 37 °C, tension proche de 12/8.
i Protéger, alerter, secourir : on écarte le danger, on appelle les secours, puis on fait les gestes que l'on connaît. Une formation pratique est indispensable.
i Victime qui ne répond pas et ne respire pas : compressions au centre de la poitrine, sans attendre.
G Le secouriste connaît quelques nombres par cœur. | Règle la valeur recommandée chez l'adulte.
Rythme des compressions thoraciques, par minute (milieu de l'intervalle) => 110 | 60 200 5 | 2
Compressions avant deux insufflations => 30 | 0 60 5
Profondeur minimale des compressions => 5 cm | 0 12 1 | 1
Durée maximale pour vérifier la respiration => 10 s | 0 60 5
Pouls : 20 battements en 15 secondes. En une minute => 80 | 0 200 5
Respirations comptées en 30 secondes : 8. En une minute => 16 | 0 60 1
O Au stade de Garoua, un spectateur s'écroule. Il ne répond pas et ne respire pas. | Remets les gestes du secouriste dans l'ordre.
Vérifier que le lieu est sans danger > Appeler la victime et lui secouer doucement l'épaule > Basculer la tête de la victime en arrière > Regarder pendant dix secondes si la poitrine se soulève > Faire alerter les secours et demander un défibrillateur > Placer ses mains l'une sur l'autre au centre de la poitrine > Comprimer fort et vite, sans s'arrêter > Laisser la place à l'équipe médicale arrivée
T Chaque urgence appelle un geste précis. En cas de doute, on demande conseil aux secours par téléphone. | Range chaque geste ou chaque signe.
Étouffement total :: la victime ne peut ni parler ni tousser ; donner jusqu'à cinq claques dans le dos ; comprimer le haut du ventre si les claques échouent
Hémorragie :: le sang coule sans s'arrêter et imbibe un linge ; appuyer fort sur la plaie avec un tissu propre ; allonger la victime pâle, sans relâcher la pression
Perte de connaissance avec respiration :: la victime ne répond pas, mais sa poitrine se soulève ; tourner la victime sur le côté ; surveiller sa respiration jusqu'à l'arrivée des secours
Infarctus :: une douleur serre la poitrine et gagne le bras ; mettre la personne au repos, assise ou demi-assise ; empêcher la personne de marcher jusqu'à l'hôpital
S Un secouriste débutant relit son rapport avec sa formatrice. | Touche le geste dangereux.
{La victime ne répond plus}, et [on lui verse de l'eau dans la bouche].
{Le motard est à terre}, et [on lui arrache aussitôt son casque].
[On retire le couteau planté dans la cuisse], puis {on appelle les secours}.
{La brûlure est refroidie à l'eau}, puis [on y étale du beurre].
{La jambe est déformée}, et [on tire dessus pour la redresser].
{La foule est nombreuse}, et [on la laisse se serrer contre la victime].
# Une Terre et une vie en évolution
@ s10 Océans, risques et énergies
= s0-plancher Naissance et vie du plancher océanique
i À la dorsale, les plaques s'écartent, le manteau remonte et fond en partie : le magma forme une croûte océanique nouvelle.
i Plus on s'éloigne de la dorsale, plus le plancher est ancien, froid, dense, et couvert de sédiments. Il finit par plonger dans une subduction.
i Les basaltes gardent la mémoire du champ magnétique : des bandes symétriques, normales ou inverses, bordent la dorsale.
O Le grand rift d'Afrique de l'Est pourrait devenir un océan, comme l'Atlantique avant lui. | Remets les étapes de la naissance d'un océan dans l'ordre.
La lithosphère continentale s'étire et s'amincit > Des failles découpent un fossé d'effondrement > Des volcans et des lacs s'alignent dans le fossé > La croûte continentale se déchire > La mer envahit le fossé et forme une mer étroite > Une dorsale fabrique de la croûte océanique > L'océan s'élargit pendant des millions d'années > Le vieux plancher, devenu dense, plonge sous une plaque
B D'un côté d'une dorsale, le plancher s'éloigne de 20 km par million d'années. Des forages sont faits à 100, 200, 400, 800, 1 200 et 1 600 km de la dorsale. | Calcule, puis monte chaque barre à l'âge du basalte, en millions d'années.
100 km = 5
200 km = 10
400 km = 20
800 km = 40
1 200 km = 60
1 600 km = 80
X Un navire tire un appareil qui mesure le magnétisme des roches du fond. Il coupe la dorsale à angle droit. | Complète l'interprétation.
Le basalte contient de petits cristaux de [magnétite], qui s'orientent comme des boussoles.
Quand la roche [refroidit], cette orientation est figée.
Or, le champ magnétique terrestre s'est [inversé] de nombreuses fois.
On observe donc des bandes de sens opposés, [symétriques] de part et d'autre de la dorsale.
Chaque bande est un morceau de plancher, d'autant plus [ancien] qu'il est loin de la dorsale.
Ces mesures ont confirmé l'[expansion] des océans.
+ jeune ; quartz ~ Le quartz n'est pas magnétique, et le basalte n'en contient presque pas. ; érosion
R Un forage imaginaire traverse toute la croûte océanique, de l'eau jusqu'au manteau. | Relie chaque couche à sa description.
Les sédiments => boues et débris, plus épais loin de la dorsale
Les basaltes en coussins => laves refroidies au contact de l'eau de mer
Le complexe filonien => fissures verticales remplies de magma figé
Les gabbros => roches à gros cristaux, refroidies lentement en profondeur
Les péridotites => roches du manteau, riches en olivine
Les sources chaudes => eau de mer réchauffée qui ressort chargée de métaux
= s0-risques Risques naturels et énergies renouvelables
i Aléa : le phénomène naturel. Enjeux : les personnes et les biens exposés. Risque = rencontre des deux, aggravée par la vulnérabilité.
i On n'empêche ni séisme ni tsunami : on surveille, on alerte, on construit mieux et on s'entraîne.
i Énergies renouvelables : soleil, vent, eau, chaleur du sous-sol, biomasse. Elles rejettent peu de gaz à effet de serre à l'usage, mais ont aussi des impacts.
O Le 26 décembre 2004, un tsunami a frappé une dizaine de pays autour de l'océan Indien. | Remets les événements dans l'ordre.
Des contraintes s'accumulent entre deux plaques > La faille se rompt sous la mer > Le fond de la mer se soulève brusquement > Une vague longue et basse traverse l'océan > La vague ralentit et grandit près des côtes > La mer se retire parfois loin de la plage > Un mur d'eau envahit le rivage > Les secours recherchent les survivants
T Pour réduire un risque, il faut savoir sur quoi l'on peut agir. | Range chaque élément.
Aléa :: une rupture de faille de magnitude 7 ; une coulée de lave ; une émission de gaz au fond d'un lac de cratère
Enjeu exposé :: un marché installé au pied du volcan ; une école au bord de la plage ; une route qui longe un ravin
Mesure de prévention :: des tuyaux qui dégazent le lac Nyos ; une carte des zones interdites à la construction ; un réseau de sismographes ; des exercices d'évacuation ; des bâtiments parasismiques
R Chaque énergie passe par une machine avant d'allumer une lampe. | Relie chaque installation à la transformation qu'elle réalise.
Un panneau photovoltaïque => transforme directement la lumière en électricité
Un chauffe-eau solaire => transforme la lumière en chaleur, sans produire de courant
Une éolienne => transforme le mouvement de l'air en électricité
Le barrage de Song Loulou => transforme la chute de l'eau en électricité
Une centrale géothermique => utilise la vapeur chaude du sous-sol
Un digesteur => transforme les déchets organiques en gaz à brûler
G Un dispensaire du Mbéré veut s'équiper de panneaux solaires. | Règle le résultat de chaque calcul.
Un frigo de 60 W fonctionne 10 h par jour. Énergie consommée => 600 Wh | 0 2000 50
5 lampes de 10 W, 6 h par nuit. Énergie consommée => 300 Wh | 0 2000 50
1 m² reçoit 1 000 W, le panneau en convertit 20 %. Puissance => 200 W | 0 1000 20
Un panneau de 200 W, en plein soleil pendant 5 h. Énergie produite => 1000 Wh | 0 2000 50
Besoin de 3 000 Wh par jour, 1 000 Wh par panneau. Panneaux => 3 | 0 20 1
Batterie de 2 400 Wh, consommation de 600 Wh par jour. Autonomie => 4 jours | 0 20 1
@ s11 L'évolution du vivant
= s0-vie Origine de la vie et formation des espèces
i La Terre a 4,6 milliards d'années. Les plus anciennes traces de vie bien établies ont environ 3,5 milliards d'années.
i Évolution : des mutations apparaissent au hasard ; la sélection naturelle favorise celles qui aident à survivre et à se reproduire dans un milieu donné ; la dérive agit au hasard dans les petites populations.
i Spéciation : deux populations isolées divergent jusqu'à ne plus pouvoir se reproduire ensemble.
F Les dates sont en millions d'années (Ma) avant aujourd'hui, et souvent arrondies. | Place chaque événement sur la frise.
−4 600 Ma @ La Terre se forme
Vers −4 000 Ma @ Des océans recouvrent déjà une partie du globe
Vers −3 500 Ma @ Des bactéries bâtissent les stromatolites
Vers −2 400 Ma @ Le dioxygène s'accumule dans l'air
Vers −1 800 Ma @ Des cellules à noyau sont présentes
Vers −575 Ma @ De grands organismes à corps mou vivent en mer
Vers −470 Ma @ Les premières plantes gagnent la terre ferme
X En 1953, Stanley Miller reconstitue dans un ballon l'atmosphère supposée de la Terre primitive. | Complète le compte rendu.
Le ballon contient du méthane, de l'ammoniac, de l'hydrogène et de la vapeur d'[eau].
Des [étincelles] électriques jouent le rôle des éclairs.
Après une semaine, on trouve dans le liquide des [acides aminés], qui sont les briques des protéines.
Des molécules du vivant peuvent donc se former [sans] être vivant.
L'expérience n'a pourtant pas créé une [cellule] : l'origine de la vie reste en partie inconnue.
Aujourd'hui, on pense que la première atmosphère était plus riche en [dioxyde de carbone].
+ dioxygène ~ Le dioxygène ne s'est accumulé que bien plus tard, grâce à la photosynthèse. ; avec ; chromosomes
O Une seule espèce de poissons vit dans un grand lac. Deux espèces y vivront un jour. | Remets les étapes de la spéciation dans l'ordre.
Le niveau de l'eau baisse et le lac se coupe en deux > Les deux populations de poissons ne se croisent plus > Des mutations différentes apparaissent dans chaque lac > La sélection naturelle trie ces mutations selon le milieu de chaque lac > Les écarts génétiques s'accumulent pendant des milliers de générations > Les pluies reviennent et les deux lacs se rejoignent > Les poissons des deux origines ne se reproduisent plus ensemble > Les biologistes décrivent deux espèces distinctes
T Quatre mécanismes changent la fréquence des allèles dans une population. | Range chaque exemple.
Mutation :: une erreur de copie crée un allèle nouveau ; un rayonnement modifie un gène dans un ovocyte
Sélection naturelle :: l'allèle S est fréquent là où sévit le paludisme, auquel les AS résistent mieux ; des moustiques résistants survivent à l'insecticide ; des bactéries résistantes envahissent un hôpital ; les souris les mieux camouflées sont moins chassées
Dérive génétique, due au hasard :: un allèle disparaît d'un îlot de vingt lézards après une tempête ; quelques colons apportent par hasard un allèle rare
Migration :: des graines venues d'une autre vallée apportent leurs allèles ; des oiseaux du nord se mêlent à la population locale
= s0-lignee La lignée humaine
i L'homme et le chimpanzé ont un ancêtre commun, vieux de 6 à 8 millions d'années environ. L'évolution humaine est un buisson, pas une ligne droite.
i Caractères de la lignée humaine : bipédie permanente, bassin court et large, trou occipital sous le crâne, face réduite, grand volume du cerveau, outils et feu.
i Homo sapiens apparaît en Afrique il y a environ 300 000 ans, puis peuple le monde. Tous les humains actuels forment une seule espèce.
B On compare des volumes de crâne moyens, en centimètres cubes (valeurs arrondies). Chimpanzé : 400. Australopithèque : 50 de plus. Homo habilis : 200 de plus que l'australopithèque. Homo erectus : 1 000. Homme de Néandertal : 500 de plus qu'erectus. Homo sapiens : 150 de moins que Néandertal. | Monte chaque barre au volume.
Chimpanzé = 400
Australopith. = 450
H. habilis = 650
H. erectus = 1000
Néandertal = 1500
H. sapiens = 1350
A L'Afrique est le berceau de la lignée humaine : Toumaï vient du Tchad, Lucy d'Éthiopie. On fouille aussi à Olduvai (Tanzanie), à Taung (Afrique du Sud) et au Jebel Irhoud (Maroc). | Place chaque fossile ou site sur la carte.
Toumaï @ 17.5 16.3
Lucy @ 40.6 11.1
Olduvai @ 35.3 -3
Taung @ 24.8 -27.5
Jebel Irhoud @ -8.9 31.9
R Un fossile humain se reconnaît à un ensemble de caractères, et jamais à un seul. | Relie chaque nom à sa description.
Toumaï => crâne d'environ 7 millions d'années, trouvé au Tchad en 2001
Lucy => australopithèque d'Éthiopie, vieille de 3,2 millions d'années
Homo habilis => associé à de très anciens galets taillés d'Afrique de l'Est
Homo erectus => sorti d'Afrique il y a près de 2 millions d'années, il maîtrisera le feu
L'homme de Néandertal => habitant de l'Europe, il enterrait parfois ses morts
Homo sapiens => front haut, menton bien marqué, art des grottes
T Le squelette dit comment l'on marche ; le crâne dit comment l'on mange et, un peu, comment l'on pense. | Range chaque caractère.
Homme actuel :: un trou occipital placé sous le crâne ; un bassin court et évasé ; un gros orteil aligné avec les autres ; une colonne vertébrale à quatre courbures ; un menton
Chimpanzé :: un trou occipital rejeté vers l'arrière ; un bassin haut et étroit ; un gros orteil écarté qui saisit les branches ; des bras plus longs que les jambes ; de grandes canines
Les deux :: un pouce opposable à la main ; des ongles plats ; l'absence de queue
@ s12 Biotechnologies
= s0-genie Le génie génétique
i Outils : enzymes de restriction (couper), ligase (coller), plasmide (transporter), PCR (recopier un fragment des millions de fois), électrophorèse (trier par taille).
i Applications : insuline et vaccins produits par des microbes, plantes modifiées, dépistage, empreintes génétiques, thérapie génique.
i Tout ce qui est possible n'est pas permis : consentement, secret des données génétiques, prudence envers l'environnement, égalité d'accès.
O Avant 1980, l'insuline des diabétiques venait du pancréas de porc ou de bœuf. Aujourd'hui, des bactéries la fabriquent. | Remets les étapes dans l'ordre.
Extraire des ARN messagers de cellules de pancréas humain > Copier l'ARN messager de l'insuline en ADN > Insérer cet ADN copié dans des plasmides ouverts > Refermer les plasmides avec la ligase > Mettre les plasmides fermés en contact avec des bactéries > Repérer les bactéries qui ont reçu le gène > Cultiver les bactéries repérées dans une grande cuve > Extraire et purifier l'insuline produite > Contrôler l'insuline purifiée avant sa vente
G La PCR double le nombre de copies d'un fragment d'ADN à chaque cycle. | Règle le résultat de chaque calcul.
Un fragment au départ. Copies après 5 cycles => 32 | 0 200 1
Trois fragments au départ. Copies après 4 cycles => 48 | 0 200 1
Un fragment au départ. Cycles nécessaires pour 1 024 copies => 10 | 0 40 1
Un cycle dure 3 min. Durée de 30 cycles => 90 min | 0 200 5
Température qui sépare les deux brins au début de chaque cycle => 95 °C | 0 100 1 | 3
Plasmide de 3 000 paires coupé en deux : un fragment de 1 200. L'autre => 1800 paires | 0 5000 100
X Un vol a eu lieu dans une bijouterie de Douala. Le voleur s'est coupé et a laissé une goutte de sang. | Complète le rapport du laboratoire.
On extrait l'ADN des globules [blancs], car les autres cellules du sang n'ont pas de noyau.
La quantité est minuscule : on la multiplie par [PCR].
On étudie des régions très [variables] d'une personne à l'autre.
Un champ électrique fait migrer les fragments dans un gel : c'est l'[électrophorèse].
Les fragments les plus [courts] vont le plus loin.
Un suspect dont les bandes diffèrent est [innocenté] ; seuls de vrais jumeaux auraient le même profil.
+ rouges ; longs ; vaccination
T Au lycée de Bafoussam, un débat porte sur le génie génétique. | Range chaque phrase selon ce qu'elle exprime.
Application médicale :: une levure produit un vaccin contre l'hépatite B ; un gène sain est apporté à un enfant né sans défenses ; un test repère l'allèle S avant le mariage
Application agricole ou industrielle :: un cotonnier résiste à une chenille ; une bactérie fabrique une enzyme pour la lessive ; un manioc est rendu tolérant à un virus
Question éthique :: qui peut lire les données génétiques d'un salarié ? ; faut-il choisir la couleur des yeux d'un enfant ? ; un être vivant peut-il être breveté ? ; un malade pauvre aura-t-il droit au traitement ?
= s0-biotech Transformer, conserver, protéger, valoriser
i Conserver, c'est empêcher les microbes d'agir : froid, chaleur, séchage, sel, sucre, acidité, absence d'air.
i Lutte biologique : utiliser un être vivant contre un ravageur. Elle demande des essais, pour ne pas créer un nouveau problème.
i Valoriser un déchet, c'est en faire une ressource : compost, biogaz, papier recyclé, pavés, aliments pour animaux.
R Chaque ravageur a des ennemis naturels, que le cultivateur peut protéger ou introduire. | Relie chaque ravageur à l'ennemi utilisé contre lui.
La cochenille du manioc => une minuscule guêpe qui pond dans son corps
Les pucerons des légumes => les larves de coccinelle
Les larves de moustiques d'un étang => un petit poisson, le gambusie
Les souris des greniers => la chouette effraie
La chenille du cotonnier => une poudre à base de la bactérie Bacillus thuringiensis
Les mouches des fruits du manguier => les fourmis tisserandes
O Dans la région du Littoral, une coopérative de femmes produit de l'huile de palme rouge. | Remets les étapes de la fabrication dans l'ordre.
Couper les régimes de noix mûres > Séparer les noix des régimes > Cuire les noix à l'eau ou à la vapeur > Piler les noix cuites pour détacher la pulpe > Presser la pulpe pour en tirer un jus gras > Chauffer le jus pour séparer l'huile et l'eau > Recueillir l'huile qui surnage > Filtrer l'huile et la mettre en bidons propres
T Mangues, tomates, poissons : une grande part des récoltes se perd faute de conservation. | Range chaque technique selon ce qui arrête les microbes.
On retire ou on bloque l'eau :: des tranches de mangue séchées au soleil ; du poisson salé puis séché ; une confiture très sucrée
On détruit les microbes par la chaleur :: un jus de goyave pasteurisé ; des tomates stérilisées en bocal fermé ; un lait porté à très haute température
On ralentit les microbes par le froid :: des crevettes congelées ; un yaourt gardé au réfrigérateur
On rend le milieu acide :: des piments au vinaigre ; du chou fermenté ; un lait caillé par des bactéries lactiques
B On compare la teneur en protéines de six aliments, en grammes pour 100 g (exemple arrondi : pour les insectes, la valeur change selon l'espèce). Le bœuf frais en contient 20. Le niébé sec, 5 de plus. L'arachide, autant que le niébé. Les termites séchés, le double du bœuf frais. Les chenilles séchées, 15 de plus que les termites. Les criquets séchés, 5 de plus que les chenilles. | Monte chaque barre à la teneur en protéines.
Bœuf frais = 20
Niébé sec = 25
Arachide = 25
Termites = 40
Chenilles = 55
Criquets = 60
`, { classe: { curriculum: "CM-FR", level: "TERMINALE", tracks: "C,D" } });
