import { fiches } from "../cep/fiches";

export const SVT_1RE = fiches("SVTEEHB", String.raw`
# Le monde vivant : information et énergie
@ s01 De l'ADN à la protéine
= s1-adn L'ADN et sa réplication
i L'ADN est une double hélice. Chaque nucléotide réunit un phosphate, un sucre (le désoxyribose) et une base : A, T, G ou C.
i Les bases s'associent toujours de la même façon : A avec T (deux liaisons hydrogène), G avec C (trois liaisons hydrogène).
i Avant une mitose, l'ADN est répliqué selon un mode semi-conservatif : chaque molécule fille garde un brin ancien et en reçoit un nouveau.
L Une molécule d'ADN ressemble à une échelle tordue : deux montants, et des barreaux faits de paires. | Place chaque nom sur le schéma.
adn
+ ribose ; acide aminé ; histone
G Connaître un brin, ou une seule proportion de bases, suffit souvent à retrouver tout le reste. | Règle le résultat de chaque calcul.
Un ADN contient 30 % d'adénine. Pourcentage de thymine => 30 % | 0 100 5
Un ADN contient 30 % d'adénine. Pourcentage de cytosine => 20 % | 0 100 5
1 000 paires de bases, dont 400 paires A-T. Nombre de guanines => 600 | 0 1000 20
Paires G-C : 10. Liaisons hydrogène qui les unissent => 30 | 0 60 1
Molécules d'ADN après 3 réplications, à partir d'une seule => 8 | 0 32 1
Chaînes de nucléotides dans 5 molécules d'ADN double brin => 10 | 0 32 1
O La réplication a lieu pendant la phase S de l'interphase. | Remets les événements dans l'ordre.
La double hélice est encore fermée > Une enzyme déroule un point de la double hélice > Les liaisons hydrogène entre les bases se rompent > Des nucléotides libres se placent en face des bases découvertes > L'ADN polymérase attache entre eux les nucléotides placés > Les zones de réplication voisines se rejoignent > Deux molécules d'ADN identiques sont achevées
X En 1958, Meselson et Stahl cultivent des bactéries avec de l'azote lourd, puis les placent dans un milieu à l'azote léger. | Complète l'interprétation.
Au départ, les deux brins contiennent de l'azote 15 : tout l'ADN est [lourd].
Après une division en azote 14, toutes les molécules ont une densité intermédiaire : l'ADN est [hybride].
Après deux divisions, la moitié des molécules est hybride et l'autre moitié est faite d'ADN [léger].
Chaque molécule fille garde donc un [brin] de la molécule mère : la réplication est [semi-conservative].
La copie est fidèle grâce à la [complémentarité] des bases.
+ conservative ~ Dans ce cas, on aurait retrouvé de l'ADN entièrement lourd après une division. ; gène ; ressemblance
= s1-proteines La biosynthèse des protéines
i Transcription, dans le noyau : un brin du gène sert de modèle à un ARN messager. L'uracile (U) y remplace la thymine.
i Traduction, sur les ribosomes : chaque codon (trois nucléotides) de l'ARN messager appelle un acide aminé.
i Le code génétique est universel et redondant : 61 codons pour 20 acides aminés, plus 3 codons stop.
R L'ARN polymérase lit le brin transcrit de l'ADN et fabrique l'ARN complémentaire. | Relie chaque triplet du brin transcrit au codon obtenu.
TAC => AUG, le codon d'initiation
CCG => GGC
AAA => UUU
GTA => CAU
CGT => GCA
ATT => UAA, un codon stop
TTC => AAG
O Une cellule du pancréas fabrique de l'insuline, qui est une protéine. | Remets les étapes dans l'ordre.
Le gène de l'insuline s'ouvre dans le noyau > L'ARN polymérase copie le gène en ARN > L'ARN messager sort par un pore du noyau > Un ribosome se fixe sur le codon AUG > Un ARN de transfert apporte le premier acide aminé > Les acides aminés suivants s'attachent un à un > Le ribosome rencontre un codon stop > La chaîne d'acides aminés se détache > La chaîne se replie et devient une protéine active
T Trois opérations utilisent l'information génétique, avec des enzymes et des produits différents. | Range chaque caractère.
Réplication :: elle utilise l'ADN polymérase ; elle copie la totalité de l'ADN ; elle précède la division cellulaire
Transcription :: elle utilise l'ARN polymérase ; elle copie un seul gène ; elle produit un ARN messager ; elle remplace la thymine par l'uracile
Traduction :: elle se déroule sur un ribosome ; elle lit des codons ; elle utilise des ARN de transfert ; elle assemble des acides aminés ; elle prend fin à UAA, UAG ou UGA
G Trois nucléotides pour un acide aminé : la règle permet de tout compter. | Règle le résultat de chaque calcul.
Codons dans une portion d'ARN messager de 36 nucléotides => 12 | 0 64 1
Nucléotides qui codent 50 acides aminés, sans le codon stop => 150 | 0 200 1
Codons différents possibles avec quatre bases => 64 | 0 200 1
Codons stop du code génétique => 3 | 0 64 1
Sortes d'acides aminés dans le code génétique habituel => 20 | 0 64 1
Un ARN de 93 nucléotides finit par un codon stop. Acides aminés codés => 30 | 0 64 1
@ s02 Enzymes et génie génétique
= s1-enzymes Les enzymes, catalyseurs du vivant
i Une enzyme est une protéine qui accélère une réaction chimique sans être consommée.
i Elle est doublement spécifique : elle reconnaît un substrat (site de fixation) et ne lui fait subir qu'un type de réaction (site catalytique).
i Le froid ralentit une enzyme, qui reprend au réchauffement ; une forte chaleur la dénature pour toujours. Chaque enzyme a son pH optimal.
B On mesure la quantité d'amidon digérée en une minute par l'amylase, à différentes températures. À 10 °C, 4 mg. À 20 °C, deux fois plus. À 30 °C, encore deux fois plus. À 37 °C, 12 mg de plus qu'à 30 °C. À 50 °C, 16 mg de moins qu'à 37 °C. À 60 °C, le tiers de la valeur à 50 °C. | Monte chaque barre à la masse d'amidon digérée, en milligrammes.
10 °C = 4
20 °C = 8
30 °C = 16
37 °C = 28
50 °C = 12
60 °C = 4
T La pepsine de l'estomac digère les protéines à pH 2 et à 37 °C. On prépare plusieurs tubes et on attend une heure. | Range chaque tube selon le résultat.
La protéine est digérée :: pepsine et blanc d'œuf, pH 2, 37 °C ; pepsine et viande hachée, pH 2, 37 °C ; pepsine sortie du froid, blanc d'œuf, pH 2, 37 °C ~ Le froid ralentit l'enzyme, mais ne la détruit pas.
Rien : l'enzyme est absente, détruite ou bloquée :: blanc d'œuf seul, pH 2, 37 °C ; pepsine bouillie, blanc d'œuf, pH 2, 37 °C ; pepsine et blanc d'œuf, pH 8, 37 °C ; pepsine et blanc d'œuf, pH 2, dans la glace
Rien : ce n'est pas le bon substrat :: pepsine et empois d'amidon, pH 2, 37 °C ; pepsine et huile d'arachide, pH 2, 37 °C ; pepsine et saccharose, pH 2, 37 °C
X Une enzyme peut agir des milliers de fois par seconde, toujours sur la même sorte de molécule. | Complète l'explication.
Le [substrat] se loge dans un creux de l'enzyme, le site [actif].
Leurs formes se correspondent un peu comme une clé et une [serrure].
Le complexe formé dure très peu de temps : l'enzyme libère les [produits] de la réaction.
Elle ressort [intacte] et peut aussitôt recommencer.
Si la chaleur déforme le creux, plus rien ne peut s'y loger : l'enzyme est [dénaturée].
+ consommée ~ Une enzyme n'est pas consommée par la réaction. ; ribosome ; gène
G Dans le tube digestif, chaque enzyme travaille là où l'acidité lui convient. | Règle la valeur attendue.
pH optimal de la pepsine, dans l'estomac => 2 | 0 14 0.5 | 1
pH optimal de l'amylase de la salive => 7 | 0 14 0.5 | 1
pH optimal de la trypsine, dans l'intestin grêle => 8 | 0 14 0.5 | 1
Température optimale de la plupart des enzymes humaines => 37 °C | 0 100 1 | 2
Une enzyme transforme 30 mg de substrat en 5 min. Vitesse => 6 mg/min | 0 50 1
La vitesse double tous les 10 °C : 5 unités à 10 °C. À 30 °C => 20 unités | 0 50 1
= s1-ogm Le génie génétique et les OGM
i Le code génétique est universel : un gène transféré d'une espèce à une autre peut donc s'y exprimer. C'est la transgenèse.
i Les enzymes de restriction coupent l'ADN en des points précis ; la ligase recolle ; un vecteur, souvent un plasmide, transporte le gène.
i Un OGM s'évalue cas par cas : avantages attendus, risques pour la santé et l'environnement, dépendance envers le semencier.
O Une bactérie du sol, Bacillus thuringiensis, fabrique une protéine toxique pour la chenille pyrale. On transfère son gène au maïs. | Remets les étapes dans l'ordre.
Repérer le gène de la protéine toxique chez la bactérie > Découper ce gène avec une enzyme de restriction > Insérer le gène découpé dans un plasmide ouvert > Fermer le plasmide avec la ligase > Placer le plasmide dans une bactérie qui infecte les plantes > Mettre cette bactérie en contact avec des cellules de maïs > Trier les cellules de maïs qui ont reçu le gène > Régénérer des plants entiers à partir des cellules triées > Exposer les plants aux chenilles pour vérifier leur résistance
V Le génie génétique a ses outils, et chacun porte un nom précis. | Complète chaque phrase.
Les ciseaux qui coupent l'ADN en un point précis sont les enzymes de [restriction].
La colle qui réunit deux fragments d'ADN est la [ligase].
Le petit ADN circulaire de bactérie qui sert de transporteur est un [plasmide].
Un être vivant qui a reçu un gène d'une autre espèce est dit [transgénique].
Le gène fonctionne chez son nouvel hôte parce que le code génétique est [universel].
Une bactérie qui a reçu le gène humain de l'insuline fabrique de l'[insuline].
+ digestion ; hybride ~ Un hybride vient d'un croisement, pas d'un transfert de gène. ; redondant ~ C'est vrai du code, mais cela n'explique pas le transfert.
G On coupe des molécules d'ADN et l'on compte les morceaux. | Règle le nombre attendu.
ADN linéaire coupé en 3 points différents. Fragments obtenus => 4 | 0 20 1
Plasmide circulaire coupé en 3 points différents. Fragments obtenus => 3 | 0 20 1
Plasmide de 4 000 paires de bases, gène inséré de 1 500. Taille finale => 5500 paires | 0 10000 100
ADN linéaire de 9 000 paires, coupé à 3 000 et à 7 000. Fragment central => 4000 paires | 0 10000 100
Sur 200 cellules traitées, 5 % ont reçu le gène. Cellules transformées => 10 | 0 100 1
T Dans un débat à Bangou, chacun parle du maïs transgénique, mais tous les arguments ne se valent pas. | Range chaque phrase.
Avantage attendu :: moins de récoltes détruites par les chenilles ; moins d'insecticide pulvérisé dans les champs ; un riz enrichi en précurseur de vitamine A ; une plante qui supporte mieux la sécheresse
Risque ou limite discutés :: des chenilles peuvent devenir résistantes ; le pollen peut atteindre des variétés voisines ; le paysan dépend de l'entreprise qui vend la semence ; des insectes utiles pourraient être touchés
Idée fausse :: manger un OGM transforme nos propres gènes ; seuls les OGM contiennent de l'ADN ; cette plante est l'œuvre d'un sorcier
@ s03 La photosynthèse au microscope
= s1-pigments Les pigments et la lumière
i Les chlorophylles absorbent surtout les radiations bleues et rouges ; elles laissent passer et renvoient le vert. Les caroténoïdes complètent l'absorption dans le bleu.
i Spectre d'absorption : ce que les pigments absorbent. Spectre d'action : l'efficacité de chaque radiation pour la photosynthèse. Les deux courbes se ressemblent.
B On éclaire une algue verte avec des lumières de même intensité et on compte les bulles de dioxygène en une minute. Lumière bleu-violet : 32 bulles. Lumière bleu-vert : la moitié. Lumière verte : le quart de la lumière bleu-vert. Lumière jaune : le double de la verte. Lumière orange : 10 de plus que la jaune. Lumière rouge : 28. | Monte chaque barre au nombre de bulles.
Bleu-violet = 32
Bleu-vert = 16
Vert = 4
Jaune = 8
Orange = 18
Rouge = 28
O La chromatographie sépare les pigments d'une feuille de ndolé. | Remets les étapes de la manipulation dans l'ordre.
Découper des feuilles bien vertes > Broyer les feuilles avec du sable et de l'alcool > Filtrer le broyat pour recueillir un liquide vert > Déposer une goutte du liquide vert au bas d'un papier spécial > Laisser sécher le dépôt > Tremper le bas du papier dans un solvant > Laisser le solvant monter dans le papier > Observer des bandes vertes, jaune et orange
X En 1882, Engelmann éclaire une algue en forme de fil avec un minuscule arc-en-ciel. L'eau contient des bactéries attirées par le dioxygène. | Complète le raisonnement.
Les bactéries se rassemblent surtout dans le bleu et dans le [rouge].
Là, l'algue rejette plus de [dioxygène] : la photosynthèse y est la plus [intense].
Elles sont rares dans le [vert], car la chlorophylle n'absorbe presque pas cette radiation.
Une radiation n'est donc efficace que si elle est [absorbée] par les pigments.
L'expérience dessine, avec des bactéries, le spectre d'[action] de l'algue.
+ réfléchie ~ Une lumière renvoyée ne peut pas servir à la photosynthèse. ; noir ; azote
G Un papier de chromatographie se mesure : Rf = distance du pigment ÷ distance du solvant. | Règle le résultat.
Le pigment monte de 6 cm, le solvant de 8 cm. Rf => 0.75 | 0 1 0.05
Le pigment monte de 2 cm, le solvant de 10 cm. Rf => 0.2 | 0 1 0.05
Rf de 0,9 et solvant à 10 cm. Le pigment a parcouru => 9 cm | 0 20 1
200 unités de lumière : 20 renvoyées, 10 transmises. Unités absorbées => 170 | 0 200 5
Maximum d'absorption de la chlorophylle a dans le rouge => 660 nm | 400 750 10 | 2
Maximum d'absorption de la chlorophylle a dans le bleu => 430 nm | 400 750 10 | 2
= s1-phases Les deux phases de la photosynthèse
i Phase photochimique, dans les thylakoïdes : la lumière décompose l'eau. Il se forme du dioxygène, de l'ATP et du NADPH.
i Phase non photochimique, dans le stroma : grâce à l'ATP et au NADPH, le dioxyde de carbone est réduit en sucres. C'est le cycle de Calvin.
i Le dioxygène rejeté vient de l'eau, et non du dioxyde de carbone.
T Dans un chloroplaste, deux ateliers se partagent le travail. | Range chaque caractère selon la phase.
Phase photochimique :: elle se déroule dans les thylakoïdes ; elle exige directement la lumière ; elle décompose l'eau ; elle libère le dioxygène ; elle produit de l'ATP ; elle réduit le NADP⁺ en NADPH
Phase non photochimique :: elle se déroule dans le stroma ; elle fixe le dioxyde de carbone ; elle consomme de l'ATP ; elle forme des sucres ; elle correspond au cycle de Calvin ; elle utilise l'enzyme rubisco
O Un rayon de soleil tombe sur une feuille de haricot. | Remets les événements dans l'ordre, du rayon à l'amidon.
La lumière atteint la membrane d'un thylakoïde > La chlorophylle excitée cède un électron > L'électron passe de transporteur en transporteur > Le NADP⁺ reçoit l'électron et devient du NADPH > Le NADPH sert à réduire un composé à trois carbones > Des sucres à trois carbones se forment > Deux sucres à trois carbones donnent un glucose > Des glucoses s'assemblent en amidon
G Dans le cycle de Calvin, on suit les atomes de carbone un par un. | Règle le nombre attendu.
Molécules de CO₂ fixées pour fabriquer un glucose => 6 | 0 40 1
Atomes de carbone du RuBP, la molécule qui accepte le CO₂ => 5 | 0 40 1
Atomes de carbone de l'APG, premier composé stable formé => 3 | 0 40 1
RuBP et CO₂ s'unissent. Carbones de la molécule instable obtenue => 6 | 0 40 1
Molécules de O₂ rejetées quand 5 glucoses sont formés => 30 | 0 40 1
X On fournit à des algues de l'eau marquée à l'oxygène 18, puis du dioxyde de carbone marqué au carbone 14. | Complète l'interprétation des deux expériences.
L'oxygène 18 de l'eau se retrouve dans le [dioxygène] rejeté : ce gaz vient donc de l'eau.
La décomposition de l'eau par la lumière s'appelle la [photolyse].
Après 5 secondes, le carbone 14 est déjà dans l'[APG], un composé à trois carbones.
Après une minute, on le trouve dans des [sucres], puis dans des acides aminés.
Si l'on coupe la lumière, la fixation du carbone continue un peu, tant qu'il reste de l'[ATP] et du NADPH.
Les deux phases sont donc couplées : la seconde utilise l'[énergie] chimique fournie par la première.
+ photophosphorylation ~ Ce mot désigne la fabrication d'ATP à la lumière. ; diazote ; amidonnier
@ s04 Libérer l'énergie du glucose
= s1-respiration La respiration cellulaire
i Glycolyse, dans le cytoplasme : un glucose donne deux pyruvates et un gain de 2 ATP.
i Dans la mitochondrie : le cycle de Krebs (matrice) rejette du CO₂ et charge des transporteurs d'hydrogène ; la chaîne respiratoire (membrane interne) les oxyde, produit beaucoup d'ATP et forme de l'eau avec le dioxygène.
i Bilan : 36 à 38 ATP par glucose selon les cellules, soit environ 40 % de l'énergie du glucose. Le reste part en chaleur.
T La cellule démonte le glucose en trois étapes, dans trois endroits différents. | Range chaque événement.
Glycolyse, dans le cytoplasme :: le glucose est coupé en deux pyruvates ; elle a lieu aussi sans dioxygène ; elle ne demande pas de mitochondrie
Cycle de Krebs, dans la matrice :: du dioxyde de carbone est rejeté ; l'acétyl-CoA est entièrement dégradé ; des transporteurs d'hydrogène sont chargés dans la mitochondrie
Chaîne respiratoire, sur la membrane interne :: le dioxygène reçoit des électrons ; il se forme de l'eau ; la plus grande partie de l'ATP est produite ; les transporteurs d'hydrogène sont réoxydés
B On place des mitochondries isolées dans un milieu riche en dioxygène et on suit ce gaz, en unités. À 0 min, 40. On ajoute du glucose : à 1 min et à 2 min, rien n'a changé. On ajoute alors du pyruvate : à 3 min, 10 unités de moins ; à 4 min, encore 10 de moins. On ajoute un poison de la chaîne respiratoire : à 5 min, autant qu'à 4 min. | Monte chaque barre à la quantité de dioxygène restante.
0 min = 40
1 min = 40
2 min = 40
3 min = 30
4 min = 20
5 min = 20
O Un sprinteur a repris son souffle : ses cellules brûlent de nouveau le glucose jusqu'au bout. | Remets les étapes dans l'ordre.
Le glucose du sang entre dans la cellule > Le glucose est coupé en deux pyruvates > Les pyruvates entrent dans la mitochondrie > Les pyruvates deviennent de l'acétyl-CoA > Le cycle de Krebs dégrade l'acétyl-CoA > Les transporteurs chargés cèdent leurs électrons à la membrane interne > Le dioxygène reçoit les électrons en bout de chaîne > L'ATP synthase fabrique de l'ATP grâce au retour des protons
G Dans les manuels, un NADH vaut 3 ATP, un FADH₂ en vaut 2, et un ATP garde 30 kJ. | Règle le résultat de chaque calcul.
ATP gagnés par la seule glycolyse, pour un glucose => 2 | 0 60 1
Atomes de carbone d'un pyruvate => 3 | 0 60 1
Molécules de CO₂ rejetées par la respiration d'un glucose => 6 | 0 60 1
ATP donnés par 10 NADH et 2 FADH₂ => 34 | 0 60 1
ATP du cycle de Krebs lui-même, sans la chaîne, pour un glucose => 2 | 0 60 1
38 ATP formés, 2 860 kJ dans le glucose. Rendement => 40 % | 0 100 5
= s1-fermentation Les fermentations et leurs usages
i Sans dioxygène, certaines cellules dégradent le glucose de façon incomplète : c'est la fermentation. Gain : 2 ATP seulement par glucose, soit environ 2 % de son énergie.
i Fermentation alcoolique (levures) : éthanol et dioxyde de carbone. Fermentation lactique (bactéries lactiques, muscle) : acide lactique, sans dégagement de gaz.
i On s'en sert pour le pain, le vin de palme, le yaourt, le bâton de manioc.
T La fermentation et la respiration partent du même glucose, mais n'arrivent pas au même point. | Range chaque caractère.
Respiration :: elle dégrade le glucose complètement ; elle donne 36 à 38 ATP par glucose ; elle consomme du dioxygène ; ses déchets sont de l'eau et du dioxyde de carbone
Fermentation alcoolique :: elle fait lever la pâte à pain ; elle transforme la sève de palmier en vin ; elle produit de l'éthanol
Fermentation lactique :: elle fait cailler le lait ; elle ne dégage pas de gaz ; elle se produit dans un muscle en sprint ; elle conserve des légumes en les acidifiant
O Chez Ngo Biyong, à Eséka, on prépare le miondo, un bâton de manioc. | Remets les étapes de la préparation dans l'ordre.
Éplucher les tubercules de manioc > Laisser tremper le manioc plusieurs jours, le temps que les microbes l'attendrissent > Laver le manioc ramolli et retirer les fibres > Laisser égoutter le manioc sous un poids > Écraser le manioc égoutté en pâte lisse > Façonner la pâte dans des feuilles > Ficeler les bâtons > Cuire les bâtons à la vapeur
B Pasteur l'avait remarqué : avec de l'air, la levure se multiplie bien mieux. Dans une expérience de classe, on compte les levures, en millions par millilitre. Avec air, à 2 h, 4. À 4 h, trois fois plus. À 6 h, trois fois plus qu'à 4 h. Sans air, à 2 h, la moitié de la valeur avec air. À 4 h, le double de ce qu'il y avait à 2 h sans air. À 6 h, encore le double. | Monte chaque barre au nombre de levures.
Air, 2 h = 4
Air, 4 h = 12
Air, 6 h = 36
Sans air, 2 h = 2
Sans air, 4 h = 4
Sans air, 6 h = 8
S Un exposé sur les fermentations contient une erreur par phrase. | Touche la partie fausse.
{La fermentation se passe sans dioxygène}, et [elle rapporte plus d'ATP que la respiration].
{La levure produit de l'éthanol}, et [elle ne rejette aucun gaz].
{Le lait caille en yaourt}, grâce à [des virus].
{Le glucose est mal dégradé}, donc [ses déchets ne contiennent plus d'énergie].
{La pâte gonfle avant la cuisson}, parce que [la levure absorbe l'air de la pièce].
{Le muscle en plein sprint produit de l'acide lactique}, comme [la levure du vin de palme].
@ s05 Se nourrir et dépenser
= s1-digestion Simplification moléculaire et absorption
i Digérer, c'est couper de grosses molécules en nutriments assez petits pour traverser l'intestin. Chaque coupure utilise de l'eau : c'est une hydrolyse.
i L'absorption se fait dans l'intestin grêle, à travers des millions de villosités très irriguées.
i Deux voies : le sang (glucose, acides aminés, eau, sels minéraux) et la lymphe (graisses).
R À la fin de la digestion, il ne reste que de petites molécules et ce que nos enzymes ne savent pas couper. | Relie chaque aliment à ce qu'il devient.
L'amidon => seulement du glucose
Le saccharose => du glucose et du fructose
Le lactose du lait => du glucose et du galactose
Les protéines => des acides aminés
Les triglycérides de l'huile => des acides gras et du glycérol
La cellulose => rien : nos enzymes ne la coupent pas, elle finit dans les selles
B Une élève à jeun boit un verre de jus sucré, et on suit son taux de glucose, en centigrammes par litre de sang. À jeun, 80. Après 30 min, 60 de plus. Après 1 h, 10 de moins qu'à 30 min. Après 1 h 30, 20 de moins qu'à 1 h. Après 2 h, 20 de moins qu'à 1 h 30. Après 3 h, retour à la valeur de départ. | Monte chaque barre au taux mesuré.
À jeun = 80
30 min = 140
1 h = 130
1 h 30 = 110
2 h = 90
3 h = 80
T Les nutriments ne quittent pas tous l'intestin par le même chemin. | Range chaque substance.
Elle passe dans le sang des villosités :: le glucose ; un acide aminé ; l'eau d'une orange ; les ions sodium ; la vitamine C ~ Cette vitamine se dissout dans l'eau, donc dans le sang.
Elle passe dans la lymphe des villosités :: les graisses reconstituées ; la vitamine A ~ Elle se dissout dans les graisses et les accompagne. ; la vitamine D des poissons gras
Elle reste dans l'intestin :: les fibres du ndolé ; la peau d'un haricot ; la cellulose du maïs
X Dépliée, la surface de l'intestin grêle est immense par rapport à sa longueur. | Complète la description.
La paroi forme de grands replis, couverts de petits doigts appelés [villosités].
Leur surface porte elle-même des [microvillosités], bien plus fines encore.
La barrière à franchir est mince : une seule couche de [cellules].
Un réseau de [capillaires] sanguins emporte le glucose vers le foie, par la veine [porte].
Au centre, un vaisseau [lymphatique] recueille les graisses.
+ alvéoles ~ Les alvéoles se trouvent dans les poumons. ; muscles ; nerveux
= s1-depenses Dépenses énergétiques, poids et cœur
i Métabolisme de base : énergie dépensée au repos, à jeun, sans avoir ni chaud ni froid. La dépense totale dépend aussi de l'activité, de l'âge, du sexe, de la taille et de la température.
i IMC = masse (kg) ÷ taille (m) au carré. Chez l'adulte : corpulence normale de 18,5 à 25, surpoids au-delà de 25, obésité à partir de 30.
i Athérosclérose : des graisses se déposent dans la paroi des artères et peuvent les boucher. Une douleur qui serre la poitrine est une urgence.
G On mesure la dépense d'une personne d'après le dioxygène qu'elle consomme : 1 L de dioxygène correspond à 20 kJ environ. | Règle le résultat.
Au repos, 2,5 L de O₂ consommés en 10 min. Énergie dépensée => 50 kJ | 0 200 5
Au repos, 15 L de O₂ consommés en une heure. Énergie dépensée => 300 kJ | 0 1000 10
Pendant une course, 45 L de O₂ en une demi-heure. Énergie => 900 kJ | 0 2000 50
Adulte de 64 kg pour 1,60 m. IMC => 25 | 10 50 0.5
Adulte de 90 kg pour 1,50 m. IMC => 40 | 10 50 0.5
2 L de CO₂ rejetés pour 2,5 L de O₂ consommés. Quotient respiratoire => 0.8 | 0 1.5 0.1
O Une plaque de graisse peut grandir pendant vingt ans sans aucun signe. | Remets les étapes qui mènent à l'infarctus dans l'ordre.
Trop de cholestérol circule dans le sang > Du cholestérol s'infiltre dans la paroi d'une artère du cœur > Une plaque épaissit la paroi de l'artère > Le passage du sang se rétrécit > La surface de la plaque se déchire > Un caillot se forme sur la déchirure > Le caillot bouche l'artère > Une partie du muscle cardiaque meurt, faute de dioxygène
B On compare la dépense d'une même adolescente, en kilojoules par heure (valeurs arrondies). Endormie, 240. Assise en classe, 60 de plus. Debout au tableau, 60 de plus qu'assise. En marchant vers le lycée, le triple d'assise. En piochant un champ, 300 de plus qu'en marchant. En courant, 600 de plus qu'en piochant. | Monte chaque barre à la dépense.
Endormie = 240
Assise = 300
Debout = 360
En marchant = 900
En piochant = 1200
En courant = 1800
T Le cardiologue sépare ce que l'on subit et ce que l'on peut changer. | Range chaque facteur ou chaque signe.
Facteur de risque que l'on ne peut pas changer :: avancer en âge ; avoir un père victime d'un infarctus jeune ; être un homme de 50 ans
Facteur de risque sur lequel on peut agir :: fumer ; manger très salé et très gras ; rester assis toute la journée ; avoir une forte surcharge pondérale ; laisser sa tension trop haute sans suivi
Signe d'alerte : appeler les secours :: une douleur qui serre la poitrine ; une douleur qui gagne le bras et la mâchoire ; un essoufflement brutal avec sueurs froides
@ s06 Matière et énergie à l'échelle de la planète
= s1-carbone Le cycle du carbone
i Le carbone passe sans cesse d'un réservoir à l'autre : atmosphère, océan, êtres vivants, sols, roches.
i La photosynthèse retire du CO₂ de l'air ; la respiration, la décomposition et les combustions en rejettent.
i En brûlant en deux siècles du charbon et du pétrole formés en millions d'années, l'homme rompt l'équilibre.
R Le même atome de carbone peut appartenir tour à tour à un gaz, à une feuille ou à une pierre. | Relie chaque réservoir à la forme du carbone qu'il contient.
L'atmosphère => du dioxyde de carbone gazeux
L'eau de l'océan => surtout des ions hydrogénocarbonate dissous
Le calcaire de Figuil => du carbonate de calcium solide
Le pétrole du bassin de Douala => des hydrocarbures liquides, vieux de millions d'années
Le bois d'un sapelli => de la cellulose et de la lignine
Un digesteur à biogaz => du méthane produit par des bactéries
T Pour comprendre le climat, il faut savoir dans quel sens voyage le carbone. | Range chaque phénomène selon son effet sur l'air.
Il ajoute du CO₂ à l'air :: un feu de brousse ; la respiration d'un troupeau ; la décomposition des feuilles mortes ; un moteur à essence ; une cimenterie qui chauffe du calcaire ; une éruption volcanique
Il retire du CO₂ de l'air :: une plantation de jeunes arbres ; la croissance d'algues vertes ; la dissolution du CO₂ dans une mer froide
Il déplace du carbone sans passer par l'air :: une chenille mange une feuille ; une feuille morte s'enfonce dans la vase ; un pétrolier livre sa cargaison
O Il y a plus de 300 millions d'années, un atome de carbone flottait dans l'air d'un marécage. | Remets son histoire dans l'ordre.
Une fougère géante absorbe le CO₂ de l'air > La fougère fabrique de la cellulose > La fougère meurt et tombe dans l'eau du marécage > La vase recouvre les débris sans les laisser pourrir > Les couches s'épaississent et chauffent les débris > Les débris deviennent du charbon > Un mineur extrait le charbon > Une centrale brûle le charbon et rejette du CO₂
G Une mole de carbone pèse 12 g, une mole de CO₂ pèse 44 g. | Règle le résultat de chaque calcul.
Masse de carbone contenue dans 88 g de CO₂ => 24 g | 0 100 1
CO₂ rejeté en brûlant 6 kg de carbone pur => 22 kg | 0 100 1
Le CO₂ de l'air est passé de 280 à 420 ppm. Hausse par rapport au départ => 50 % | 0 100 5
Un hectare de jeune forêt retire 10 t de CO₂ par an. 20 hectares en 3 ans => 600 t | 0 1000 20
L'air reçoit 40 unités de CO₂, la nature en reprend 22. Il en reste en trop => 18 unités | 0 100 1
= s1-radiatif Énergie solaire et bilan radiatif
i Albédo : part de la lumière reçue qu'une surface renvoie. Neige fraîche : environ 0,85 ; forêt dense : environ 0,15.
i La Terre reçoit de l'énergie du Soleil et en émet autant vers l'espace, sous forme d'infrarouges : sa température moyenne reste stable. Plus de gaz à effet de serre : le bilan se déséquilibre et la Terre se réchauffe.
i L'énergie solaire est inégalement répartie : elle met en mouvement l'air (vents, brises) et l'océan.
B On dresse le bilan moyen de la Terre, en watts par mètre carré (valeurs arrondies). Le Soleil apporte 340. Les nuages, l'air et le sol en renvoient 100 vers l'espace. Le reste est absorbé. Le tiers de l'énergie absorbée l'est par l'air. Les deux autres tiers sont absorbés par le sol et l'océan. La Terre émet vers l'espace, en infrarouges, exactement ce qu'elle a absorbé. | Monte chaque barre à la bonne valeur.
Reçue = 340
Renvoyée = 100
Absorbée = 240
Par l'air = 80
Par le sol = 160
Émise = 240
G Albédo = lumière renvoyée ÷ lumière reçue. | Règle le résultat de chaque calcul.
Une tôle blanche renvoie 160 unités sur 200. Albédo => 0.8 | 0 1 0.05
Une route goudronnée renvoie 20 unités sur 200. Albédo => 0.1 | 0 1 0.05
Moitié neige (0,8), moitié sol sombre (0,2). Albédo moyen => 0.5 | 0 1 0.05
Forêt d'albédo 0,15, qui reçoit 200 unités. Unités absorbées => 170 | 0 200 5
La Terre reçoit 340 W/m² et en renvoie 102. Part renvoyée => 30 % | 0 100 5
La Terre reçoit 240 et émet 238. Bilan => 2 W/m² | 0 20 1
O À Kribi, en milieu de journée, un vent frais se lève et vient du large. | Remets les étapes de la brise de mer dans l'ordre.
Le Soleil éclaire autant le sable que l'eau > Le sable s'échauffe plus vite que l'eau > L'air s'échauffe au contact du sable > L'air chaud s'élève au-dessus de la plage > La pression baisse au niveau de la plage > L'air frais du large avance vers la plage > Les baigneurs sentent un vent venu de la mer
T Le climat répond à tout ce qui change le bilan d'énergie de la planète. | Range chaque changement selon son effet.
Il tend à réchauffer la Terre :: la hausse du méthane dans l'air ; la fonte de la banquise, qui découvre un océan sombre ; la combustion du pétrole ; la hausse de la vapeur d'eau dans l'air ; un Soleil un peu plus actif
Il tend à refroidir la Terre :: un voile de cendres et de gaz soufrés après une grande éruption ; l'extension des calottes de glace ; des toits peints en blanc ; la capture de CO₂ par de nouvelles forêts tropicales ; un brouillard de fines particules claires au-dessus des villes
# Santé : défendre et commander l'organisme
@ s07 L'immunité
= s1-soi Le soi, le non-soi et les greffes
i Les marqueurs majeurs du soi sont les molécules HLA (ou CMH), portées par toutes les cellules à noyau. Chaque personne a les siennes ; seuls les vrais jumeaux ont les mêmes.
i Marqueurs mineurs : les antigènes A, B et Rhésus des globules rouges, communs à beaucoup de gens.
i Un organe étranger est reconnu comme non-soi et détruit par des lymphocytes T : c'est le rejet.
B Expérience aux valeurs simplifiées : on greffe de la peau à des souris de lignée A et on note le nombre de jours avant le rejet. Première greffe de peau de lignée B : 12 jours. Seconde greffe de peau B sur la même souris : la moitié. Première greffe de peau C sur cette souris : autant que la première greffe B. Souris A neuve qui a reçu les lymphocytes T d'une souris déjà greffée avec B : même durée que la seconde greffe B. Souris A neuve qui n'a reçu que le sérum de cette souris : aucun effet, comme une première greffe B. Souris A presque privée de lymphocytes T : 60 jours. | Monte chaque barre au nombre de jours.
1re greffe B = 12
2e greffe B = 6
1re greffe C = 12
Lymphocytes T = 6
Sérum seul = 12
Peu de LT = 60
T Une carte d'identité biologique est écrite à la surface de nos cellules. | Range chaque caractère.
Molécules HLA :: elles sont portées par toutes les cellules à noyau ; elles commandent le succès des greffes de rein ; elles existent en un nombre immense de versions ; elles sont absentes des globules rouges
Antigènes du système ABO :: ils définissent quatre groupes ; leurs anticorps existent naturellement dans le plasma ; ils sont présents ensemble chez une personne AB
Antigène Rhésus (D) :: 85 % des Européens et plus de 90 % des Africains le possèdent ; il peut poser problème entre une mère négative et son bébé positif ; il se note + ou −
G Les gènes HLA d'un parent sont transmis en un seul bloc, l'haplotype ; chaque parent en a deux différents. | Règle la probabilité ou le nombre.
Part de ses molécules HLA qu'un enfant reçoit de son père => 50 % | 0 100 5
Probabilité que deux frères aient reçu les deux mêmes haplotypes => 25 % | 0 100 5
Probabilité que deux frères n'aient aucun haplotype en commun => 25 % | 0 100 5
Probabilité que deux vrais jumeaux aient le même HLA => 100 % | 0 100 5
Haplotypes HLA différents que portent deux parents non apparentés => 4 | 0 10 1
X Junior a reçu un rein de sa sœur, qui lui ressemble beaucoup par ses molécules HLA. | Complète les explications du néphrologue.
Entre deux personnes de la même espèce, on parle d'[allogreffe].
Une greffe de peau de la cuisse à la joue du même malade serait une [autogreffe].
Le rein de la sœur porte des marqueurs un peu différents : c'est du [non-soi] pour l'organisme de Junior.
Ses [lymphocytes] T peuvent attaquer les cellules du greffon.
C'est pourquoi Junior prend toute sa vie un traitement [immunosuppresseur].
Ce traitement l'expose davantage aux [infections] : il doit être bien suivi.
+ xénogreffe ~ Une xénogreffe se fait entre deux espèces différentes. ; antibiotique ; fractures
= s1-immunite Réponses humorale et cellulaire
i Réponse humorale : des lymphocytes B deviennent des plasmocytes, qui libèrent des anticorps dans le plasma et la lymphe.
i Réponse cellulaire : des lymphocytes T cytotoxiques détruisent, par contact, les cellules infectées, cancéreuses ou greffées.
i Les lymphocytes T4 aident les deux réponses. Des cellules mémoire rendent la seconde réponse plus rapide et plus forte.
O Un premier vaccin prépare le corps : il faut une dizaine de jours pour que les anticorps abondent. | Remets les étapes de cette première réponse dans l'ordre.
L'antigène du vaccin entre dans le tissu > Un macrophage avale l'antigène > Le macrophage présente un fragment de l'antigène à sa surface > Un lymphocyte T4 reconnaît le fragment présenté > Le lymphocyte T4 libère des interleukines > Les lymphocytes B sélectionnés se multiplient > Des lymphocytes B deviennent des plasmocytes > Les plasmocytes libèrent des anticorps > Les anticorps se fixent sur l'antigène
R Au XXe siècle, des expériences sur la souris ont révélé le rôle de chaque acteur. | Relie chaque expérience à son résultat.
Retirer le thymus à la naissance => la souris n'a pas de lymphocytes T et garde un greffon étranger
Irradier toute la souris => la moelle osseuse ne produit plus aucun lymphocyte
Injecter le sérum d'une souris immunisée contre le tétanos => la souris est protégée aussitôt : la protection est dans le plasma
Injecter des lymphocytes T immunisés contre la tuberculose => la souris résiste au bacille, ce que le sérum seul ne permet pas
Injecter une seconde fois le même antigène => la réponse est plus rapide et bien plus forte
Injecter un antigène tout à fait nouveau => la réponse est lente et faible, comme une première fois
V Chaque anticorps est taillé pour un seul antigène. | Complète chaque phrase.
Un anticorps a la forme de la lettre [Y].
Il fixe l'antigène par ses deux extrémités [variables], différentes d'un anticorps à l'autre.
Sa partie [constante] peut s'accrocher à un phagocyte, qui avalera le tout.
L'ensemble formé par des anticorps et leurs antigènes s'appelle un complexe [immun].
Les anticorps sont produits en masse par les [plasmocytes].
Une cellule infectée est percée par un lymphocyte T [cytotoxique].
+ macrophages ~ Les macrophages avalent, ils ne sécrètent pas d'anticorps. ; dissoutes ; X
G Le laboratoire compte des cellules et dose des anticorps. | Règle la bonne valeur.
Sites de fixation à l'antigène sur un anticorps en Y => 2 | 0 10 1
Chaînes de protéine qui forment un anticorps en Y => 4 | 0 10 1
Première réponse : 5 unités d'anticorps. Seconde, 20 fois plus => 100 unités | 0 200 5
Premier contact : pic au jour 14. Second contact au jour 28, pic 5 jours après, jour => 33 | 0 60 1
Un lymphocyte B se divise 6 fois de suite. Cellules obtenues => 64 | 0 200 1
2 000 anticorps par seconde et par plasmocyte. En 3 secondes => 6000 | 0 10000 100
@ s08 Deux systèmes attaqués ou explorés
= s1-vih Le VIH contre l'immunité
i Le VIH est un rétrovirus : son information est un ARN, qu'il copie en ADN grâce à la transcriptase inverse.
i Il se fixe sur la molécule CD4 des lymphocytes T4 et des macrophages. Sans T4, toutes les réponses s'affaiblissent : c'est le sida, avec ses maladies opportunistes.
i Les antirétroviraux bloquent le cycle du virus. Pris chaque jour, ils le rendent indétectable, et une charge virale indétectable ne se transmet pas par voie sexuelle.
O Un seul lymphocyte T4 infecté peut libérer des milliers de virus. | Remets les étapes du cycle du VIH dans l'ordre.
Le VIH se fixe sur la molécule CD4 du lymphocyte > L'enveloppe du virus fusionne avec la membrane > L'ARN viral pénètre dans le cytoplasme > La transcriptase inverse copie l'ARN viral en ADN > L'ADN viral s'intègre dans un chromosome > Le lymphocyte transcrit l'ADN viral en ARN > Les ribosomes fabriquent les protéines du virus > De nouveaux virus s'assemblent sous la membrane > Les nouveaux virus bourgeonnent et quittent la cellule
B On suit les lymphocytes T4 d'un malade (exemple simplifié), en nombre par millimètre cube de sang. Avant l'infection, 1 000. À 2 mois, la moitié. À 1 an, 200 de plus qu'à 2 mois. À 6 ans, sans traitement, 300 de moins qu'à 1 an. À 9 ans, au stade sida, le quart de la valeur à 6 ans. Il commence alors son traitement : à 12 ans, 500 de plus qu'à 9 ans. | Monte chaque barre au nombre de T4.
Avant = 1000
2 mois = 500
1 an = 700
6 ans = 400
9 ans = 100
12 ans = 600
R Associer plusieurs médicaments empêche le virus de devenir résistant. | Relie chaque moyen à son action.
Un inhibiteur de fusion => empêche le virus d'entrer dans le lymphocyte
Un inhibiteur de la transcriptase inverse => bloque la copie de l'ARN viral en ADN
Un inhibiteur d'intégrase => empêche l'ADN viral de s'insérer dans le chromosome
Un inhibiteur de protéase => empêche la découpe des protéines : les virus formés sont inactifs
La mesure de la charge virale => compte les copies d'ARN du virus dans le sang
Le comptage des T4 => évalue l'état des défenses du malade
S Amina, 17 ans, vient d'apprendre qu'elle est séropositive. Son entourage mélange le vrai et le faux. | Touche ce qui est faux.
{Le traitement se prend chaque jour}, et [il s'arrête dès que le virus devient indétectable].
{Amina peut poursuivre ses études}, mais [elle doit manger dans une assiette à part].
{Les antirétroviraux bloquent le virus}, et [ils l'éliminent de tout le corps en un an].
{Son résultat est confidentiel}, donc [l'infirmière doit l'afficher à la porte].
{Amina pourra avoir un enfant sans le VIH}, à condition [de cacher sa séropositivité à la sage-femme].
{Séropositif veut dire porteur du virus}, donc [toute personne séropositive est déjà au stade sida].
= s1-nerf Le message nerveux et les nerfs
i Un nerf est un faisceau de fibres nerveuses. Un nerf rachidien est mixte : il porte des messages sensitifs et moteurs.
i La racine dorsale (postérieure) ne contient que des fibres sensitives ; la racine ventrale (antérieure), que des fibres motrices.
i Le message naît si la stimulation atteint un seuil. Plus elle est forte, plus de fibres du nerf répondent, jusqu'au maximum.
T On coupe, chez un animal endormi, une racine ou le nerf rachidien d'une patte, puis on observe la patte après le réveil. | Range chaque constat selon la coupure.
Coupure de la racine dorsale :: la patte ne sent plus rien, mais bouge encore ; le ganglion spinal est séparé de la moelle ; seules des fibres sensitives sont coupées
Coupure de la racine ventrale :: la patte sent, mais ses muscles sont paralysés ; seules des fibres motrices sont coupées ; les sensations arrivent à la moelle, mais aucun ordre ne repart
Coupure du nerf entier :: la patte ne sent rien et ne bouge plus ; les deux sortes de fibres sont coupées ; ni départ d'ordre ni arrivée de sensation
Aucune coupure (témoin) :: la patte sent et bouge normalement ; si on la pince, la patte se retire aussitôt
B On stimule un nerf avec un courant de plus en plus fort et on mesure sa réponse, en millivolts. À 1 V, rien. À 2 V, le seuil est atteint : 4 mV. À 3 V, trois fois plus. À 4 V, 8 mV de plus qu'à 3 V. À 5 V, 8 mV de plus qu'à 4 V. À 6 V, 4 mV de plus qu'à 5 V. À 7 V, toutes les fibres répondent déjà : même valeur qu'à 6 V. | Monte chaque barre à la réponse du nerf.
2 V = 4
3 V = 12
4 V = 20
5 V = 28
6 V = 32
7 V = 32
G Vitesse = distance ÷ temps. Attention aux unités : 1 s = 1 000 ms. | Règle le résultat de chaque calcul.
Le message parcourt 10 cm en 2 ms. Vitesse => 50 m/s | 0 200 5
Le message parcourt 1 m à 50 m/s. Durée => 20 ms | 0 100 1
Le message parcourt 1 m à 1 m/s, dans une fibre très fine. Durée => 1000 ms | 0 2000 50
Écart de 30 mm entre deux électrodes, écart de 0,5 ms. Vitesse => 60 m/s | 0 200 5
Trajet de 1,5 m, réponse après 40 ms, dont 10 ms hors des fibres. Vitesse => 50 m/s | 0 200 5
X On pose un peu d'acide dilué sur la patte d'une grenouille dont le cerveau est détruit, mais la moelle épinière intacte. | Complète le compte rendu.
La patte se retire : ce mouvement involontaire est un [réflexe].
Il a lieu sans le cerveau : son centre nerveux est la [moelle] épinière.
Le [récepteur] sensible à l'acide se trouve dans la peau.
Si l'on endort la peau avec de l'éther, la patte ne se retire plus : aucun message [sensitif] ne part.
L'organe qui exécute la réponse, ou [effecteur], est le muscle de la patte.
Avec un acide plus fort, l'autre patte bouge aussi : la réponse s'[étend] à d'autres muscles.
+ cervelet ; moteur ~ Le message moteur descend vers le muscle, il ne part pas de la peau. ; efface
# La Terre, planète active
@ s09 Le globe et les plaques
= s1-globe La structure interne du globe
i De la surface au centre : croûte, manteau, noyau externe liquide, noyau interne solide. Le Moho sépare la croûte du manteau, la discontinuité de Gutenberg (2 900 km) le manteau du noyau.
i La lithosphère (croûte et haut du manteau, une centaine de kilomètres) est rigide. Elle repose sur l'asthénosphère, moins rigide.
i Ces limites sont connues grâce aux ondes sismiques : leur vitesse et leur trajet changent quand la roche change.
L Le forage le plus profond n'a atteint qu'une douzaine de kilomètres : tout le reste a été découvert grâce aux séismes. | Place chaque nom sur la coupe de la Terre.
globe-terrestre
+ lithosphère ; stratosphère ; magma
T Un séisme envoie plusieurs sortes d'ondes, et chacune raconte autre chose sur l'intérieur du globe. | Range chaque caractère.
Ondes P :: elles arrivent les premières ; elles compriment et détendent la roche ; elles traversent les liquides comme les solides ; elles franchissent le noyau externe
Ondes S :: elles arrivent en deuxième ; elles cisaillent la roche, perpendiculairement à leur trajet ; elles ne traversent pas les liquides ; elles s'arrêtent au bord du noyau externe
Ondes de surface :: elles arrivent les dernières ; elles restent près du sol ; elles causent les plus gros dégâts aux bâtiments
G Le rayon de la Terre est d'environ 6 400 km. | Règle la profondeur ou l'épaisseur, en valeur arrondie.
Profondeur moyenne du Moho sous un continent => 35 km | 0 200 5 | 2
Épaisseur moyenne de la croûte océanique => 7 km | 0 50 1 | 2
Profondeur de la limite entre le manteau et le noyau => 2900 km | 0 6400 100 | 1
Profondeur de la limite entre noyau externe et noyau interne => 5100 km | 0 6400 100 | 1
Épaisseur moyenne de la lithosphère => 100 km | 0 400 10 | 3
Une onde fait 60 km en 10 s dans la croûte. Sa vitesse => 6 km/s | 0 20 1
X Certaines stations n'enregistrent aucune onde directe après un grand séisme : elles sont dans une « zone d'ombre ». | Complète le raisonnement du géophysicien.
Une onde change de direction quand elle passe d'une roche à une autre : c'est la [réfraction].
Au-delà d'une certaine distance du séisme, les ondes S ont disparu : elles ont rencontré une couche [liquide], le noyau [externe].
La densité moyenne du globe est de 5,5, alors que celle des roches de surface est de 2,7 : le centre est donc fait de matériaux plus [lourds].
Les météorites métalliques font penser que le noyau contient surtout du [fer].
Les mouvements de cette couche créent le champ [magnétique] de la Terre.
+ gazeuse ; légers ; granite ~ Le granite est une roche peu dense de la croûte continentale.
= s1-plaques La tectonique des plaques
i La lithosphère est découpée en plaques qui se déplacent de quelques centimètres par an.
i Divergence (dorsale, rift) : les plaques s'écartent et une croûte nouvelle naît. Convergence (subduction, collision) : elles se rapprochent. Coulissage : elles glissent côte à côte.
i Dans une subduction, la plaque océanique, froide et dense, plonge : séismes profonds, fosse, volcans explosifs.
L Au large des Andes, une plaque passe sous une autre et s'enfonce dans le manteau. | Place chaque nom sur la coupe.
subduction
+ dorsale ; rift ; noyau externe
T Une carte des séismes et des volcans dessine les frontières des plaques. | Range chaque exemple ou chaque caractère.
Divergence :: la dorsale au milieu de l'océan Atlantique ; le grand rift d'Afrique de l'Est ; l'Islande qui s'élargit ; du basalte neuf se forme
Convergence :: la chaîne des Andes ; l'Himalaya, entre l'Inde et l'Asie ; la fosse des Mariannes ; le Japon et ses séismes profonds ; une plaque disparaît dans le manteau
Coulissage :: la faille de San Andreas en Californie ; les plaques glissent côte à côte ; il n'y a ni création ni disparition de croûte
F L'idée que les continents se déplacent a mis un demi-siècle à s'imposer. | Place chaque événement sur la frise.
1912 @ Wegener propose la dérive des continents
1929 @ Holmes imagine des courants lents dans le manteau
1957 @ Une année internationale lance l'étude des fonds marins
1962 @ Hess publie l'idée de l'expansion des océans
1963 @ Vine et Matthews lisent les bandes magnétiques du fond
1968 @ Le globe est découpé en grandes plaques mobiles
1977 @ Un submersible découvre des sources chaudes sur une dorsale
G Une plaque avance à peu près à la vitesse où poussent les ongles. | Règle le résultat de chaque calcul.
À 5 cm par an, déplacement en un million d'années => 50 km | 0 200 5
À 5 cm par an, déplacement en 20 ans => 1 m | 0 10 0.5
Le plancher s'éloigne de 120 km en 4 millions d'années. Vitesse => 3 cm/an | 0 20 1
Deux plaques s'écartent chacune de 2 cm par an. L'océan s'élargit de => 4 cm/an | 0 20 1
Un océan de 4 000 km s'est ouvert à 4 cm par an. Durée, en millions d'années => 100 | 0 200 5
@ s10 Le Cameroun dans l'histoire de la Terre
= s1-ligne La Ligne volcanique du Cameroun
i La Ligne du Cameroun est un alignement de massifs volcaniques d'environ 1 600 km, des îles du golfe de Guinée jusqu'au nord du pays.
i Elle se trouve à l'intérieur de la plaque africaine, loin de toute frontière de plaques. Les âges des volcans ne se suivent pas le long de la ligne.
i Un seul massif y connaît encore des éruptions de lave : le mont Cameroun. Des lacs de cratère comme Nyos peuvent libérer du dioxyde de carbone.
C La Ligne part de la côte. Le Manengouba se trouve juste au nord du mont Cameroun, l'Oku sur les hautes terres du Nord-Ouest, Ngaoundéré dans l'Adamaoua, les Kapsiki tout au nord, près du Nigeria. | Place chaque nom sur la carte.
Mont Cameroun @ 9.17 4.2
Manengouba @ 9.83 5.03
Mont Oku @ 10.5 6.2
Ngaoundéré @ 13.6 7.3
Monts Kapsiki @ 13.5 10.4
R Chaque massif de la Ligne a gardé un visage différent. | Relie chaque lieu à sa description.
Le mont Cameroun => volcan toujours actif, en éruption en 1999 et en 2000
Le Manengouba => vaste caldeira où dorment deux lacs, le mâle et la femelle
Le lac Nyos => lac de cratère dont le gaz a tué environ 1 700 personnes en 1986
Les Kapsiki => pitons rocheux isolés, anciennes cheminées mises à nu par l'érosion
Le plateau de Ngaoundéré => cônes et lacs de cratère posés sur l'Adamaoua
L'île de Bioko => partie de la Ligne formée en mer, au large de Limbé
X À Hawaï, un point chaud fixe perce la plaque qui défile : les volcans sont de plus en plus vieux quand on s'éloigne. Est-ce le cas au Cameroun ? | Complète la discussion.
On a mesuré l'[âge] des roches de chaque massif.
Des volcans très jeunes existent aussi bien au sud-ouest que dans l'[Adamaoua].
Les âges ne suivent donc aucun ordre [régulier] le long de la Ligne.
L'hypothèse d'un seul point chaud [fixe] explique mal ces mesures.
Beaucoup de géologues pensent que le magma profite de vieilles [fractures] de la lithosphère.
Le débat reste [ouvert] : plusieurs modèles sont encore étudiés.
+ dorsales ~ Une dorsale marque une frontière de plaques, et il n'y en a pas ici. ; ancien ; liquide
G Les géologues du mont Cameroun travaillent avec des cartes et des chronomètres. | Règle la bonne valeur.
Altitude du mont Cameroun, arrondie => 4050 m | 0 5000 50 | 1
Altitude du mont Oku, arrondie => 3000 m | 0 5000 50 | 1
Une coulée avance de 30 m par heure. Une route est à 600 m. Délai => 20 h | 0 100 1
Éruptions en 1954, 1959, 1982, 1999 et 2000. Plus long intervalle => 23 ans | 0 100 1
Un basalte pèse 60 g pour 20 cm³. Masse volumique => 3 g/cm³ | 0 10 0.1
Année de la catastrophe du lac Nyos => 1986 | 1900 2000 1
= s1-histoire Lire l'histoire dans les roches
i Superposition : dans une série non renversée, la couche du dessus est la plus récente. Recoupement : ce qui coupe est plus récent que ce qui est coupé.
i Un bon fossile stratigraphique a vécu peu de temps, sur une grande surface, en grand nombre.
i La datation absolue mesure la désintégration d'éléments radioactifs : après une demi-vie, il en reste la moitié.
O Une falaise montre des grès plissés. Une faille coupe les plis. Un granite coupe la faille. Une surface d'érosion tranche tout l'ensemble, et un calcaire horizontal la recouvre. Un filon de basalte traverse toutes ces roches. | Raconte l'histoire de la falaise dans l'ordre.
Du sable se dépose dans une mer peu profonde > Le sable durcit et devient du grès > Les couches de grès se plissent > Une faille casse les grès plissés > Un granite monte et recoupe la faille > L'érosion aplanit les grès et le granite > La mer revient et dépose un calcaire horizontal > Un filon de basalte traverse le calcaire
T Un fossile n'aide à dater une couche que s'il a les bonnes qualités. | Range chaque fossile ou chaque caractère.
Bon fossile stratigraphique :: une ammonite répandue dans toutes les mers pendant deux millions d'années ; un trilobite abondant pendant une courte période ; une espèce présente sur trois continents, puis vite disparue ; un organisme marin nombreux et facile à reconnaître ; une espèce qui évolue rapidement
Mauvais fossile stratigraphique :: un nautile presque inchangé depuis des centaines de millions d'années ; une espèce trouvée dans une seule vallée ; un animal dont on ne connaît que deux exemplaires ; une fougère présente à presque toutes les époques ; un terrier dont on ignore l'auteur
G On suit un élément radioactif : sa quantité est divisée par deux à chaque demi-vie. | Règle le résultat de chaque calcul.
Part restante après une demi-vie => 50 % | 0 100 5
Part restante après deux demi-vies => 25 % | 0 100 5
Demi-vie de 5 700 ans. Âge d'un os où il reste 25 % de carbone 14 => 11400 ans | 0 20000 100
Il reste 1/8 de l'élément. Nombre de demi-vies écoulées => 3 | 0 10 1
Demi-vie de 700 millions d'années, il reste la moitié. Âge en millions d'années => 700 | 0 2000 50
F L'histoire de la Terre est découpée par de grandes crises. Ma signifie : million d'années. | Place chaque événement sur la frise.
−4 600 Ma @ Formation de la Terre
Vers −3 500 Ma @ Plus anciennes traces de vie bien établies
−539 Ma @ Début de l'ère primaire : animaux à carapace
−252 Ma @ Fin de l'ère primaire : la plus grande extinction
Vers −130 Ma @ L'Afrique et l'Amérique du Sud commencent à se séparer
−66 Ma @ Fin de l'ère secondaire
−2,6 Ma @ Début du Quaternaire et de ses glaciations
`, { classe: { curriculum: "CM-FR", level: "PREMIERE", tracks: "C,D" } });
