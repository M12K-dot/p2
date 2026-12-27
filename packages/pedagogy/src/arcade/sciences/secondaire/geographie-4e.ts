import { fiches } from "../cep/fiches";

export const GEOGRAPHIE_4E = fiches("GEOGRAPHY", String.raw`
# La diversité physique et humaine de l'Afrique
@ g01 L'Afrique et son relief
= g4-afrique L'Afrique : situation et originalité
i L'Afrique couvre environ 30 millions de km² et compte 54 États reconnus par l'ONU. Elle avait près de 1,5 milliard d'habitants en 2024.
i Elle s'étend sur 8 000 km du nord au sud et 7 500 km d'ouest en est. Elle va de 37° de latitude nord à 35° de latitude sud, et l'équateur la traverse.
i Elle est bordée par la Méditerranée, la mer Rouge, l'océan Indien et l'Atlantique. L'isthme de Suez la rattache à l'Asie.
A Quatre caps marquent les bouts du continent. Le cap Blanc est en Tunisie, tout au nord ; le cap des Aiguilles en Afrique du Sud ; le cap Vert près de Dakar ; le cap Hafun en Somalie, tout à l'est. Suez est le passage vers l'Asie. | Place chaque lieu.
cap Blanc @ 9.8 37.2
cap Aiguilles @ 20 -34.7
cap Vert @ -17.4 14.7
cap Hafun @ 51.2 10.4
Suez @ 32.5 30
T L'Union africaine partage le continent en grandes régions. Deux d'entre elles sont réunies ici. | Range chaque État dans sa région.
Afrique du Nord :: l'Algérie ; la Tunisie ; l'Égypte
Afrique de l'Ouest :: le Mali ; le Sénégal ; le Ghana ; la Côte d'Ivoire
Afrique centrale :: le Cameroun ; le Tchad ; le Gabon
Afrique orientale et australe :: le Kenya ; la Namibie ; le Mozambique ; l'Éthiopie
G Un continent se présente avec quelques ordres de grandeur, comme une carte d'identité. | Règle la bonne valeur.
Superficie de l'Afrique, en millions de km² => 30 | 0 100 1 | 1
Nombre d'États africains membres de l'ONU => 54 | 0 100 1
Distance du nord au sud du continent => 8000 km | 0 20000 500
Distance d'ouest en est => 7500 km | 0 20000 500
Population en 2024, en centaines de millions => 15 | 0 50 1
Latitude nord du cap Blanc, pointe nord du continent => 37 ° | 0 90 1 | 3
S Un site de voyage présente l'Afrique avec des clichés et des erreurs. | Dans chaque phrase, touche l'affirmation fausse.
L'Afrique {est traversée par l'équateur} ; c'est [un seul grand pays].
{Elle touche l'Asie à Suez} et [l'Europe à Dakar].
{Le Sahara occupe le nord} et recouvre [tout le continent].
Les plus anciens ancêtres de l'homme {ont été trouvés en Afrique} ; ils ont [deux mille ans].
{L'Afrique est le deuxième continent par la population}, juste après [l'Océanie].
{Madagascar est une grande île} de [l'océan Atlantique].
{Sa population est jeune} et elle [diminue chaque année].
= g4-relief Le relief et les sols de l'Afrique
i L'Afrique est un continent de plateaux et de cuvettes (Tchad, Congo, Haut-Nil, Kalahari). Les plaines côtières sont étroites.
i À l'est, la croûte se déchire : c'est le Rift, bordé de volcans (Kilimandjaro, mont Kenya) et de grands lacs.
i Le sol latéritique, rouge, est riche en fer mais pauvre en éléments nutritifs. Les sols volcaniques et les alluvions sont fertiles.
L Avant de décrire le relief d'un continent, il faut nommer ses formes. | Pose chaque forme de relief à sa place.
relief
+ dorsale ; récif ; oasis
A Les montagnes se dressent surtout sur les bords du continent. L'Atlas est au Maroc, le Hoggar en Algérie, le Fouta-Djalon en Guinée, le Kilimandjaro en Tanzanie, le Drakensberg en Afrique du Sud ; l'Adamaoua traverse le Cameroun. | Place chaque ensemble montagneux.
Atlas @ -6 32
Hoggar @ 6 23
Fouta-Djalon @ -12 11
Adamaoua @ 13.5 7
Kilimandjaro @ 37.4 -3.1
Drakensberg @ 29 -29.5
X De la mer Rouge au Mozambique, un géant se déchire très lentement. | Complète le texte avec les étiquettes.
Le [Rift] est un long fossé d'effondrement, large de dizaines de kilomètres. Il est né parce que la plaque africaine se sépare de la plaque [somalienne].
Au fond de ce fossé, l'eau a rempli de grands lacs allongés, comme le [Tanganyika], profond de plus de 1 400 mètres.
Le magma est monté par les [fractures] : ainsi sont nés le Kilimandjaro et le mont [Kenya].
Dans des millions d'années, la mer pourrait entrer dans le fossé et former un nouvel [océan].
+ cap ; Tchad ~ Le lac Tchad est peu profond et se trouve loin du Rift. ; Toubkal ~ Le Toubkal est dans l'Atlas marocain. ; glaciers
R Un agronome prend une poignée de terre et sait déjà ce qui y poussera. | Relie chaque sol à sa description.
le sol volcanique => une terre sombre et fertile au pied des anciens volcans
le sol latéritique => une terre rouge de fer, qui durcit quand on la déboise
les alluvions => des dépôts fins laissés par les crues dans les vallées
le sol sableux => des grains clairs qui laissent filer l'eau
le hardé => une croûte dure et presque stérile des plaines du nord du Cameroun
le sol de mangrove => une vase salée, gorgée d'eau et sans air
@ g02 Les climats, la végétation et la faune
= g4-climats L'Afrique, un continent chaud
i Du centre vers le nord ou vers le sud, on passe de l'équatorial au tropical humide, au tropical sec, au désertique, puis au méditerranéen.
i Plus on s'éloigne de l'équateur vers le désert, plus il pleut peu et plus la saison sèche s'allonge.
i Le climat méditerranéen se reconnaît à ses étés secs et à ses pluies d'hiver. Dans l'hémisphère Sud, l'hiver est en juin, juillet et août.
B Au Cap, les pluies tombent quand il fait frais, au contraire de presque toute l'Afrique. En mm, valeurs arrondies : 10 en janvier ; 45 en avril ; 85 en mai et autant en juillet, les deux maximums ; 5 de moins en juin ; 70 en août ; en septembre, autant qu'en avril ; en novembre, 5 de plus qu'en janvier. | Règle la barre de chaque mois.
janvier = 10
avril = 45
mai = 85
juin = 80
juillet = 85
août = 70
septembre = 45
novembre = 15
T Un météorologue reçoit les relevés de plusieurs stations sans le nom de la ville. | Range chaque observation dans le bon climat.
Équatorial :: 1 800 mm de pluie, presque sans mois sec ; 25 °C toute l'année ; deux maximums de pluie par an
Tropical :: six mois sans pluie, puis des orages ; 1 000 mm de pluie de mai à octobre ; l'harmattan en janvier
Désertique :: 20 mm de pluie en un an ; 45 °C à midi et 15 °C la nuit ; deux années sans une averse
Méditerranéen :: un été sec et un hiver pluvieux ; des gelées en janvier sur les collines d'Alger ; des pluies en décembre et rien en juillet
A Chaque ville représente un climat. Kisangani, au milieu du bassin du Congo, est équatoriale ; Bamako est tropicale ; Assouan, en Égypte, est désertique ; Tunis et Le Cap sont méditerranéennes. | Place chaque station météo.
Kisangani @ 25.2 0.5
Bamako @ -8 12.6
Assouan @ 32.9 24.1
Tunis @ 10.2 36.8
Le Cap @ 18.4 -33.9
X Pourquoi pleut-il à Douala en juillet et pas en janvier ? La réponse vient de deux masses d'air. | Complète le texte avec les étiquettes.
En janvier, l'air sec du [Sahara] descend vers le golfe de Guinée : c'est l'harmattan. Il apporte de la [poussière], mais pas de pluie.
En juillet, l'air humide de l'[Atlantique] remonte vers le nord : c'est la [mousson].
La ligne où les deux airs se rencontrent s'appelle le front [intertropical]. Il monte et descend dans l'année, et la saison des [pluies] le suit.
Sur les montagnes, l'air est plus frais : la température perd environ [6] °C tous les 1 000 mètres.
+ Himalaya ; Pacifique ~ Le Pacifique est de l'autre côté de l'Amérique et de l'Asie. ; neige ; 50 ~ À ce rythme, l'eau gèlerait en haut de toutes les collines.
= g4-vegetation Végétation et faune menacées
i La végétation suit le climat : forêt dense, savane, steppe, désert, puis forêt et maquis méditerranéens. La mangrove borde les côtes chaudes et vaseuses.
i Le braconnage est la chasse interdite. Il vise l'ivoire, les cornes, les écailles, la viande et les animaux vivants.
i Parcs nationaux, écogardes, contrôle du commerce et revenus pour les riverains sont les principales réponses.
O Un botaniste traverse l'Afrique en ligne droite, du golfe de Guinée à la Méditerranée. | Range les paysages dans l'ordre du voyage.
la mangrove de l'estuaire > la forêt dense > la savane arborée > la savane herbeuse > la steppe à épineux du Sahel > le désert du Sahara > la steppe des hautes plaines d'Algérie > la forêt de chênes-lièges près de la mer
R Chaque espèce menacée l'est pour une raison précise. | Relie chaque animal à la menace qui le vise surtout.
l'éléphant => on le tue pour l'ivoire de ses défenses
le rhinocéros => on vend sa corne comme faux médicament
le pangolin => on recherche ses écailles et sa chair
le perroquet gris du Gabon => on le capture vivant pour le mettre en cage
le lycaon => les élevages prennent ses terres et les chiens lui transmettent la rage
la tortue marine => ses œufs sont ramassés sur la plage
S Au tribunal, un juge écoute les témoins d'une affaire de braconnage. | Dans chaque phrase, touche la preuve du délit.
{L'homme rentrait à moto} avec [deux défenses dans un sac de mil].
{Près du parc}, les agents ont trouvé [des pièges en câble d'acier].
{Le restaurant paraissait vide} ; la marmite contenait [de la viande de chimpanzé].
[Des écailles de pangolin étaient cachées sous le siège], {dit le gendarme}.
{Le voyageur avait un billet en règle}, mais [un perroquet gris dormait dans sa valise].
[Son fusil n'était pas déclaré], {et il chassait la nuit}.
X À Waza, un ancien pisteur est devenu guide. | Complète le texte avec les étiquettes.
Autrefois, il suivait les traces des animaux pour les [braconniers]. Aujourd'hui, il les suit pour les [visiteurs].
« Un éléphant mort, dit-il, on ne le vend qu'une [fois]. Vivant, il fait venir des voyageurs pendant [cinquante] ans. »
Les droits d'entrée du [parc] paient les gardes et une école. Mais quand la région devient [dangereuse], les touristes ne viennent plus.
Et si les éléphants disparaissent, les graines qu'ils transportent ne sont plus [semées].
+ pêcheurs ; tranquille ~ Le mot « mais » annonce une raison de ne plus venir. ; usine ; brûlées
@ g03 Une hydrographie contrastée
= g4-fleuves Fleuves et lacs d'Afrique
i Les grands fleuves sont le Nil, le Congo, le Niger, le Zambèze et l'Orange.
i Exoréisme : l'eau rejoint la mer. Endoréisme : elle finit dans un lac ou un marais fermé. Aréisme : aucun cours d'eau permanent.
i Le Congo est, par son débit, le deuxième fleuve du monde après l'Amazone.
A Suis chaque fleuve sur la carte : le Nil traverse l'Égypte vers le nord ; le Niger fait une grande boucle au Mali ; le Congo passe deux fois l'équateur ; le Zambèze coule vers l'océan Indien ; l'Orange, au sud, file vers l'Atlantique. | Place chaque fleuve.
Nil @ 32 26
Niger @ -2 17
Congo @ 21.5 1.8
Zambèze @ 27 -17.5
Orange @ 20 -28.6
T Une goutte de pluie tombée en Afrique n'arrive pas toujours à la mer. | Range chaque cas selon la destination de l'eau.
L'eau rejoint la mer (exoréisme) :: le Nil finit en Méditerranée ; le Niger se jette dans le golfe de Guinée ; la Sanaga atteint l'Atlantique ; le Zambèze coule jusqu'à l'océan Indien
L'eau reste enfermée (endoréisme) :: le Chari finit dans le lac Tchad ; l'Okavango se perd dans un delta intérieur du Botswana ; l'Omo se jette dans le lac Turkana ; le lac Assal n'a pas de sortie
Aucun écoulement durable (aréisme) :: les dunes du grand erg oriental ; le Ténéré, au Niger ; le centre du désert de Libye
R Les lacs d'Afrique ont chacun leur record ou leur histoire. | Relie chaque lac à sa description.
le lac Victoria => le plus grand lac d'Afrique par sa surface
le lac Tanganyika => le plus profond du continent
le lac Tchad => un lac peu profond qui s'est beaucoup rétréci depuis 1960
le lac Volta => une immense retenue créée par le barrage d'Akosombo
le lac Assal => un lac très salé, à plus de 150 m sous le niveau de la mer
le lac Nyos => un lac de cratère qui a libéré un gaz mortel en 1986
X Le plus long fleuve du continent est né de deux rivières. L'Égypte dépend de lui et surveille chaque nouveau barrage construit en amont. | Complète le texte avec les étiquettes.
Le Nil [Blanc] vient de la région des Grands Lacs ; le Nil [Bleu] descend des hauts plateaux d'[Éthiopie], chargé de limon.
Ils se rejoignent à [Khartoum], la capitale du Soudan. Le fleuve traverse ensuite le désert, barré par le haut barrage d'[Assouan].
Au nord du Caire, il se divise en plusieurs bras et forme un [delta], avant d'entrer dans la mer [Méditerranée].
+ Rouge ~ Le Nil coule près de la mer Rouge, mais ne s'y jette pas. ; Kinshasa ~ Kinshasa est au bord du Congo. ; Vert ; estuaire ~ Un estuaire n'a qu'une seule embouchure large.
= g4-regimes Débits et usages des cours d'eau
i Le débit est la quantité d'eau qui passe en une seconde, en m³/s. Le diagramme hydrologique le montre mois par mois.
i Hautes eaux : la crue ; basses eaux : l'étiage. Le régime d'un fleuve suit les pluies de son bassin.
i Un fleuve équatorial a un débit régulier ; un fleuve tropical a une forte crue et un étiage très marqué.
B À Koulikoro, au Mali, le Niger change de visage avec les saisons. Débits moyens arrondis, en m³/s : 400 en juin ; le triple en juillet ; 3 000 en août ; 4 800 en septembre ; 600 de moins en octobre ; 2 000 en novembre ; 800 en décembre ; la moitié en janvier. | Règle le débit de chaque mois.
juin = 400
juillet = 1200
août = 3000
septembre = 4800
octobre = 4200
novembre = 2000
décembre = 800
janvier = 400
S À Kinshasa, le Congo roule 31 000 m³/s en août, son mois le plus bas, et environ 55 000 en décembre, son mois le plus haut. | Dans chaque phrase du commentaire, touche l'erreur.
Le mois de l'étiage {est août}, où le fleuve est [à sec].
Le débit maximal {est atteint en décembre} : il est [dix fois plus fort qu'en août].
{Le débit reste élevé toute l'année}, car le bassin a un climat [désertique].
{Le Congo reçoit des affluents des deux côtés de l'équateur} : son régime est [très irrégulier].
{Le débit se mesure} en [kilomètres par heure].
{Les basses eaux tombent en août}, mois où il pleut le plus [au sud de l'équateur].
{Une telle masse d'eau} rend impossible [la production d'électricité].
G Le rapport entre la crue et l'étiage dit si un fleuve est régulier. | Calcule et règle la valeur.
Crue 4 800 m³/s, étiage 80 m³/s : la crue est combien de fois plus forte ? => 60 fois | 0 100 5
Crue 56 000 m³/s, étiage 28 000 m³/s : combien de fois plus forte ? => 2 fois | 0 100 1
Débit de 3 000 m³/s : eau passée en 10 secondes => 30000 m³ | 0 100000 1000
Débit de 50 m³/s : eau passée en une minute => 3000 m³ | 0 10000 100
Hautes eaux d'août à octobre : nombre de mois => 3 mois | 0 12 1
Débit de 900 m³/s en octobre, 100 en février : écart => 800 m³/s | 0 2000 50
V Un cours d'eau peut être une route, une réserve ou une source d'énergie. | Complète chaque phrase.
Sur le Congo, les [rapides] proches de Kinshasa obligent à prendre le train jusqu'au port de Matadi.
Le site d'Inga, sur le Congo, produit de l'[électricité].
Un cours d'eau saharien, sec presque toute l'année, s'appelle un [oued].
Au nord du Cameroun, un cours d'eau saisonnier s'appelle un [mayo].
Dans l'Office du Niger, au Mali, l'eau du fleuve [irrigue] des rizières.
L'endroit où deux cours d'eau se rejoignent est un [confluent].
Une plante flottante, la [jacinthe] d'eau, gêne les pirogues et les pêcheurs.
+ estuaire ~ L'estuaire est l'embouchure large d'un fleuve. ; pétrole ; fjord ~ Le fjord est une ancienne vallée de glacier. ; tulipe
@ g04 Les Africains
= g4-peuples Les grands groupes humains de l'Afrique
i L'Afrique compte plus de 2 000 langues, réunies en quelques grandes familles.
i Peuples d'Afrique du Nord : Berbères et Arabes. Au sud du Sahara : peuples soudanais, guinéens, bantous, nilotiques, pygmées et khoïsan.
i L'islam et le christianisme sont les deux religions les plus répandues ; des croyances traditionnelles vivent à côté d'elles ou se mêlent à elles.
A Les Berbères vivent au Maghreb, les Touareg au cœur du Sahara, les Yoruba au Nigeria, les Massaï entre Kenya et Tanzanie, les San dans le Kalahari, les Merina sur les hautes terres de Madagascar. | Place chaque peuple.
Berbères @ -5 32
Touareg @ 6 21
Yoruba @ 4 7.5
Massaï @ 36 -2.5
San @ 21 -22
Merina @ 47 -19
R Une langue voyage avec les marchands, les royaumes et les écoles. | Relie chaque langue à une région où on la parle surtout.
l'arabe => l'Afrique du Nord, du Maroc à l'Égypte
le haoussa => le nord du Nigeria et le sud du Niger
le swahili => la côte et les pays de l'Afrique orientale
l'amharique => les hauts plateaux d'Éthiopie
le malgache => la grande île de l'océan Indien
le zoulou => l'est de l'Afrique du Sud
le lingala => les rives du fleuve Congo, vers Kinshasa
V La carte des religions raconte des voyages, des rencontres et des échanges. | Complète chaque phrase.
L'[islam] arrive en Afrique du Nord au VIIe siècle, puis traverse le Sahara avec les caravanes.
Le [christianisme] est présent en Égypte et en Éthiopie depuis l'Antiquité.
Au XIXe siècle, des [missionnaires] venus d'Europe ouvrent des églises et des écoles sur la côte.
Honorer les [ancêtres] tient une grande place dans les croyances traditionnelles.
Au Cameroun, l'État est [laïc] : il n'impose aucune religion.
Le vendredi, les musulmans se retrouvent à la [mosquée].
+ bouddhisme ~ Le bouddhisme est surtout répandu en Asie. ; pyramides ; armateurs ~ Les armateurs équipent des navires. ; monarchique
T Les modes de vie dépendent autant du milieu que de l'histoire. | Range chaque fait selon l'activité dont il parle.
Vivre de l'élevage :: les Massaï comptent leur richesse en vaches ; des Peuls suivent les pâturages du Sahel ; les Himba enduisent leur peau de beurre et d'ocre
Vivre des champs :: les Bamiléké entourent leurs parcelles de haies ; les Dogon cultivent l'oignon au pied des falaises ; les Kikuyu font pousser du thé sur les pentes du mont Kenya
Vivre de la chasse et de la cueillette :: les San lisent les traces dans le sable ; les Baka récoltent le miel en forêt ; les Hadza de Tanzanie chassent à l'arc
Vivre de la pêche :: les Bozo du Mali suivent le poisson du Niger ; les Vezo de Madagascar partent en pirogue à balancier
= g4-migrations Croissance et mouvements de la population
i La population de l'Afrique est passée d'environ 230 millions en 1950 à 1,5 milliard en 2024. Quatre Africains sur dix ont moins de 15 ans.
i La plupart des migrants africains restent en Afrique : ils partent vers un pays voisin ou une grande ville.
i Causes : travail, études, guerres, persécutions, sécheresses. Un réfugié fuit un danger ; un migrant économique cherche une vie meilleure.
B Populations en 2024 selon l'ONU, en dizaines de millions d'habitants, arrondies : le Nigeria, 23 ; l'Éthiopie, 10 de moins ; l'Égypte, 12 ; la RD Congo, 1 de moins que l'Égypte ; la Tanzanie, 7 ; l'Afrique du Sud et le Kenya, 6 chacun ; le Cameroun, la moitié du Kenya. | Règle la barre de chaque pays.
Nigeria = 23
Éthiopie = 13
Égypte = 12
RD Congo = 11
Tanzanie = 7
Afr. du Sud = 6
Kenya = 6
Cameroun = 3
S La pyramide des âges d'un pays comme le Niger a une base très large et une pointe fine. | Dans chaque phrase du commentaire, touche l'erreur.
{La base est large} : il y a [peu d'enfants].
{Le sommet est étroit}, car [les vieillards sont très nombreux].
{Sur une pyramide}, les hommes et les femmes sont [mélangés du même côté].
{L'âge se lit de bas en haut} : les plus jeunes sont [au sommet].
{Un creux à un certain âge} peut venir [d'une bonne récolte].
{Quand la natalité baisse}, la base devient [plus large].
{Cette population est jeune} : elle aura besoin de [moins d'écoles].
T Partir n'a jamais une seule raison, mais une cause l'emporte souvent. | Range chaque départ selon sa cause principale.
Fuir une guerre ou une persécution :: des familles centrafricaines arrivent à Garoua-Boulaï ; des Soudanais passent la frontière du Tchad ; un journaliste menacé quitte son pays
Travailler ou étudier :: un Burkinabè part dans les plantations de Côte d'Ivoire ; une étudiante de Buea s'inscrit à Dakar ; une infirmière de Bangui est embauchée à Libreville ; un mineur du Lesotho descend à Johannesburg
Fuir une nature hostile :: des éleveurs quittent un Sahel sans pluie ; un village déménage après l'avancée de la mer ; une inondation chasse les riverains du lac
X Certains jeunes tentent de rejoindre l'Europe sans papiers, par des routes très dangereuses. | Complète le texte avec les étiquettes.
Moussa a payé un [passeur] qui promettait un voyage facile. On l'a entassé dans un camion pour traverser le [Sahara].
En Libye, des hommes armés l'ont enfermé et ont réclamé une [rançon] à sa famille.
Sur la [Méditerranée], des canots surchargés font [naufrage] chaque année et des milliers de personnes s'y noient.
Moussa est rentré avec l'aide d'une organisation [internationale]. Il raconte son histoire dans les lycées et apprend la [soudure].
+ ambassadeur ~ Un ambassadeur délivre des documents légaux, il ne vend pas de passage clandestin. ; mer Rouge ~ Depuis la Libye, on ne traverse pas la mer Rouge. ; récompense ; croisière
# L'économie moderne en Afrique
@ g05 Nourrir l'Afrique et vendre au monde
= g4-agriculture Une agriculture en mutation
i L'agriculture emploie encore près de la moitié des travailleurs africains. Elle associe de petites fermes familiales et de grandes plantations.
i Les cultures d'exportation (cacao, café, thé, coton, arachide) rapportent des devises, mais leurs prix se décident sur les marchés mondiaux.
i Moderniser : semences améliorées, irrigation, engrais bien dosés, machines partagées, transformation sur place.
B Campagne cacaoyère 2023-2024, en centaines de milliers de tonnes arrondies, d'après l'Organisation internationale du cacao : la Côte d'Ivoire, 17 ; le Ghana, l'Équateur et le Nigeria, 4 chacun ; le Cameroun, 1 de moins que le Ghana ; le Brésil et l'Indonésie, 2 chacun. | Règle la production de chaque pays.
Côte d'Ivoire = 17
Ghana = 4
Équateur = 4
Nigeria = 4
Cameroun = 3
Brésil = 2
Indonésie = 2
T Un ministère compare trois exploitations du même pays. | Range chaque détail dans la bonne exploitation.
Petite exploitation familiale :: un hectare et demi de mil et d'arachide ; la houe et la daba ; toute la famille aux champs ; des semences gardées de l'an passé
Exploitation familiale modernisée :: un motoculteur partagé par une coopérative ; un prêt remboursé après la récolte ; des conseils reçus par téléphone ; un petit séchoir solaire
Grande plantation industrielle :: huit cents ouvriers salariés ; des avions pour traiter les bananiers ; un quai privé pour l'exportation ; cinq mille hectares d'hévéas
R Chaque pays s'est fait un nom avec une culture. | Relie chaque produit au pays africain dont il est la spécialité.
la vanille => Madagascar
le thé => le Kenya
le café arabica => l'Éthiopie, où il est né
la noix de cajou, à côté du cacao => la Côte d'Ivoire
la datte => l'Égypte et l'Algérie
le clou de girofle => Zanzibar, en Tanzanie
le vin et les agrumes => l'Afrique du Sud
X Au bord du fleuve Sénégal, Fatou montre fièrement sa parcelle. | Complète le texte avec les étiquettes.
Avant, elle attendait la [pluie] pour semer et ne récoltait qu'une fois par an. Depuis le canal d'[irrigation], elle fait deux récoltes de riz.
Sa [coopérative] achète l'engrais en gros, donc moins cher, et loue une [batteuse] pour toutes ses membres.
Mais tout n'est pas gagné : si l'eau s'évapore sans être drainée, le [sel] remonte et brûle la terre.
Et le riz d'[Asie], vendu moins cher au port, concurrence le sien.
+ neige ; pétrole ; sécheresse ~ On ne sème pas pendant la sécheresse. ; sucre
= g4-elevage-peche L'élevage et la pêche modernes
i L'élevage moderne utilise des étables, des vaccins, des aliments préparés et des races choisies : ranch, ferme laitière, élevage de volailles.
i La pêche industrielle emploie de grands bateaux équipés de chambres froides ; la pêche artisanale emploie la pirogue.
i La surpêche menace les poissons quand on en prend plus qu'il n'en naît. L'aquaculture élève des poissons en bassin.
T Trois éleveurs exposent leurs méthodes au même salon agricole. | Range chaque détail.
Élevage extensif :: quarante bœufs marchent d'un pâturage à l'autre ; le lait dépend de l'herbe et des pluies ; le berger dort près des bêtes ; le troupeau est aussi une épargne
Ranch :: des clôtures entourent mille hectares ; chaque bête a un numéro à l'oreille ; un vétérinaire vaccine tout le troupeau le même jour ; des camions emmènent les bêtes à l'abattoir de la capitale
Élevage intensif de volailles :: dix mille poulets dans un bâtiment ; des lampes chauffent les poussins ; des sacs d'aliment sont livrés chaque semaine
O Un thon pêché au large du golfe de Guinée peut finir en boîte dans une cuisine du Tchad. | Remets les étapes dans l'ordre.
le navire repère le banc de thons au radar > un immense filet encercle le banc > on hisse les poissons à bord > on congèle les thons dans la cale > on débarque les thons gelés au port d'Abidjan > l'usine cuit et découpe les thons > on remplit et on ferme les boîtes > un camion livre les boîtes dans les magasins > une famille ouvre la boîte
A Les eaux froides des côtes du Maroc, de la Mauritanie et de la Namibie sont très poissonneuses, comme les grands lacs. Agadir est au Maroc, Nouadhibou en Mauritanie, Walvis Bay en Namibie ; Abidjan, en Côte d'Ivoire, reçoit surtout du thon ; Mwanza est au bord du lac Victoria. | Place chaque port de pêche.
Agadir @ -9.6 30.4
Nouadhibou @ -17 20.9
Abidjan @ -4 5.3
Walvis Bay @ 14.5 -23
Mwanza @ 32.9 -2.5
S Une association de pêcheurs de Kribi explique pourquoi ses filets remontent presque vides. | Dans chaque phrase, touche la cause de la surpêche.
{Nos pirogues sortent plus loin}, car [des chalutiers étrangers raclent le fond].
[Certains utilisent des filets à mailles trop fines], {et le marché manque de gros poissons}.
{Le prix du bar a doublé} depuis qu'[on pêche aussi pendant la reproduction].
[Des navires ne déclarent pas leurs prises], {alors les chiffres officiels sont faux}.
{Les jeunes quittent le métier}, parce que [trop de bateaux se partagent la même zone].
[Des hommes pêchent à la dynamite], {et les rochers restent vides}.
@ g06 L'industrie et les transports
= g4-industrie Une industrie en développement
i L'Afrique possède de grandes richesses minières, mais elle exporte encore surtout des matières brutes.
i Freins : manque d'électricité, de capitaux, de techniciens et de routes ; concurrence des produits importés.
i Transformer sur place crée des emplois et rapporte plus : c'est la valeur ajoutée.
A Le sous-sol africain intéresse le monde entier : phosphates de Khouribga au Maroc, bauxite de Boké en Guinée, pétrole du delta du Niger au Nigeria, cuivre et cobalt de Kolwezi en RD Congo, diamants de Jwaneng au Botswana. | Place chaque gisement.
phosphates @ -7 32.9
bauxite @ -14.3 11
pétrole @ 6 5
cuivre @ 25.5 -10.7
diamants @ 24.7 -24.6
O D'une roche rouge à une marmite : l'aluminium demande beaucoup d'étapes, et énormément d'électricité. | Remets les étapes dans l'ordre.
des géologues trouvent le gisement > on creuse la mine à ciel ouvert > des camions chargent la bauxite > le train emporte la bauxite à l'usine d'alumine > l'usine tire de la bauxite une poudre blanche, l'alumine > de forts courants électriques changent l'alumine en métal > on coule l'aluminium en plaques > un atelier fabrique des marmites > une commerçante vend les marmites au marché
S Un entrepreneur d'Accra veut ouvrir une usine de jus d'ananas. | Dans chaque phrase, touche l'obstacle qu'il rencontre.
{Les fruits sont excellents}, mais [le courant est coupé quatre heures par jour].
{Le terrain est près du port}, pourtant [la banque refuse le prêt].
[Les bouteilles doivent être importées], {alors que le sucre est produit sur place}.
{Dix jeunes sont prêts à travailler}, mais [aucun ne sait réparer la machine].
[La piste vers les plantations est coupée en juin], {en pleine récolte}.
{Les clients aiment son jus}, mais [un jus étranger est vendu moins cher].
[Les démarches exigent quinze signatures], {même pour un petit atelier}.
T Toutes les industries ne se ressemblent pas : certaines extraient, d'autres transforment. | Range chaque activité.
Industrie extractive :: une mine d'or du Ghana ; une plateforme pétrolière d'Angola ; une carrière de phosphate ; un puits de gaz algérien
Industrie agroalimentaire :: une chocolaterie d'Abidjan ; une conserverie de sardines d'Agadir ; une minoterie qui moud le blé ; une laiterie du Kenya
Industrie manufacturière :: une usine d'automobiles de Tanger ; un atelier de jeans du Lesotho ; une cimenterie du Nigeria ; un laboratoire de médicaments du Caire
= g4-transports Les transports en Afrique
i La route transporte la plus grande partie des voyageurs et des marchandises. Beaucoup de pistes sont coupées en saison des pluies.
i Les chemins de fer coloniaux allaient des mines et des plantations vers les ports, sans relier les pays entre eux.
i Seize États africains n'ont pas d'accès à la mer : on dit qu'ils sont enclavés. Ils dépendent de corridors vers un port.
X La carte des chemins de fer d'Afrique ressemble à des bouts de fil jamais noués. | Complète le texte avec les étiquettes.
Les colons ont construit des lignes pour emporter les [minerais] et les récoltes vers les [ports], puis vers l'Europe.
Presque aucune ne reliait deux [colonies] différentes, et l'écartement des [rails] changeait d'un territoire à l'autre.
Aujourd'hui, de nouvelles lignes électriques apparaissent. Depuis 2018, un train à [grande] vitesse relie Tanger à Casablanca, au [Maroc].
Une autre ligne, longue de 750 km, joint Addis-Abeba, en Éthiopie enclavée, au port de [Djibouti].
+ montgolfières ; Gabon ~ Le Transgabonais n'est pas un train à grande vitesse. ; petite ~ Un train à petite vitesse n'aurait rien de nouveau. ; bagages
G Un transporteur prépare le voyage de son camion entre un port et un pays enclavé. | Calcule et règle la valeur.
1 200 km à 50 km/h de moyenne : durée de conduite => 24 h | 0 100 1
Il conduit 8 h par jour pour 24 h de route : jours => 3 jours | 0 20 1
12 contrôles de 30 minutes chacun : temps perdu => 6 h | 0 24 0.5
40 litres aux 100 km : gazole pour 1 200 km => 480 L | 0 2000 20
Un train porte 1 500 t, un camion 30 t : camions remplacés => 50 camions | 0 200 5
30 t pour 1 500 000 FCFA : coût d'une tonne => 50000 FCFA | 0 100000 1000
T Chaque moyen de transport a ses forces : le bon choix dépend de la charge, de l'urgence et du prix. | Range chaque besoin avec le transport qui convient le mieux.
Avion :: un vaccin urgent pour Nairobi ; des roses fraîches du Kenya pour l'Europe ; un malade à évacuer vers Dakar
Navire :: cent mille tonnes de pétrole ; huit mille conteneurs venus de Chine ; du minerai de Guinée vers l'Asie
Train :: du manganèse, de la mine au port du même pays ; quinze wagons de ciment sur 600 km ; mille voyageurs d'une ville à l'autre
Camion ou moto :: du lait livré dans vingt villages ; des tomates, du champ au marché voisin ; des cahiers pour une école de brousse
R Les grands projets veulent relier les Africains entre eux. | Relie chaque élément à son rôle.
Tanger Med => un très grand port à conteneurs, face à l'Espagne
le canal de Suez => évite aux navires le tour de l'Afrique
un corridor => un axe de route ou de rail entre un port et un pays enclavé
le Lagos-Dakar => une route côtière qui traverse l'Afrique de l'Ouest
Addis-Abeba => un grand carrefour aérien de l'Afrique de l'Est
le pont-bascule => pèse les camions pour protéger la chaussée
la pirogue motorisée => relie les villages du fleuve quand la piste manque
# Les échanges et la CEMAC
@ g07 Les échanges et le tourisme en Afrique
= g4-echanges Les échanges en Afrique
i Le commerce entre pays africains ne représente qu'environ 16 % des échanges du continent ; le reste se fait surtout avec l'Europe et l'Asie.
i Des communautés économiques rapprochent les États voisins : CEDEAO, CEMAC, SADC, EAC, COMESA, UMA.
i La Zone de libre-échange continentale africaine (ZLECAf) veut faire baisser les droits de douane entre tous les pays africains.
F Depuis les indépendances, les États africains cherchent à s'unir, d'abord pour la politique, puis pour le commerce. | Place chaque événement en face de sa date.
1963 @ Création de l'Organisation de l'unité africaine (OUA)
1975 @ Création de la CEDEAO en Afrique de l'Ouest
1994 @ Traité créant la CEMAC, signé à N'Djamena
2002 @ L'Union africaine remplace l'OUA
2018 @ Signature de l'accord de la ZLECAf à Kigali
2019 @ L'accord de la ZLECAf entre en vigueur
2021 @ Début officiel du commerce dans la ZLECAf
T Pourquoi un Camerounais achète-t-il plus facilement un produit de Chine qu'un produit d'Angola ? | Range chaque fait selon son effet sur le commerce entre Africains.
Il freine les échanges :: chaque frontière réclame ses papiers ; plus de quarante monnaies circulent ; les voisins vendent les mêmes matières brutes ; la route s'arrête avant le poste de douane ; l'avion passe par Paris pour aller au pays voisin
Il facilite les échanges :: les droits de douane sont supprimés entre membres ; un même document vaut dans six pays ; deux pays partagent la même monnaie ; un pont est ouvert sur le fleuve frontière ; les normes des produits sont les mêmes partout
X Aïcha exporte du savon au karité depuis Garoua. | Complète le texte avec les étiquettes.
Pour vendre au Nigeria, elle devait payer un [droit] de douane qui augmentait beaucoup son prix.
Avec la Zone de libre-[échange] continentale africaine, ces taxes doivent [baisser] peu à peu. Le secrétariat de cette zone est installé à [Accra], au Ghana.
Pour en profiter, Aïcha doit prouver que son savon est bien [fabriqué] en Afrique : c'est la règle d'[origine].
Un marché de plus d'un [milliard] de personnes s'ouvre ainsi à elle.
+ Bruxelles ~ C'est une ville d'Europe, siège de l'Union européenne. ; millier ~ L'Afrique compte bien plus d'habitants. ; monter ~ Une zone de libre-échange sert à réduire les taxes. ; interdit
S Au marché frontalier de Mbaiboum, on croise des commerçants du Cameroun, du Tchad et de Centrafrique. | Dans chaque phrase, touche la marchandise échangée.
{Un Tchadien arrive à l'aube} avec [trente bœufs de race arabe].
{La douanière contrôle} un camion chargé [de sacs de sucre].
{Sous un hangar}, une femme de Berbérati propose [du café en grains].
{Le transporteur attend depuis deux jours} avec [des casiers de boissons].
{Un jeune de Touboro} vend [des nattes tressées].
{Trois commerçants nigérians} déballent [des motos en pièces détachées].
{Près de la balance}, on empile [des sacs d'arachides].
= g4-tourisme Le tourisme en Afrique
i Un touriste passe au moins une nuit hors de chez lui, pour ses loisirs, ses affaires, sa santé ou sa famille.
i Atouts : soleil, plages, grands animaux, monuments, cultures. Freins : transports chers, insécurité, manque d'hôtels et de publicité.
i Le tourisme crée des emplois, mais il peut abîmer les sites. Le tourisme durable respecte la nature et les habitants.
B Arrivées de touristes étrangers en 2024, en millions, arrondies : le Maroc, 17 ; l'Égypte, 1 de moins ; la Tunisie, 10 ; l'Afrique du Sud, 1 de moins que la Tunisie ; l'Algérie, 4 ; le Kenya et le Zimbabwe, la moitié de l'Algérie chacun. | Règle la barre de chaque pays.
Maroc = 17
Égypte = 16
Tunisie = 10
Afr. du Sud = 9
Algérie = 4
Kenya = 2
Zimbabwe = 2
A Un tour d'Afrique en cinq étapes : les pyramides de Gizeh, en Égypte ; la médina de Marrakech, au Maroc ; l'île de Gorée, au Sénégal ; les lions du Serengeti, en Tanzanie ; les chutes Victoria, entre Zambie et Zimbabwe. | Place chaque site.
Gizeh @ 31.1 29.9
Marrakech @ -8 31.6
Gorée @ -17.4 14.7
Serengeti @ 34.8 -2.3
Victoria @ 25.9 -17.9
R Il n'y a pas un tourisme, mais plusieurs. | Relie chaque voyage à la forme de tourisme.
une semaine sur une plage de Djerba => le tourisme balnéaire
une photo d'éléphants au Kruger => le tourisme de vision, ou safari
l'ascension du Kilimandjaro => le tourisme de montagne
la visite des églises de Lalibela => le tourisme culturel et religieux
un congrès de médecins à Kigali => le tourisme d'affaires
une nuit chez l'habitant dans un village dogon => le tourisme solidaire
G Une guide de Zanzibar prépare une excursion et partage les recettes avec le village. | Calcule et règle la valeur.
12 touristes à 15 000 FCFA : recette => 180000 FCFA | 0 500000 5000
Un tiers de 180 000 FCFA va au village => 60000 FCFA | 0 500000 5000
Bateau 40 000, repas 36 000, carburant 24 000 : dépenses => 100000 FCFA | 0 500000 5000
Recette 180 000, dépenses 100 000 : il reste => 80000 FCFA | 0 500000 5000
Un pays passe de 10 à 12 millions de touristes : hausse => 20 % | 0 100 5
Un hôtel de 80 chambres en loue 60 : taux d'occupation => 75 % | 0 100 5
@ g08 La Communauté économique et monétaire de l'Afrique centrale
= g4-cemac-atouts Les potentialités de la CEMAC
i La CEMAC réunit six États : Cameroun, Centrafrique, Congo, Gabon, Guinée équatoriale et Tchad.
i Elle couvre plus de 3 millions de km² et comptait plus de 60 millions d'habitants en 2024.
i Atouts : pétrole, bois, minerais, grands fleuves, bétail du Tchad, terres agricoles du Cameroun, une monnaie commune.
A La CEMAC va du désert du Tchad jusqu'à la forêt du Congo. N'Djamena est au Tchad, Bangui en Centrafrique, Yaoundé au Cameroun, Libreville au Gabon, sur la côte, et Brazzaville au Congo, face à Kinshasa. | Place chaque capitale.
N'Djamena @ 15 12.1
Bangui @ 18.6 4.4
Yaoundé @ 11.5 3.9
Libreville @ 9.5 0.4
Brazzaville @ 15.3 -4.3
B Populations de la CEMAC en 2024 selon l'ONU, en millions, arrondies : le Cameroun, 29 ; le Tchad, 9 de moins ; le Congo, 6 ; la Centrafrique, 1 de moins que le Congo ; le Gabon, la moitié du Congo ; la Guinée équatoriale, 1 de moins que le Gabon. | Règle la population de chaque État.
Cameroun = 29
Tchad = 20
Congo = 6
Centrafrique = 5
Gabon = 3
Guinée éq. = 2
R Six pays, six profils : la communauté gagne à les rendre complémentaires. | Relie chaque pays à sa description.
le Tchad => un pays enclavé, au grand cheptel de bœufs et de dromadaires
le Gabon => un pays très boisé, grand producteur de manganèse
la Guinée équatoriale => le plus petit État, partagé entre des îles et le continent
la Centrafrique => un pays sans accès à la mer, connu pour ses diamants
le Congo => un pays pétrolier dont le grand port est Pointe-Noire
le Cameroun => le pays le plus peuplé, dont le port sert deux voisins enclavés
X Les écoliers de Douala, de Moundou et d'Oyem paient leur beignet avec les mêmes pièces. | Complète le texte avec les étiquettes.
Les six États partagent une monnaie, le franc [CFA]. Elle est émise par la [BEAC], une banque centrale dont le siège est à [Yaoundé].
Cette monnaie a une valeur fixe par rapport à l'[euro].
Le traité qui crée la communauté a été signé en [1994] dans la capitale du [Tchad].
Il prévoit un marché commun où circulent librement les personnes, les biens, les services et les [capitaux].
+ dollar ~ La valeur du dollar change chaque jour par rapport au franc CFA. ; 1960 ~ C'est l'année de plusieurs indépendances. ; Lagos ~ Lagos est au Nigeria, qui n'est pas membre de la CEMAC. ; microbes
= g4-cemac-echanges Les échanges à l'intérieur de la CEMAC
i Le commerce officiel entre les six pays reste faible, mais beaucoup d'échanges passent par les marchés frontaliers sans être comptés.
i Un tarif extérieur commun taxe de la même façon les produits venus d'ailleurs ; entre membres, les droits de douane sont supprimés.
i Des projets intégrateurs relient les pays : corridors routiers, ponts, chemins de fer, lignes électriques.
F L'intégration de l'Afrique centrale a avancé par étapes, avec des pauses et des crises. | Place chaque événement en face de sa date.
1964 @ Traité créant l'union douanière UDEAC
1972 @ Naissance de la BEAC, la banque centrale commune
1977 @ Le siège de la BEAC passe de Paris à Yaoundé
1985 @ La Guinée équatoriale adopte le franc CFA
1994 @ Signature du traité de la CEMAC
1999 @ La CEMAC remplace officiellement l'UDEAC
2017 @ Accord pour circuler sans visa entre les six pays
O Le Tchad reçoit une grande partie de ses marchandises par le port de Douala. | Range les étapes du camion, du port à la capitale tchadienne.
Douala > Yaoundé > Bertoua > Garoua-Boulaï > Ngaoundéré > Garoua > Maroua > Kousseri > N'Djamena
T Une commission étudie pourquoi les échanges avancent lentement. | Range chaque remarque.
Obstacle :: des barrages sur la route réclament de l'argent ; les économies vendent presque les mêmes produits ; un pays ferme sa frontière sans prévenir ; il manque un tronçon goudronné
Projet intégrateur :: depuis 2025, un pont relie Yagoua à Bongor, au Tchad ; un réseau électrique relie deux pays ; une route joint Ketta, au Congo, à Djoum ; une université reçoit des étudiants des six États
Effet attendu :: les prix baissent pour les familles ; les entreprises ont plus de clients ; un diplômé travaille chez le voisin
G Une même marchandise ne paie pas la même chose selon son origine. Dans cet exemple, le droit de douane est de 30 % hors de la CEMAC et nul entre pays membres. | Calcule et règle la valeur.
Téléviseur de 100 000 FCFA venu d'Asie : droit à payer => 30000 FCFA | 0 200000 1000
Téléviseur de 100 000 FCFA avec 30 % de droit : prix total => 130000 FCFA | 0 200000 1000
Savon camerounais vendu au Gabon, valeur 50 000 FCFA : droit => 0 FCFA | 0 200000 1000
Chaussures de 40 000 FCFA venues d'Europe : droit => 12000 FCFA | 0 200000 1000
4 barrages à 5 000 FCFA sur la route : coût en plus => 20000 FCFA | 0 200000 1000
Un camion attend 3 jours à la frontière, 25 000 FCFA par jour => 75000 FCFA | 0 200000 1000
`, { classe: { curriculum: "CM-FR", level: "QUATRIEME" } });
