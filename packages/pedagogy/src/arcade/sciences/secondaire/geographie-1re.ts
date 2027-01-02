import { fiches } from "../cep/fiches";

export const GEOGRAPHIE_1RE = fiches("GEOGRAPHY", String.raw`
# La population mondiale
@ g01 Huit milliards d'humains
= g1-croissance La croissance de la population mondiale
i La Terre comptait 8,2 milliards d'habitants en 2024. L'ONU prévoit un maximum d'environ 10,3 milliards vers 2085, puis un léger recul.
i Accroissement naturel = natalité - mortalité. Une population se renouvelle à partir d'environ 2,1 enfants par femme ; la moyenne mondiale est proche de 2,3.
i La transition démographique est le passage d'une natalité et d'une mortalité fortes à une natalité et une mortalité faibles : la mortalité baisse d'abord, la natalité ensuite.
B Population mondiale d'après l'ONU, en centaines de millions d'habitants arrondies à 5 : 25 en 1950 ; 15 de plus en 1975 ; 60 en 2000 ; 80 en 2024. L'ONU projette 95 en 2050 et quatre fois le chiffre de 1950 en 2100. | Règle la barre de chaque année.
1950 = 25
1975 = 40
2000 = 60
2024 = 80
2050 = 95
2100 = 100
T Tous les pays ne se trouvent pas au même moment de la transition démographique. | Range chaque indice dans sa phase.
Régime ancien :: natalité 45 ‰, mortalité 42 ‰ ; des famines et des épidémies annulent les gains ; l'Europe vers 1700
La mortalité baisse seule :: natalité 45 ‰, mortalité 20 ‰ ; les vaccins arrivent, les familles restent très nombreuses ; le Niger, environ 6 enfants par femme en 2024
La natalité baisse à son tour :: natalité 25 ‰, mortalité 7 ‰ ; les filles étudient plus longtemps ; le Ghana, passé de 7 à moins de 4 enfants par femme
Régime moderne :: natalité 9 ‰, mortalité 11 ‰ ; plus de retraités que d'écoliers ; le Japon, où l'on compte plus de décès que de naissances
S Trois générations de femmes se souviennent, à Ebolowa. | Dans chaque phrase, touche ce qui fait baisser la fécondité.
{Ma grand-mère a eu neuf enfants} ; [moi, j'ai d'abord fini mes études].
[Le centre de santé conseille la planification familiale], {et j'y vais avec mon mari}.
{Aux champs, un enfant était une aide}, mais [en ville, il coûte un loyer et une scolarité].
[Nos bébés survivent presque tous], {alors que ma tante en a perdu trois}.
{Mon frère s'est marié en décembre} et [sa femme a choisi de garder son emploi].
{Autrefois, les fils nourrissaient leurs vieux parents} ; [aujourd'hui, j'aurai une pension].
G Pour estimer le temps de doublement d'une population, on divise 70 par son taux d'accroissement en %. | Calcule et règle la valeur.
Natalité 38 ‰, mortalité 8 ‰ : accroissement naturel => 3 % | 0 6 0.1
Accroissement de 2 % par an : temps de doublement => 35 ans | 0 100 1
Accroissement de 3,5 % par an : temps de doublement => 20 ans | 0 100 1
Natalité 9 ‰, mortalité 12 ‰ : accroissement naturel => -3 ‰ | -30 30 1
20 millions d'habitants, + 2,5 % : gain en un an, en milliers => 500 | 0 1000 10
12 000 naissances, 600 décès avant un an : mortalité infantile => 50 ‰ | 0 200 1
= g1-ages Les âges de la population et le vieillissement
i La pyramide des âges montre les hommes à gauche, les femmes à droite, les jeunes en bas. Base large : forte natalité ; base rétrécie : natalité en baisse ; sommet large : vieillissement.
i Rapport de dépendance = (jeunes + personnes âgées) ÷ adultes en âge de travailler × 100. Sex-ratio = nombre d'hommes pour 100 femmes.
i Un pays jeune investit dans l'école et l'emploi ; un pays vieillissant, dans les retraites, les soins et l'aide à domicile.
T Une pyramide se lit comme une radiographie de la société. | Range chaque observation.
Base large, sommet étroit :: le Tchad en 2024 ; près d'un habitant sur deux a moins de 15 ans ; des classes de cent élèves ; il faudra créer beaucoup d'emplois dans dix ans
Côtés presque droits :: chaque génération remplace la précédente ; autant d'enfants que de trentenaires ; environ 2,1 enfants par femme depuis longtemps
Base plus étroite que le milieu :: le Japon en 2024 ; des maternités ferment ; moins d'écoliers que de quinquagénaires ; un actif cotise pour un nombre croissant de retraités
B Part des habitants de 65 ans et plus en 2024, en %, estimations arrondies de l'ONU : Japon, 30 ; Italie, 5 de moins ; France, 22 ; États-Unis, 18 ; Chine, la moitié du Japon ; Brésil, 11 ; Inde, 7 ; Cameroun, dix fois moins que le Japon. | Règle la part de chaque pays.
Japon = 30
Italie = 25
France = 22
États-Unis = 18
Chine = 15
Brésil = 11
Inde = 7
Cameroun = 3
R Vieillir n'est pas une maladie, mais demande une organisation. | Relie chaque difficulté à la mesure la mieux adaptée.
Une veuve de 80 ans ne peut plus cuisiner. => la livraison de repas à domicile
Un paysan n'a jamais cotisé à une caisse. => une pension minimale payée par l'État
Un malade du cœur renonce à ses consultations. => une carte de soins gratuits
Un sculpteur de 70 ans n'a transmis son art à personne. => un contrat pour former des apprentis
Un ancien soldat en fauteuil reste bloqué sur le trottoir. => une rampe d'accès aux bâtiments publics
Une fille quitte son travail pour veiller son père. => un centre d'accueil de jour
G Une caisse de retraite et une mairie préparent l'avenir avec quelques rapports simples. | Calcule et règle la valeur.
40 jeunes et 10 personnes âgées pour 50 adultes : rapport de dépendance => 100 % | 0 200 5
3 000 cotisants pour 1 000 retraités : cotisants par retraité => 3 | 0 10 0.5
4 900 hommes pour 5 000 femmes : sex-ratio => 98 | 50 150 1
200 000 habitants, 6 000 de 65 ans et plus : part => 3 % | 0 50 1
29 millions d'habitants, 42 % de moins de 15 ans : jeunes, en millions => 12 | 0 30 1
10 cotisants versent 20 000 F, 4 retraités se partagent la somme, en milliers de F => 50 | 0 200 5
@ g02 Agir sur la population, changer de pays
= g1-politiques Les politiques démographiques
i Politique nataliste : encourager les naissances (primes, crèches, congés). Politique antinataliste : les limiter (planification familiale, mariage plus tardif, campagnes).
i Pour Malthus (1798), la population croît plus vite que la nourriture. Pour Ester Boserup (1965), la pression du nombre pousse à inventer de meilleures techniques.
i Une politique efficace respecte la liberté des couples : santé, instruction des filles et emploi font plus que la contrainte.
S En classe, deux camps s'opposent : celui de Malthus et celui de Boserup. | Dans chaque phrase, touche l'idée que Malthus approuverait.
{La foule pousse à inventer}, dit Paul ; [la terre ne suffira plus], répond Judith.
[La population double plus vite que les récoltes], {même si l'irrigation progresse}.
{Chaque bouche vient avec deux bras} ; [chaque bouche de plus réduit la part des autres].
{L'engrais a remplacé la jachère}, mais [un champ partagé en dix ne nourrit plus personne].
[Il faut se marier tard et avoir peu d'enfants], {écrit un auteur anglais en 1798}.
{Quand les voisins sont nombreux, on bâtit des terrasses} ; [la famine finit par punir le surnombre].
T Pour agir sur le nombre des naissances, les États emploient des outils opposés. | Range chaque mesure selon son but.
Encourager les naissances :: une prime pour chaque nouveau-né ; un congé parental de deux ans ; des places de crèche presque gratuites ; un impôt allégé dès le troisième enfant
Limiter les naissances :: la règle chinoise de l'enfant unique ; des contraceptifs gratuits dans les dispensaires ; un âge légal du mariage plus élevé ; une affiche « Deux enfants, c'est mieux »
Améliorer la vie, sans viser un nombre :: une campagne contre le paludisme ; des cours du soir pour adultes ; une pension pour les plus âgés
F Les États ont souvent changé d'avis sur leur population. | Place chaque événement en face de sa date.
1798 @ Malthus publie son essai sur le principe de population
1952 @ L'Inde lance un programme national de planning familial
1965 @ Ester Boserup défend l'effet stimulant du nombre
1979 @ La Chine instaure la politique de l'enfant unique
1994 @ Conférence du Caire : priorité aux droits des femmes
2016 @ La Chine autorise deux enfants à tous les couples
2021 @ La Chine autorise trois enfants par couple
2023 @ L'Inde devient le pays le plus peuplé du monde
X D'après l'enquête de santé de 2018, une Camerounaise a en moyenne près de cinq enfants. Une moyenne cache toujours des écarts. | Complète le texte avec les étiquettes.
La fécondité est plus forte à la [campagne] qu'en ville. Elle est plus basse chez les femmes qui ont fait des [études] secondaires.
Aucun État ne peut [obliger] un couple à avoir deux enfants ou dix : il peut informer, soigner et scolariser.
Lorsque la fécondité baisse, la part des [adultes] en âge de travailler augmente. S'ils trouvent un [emploi], le pays s'enrichit : c'est le [dividende] démographique.
Sinon, cette jeunesse nombreuse et sans revenu devient une source de [tensions].
+ vieillards ~ Les vieillards ne sont plus en âge de travailler. ; loisirs ; capitale ~ La capitale est elle-même une ville. ; interdire
= g1-migrations Les migrations internationales
i En 2024, l'ONU comptait 304 millions de migrants internationaux, soit 3,7 % de l'humanité. On émigre de son pays, on immigre dans un autre.
i Des facteurs poussent au départ (guerre, pauvreté, climat), d'autres attirent (emploi, études, famille, sécurité).
i Un réfugié a franchi une frontière pour fuir une persécution ou une guerre ; un déplacé interne est resté dans son pays.
W Les grands flux relient des pays de départ à des pays d'accueil. Le Mexique est voisin des États-Unis ; l'Allemagne est au centre de l'Europe ; les pays du Golfe bordent la péninsule Arabique ; l'Inde et les Philippines envoient des travailleurs dans le monde entier. | Place chaque pays ou région.
États-Unis @ -98 40
Mexique @ -102 21
Philippines @ 122 13
Inde @ 78 20
Allemagne @ 10 51
Golfe @ 50 24
B Pays d'accueil en 2024 : nombre d'immigrés en millions, d'après l'ONU, arrondi à un nombre pair. États-Unis, 52 ; Allemagne, 16 ; Arabie saoudite, 2 de moins ; Royaume-Uni, 12 ; France, 10 ; Émirats arabes unis, la moitié de l'Allemagne. | Règle la barre de chaque pays.
États-Unis = 52
Allemagne = 16
Arabie = 14
Royaume-Uni = 12
France = 10
Émirats = 8
R Derrière le mot « migrant » se cachent des situations très différentes. | Relie chaque situation au terme exact.
Une famille traverse la frontière pour fuir la guerre. => des réfugiés
Des villageois fuient vers une autre région de leur pays. => des déplacés internes
Un chirurgien formé à Yaoundé est recruté à Toronto. => la fuite des cerveaux
Une bachelière de Buea s'inscrit à Berlin. => la migration pour études
Une épouse rejoint son mari installé à Montréal. => le regroupement familial
Un passeur entasse des jeunes dans un canot. => la migration irrégulière
Des cueilleurs viennent trois mois par an, pour la récolte. => la migration saisonnière
T Une migration a des effets aux deux bouts du voyage. | Range chaque effet.
Gain pour le pays de départ :: l'argent envoyé bâtit un dispensaire ; un émigré revenu ouvre un atelier ; une diaspora fait connaître la musique du pays
Perte pour le pays de départ :: un hôpital sans anesthésiste ; des champs laissés aux vieillards ; des études payées par l'État, utiles ailleurs
Gain pour le pays d'accueil :: des chantiers trouvent enfin des ouvriers ; une population vieillissante rajeunit ; de nouveaux contribuables paient des impôts
Difficulté dans le pays d'accueil :: des logements surpeuplés près des gares ; des travailleurs non déclarés et mal payés ; des discours de rejet
# La croissance urbaine
@ g03 Des villes toujours plus grandes
= g1-villes-monde La croissance des villes dans le monde
i Une ville grandit par l'accroissement naturel, par l'exode rural et en absorbant les villages voisins.
i L'urbanisation est ancienne et presque achevée dans les pays riches ; elle est rapide dans les pays en développement, souvent plus vite que l'emploi et les services.
i Mégapole : au moins 10 millions d'habitants. Mégalopole : chaîne de grandes villes. Métropole : ville qui commande une région.
B Agglomérations en 2025, en millions d'habitants, valeurs arrondies de l'ONU, qui compte désormais toute la zone bâtie sans tenir compte des limites des communes : Dacca, 37 ; Tokyo, 4 de moins ; Le Caire, 32 ; New Delhi et Shanghai, 30 chacune ; Canton, 28 ; Manille, 25. | Règle la population de chaque ville.
Dacca = 37
Tokyo = 33
Le Caire = 32
New Delhi = 30
Shanghai = 30
Canton = 28
Manille = 25
O À dix kilomètres de Douala, un village change de visage en vingt ans. | Range les étapes de cette urbanisation.
le village vit de ses champs, loin des bruits de la ville > une route goudronnée relie le village à Douala > des familles du village découpent leurs champs en lots à vendre > des citadins achètent les lots et bâtissent les premières maisons > les maisons se touchent, sans rues ni eau courante > les nouveaux habitants réclament une école et un forage > la commune urbaine absorbe l'ancien village > un plan de restructuration élargit enfin les voies
R Le vocabulaire urbain distingue la taille, la forme et la fonction. | Relie chaque terme à sa définition.
une mégapole => une agglomération d'au moins dix millions d'habitants
une mégalopole => une chaîne de grandes villes, comme de Boston à Washington
une métropole => une ville qui concentre des pouvoirs et commande une région
un centre d'affaires => un quartier de tours où siègent banques et sociétés
un bidonville => un habitat précaire, sans titre foncier ni services de base
une banlieue => un espace urbanisé autour de la commune centrale
une ville nouvelle => une ville bâtie d'un coup sur un site choisi par l'État
S Le départ vers la ville s'explique par ce que l'on fuit et par ce que l'on espère. | Dans chaque phrase, touche le facteur d'attraction de la ville.
{La terre manque à Bafang}, et [un cousin promet un emploi à Douala].
[L'université n'existe qu'en ville], {le village n'a qu'un collège}.
{La pluie a manqué deux ans de suite} ; [une usine de Bonabéri embauche].
{Les soirées sont sombres au hameau}, alors que [les rues de Yaoundé sont éclairées].
[Un hôpital opère jour et nuit à Garoua], {quand l'infirmier du village passe une fois par mois}.
{Des hommes armés ont pillé le marché} ; [la grande ville paraît plus sûre].
= g1-gerer-ville Gérer la croissance urbaine
i La crise urbaine mêle logement précaire, embouteillages, manque d'eau, déchets, chômage, insécurité et ségrégation entre quartiers.
i Causes : croissance plus rapide que les moyens des communes, terrains vendus sans plan, pauvreté.
i Remèdes : plan d'urbanisme respecté, transports de masse, logement social, restructuration des quartiers, villes moyennes et campagnes mieux équipées.
T Au probatoire, le sujet demande souvent des causes, des conséquences et des mesures. | Range chaque élément tiré d'un dossier sur Yaoundé.
Cause :: l'arrivée continue de ruraux ; un accroissement naturel élevé ; des lots vendus sans plan ni titre
Conséquence :: trois heures de bouchons par jour ; des maisons au milieu des marécages ; des jeunes réduits à la vente à la sauvette ; des puits souillés par les latrines
Mesure :: des voies réservées aux bus ; un plan d'urbanisme appliqué ; des usines attirées dans les villes moyennes ; des logements à loyer modéré
V Un maire doit connaître le vocabulaire de l'urbanisme. | Complète chaque phrase.
Le document qui prouve la propriété d'une parcelle est le titre [foncier].
Avant de bâtir, on demande à la commune un permis de [construire].
Un plan qui réserve des zones aux logements, aux usines et aux jardins est un plan d'[urbanisme].
Un métro ou un tramway est un transport de [masse].
Percer des rues et amener l'eau dans un quartier spontané, c'est le [restructurer].
Quand riches et pauvres vivent dans des quartiers séparés, on parle de [ségrégation].
L'activité non déclarée d'un vendeur ambulant relève du secteur [informel].
+ raser ~ Raser détruit les maisons, sans loger personne. ; conduire ; industriel ~ Un vendeur ambulant ne travaille pas en usine. ; mixité ~ La mixité est au contraire le mélange des habitants.
A Pour soulager une capitale saturée ou rééquilibrer le pays, des États ont bâti ou choisi de nouveaux centres. Abuja a remplacé Lagos, au Nigeria ; Dodoma est au centre de la Tanzanie ; Yamoussoukro, en Côte d'Ivoire ; Diamniadio, à l'est de Dakar ; la nouvelle capitale administrative de l'Égypte, à l'est du Caire. | Place chaque ville.
Abuja @ 7.5 9.1
Dodoma @ 35.7 -6.2
Yamoussoukro @ -5.3 6.8
Diamniadio @ -17.2 14.7
N. capitale @ 31.8 30
G Une commune de 200 000 habitants chiffre ses besoins avant de voter son budget. | Calcule et règle la valeur.
Croissance de 5 % par an : nouveaux habitants en un an => 10000 | 0 20000 500
Familles de 5 personnes : logements pour 10 000 nouveaux habitants => 2000 | 0 5000 100
50 L d'eau par jour et par habitant : besoin quotidien => 10000 m³ | 0 20000 500
Un bus porte 80 passagers, un taxi 4 : taxis remplacés => 20 | 0 50 1
200 000 habitants sur 25 km² : densité => 8000 hab./km² | 0 20000 100
Loyer de 45 000 F pour un revenu de 150 000 F : part du loyer => 30 % | 0 100 5
# Les activités de production
@ g04 Nourrir l'humanité
= g1-systemes-agricoles Les systèmes agricoles dans le monde
i Un système extensif utilise beaucoup d'espace et peu de moyens par hectare ; un système intensif obtient beaucoup d'un petit espace, grâce au travail ou aux capitaux.
i L'agriculture vivrière nourrit d'abord la famille ; l'agriculture commerciale produit pour vendre ; l'agriculture productiviste s'appuie sur machines, engrais, semences sélectionnées et crédit.
i Rendement = production ÷ surface. Productivité du travail = production ÷ nombre de travailleurs. Les deux ne vont pas toujours ensemble.
T Trois exploitations, trois manières de lier la terre, le travail et l'argent. | Range chaque description dans son système.
Culture itinérante sur brûlis :: la cendre sert d'engrais ; le champ est laissé à la forêt après deux ou trois ans ; la houe suffit, la terre semble sans limite ; ignames et maïs mêlés entre des souches
Riziculture intensive d'Asie :: des plants repiqués un par un, les pieds dans l'eau ; deux ou trois récoltes par an sur la même parcelle ; des digues entretenues par tout le village ; plus de mille habitants au km² dans un delta
Agriculture productiviste :: un seul homme cultive trois cents hectares ; des silos, un crédit et une bourse des grains ; un tracteur guidé par satellite ; une parcelle de maïs irriguée par un bras géant
B Production de céréales en 2023, en millions de tonnes arrondies à 20 : la Chine, 640 ; les États-Unis, 460 ; l'Inde, 80 de moins que les États-Unis ; le Brésil, 160 ; la Russie, 20 de moins que le Brésil ; la France, 60. | Règle la production de chaque pays.
Chine = 640
États-Unis = 460
Inde = 380
Brésil = 160
Russie = 140
France = 60
G Un agriculteur du Kansas et une agricultrice de Bafia n'ont ni la même terre ni les mêmes outils. | Calcule et règle la valeur.
Kansas : 900 t de blé sur 300 ha : rendement => 3 t/ha | 0 20 0.5
Kansas : 900 t récoltées par 2 travailleurs : productivité => 450 t par personne | 0 1000 10
Bafia : 3 t de maïs sur 2 ha : rendement => 1.5 t/ha | 0 20 0.5
Bafia : 3 t de maïs, 3 travailleurs : productivité => 1 t par personne | 0 20 0.5
Delta asiatique : 2 récoltes de 5 t/ha : production annuelle => 10 t/ha | 0 20 0.5
Rendement passé de 2 à 3 t/ha : hausse => 50 % | 0 100 5
X Dans les années 1960, l'Inde craignait la famine. La « révolution verte » a changé la donne, avec un revers. | Complète le texte avec les étiquettes.
Les chercheurs ont créé des [semences] de blé et de riz à tige courte et à haut rendement. Elles donnent beaucoup, à condition de recevoir de l'eau, par l'[irrigation], et des engrais.
En quelques années, l'Inde a cessé d'importer massivement des [céréales].
Mais il faut acheter chaque année des produits coûteux : les petits paysans se sont [endettés], tandis que les grands s'agrandissaient.
Au Pendjab, on pompe tant que le niveau de la [nappe] souterraine baisse. Quelques variétés ont remplacé des milliers d'autres : la [biodiversité] cultivée recule.
+ enrichis ~ La phrase oppose les petits paysans aux grands. ; savane ; jachère ~ La jachère consiste à laisser reposer la terre. ; pétrolière
= g1-securite-alimentaire La sécurité alimentaire
i La sécurité alimentaire repose sur quatre piliers : la disponibilité (produire ou importer), l'accès (pouvoir acheter), l'utilisation (eau propre, bonne préparation, équilibre) et la stabilité (toute l'année).
i En 2024, selon l'ONU, 673 millions de personnes souffraient de la faim, soit 8,2 % de l'humanité ; en Afrique, 307 millions, plus d'une personne sur cinq.
i Causes : conflits, climat, pauvreté, hausse des prix, pertes après récolte, terres cédées à de grands investisseurs.
T Des greniers pleins n'empêchent pas toujours la faim. | Range chaque problème selon le pilier qu'il touche.
Disponibilité :: les criquets ont mangé la récolte ; le port est bloqué, aucun riz ne débarque ; la moitié des champs est abandonnée
Accès :: le marché est plein, mais le sac de maïs a doublé de prix ; un ouvrier licencié ne peut plus acheter de viande ; une veuve n'a ni terre ni revenu
Utilisation :: la bouillie est préparée avec l'eau du marigot ; l'enfant mange à sa faim, mais toujours du manioc ; des parasites empêchent l'enfant de profiter du repas
Stabilité :: les réserves finissent chaque année deux mois avant la récolte ; les greniers, pleins en janvier, sont vides en juillet ; un pays dépend d'une seule récolte par an
O Une sécheresse au Canada peut faire bouger le prix d'une baguette à Bertoua. | Range les maillons de cette crise.
une sécheresse abîme le blé d'un grand pays exportateur > le pays exportateur limite ses ventes à l'étranger > le blé devient rare et son cours monte sur les marchés > la minoterie de Douala paie ses cargaisons plus cher > le sac de farine augmente chez les boulangers > la baguette rétrécit ou coûte plus cher > les familles protestent contre le prix du pain > l'État et les boulangers essaient des farines locales de manioc et de patate
S Une société étrangère veut louer vingt mille hectares pendant cinquante ans. Une réunion oppose les avis. | Dans chaque phrase, touche l'argument contre le projet.
{Une route sera ouverte}, mais [nos champs passeront derrière une clôture].
[L'eau du fleuve servira d'abord à la plantation], {même si un forage est promis}.
{Deux cents emplois sont annoncés} ; [deux mille cultivateurs perdront leur terre].
[Le contrat a été signé sans consulter les villages], {pourtant le loyer sera versé à la commune}.
{L'usine traitera la récolte ici}, alors que [toute l'huile partira à l'étranger].
{Une école est au programme}, mais [la forêt où l'on se soigne sera rasée].
G Les chiffres de la faim se lisent en nombre et en proportion. Données de l'ONU pour 2024. | Calcule et règle la valeur.
673 millions de sous-alimentés, dont 307 en Afrique : part, environ => 46 % | 0 100 1 | 1
673 millions, dont 323 en Asie : part, environ => 48 % | 0 100 1 | 1
De 688 millions en 2023 à 673 en 2024 : baisse, en millions => 15 | 0 100 1
1 000 kg de tomates, 300 kg perdus en route : part vendue => 70 % | 0 100 5
Besoin de 2 200 kcal, ration de 1 650 : besoin couvert => 75 % | 0 100 5
Sac à 20 000 F, revenu de 80 000 F : part du revenu => 25 % | 0 100 5
@ g05 L'élevage, la pêche et l'aquaculture
= g1-elevage L'élevage dans le monde
i Élevage pastoral : troupeaux mobiles, transhumance ou nomadisme. Ranching : grands enclos, peu d'hommes. Élevage hors-sol : beaucoup d'animaux dans des bâtiments, nourris d'aliments achetés.
i Pour des millions de familles pauvres, le bétail est une bouée de sauvetage : lait, fumier, traction, épargne que l'on vend en cas de coup dur.
i Problèmes : épidémies, surpâturage, pollution par le lisier, méthane, déforestation pour le soja et les pâturages, conflits d'usage.
B Bovins en 2024, en millions de têtes arrondies à la dizaine, d'après la FAO : le Brésil, 240 ; l'Inde, 50 de moins ; les États-Unis, 90 ; la Chine, 70 ; l'Argentine, 50 ; le Tchad, 10 de moins que l'Argentine. | Règle le troupeau de chaque pays.
Brésil = 240
Inde = 190
États-Unis = 90
Chine = 70
Argentine = 50
Tchad = 40
T Du Sahel au Danemark, le mot « éleveur » désigne des métiers très différents. | Range chaque description.
Élevage pastoral mobile :: les tentes suivent les puits ; le lait et le prestige comptent plus que la viande ; des couloirs de passage évitent les champs ; les bergers lisent les nuages pour choisir la route
Ranching :: mille hectares clôturés pour quelques employés ; des cavaliers rassemblent le troupeau pour le marquer ; des parcelles sont mises au repos à tour de rôle ; un taureau de race améliore le troupeau
Élevage hors-sol :: dix mille porcs dans des bâtiments chauffés ; le soja arrive par bateau ; un ordinateur dose chaque ration ; le lisier déborde des champs voisins
O Un bœuf vendu à Yaoundé a souvent parcouru plus de six cents kilomètres. | Range les étapes de la filière.
un veau naît dans un troupeau de l'Adamaoua > un vétérinaire vaccine le veau > le jeune bœuf grossit pendant plusieurs saisons de pâturage > l'éleveur conduit son bœuf adulte au marché à bétail > un grossiste achète le bœuf et le charge dans un wagon > le bœuf descend du train près de Yaoundé > un inspecteur contrôle la viande à l'abattoir > le boucher découpe la viande sur son étal
G Un ingénieur zootechnicien vérifie si un élevage est durable et rentable. | Calcule et règle la valeur.
100 ha de pâturage, 3 ha nécessaires par bœuf en saison sèche : bœufs au plus => 33 | 0 100 1
120 bœufs sur un autre pâturage, qui en supporte 40 : surcharge => 80 bœufs | 0 200 5
8 kg d'aliments pour 1 kg de bœuf : aliments pour 200 kg => 1600 kg | 0 3000 50
2 kg d'aliments pour 1 kg de poulet : aliments pour 200 kg => 400 kg | 0 3000 50
Vache locale 2 L par jour, vache croisée 8 L : lait gagné en 100 jours => 600 L | 0 1000 10
500 poussins, 25 morts : mortalité => 5 % | 0 50 1
= g1-peche La pêche et l'aquaculture dans le monde
i En 2022, le monde a produit 223 millions de tonnes de produits aquatiques. L'aquaculture a fourni 51 % des animaux aquatiques et dépassé la pêche pour la première fois (FAO).
i Les eaux les plus poissonneuses sont froides et riches en sels minéraux : remontées d'eau profonde (upwelling), rencontre de courants, plateaux continentaux.
i Environ 38 % des stocks de poissons marins étaient surexploités en 2021. Remèdes : quotas, repos biologique, surveillance, élevage bien conduit.
W Les grands lieux de pêche ne sont pas les mers les plus chaudes. Le courant de Humboldt longe le Pérou ; celui de Benguela, la Namibie ; celui des Canaries, la Mauritanie ; la mer du Nord sépare la Grande-Bretagne du Danemark ; au large du Japon, un courant chaud rencontre un courant froid. | Place chaque zone.
Humboldt @ -79 -13
Benguela @ 11.5 -23
Canaries @ -18 21
Mer du Nord @ 3 56
Japon @ 146 40
X Au large du Pérou, la mer est froide sous un soleil tropical, et elle grouille d'anchois. | Complète le texte avec les étiquettes.
Le long de la côte, les alizés poussent l'eau de surface vers le [large]. Pour la remplacer, de l'eau [froide] monte des profondeurs : c'est l'upwelling.
Cette eau est riche en [sels] minéraux, qui nourrissent des algues microscopiques, le [plancton] végétal. Les anchois s'en nourrissent, puis les oiseaux et les gros poissons mangent les anchois.
Certaines années, les alizés faiblissent et une eau [chaude] recouvre la zone : c'est El Niño. La pêche s'effondre et des pluies violentes frappent la [côte].
Les bateaux doivent alors rester au port, car pêcher les derniers [reproducteurs] viderait la mer pour longtemps.
+ sable ; douce ~ L'eau d'un océan est salée. ; continent ~ Les alizés soufflent ici de la terre vers la mer. ; chasseurs
R Entre pêcheurs, industriels et États, la mer est un espace disputé. | Relie chaque règle ou technique à son but.
le repos biologique => laisser les poissons se reproduire pendant quelques semaines
le quota => limiter le tonnage que chaque pays peut capturer
la maille minimale du filet => laisser passer les jeunes poissons
la zone économique exclusive => réserver à l'État côtier les ressources jusqu'à 370 km
la zone réservée aux pirogues => tenir les chalutiers loin de la petite pêche
la balise par satellite sur les navires => repérer ceux qui pêchent sans autorisation
la cage flottante sur un lac => élever des poissons au lieu de les capturer
S Un rapport compare les promesses et les limites de l'aquaculture. | Dans chaque phrase, touche la limite.
{Le saumon d'élevage coûte moins cher}, mais [on le nourrit avec des poissons pêchés ailleurs].
[On rase des mangroves pour creuser des bassins], {où grandiront des crevettes à exporter}.
{Une ferme emploie trente jeunes}, alors que [les alevins sains restent difficiles à trouver].
{Les tilapias grossissent en six mois} ; [une maladie peut vider tout un étang en trois jours].
[Les antibiotiques versés dans l'eau se répandent en aval], {même si le contrôle progresse}.
{La demande augmente chaque année}, or [l'aliment importé absorbe la moitié des recettes].
@ g06 L'énergie, les mines et l'industrie
= g1-energie-mines Énergie et mines, des richesses disputées
i Les gisements sont très inégalement répartis : le lieu de production est rarement le lieu de consommation. D'où des routes, des tensions et des alliances.
i L'OPEP, créée à Bagdad en 1960, réunit des pays exportateurs de pétrole qui cherchent à peser sur les prix.
i La rente minière peut financer le développement ou l'étouffer : corruption, conflits, oubli de l'agriculture, budget qui suit les cours mondiaux.
W Six grands gisements font tourner l'industrie mondiale : le cuivre du nord du Chili, le fer du nord-ouest de l'Australie, le cobalt du sud de la RD Congo, le pétrole du golfe Persique, le gaz du nord de la Sibérie, les terres rares du nord de la Chine. | Place chaque ressource.
Cuivre @ -69 -23
Fer @ 119 -22
Cobalt @ 26 -10.5
Gaz @ 75 66
Terres rares @ 110 41.5
Pétrole @ 49 27.5
B Production de pétrole en 2024, en millions de barils par jour, valeurs arrondies d'après l'Energy Institute : les États-Unis, 20 ; l'Arabie saoudite et la Russie, 11 chacune ; le Canada, 6 ; l'Iran, 1 de moins que le Canada ; l'Irak et la Chine, 4 chacun. | Règle la production de chaque pays.
États-Unis = 20
Arabie = 11
Russie = 11
Canada = 6
Iran = 5
Irak = 4
Chine = 4
X Pourquoi des pays au sous-sol riche comptent-ils parfois une population pauvre ? Des économistes parlent de « malédiction des ressources ». | Complète le texte avec les étiquettes.
L'argent du pétrole entre vite et sans effort : c'est la [rente]. L'État compte dessus et oublie de lever l'[impôt] et de soutenir les autres secteurs.
La monnaie devient forte : les produits importés coûtent moins cher et l'[agriculture] locale recule.
Quand le cours mondial [chute], le budget se vide, les chantiers s'arrêtent et la [dette] augmente.
La malédiction n'est pas une fatalité. La Norvège place ses recettes dans un [fonds] pour les générations futures. Le Botswana a investi celles de ses [diamants] dans les écoles et les routes.
+ grimpe ~ Si le cours montait, le budget se remplirait. ; neige ; pluie ; colline
G Le ministre d'un pays pétrolier prépare son budget avec un baril à 80 dollars. | Calcule et règle la valeur.
100 000 barils par jour à 80 dollars : recette du jour, en millions de dollars => 8 | 0 20 0.5
Le baril tombe à 60 dollars : baisse => 25 % | 0 100 5
Le baril remonte de 60 à 90 dollars : hausse => 50 % | 0 100 5
Réserves de 730 millions de barils, 100 000 par jour : durée => 20 ans | 0 50 1
Exportations : pétrole 60 %, agriculture 25 %, le reste en industrie : part => 15 % | 0 100 5
Bauxite 150 F le kilo, aluminium 1 500 F : valeur multipliée par => 10 | 0 50 1
= g1-industrie L'industrie : types et localisation
i Industrie de base (acier, ciment, raffinage), de biens d'équipement (machines, avions), de biens de consommation (vêtements, aliments), de pointe (électronique, médicaments).
i Facteurs de localisation : matières premières, énergie, main-d'œuvre, marché, transports, capitaux, politique de l'État. Leur poids change avec le temps et le produit.
i Délocaliser, c'est transférer une usine vers un pays aux coûts plus bas. La désindustrialisation touche les vieux pays industriels ; l'Asie est devenue l'atelier du monde.
F En deux siècles et demi, l'industrie a changé de machines, d'énergie et de continent. | Place chaque étape en face de sa date.
1769 @ James Watt fait breveter sa machine à vapeur
1856 @ Bessemer invente un procédé pour fabriquer l'acier en masse
1879 @ Edison présente une lampe électrique durable
1913 @ Ford installe une chaîne de montage mobile
1947 @ Des chercheurs américains inventent le transistor
1971 @ Le premier microprocesseur est mis en vente
1980 @ La Chine ouvre la zone économique spéciale de Shenzhen
2010 @ La Chine devient la première puissance manufacturière
R Pourquoi ici et pas ailleurs ? Une usine ne s'installe jamais au hasard. | Relie chaque usine au facteur qui a compté le plus.
la cimenterie à côté de la carrière de calcaire => la matière première, trop lourde pour voyager
l'usine d'aluminium au pied d'un barrage => l'énergie, abondante et bon marché
l'atelier de chemises dans une banlieue populaire => la main-d'œuvre nombreuse et peu payée
la boulangerie industrielle au cœur de la ville => la proximité des clients
la raffinerie sur le port => le transport maritime du produit importé
le laboratoire près d'une grande université => les chercheurs et les ingénieurs
l'usine étrangère dans une zone franche => l'exemption d'impôts offerte par l'État
T Un pays qui s'industrialise commence rarement par les fusées. | Range chaque production.
Industrie de base :: des barres d'acier ; du ciment en sacs ; de l'essence raffinée ; des lingots d'aluminium
Biens d'équipement :: un moteur de navire ; une machine à tisser ; une grue de chantier
Biens de consommation courante :: des savons ; des pagnes imprimés ; des biscuits
Industrie de pointe :: un satellite de communication ; un vaccin de nouvelle génération ; une puce électronique
O L'histoire d'une usine de chaussures résume quarante ans d'économie mondiale. | Range les étapes de cette délocalisation.
une usine française de chaussures emploie quatre cents ouvriers > des chaussures importées, moins chères, prennent ses clients > la direction compare les salaires de plusieurs pays > la direction ouvre un atelier au Viêt Nam > l'usine française réduit son personnel, puis ferme > l'atelier vietnamien forme des techniciens et des cadres > des entrepreneurs vietnamiens créent leur propre marque > la marque vietnamienne ouvre des magasins en Europe
# Un monde inégal
@ g07 Mesurer et vaincre les inégalités
= g1-mesurer-dev Mesurer le développement
i La croissance est l'augmentation des richesses produites (PIB) ; le développement est l'amélioration durable des conditions de vie. L'une peut exister sans l'autre.
i L'IDH réunit la santé (espérance de vie), l'instruction et le revenu. Seuils : faible sous 0,550, moyen jusqu'à 0,699, élevé jusqu'à 0,799, très élevé à partir de 0,800.
i L'indice de Gini mesure l'inégalité des revenus : 0, tout le monde gagne autant ; 1, une seule personne gagne tout.
T Le rapport 2026 du PNUD donne l'IDH de chaque pays pour 2025. | Range chaque pays dans sa catégorie, à l'aide des seuils.
Faible (moins de 0,550) :: le Tchad, 0,435 ; le Niger, 0,466 ; la Centrafrique, 0,432
Moyen (de 0,550 à 0,699) :: le Cameroun, 0,595 ; le Nigeria, 0,568 ; le Congo, 0,655 ; la Guinée équatoriale, 0,668
Élevé (de 0,700 à 0,799) :: le Gabon, 0,746 ; l'Afrique du Sud, 0,727 ; le Brésil, 0,798
Très élevé (0,800 et plus) :: Maurice, 0,822 ; la Chine, 0,813 ; l'Islande, 0,975
B Durée moyenne de scolarité des adultes, en années arrondies, d'après le PNUD (données 2025) : l'Islande, 14 ; le Japon, 13 ; la moyenne mondiale et le Brésil, 9 chacun ; le Nigeria, 1 de moins ; le Cameroun, la moitié de l'Islande ; la Centrafrique, 4 ; le Tchad, la moitié de la Centrafrique. | Règle la barre de chaque pays.
Islande = 14
Japon = 13
Monde = 9
Brésil = 9
Nigeria = 8
Cameroun = 7
Centrafrique = 4
Tchad = 2
G Deux pays imaginaires, l'Alba et le Boro, ont chacun 10 millions d'habitants. | Calcule et règle la valeur.
PIB de l'Alba : 30 milliards de dollars. PIB par habitant => 3000 dollars | 0 10000 100
Alba : le dixième le plus riche gagne 15 milliards sur 30 : sa part => 50 % | 0 100 5
Boro : même PIB, le dixième le plus riche en gagne 6 : sa part => 20 % | 0 100 5
Boro : 9 enfants sur 10 vont au collège : taux de scolarisation => 90 % | 0 100 5
PIB en hausse de 2 %, population en hausse de 3 % : effet par habitant => -1 % | -10 10 0.5
Gini si une seule personne gagnait tout => 1 | 0 1 0.1
X Un PIB élevé ne dit pas tout. Voici l'enquête d'un étudiant dans une petite ville pétrolière. | Complète le texte avec les étiquettes.
Sur le papier, chaque habitant gagne douze mille dollars par an. Mais c'est une [moyenne] : elle additionne le revenu d'un directeur et celui d'un pêcheur, puis partage en parts [égales] qui n'existent pas.
Le PIB oublie aussi le travail [domestique] des femmes et la plupart des échanges sur les petits marchés, qui relèvent du secteur [informel].
Pire, une marée noire le fait [augmenter], car il faut payer le nettoyage.
Pour juger de la vie des gens, l'étudiant ajoute donc l'[espérance] de vie, la scolarité, l'accès à l'eau et l'écart entre riches et pauvres, mesuré par l'indice de [Gini].
+ diminuer ~ Le nettoyage est une dépense, donc une activité comptée dans le PIB. ; Richter ~ L'échelle de Richter mesure les séismes. ; bancaire ; triples
= g1-strategies-dev Les stratégies de développement
i Causes externes du sous-développement : traite, colonisation, termes de l'échange, dette. Causes internes : mauvaise gestion, conflits, école insuffisante, inégalités. Les auteurs débattent de leur poids.
i Stratégies : remplacer les importations par une production locale, produire pour exporter, valoriser les ressources, miser sur l'éducation, s'unir entre voisins.
i Depuis 2015, les 17 Objectifs de développement durable (ODD) de l'ONU fixent un cap commun pour 2030.
R Il n'existe pas de recette unique : chaque pays a joué ses atouts. | Relie chaque pays au choix qui l'a fait connaître.
la Corée du Sud => de grands groupes soutenus par l'État et tournés vers l'exportation
le Botswana => des diamants dont les recettes ont payé écoles et routes
le Bangladesh => des ateliers de vêtements et le microcrédit
Maurice => le passage du sucre au textile, au tourisme et à la finance
le Costa Rica => la suppression de l'armée et l'écotourisme
la Norvège => un fonds qui place l'argent du pétrole pour les générations futures
l'Éthiopie => un immense barrage sur le Nil bleu pour s'électrifier
F L'idée d'aider les pays pauvres a sa propre histoire. | Place chaque étape en face de sa date.
1949 @ Le président Truman parle des régions « sous-développées »
1952 @ Alfred Sauvy invente l'expression « tiers-monde »
1955 @ À Bandung, des pays d'Asie et d'Afrique veulent leur voie
1970 @ L'ONU fixe l'aide des pays riches à 0,7 % de leur revenu
1990 @ Le PNUD publie le premier indice de développement humain
1996 @ Un programme allège la dette des pays pauvres très endettés
2000 @ L'ONU adopte les Objectifs du millénaire
2015 @ L'ONU adopte les 17 Objectifs de développement durable
S Un pays est-il pauvre à cause des autres ou à cause de lui-même ? Souvent, les deux. | Dans chaque phrase, touche la cause externe.
[Le cours mondial du coton s'est effondré], {et les réserves de l'État étaient déjà vides}.
{L'argent des routes a été détourné}, alors que [les banques étrangères exigeaient des taux élevés].
[Le colonisateur n'avait bâti que des routes vers le port], {et personne n'en a tracé d'autres}.
{Une guerre civile a détruit les écoles}, tandis que [des pays riches fermaient leur marché au sucre].
{Peu de filles étudient} ; [les médecins formés sont recrutés à l'étranger].
[Des pays lointains ont réchauffé le climat], {mais les digues prévues n'ont jamais été construites}.
V Les mots du développement servent dans presque toutes les copies du probatoire. | Complète chaque phrase.
Fabriquer sur place ce que l'on achetait à l'étranger est une politique d'import-[substitution].
Un petit prêt sans grosse garantie, accordé à une vendeuse, est un [microcrédit].
Gérer l'argent public avec transparence et rendre des comptes, c'est la bonne [gouvernance].
Un développement qui préserve les chances des générations futures est dit [durable].
Un pont et un barrage construits avec un pays voisin relèvent de la [coopération].
Une ONG qui apporte des tentes après un séisme fait de l'aide [humanitaire].
Quand le prix du cacao baisse et celui des machines monte, les [termes] de l'échange se dégradent.
+ exportation ; sismique ; concurrence ~ La concurrence oppose les pays au lieu de les associer. ; banquier
@ g08 Puissances et ensembles régionaux
= g1-puissance Les attributs de la puissance
i La puissance est la capacité d'un État à agir, à influencer les autres et à refuser qu'on lui impose sa conduite.
i Puissance de contrainte : armée, sanctions, argent. Puissance d'influence (soft power) : langue, cinéma, universités, sport, modèle de vie.
i Une puissance peut être mondiale (États-Unis, Chine), régionale (Nigeria, Turquie) ou émergente. Toutes ont des fragilités.
B PIB en 2024, en milliers de milliards de dollars, valeurs arrondies d'après le FMI : les États-Unis, 29 ; la Chine, 10 de moins ; l'Allemagne, 5 ; le Japon, l'Inde et le Royaume-Uni, 4 chacun ; la France, 3 ; le Brésil, 2. | Règle la barre de chaque pays.
États-Unis = 29
Chine = 19
Allemagne = 5
Japon = 4
Inde = 4
Royaume-Uni = 4
France = 3
Brésil = 2
T Une base militaire et une chanson n'agissent pas de la même façon, mais toutes deux comptent. | Range chaque atout.
Puissance économique :: une monnaie acceptée partout ; des entreprises présentes dans cent pays ; le premier excédent commercial du monde ; des banques qui financent des ports étrangers
Puissance politique et militaire :: un siège permanent au Conseil de sécurité ; des porte-avions sur trois océans ; l'arme nucléaire ; des bases dans des dizaines de pays
Influence culturelle :: des films vus sur toute la planète ; des étudiants étrangers qui rêvent d'y étudier ; une langue apprise dans toutes les écoles ; des plats servis dans toutes les capitales
R Chaque puissance se résume en quelques traits, atouts et fragilités compris. | Relie chaque pays à son portrait.
les États-Unis => le dollar, la première armée, de grandes universités et une forte dette
la Chine => l'atelier du monde, ses routes de la soie et sa population qui recule
la Russie => un territoire immense, du gaz, l'arme nucléaire et une économie peu variée
l'Inde => le pays le plus peuplé, fort en informatique, encore pauvre dans ses campagnes
le Japon => un archipel riche en technologies, vieillissant et sans pétrole
l'Allemagne => l'industrie la plus puissante de l'Union européenne, machines et automobiles
le Nigeria => le géant démographique de l'Afrique, son pétrole et son cinéma
S Une note de synthèse évalue la solidité de plusieurs puissances. | Dans chaque phrase, touche la fragilité.
{La Chine exporte partout}, mais [sa population active diminue].
[Les écarts de richesse divisent les Américains], {dont les entreprises dominent le numérique}.
{Le Japon invente des robots} ; [il importe presque toute son énergie].
{L'Europe est un marché immense}, or [ses États ne parlent pas toujours d'une seule voix].
[Les coupures de courant freinent le Nigeria], {pourtant riche en gaz}.
{La Russie possède d'énormes réserves}, alors que [son budget dépend du prix des hydrocarbures].
{L'Inde forme des milliers d'ingénieurs}, mais [des millions de jeunes restent sans emploi].
= g1-ensembles Les ensembles économiques régionaux
i Degrés d'intégration : zone de libre-échange (pas de douane entre membres), union douanière (même tarif vers l'extérieur), marché commun (hommes et capitaux circulent), union économique et monétaire.
i Principaux ensembles : Union européenne (27 États), ACEUM (États-Unis, Mexique, Canada), ASEAN (Asie du Sud-Est), Mercosur (Amérique du Sud), ZLECAf (Afrique).
i Atouts : marché élargi, poids dans les négociations, paix entre voisins. Limites : inégalités entre membres, rivalités, règles mal appliquées.
O L'intégration se construit comme un escalier : chaque marche garde les acquis de la précédente. | Range les degrés, du plus simple au plus poussé.
des ministres se promettent de coopérer > les pays baissent quelques droits de douane entre eux > zone de libre-échange : plus aucun droit de douane entre membres > union douanière : un même tarif s'applique aux produits du dehors > marché commun : travailleurs et capitaux circulent aussi > union économique et monétaire : une seule monnaie et des budgets surveillés > union politique : un gouvernement commun décide
F Depuis 1950, la carte du monde se couvre d'alliances économiques. | Place chaque événement en face de sa date.
1951 @ Six pays d'Europe unissent leur charbon et leur acier
1957 @ Le traité de Rome crée la Communauté économique
1967 @ Cinq pays fondent l'ASEAN à Bangkok
1991 @ Le traité d'Asunción donne naissance au Mercosur
1992 @ Le traité de Maastricht crée l'Union européenne
2002 @ Les pièces et les billets en euros entrent en circulation
2020 @ Le Royaume-Uni quitte l'Union européenne
2021 @ Les échanges commencent dans le cadre de la ZLECAf
W Chaque organisation a son siège : l'Union européenne à Bruxelles, l'ASEAN à Jakarta, le Mercosur à Montevideo, au sud du Brésil, la ZLECAf à Accra, au Ghana, l'Union africaine à Addis-Abeba. L'ACEUM n'a pas de siège : situe Mexico, capitale de l'un de ses trois membres. | Place chaque ville.
Bruxelles @ 4.4 50.8
Jakarta @ 106.8 -6.2
Montevideo @ -56.2 -34.9
Mexico @ -99.1 19.4
Accra @ -0.2 5.6
Addis-Abeba @ 38.7 9
X Au nord du Mexique, le long de la frontière des États-Unis, s'alignent des milliers d'usines appelées maquiladoras. | Complète le texte avec les étiquettes.
Les moteurs, les écrans et les tissus arrivent des États-Unis ou d'Asie. Des ouvrières les [assemblent], puis le produit fini repart vers le [nord].
L'accord entre les trois pays d'Amérique du Nord permet de passer la frontière sans payer de [droits] de douane, si une part suffisante vient de la région.
Les entreprises y gagnent des [salaires] plus bas et des clients tout proches. Le Mexique y gagne des emplois.
Mais il dépend d'un seul grand [client] : quand l'économie américaine ralentit, les usines [licencient].
Voilà l'intégration : une chance, et aussi une [dépendance].
+ sud ~ Le marché visé est celui des États-Unis. ; récoltent ~ On récolte des plantes, pas des moteurs. ; embauchent ~ Quand les commandes baissent, on n'embauche pas. ; volcans
`, { classe: { curriculum: "CM-FR", level: "PREMIERE" } });
