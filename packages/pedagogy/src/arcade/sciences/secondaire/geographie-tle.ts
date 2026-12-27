import { fiches } from "../cep/fiches";

export const GEOGRAPHIE_TLE = fiches("GEOGRAPHY", String.raw`
# Le Cameroun, pays des diversités
@ g01 Des milieux contrastés
= g0-biogeo Les ensembles biogéographiques
i Domaine équatorial au sud : type guinéen à quatre saisons (Plateau Sud) et type camerounien à deux saisons, très arrosé (littoral). Domaine tropical au nord : d'altitude (Adamaoua), soudanien (Bénoué), sahélien (Extrême-Nord).
i Facteurs : étirement en latitude (2° à 13° N), altitude, distance à l'océan, balancement de la mousson et de l'harmattan.
i À chaque climat répondent une végétation, des sols et des activités : la diversité est un atout si les régions échangent.
C Le sujet type demande de localiser les climats sur un fond de carte. Du nord au sud : sahélien autour de Maroua, soudanien dans la cuvette de la Bénoué, tropical d'altitude sur l'Adamaoua, équatorial camerounien le long du littoral, équatorial guinéen sur le Plateau Sud. | Place chaque climat.
sahélien @ 14.6 11
soudanien @ 13.7 8.7
tropical d'altitude @ 13 6.9
équatorial camerounien @ 9.5 4.4
équatorial guinéen @ 12.9 3.2
B Douala, normales 1991-2020, en mm arrondis à 20 : janvier, 40 ; mars, 160 ; mai, 280 ; juin, 80 de plus que mai ; juillet, 680 ; août, le maximum, 700 ; septembre, le double de mai ; octobre, 400. Il n'y a qu'une grande saison des pluies. | Règle la barre de chaque mois.
janvier = 40
mars = 160
mai = 280
juin = 360
juillet = 680
août = 700
septembre = 560
octobre = 400
O Un satellite remonte le pays, de l'embouchure du Ntem au lac Tchad. | Range les paysages végétaux qu'il survole.
la mangrove de l'estuaire du Ntem > la forêt dense du Plateau Sud > les savanes coupées de forêts-galeries, vers le Mbam > les savanes d'altitude de l'Adamaoua > la savane arborée des parcs de la Bénoué > la steppe à épineux du Diamaré > les prairies inondables du Logone, près de Kousseri
R Un devoir de Terminale relie toujours le milieu à l'économie. | Relie chaque milieu à l'activité qu'il favorise.
la forêt humide et ombragée du Sud => le cacaoyer, planté sous de grands arbres
les terres volcaniques et fraîches de l'Ouest => le caféier arabica et les légumes
les hauts pâturages de l'Adamaoua => l'élevage de bœufs
la longue saison sèche de la Bénoué => le cotonnier, dont les capsules s'ouvrent au soleil
la plaine argileuse inondée par le Logone => le riz
la plaine chaude et bien arrosée du Moungo => la banane d'exportation
les rapides de la Sanaga => la production d'électricité
= g0-hydro L'eau dans le développement du Cameroun
i Quatre bassins : Atlantique (Sanaga, Nyong, Ntem, Wouri), Congo, Niger (Bénoué), lac Tchad (Logone, Chari).
i Apports : électricité, irrigation, pêche, transport, tourisme, eau potable. L'hydraulique représentait environ 70 % de la puissance installée en 2025.
i Limites : crues et sécheresses, lacs qui s'envasent, villages déplacés, lignes vétustes. L'accès à l'électricité dépasse 90 % en ville et reste sous 25 % à la campagne.
T Au baccalauréat 2025, il fallait analyser l'incidence du réseau hydrographique sur l'économie et la société. | Range chaque argument dans son paragraphe.
Une source d'énergie :: sept turbines tournent à Nachtigal ; un métal est fondu au pied de la chute d'Édéa ; Lagdo éclaire une partie du Septentrion
Une source d'aliments :: des rizières vertes en pleine saison sèche ; des filets levés chaque matin à Maga ; des tilapias en cage sur un lac de retenue
Un moyen d'échanger et d'accueillir :: un port abrité dans l'estuaire du Wouri ; des visiteurs au pied des chutes de la Lobé ; des chalands sur la Bénoué en hautes eaux
Une menace :: des quartiers noyés à Kousseri ; un barrage à moitié rempli de sable ; des moustiques autour des eaux dormantes
F Les barrages du Cameroun suivent les besoins de l'industrie, puis ceux des villes. | Place chaque ouvrage en face de sa date.
1953 @ La première centrale d'Édéa produit du courant
1969 @ La retenue de Mbakaou régularise le Djerem
1974 @ La retenue de Bamendjin régularise le Noun
1981 @ Song Loulou renforce la production sur la Sanaga
1982 @ Lagdo, sur la Bénoué, alimente le Nord
2015 @ Lom Pangar commence à retenir l'eau
2025 @ Le septième groupe de Nachtigal entre en service
X La Sanaga ne coule pas de la même façon en mars et en octobre : tout l'aménagement du fleuve part de là. | Complète le texte avec les étiquettes.
En saison sèche, le débit naturel de la Sanaga serait trop [faible] pour faire tourner toutes les turbines.
On a donc bâti, loin en [amont], de grands réservoirs : ils gardent l'eau des pluies et la relâchent quand le fleuve [baisse].
Lom Pangar, le plus grand, retient environ six [milliards] de mètres cubes.
Ce choix a un coût : des forêts ont été [inondées], des familles ont dû être déplacées et indemnisées. Il a aussi créé une activité nouvelle, la [pêche] dans le lac.
Reste un maillon fragile : le [transport] du courant. Des lignes anciennes en perdent une partie avant les compteurs.
+ aval ~ En aval, l'eau aurait déjà dépassé les centrales. ; déborde ~ Quand le fleuve déborde, l'eau ne manque pas. ; fort ; chasse
G Le Cameroun disposait en 2025 d'environ 2 000 MW, avec un objectif de 3 000 MW en 2030 selon son pacte énergétique. | Calcule et règle la valeur.
Nachtigal : 7 groupes de 60 MW : puissance => 420 MW | 0 1000 10
70 % de 2 000 MW viennent des barrages : puissance hydraulique => 1400 MW | 0 3000 50
De 2 000 à 3 000 MW : hausse visée => 50 % | 0 100 5
Accès au courant 74 %, 30 millions d'habitants : sans courant, en millions => 7.8 | 0 30 0.2
Réserve de 6 milliards de m³, 50 millions relâchés par jour : durée => 120 jours | 0 365 5
1 000 MWh produits, 280 perdus en route : pertes => 28 % | 0 100 1
@ g02 Un peuplement inégal, des villes qui dominent
= g0-peuplement Peuplement et densités
i Le Cameroun est inégalement peuplé : plus de 100 habitants au km² dans le Littoral, l'Ouest, l'Extrême-Nord et le Nord-Ouest, environ 10 dans l'Est.
i Trois familles de facteurs : naturels (sols, climat, forêt), historiques (refuges, chefferies, migrations), économiques et politiques (port, plantations, capitale, projets de l'État).
i La diversité (plus de 240 langues, plusieurs religions, deux héritages coloniaux) est une richesse quand la loi traite chacun également.
B Population des régions en 2020, en centaines de milliers d'habitants arrondies à un nombre pair, d'après les projections de l'INS : Extrême-Nord et Centre, 48 chacun ; Littoral, 8 de moins ; Nord, 30 ; Nord-Ouest, 22 ; Adamaoua, 14 ; Est, le quart du Centre ; Sud, 8. | Règle la barre de chaque région.
Extrême-Nord = 48
Centre = 48
Littoral = 40
Nord = 30
Nord-Ouest = 22
Adamaoua = 14
Est = 12
Sud = 8
T Expliquer une densité, c'est croiser plusieurs causes. | Range chaque facteur, favorable ou défavorable au peuplement.
Facteurs naturels :: des cendres volcaniques très fertiles ; une forêt dense difficile à défricher ; l'air frais et sain des hautes terres ; des plaines privées d'eau huit mois par an
Facteurs historiques :: des peuples réfugiés dans les monts Mandara ; des chefferies de l'Ouest organisées depuis des siècles ; des razzias qui ont vidé certaines plaines
Facteurs économiques et politiques :: un port qui attire usines et bureaux ; des plantations qui recrutent dans le Moungo ; le siège des ministères ; un projet qui installe des paysans dans la vallée de la Bénoué
G Le tableau du sujet donne des populations et des surfaces : à toi de comparer. Données arrondies. | Calcule et règle la valeur.
Littoral : 4 millions d'habitants, 20 000 km² : densité => 200 hab./km² | 0 400 5
Est : 1,1 million d'habitants, 110 000 km² : densité => 10 hab./km² | 0 400 5
Adamaoua : 1,3 million d'habitants, 65 000 km² : densité => 20 hab./km² | 0 400 5
Littoral 200, Est 10 habitants au km² : rapport => 20 | 0 50 1
Extrême-Nord : 5,5 millions sur 29 en 2023 : part, environ => 19 % | 0 100 1
Hausse de la densité nationale, de 11 (1960) à 61 (2024) : multipliée par, environ => 5.5 | 0 10 0.5
S La diversité des peuples est un atout, à condition que chacun trouve sa place. Des lycéens de Yaoundé proposent des gestes. | Dans chaque phrase, touche ce qui renforce l'unité nationale.
[Le concours corrige des copies anonymes], {et la salle est surveillée}.
{Notre quartier compte dix associations} ; [celle du stade réunit toutes les langues].
[Une fonctionnaire de Bamenda est nommée à Garoua], {où elle loue une maison}.
{Le festival a lieu en avril}, et [chaque chorale y chante dans la langue d'une autre].
[Le maire publie les critères des bourses], {puis il inaugure la salle}.
{On se moque parfois de l'accent des autres}, mais [ici, le bilinguisme donne des points à tous].
= g0-villes Les villes, moteurs et points faibles
i Près de six Camerounais sur dix vivent en ville. Le réseau urbain est bicéphale : Douala, capitale économique, et Yaoundé, capitale politique, dominent de loin toutes les autres.
i La ville concentre emplois, services, universités et pouvoirs ; elle polarise sa région et intègre des populations venues de partout.
i Problèmes : habitat spontané, embouteillages, eau, déchets, chômage. Réponses : planification, transports collectifs, villes moyennes, décentralisation.
R Chaque ville tient un rôle dans l'organisation du territoire. | Relie chaque ville à sa fonction principale.
Douala => premier port, premières usines et premières banques du pays
Yaoundé => ministères, ambassades et grandes écoles
Garoua => métropole de la Bénoué, au cœur de la filière coton
Bafoussam => carrefour commercial des hautes terres bamiléké
Ngaoundéré => fin du rail et début de la route vers le Tchad
Édéa => aluminium et centrale au bord de la Sanaga
Dschang => université et cité climatique de l'Ouest
C Pour alléger Douala et Yaoundé, l'aménagement du territoire compte sur les villes moyennes. Maroua est au nord ; Ngaoundéré, sur le plateau central ; Bamenda, au nord-ouest ; Kumba, au nord de Douala ; Bertoua, à l'est ; Ebolowa, au sud. | Place chaque ville relais.
Maroua @ 14.32 10.59
Ngaoundéré @ 13.58 7.33
Bamenda @ 10.15 5.96
Kumba @ 9.44 4.64
Bertoua @ 13.68 4.58
Ebolowa @ 11.15 2.9
X Un urbaniste explique le poids des deux grandes villes camerounaises. | Complète le texte avec les étiquettes.
Dans beaucoup de pays d'Afrique, une seule ville écrase les autres. Le Cameroun en a deux : son réseau est [bicéphale].
Douala doit tout à son [port] ; Yaoundé, à la fonction de [capitale], reçue sous l'administration coloniale.
Chacune comptait plus de trois millions d'habitants en 2020, soit à elles deux environ un Camerounais sur [quatre].
Cette concentration attire les investisseurs, mais elle vide les villes [moyennes] de leurs diplômés. Transférer des pouvoirs et de l'argent aux communes et aux régions, c'est la [décentralisation].
Un vrai équilibre demande aussi des [routes] : sans elles, une usine ne s'installera pas à Bertoua.
+ mosquée ; centralisation ~ Centraliser, c'est tout décider dans la capitale. ; vingt ~ Trois millions et trois millions, sur vingt-six : fais le calcul. ; unique
G Le bureau du recensement prépare un dossier sur les villes. | Calcule et règle la valeur.
Douala et Yaoundé : 6,5 millions sur 26 en 2020 : part => 25 % | 0 100 5
Taux d'urbanisation de 60 %, 30 millions d'habitants : citadins, en millions => 18 | 0 40 1
Yaoundé : 650 000 habitants en 1987, 3 250 000 en 2020 : multipliés par => 5 | 0 20 1
Croissance de 5 % par an : temps de doublement (70 ÷ taux) => 14 ans | 0 100 1
Accroissement urbain 5 %, dont 2,5 % naturel : part des arrivées => 50 % | 0 100 5
180 km de rues, 45 km bitumés : part bitumée => 25 % | 0 100 5
# L'économie camerounaise
@ g03 L'agriculture, l'élevage et la pêche se transforment
= g0-agropastoral De la tradition à la modernisation
i Trois transformations de l'agriculture : un outillage amélioré, de nouvelles techniques culturales, de nouvelles cultures et variétés.
i L'élevage et la pêche évoluent aussi : insémination artificielle, fourrage cultivé, vaccination, moteurs, glace, pisciculture.
i Freins : crédit rare, pistes coupées, intrants chers, terres sans titre, insécurité, aléas du climat.
T Dans un village de la Mvila et un autre du Mayo-Danay, tout ne change pas en même temps. | Range chaque transformation.
Un meilleur outillage :: une charrue tirée par deux bœufs ; une motopompe au bord du mayo ; un séchoir solaire pour les fèves ; une décortiqueuse à riz
De nouvelles techniques culturales :: alterner coton, maïs et niébé ; semer sous un couvert de paille ; enfouir du compost au pied des plants
De nouvelles cultures ou variétés :: du soja vendu aux provendiers ; un maïs récolté en trois mois ; des avocatiers greffés
Élevage et pêche modernisés :: une vache croisée par insémination ; du poisson gardé dans la glace dès la pirogue ; du fourrage conservé pour mars
B Productions en 2023, en milliers de tonnes arrondies à 20, d'après le rapport économique joint au budget de l'État pour 2025 : coton graine, 400 ; huile de palme, 40 de plus que le coton ; riz paddy, 60 de moins que le coton ; cacao, 320 ; poisson, 240 ; banane d'exportation, 20 de moins que le poisson ; lait, 180. | Règle chaque production.
Coton graine = 400
Huile de palme = 440
Riz paddy = 340
Cacao = 320
Poisson = 240
Banane export = 220
Lait = 180
G Taux d'évolution = (valeur d'arrivée - valeur de départ) ÷ valeur de départ × 100. Cette formule revient chaque année au baccalauréat. | Calcule et règle la valeur.
Bovins : de 3 000 000 à 3 150 000 têtes : évolution => 5 % | -50 50 1
Porcins : de 500 000 à 600 000 têtes : évolution => 20 % | -50 50 1
Coton : de 400 000 à 300 000 tonnes : évolution => -25 % | -50 50 1
Rendement du coton : de 1 600 à 1 280 kg/ha : évolution => -20 % | -50 50 1
Cacao : 300 000 t, dont 90 000 transformées sur place : part => 30 % | 0 100 5
Coton : 200 000 ha à 1 300 kg/ha : production, en milliers de t => 260 | 0 500 10
R Une innovation ne sert que si elle répond à un vrai problème. | Relie chaque problème à sa solution technique.
le coton a épuisé le champ => une rotation avec le niébé, qui rend de l'azote au sol
l'herbe manque aux vaches en mars => des fosses d'ensilage remplies en septembre
la vache locale donne deux litres de lait => l'insémination avec une race laitière
la pourriture noircit les cabosses => des plants résistants et une taille plus aérée
le poisson s'abîme avant la vente => des caisses de glace et une chambre froide
les rejets de plantain sont rares => la multiplication de plants à partir de fragments de tige
la houe ne suffit plus à préparer la terre => une charrue attelée, achetée en groupe
= g0-role-etat L'État et les politiques agricoles
i L'État forme, encadre, finance, protège et construit : recherche (IRAD), sociétés de développement (SODECOTON, SEMRY), installation de jeunes (AFOP), routes, prix, douanes.
i Depuis la libéralisation des années 1990, des entreprises et des coopératives achètent et exportent à sa place.
i Le plan d'import-substitution 2024-2026 vise à remplacer une partie du riz, du maïs, du blé, de l'huile de palme, du poisson et du lait importés.
F La politique agricole camerounaise a connu l'encadrement, puis la libéralisation, puis le retour des grands plans. | Place chaque étape en face de sa date.
1971 @ La SEMRY développe le riz irrigué autour de Yagoua
1973 @ La « révolution verte » est lancée à Buea
1974 @ La SODECOTON reçoit la charge de la filière coton
1991 @ L'office public qui achetait cacao et café est dissous
1994 @ Le franc CFA est dévalué de moitié
2009 @ Le document de stratégie pour la croissance paraît
2020 @ La Stratégie nationale 2030 (SND30) prend le relais
2024 @ Le plan d'import-substitution agropastoral démarre
R Un organisme, une mission : connaître quelques sigles rend un devoir plus précis. | Relie chaque organisme à son rôle.
l'IRAD => la recherche agronomique : il crée et teste des variétés
la SODECOTON => l'encadrement des planteurs et l'achat du coton graine
la SEMRY => les rizières irriguées de la plaine du Logone
le programme AFOP => la formation et l'installation de jeunes agriculteurs
l'ONCC => le contrôle de la qualité du cacao et du café exportés
la CDC => de grandes plantations publiques dans le Sud-Ouest
le projet PRODEL => des points d'eau et des pâturages pour les éleveurs
X Un pays qui sait cultiver le manioc achète pourtant à l'étranger presque tout son blé. | Complète le texte avec les étiquettes.
Le pain est entré dans les habitudes des [villes], or le blé pousse mal sous un climat chaud et humide. Le pays l'[importe] donc de Russie, de France ou du Canada.
Quand une guerre ou une sécheresse frappe ces fournisseurs, le prix du pain [monte] et l'État doit intervenir.
Première réponse : [mélanger] au blé une part de farine locale de manioc, de patate ou de maïs. Deuxième réponse : tester des variétés de blé sur les hauteurs [fraîches] de l'Adamaoua.
Mais un agriculteur ne changera de culture que s'il est sûr de [vendre] sa récolte à un prix correct.
+ exporte ~ Exporter, c'est vendre à l'étranger. ; brûler ; marécageuses ~ Le blé craint l'excès d'eau et de chaleur. ; prêter
S Dans une filière, l'État n'agit pas seul : coopératives, entreprises et familles agissent aussi. | Dans chaque phrase, touche l'action de l'État.
{Une coopérative loue un hangar à Bafia}, tandis que [le ministère goudronne la piste].
[Le gouvernement supprime la taxe sur les tracteurs], {et une banque privée ouvre un guichet}.
{Des planteurs forment leurs voisins} ; [l'IRAD fournit de nouvelles semences].
[La douane relève le droit sur l'huile importée], {ce qui réjouit une huilerie de Douala}.
{Un exportateur achète les fèves}, mais [l'ONCC contrôle leur qualité avant le départ].
{Une famille plante trois hectares}, après que [le service du cadastre a borné sa terre].
@ g04 L'industrie, l'énergie et les échanges
= g0-industrie Une industrie à construire
i Branches : extractive (pétrole, gaz, bauxite, fer), agro-industrie (sucre, boissons, huile, cacao), métallurgie de l'aluminium, matériaux, bois, textile. L'industrie représentait environ 22 % du PIB en 2024 (Banque de France).
i Atouts : énergie hydraulique, matières premières, ports, marché de la CEMAC. Obstacles : coupures, coût du crédit, contrebande, petite taille du marché, transports.
i Transformer sur place crée de la valeur ajoutée et des emplois. Valeur ajoutée = valeur produite - achats nécessaires.
T Les épreuves demandent souvent de présenter des types d'industries. | Range chaque activité.
Industrie extractive :: des plates-formes au large de Rio del Rey ; du gaz liquéfié devant Kribi ; du fer à extraire près de Mbalam
Agro-industrie :: une sucrerie à Mbandjock ; des brasseries à Douala ; du beurre de cacao dans la zone industrielle de Bonabéri ; une huilerie au milieu des palmiers
Métallurgie et matériaux :: des lingots d'aluminium à Édéa ; des tôles laminées ; une cimenterie à Figuil
Bois et textile :: une scierie près de Bertoua ; du contreplaqué ; du coton filé et tissé à Garoua
O L'aluminium d'Édéa illustre une industrie ouverte sur le monde. | Range les étapes, de la mine étrangère à la case.
une mine d'un autre pays extrait la bauxite > une usine étrangère tire de la bauxite une poudre blanche, l'alumine > un navire décharge l'alumine au port de Douala > un train ou un camion apporte l'alumine à Édéa > le courant de la Sanaga transforme l'alumine en aluminium liquide > l'aluminium liquide est coulé en lingots et en plaques > un laminoir étire les plaques en tôles > un couvreur pose les tôles sur une maison
X À Minim-Martap, dans l'Adamaoua, le sous-sol contient l'un des grands gisements de bauxite d'Afrique. Pourquoi a-t-il dormi si longtemps ? | Complète le texte avec les étiquettes.
Le minerai est connu depuis la fin des années 1950, mais il se trouve à plusieurs centaines de kilomètres de la [mer]. Une matière lourde et peu chère supporte mal un long [transport].
Il fallait donc un chemin de fer [rénové], un terminal portuaire et des wagons.
Il fallait aussi des [capitaux] : ouvrir une mine coûte des centaines de milliards de francs, à rembourser même quand les [cours] s'effondrent.
Enfin, exporter le minerai [brut] rapporte peu. Fabriquer l'alumine sur place demanderait beaucoup d'[électricité], que le pays peine encore à fournir.
+ frontière ~ L'enjeu est d'embarquer le minerai sur un navire. ; raffiné ~ Un produit raffiné rapporte davantage. ; pêcheurs ; soleil
G Un économiste suit un produit du champ à l'usine et note où se crée la richesse. | Calcule et règle la valeur.
1 kg de coton graine donne 400 g de fibre : fibre tirée de 1 000 kg => 400 kg | 0 1000 10
Pagne vendu 6 000 F, achats de tissu et d'encre 3 500 F : valeur ajoutée => 2500 F | 0 6000 100
Fèves achetées 3 000 F, pâte vendue 4 200 F : valeur ajoutée, en % de l'achat => 40 % | 0 100 5
8 h de travail par jour, 2 h de coupure : temps perdu => 25 % | 0 100 5
PIB de 30 800 milliards de F, industrie 22 % : valeur, en milliards => 6800 | 0 10000 100
Meuble : bois 20 000 F, vendu 100 000 F : valeur multipliée par => 5 | 0 20 1
= g0-transports-echanges Transports et échanges entre régions
i En 2025, le Cameroun comptait près de 122 000 km de routes, dont environ 10 600 km bitumés (9 %). Les corridors Douala-N'Djamena et Douala-Bangui desservent aussi les pays enclavés.
i Les régions sont complémentaires : bœufs, oignons et céréales descendent du nord ; produits industriels, plantain et bois circulent en sens inverse.
i Les marchés frontaliers font vivre des villes entières, mais une partie de ce commerce échappe aux statistiques et à la douane.
C Au baccalauréat 2022, il fallait montrer le rôle des marchés frontaliers. Kousseri fait face à N'Djamena ; Mbaïmboum touche à la fois le Tchad et la Centrafrique ; Garoua-Boulaï est sur la route de Bangui ; Kyé-Ossi regarde le Gabon et la Guinée équatoriale ; Amchidé, à l'extrême nord, touche une ville nigériane. | Place chaque marché.
Kousseri @ 15.03 12.08
Mbaïmboum @ 15.4 7.6
Garoua-Boulaï @ 14.55 5.88
Kyé-Ossi @ 11.34 2.18
Amchidé @ 14.12 11.2
R Chaque région vend aux autres ce qu'elle produit le mieux. | Relie chaque région à un envoi typique.
l'Extrême-Nord => des sacs d'oignons et de mil
l'Adamaoua => des bœufs sur pied chargés dans des wagons
l'Ouest => des camions de choux, de carottes et de pommes de terre
le Littoral => du ciment, des boissons et des pièces détachées
l'Est => des planches et des madriers
le Centre => des régimes de plantain et des bâtons de manioc
B Principaux partenaires du Cameroun en 2024, en % de la valeur échangée, arrondis d'après l'INS. Il vend aux Pays-Bas, 19, à l'Inde, 10, et à l'Italie, 6. Il achète à la Chine, 22, à l'Inde, 7, et à la Belgique, 1 de moins qu'à l'Inde. | Règle la part de chaque partenaire.
Vers Pays-Bas = 19
Vers l'Inde = 10
Vers l'Italie = 6
De Chine = 22
De l'Inde = 7
De Belgique = 6
G Un transitaire et un fonctionnaire des travaux publics comparent leurs dossiers. Données arrondies de 2024 et 2025. | Calcule et règle la valeur.
10 600 km bitumés sur 122 000 : part, environ => 9 % | 0 100 1
2 100 km bitumés sur 6 000 prévus de 2020 à 2030 : avancement => 35 % | 0 100 5
Ventes aux six voisins 245, achats 197 milliards de F : excédent => 48 | 0 200 1
Tchad : 139 milliards sur 245 vendus aux voisins : part, environ => 57 % | 0 100 1 | 1
Douala-N'Djamena, 1 800 km à 450 km par jour : durée => 4 jours | 0 30 1
Camion arrêté 30 min à chacun des 12 contrôles : temps perdu => 6 h | 0 24 0.5
@ g05 Tourisme et intégration régionale
= g0-tourisme Le tourisme, un potentiel à valoriser
i Potentialités : plages, volcans, parcs, chutes, chefferies, fêtes, artisanat, cuisine. Le pays s'est donné le nom d'« Afrique en miniature ».
i Importance : devises, emplois, débouchés pour les paysans et les artisans, meilleure connaissance entre Camerounais.
i Freins : insécurité dans plusieurs zones, coût du voyage, routes, accueil, promotion. Leviers : visa simplifié, formation, sites entretenus, tourisme intérieur, écotourisme.
T Un devoir en trois parties : ce que l'on possède, ce qui bloque, ce que l'on propose. | Range chaque élément du dossier.
Potentialité :: une cascade qui tombe dans l'océan ; un palais royal transformé en musée ; des lamantins dans un grand lac ; une course annuelle sur un volcan
Frein :: un vol intérieur annulé sans prévenir ; des gouvernements étrangers déconseillent certaines régions ; un site célèbre, sans toilettes ni guide ; une nuit d'hôtel plus chère que dans le pays voisin
Stratégie :: un visa demandé en ligne ; une école hôtelière dans chaque grande région ; des tarifs réduits pour les classes en voyage ; une part des entrées versée au village
G Une école de tourisme fait travailler ses étudiants sur des cas chiffrés. | Calcule et règle la valeur.
Recettes : 580 millions d'euros en 2019, 380 en 2020 : baisse, environ => 34 % | 0 100 1 | 1
40 chambres, 30 occupées : taux d'occupation => 75 % | 0 100 5
200 visiteurs à 5 000 F, 20 % pour le village : part, en milliers de F => 200 | 0 1000 10
Séjour de 300 000 F, dont 180 000 versés à une agence étrangère : part restante => 40 % | 0 100 5
Un emploi direct en crée deux autres : emplois au total pour 50 postes => 150 | 0 500 10
1 million de visiteurs par an, 60 % viennent en 6 mois : arrivées par mois, en milliers => 100 | 0 200 5
X À Ebodjé, près de Campo, des villageois protègent les tortues marines avec l'aide de chercheurs. | Complète le texte avec les étiquettes.
Autrefois, la tortue finissait en ragoût et ses œufs au marché. Aujourd'hui, un guide emmène les visiteurs sur la plage, la nuit, en [silence], pour observer la ponte.
Le visiteur dort chez l'[habitant] et mange le poisson du jour. L'argent reste donc en grande partie au [village].
C'est de l'[écotourisme] : la nature rapporte plus vivante que [morte].
L'équilibre est fragile. Trop de lampes, trop de bruit ou trop de monde feraient [fuir] les tortues. Il faut donc [limiter] les groupes et respecter les saisons.
+ pondre ; vacarme ~ Le bruit effraie l'animal. ; doubler ; casino
O Une commune de l'Ouest veut vivre un peu mieux de sa chute d'eau et de sa chefferie. | Range les étapes du projet.
la commune recense ses sites et ses fêtes > une étude vérifie que le projet n'abîme pas le milieu > les habitants discutent l'étude et votent le projet > la commune cherche l'argent du projet voté > des ouvriers tracent le sentier et bâtissent l'accueil > des jeunes apprennent le métier de guide sur le sentier terminé > les premiers visiteurs arrivent et donnent leur avis > la commune corrige les défauts signalés par les visiteurs
= g0-integration La CEMAC et l'intégration régionale
i La CEMAC, créée en 1994, réunit six États : Cameroun, Centrafrique, Congo, Gabon, Guinée équatoriale, Tchad. Elle a une monnaie, une banque centrale (BEAC) et un tarif extérieur commun.
i Le Cameroun pèse environ 42 % du PIB de la CEMAC (2024), mais les pays membres font moins de 5 % de leur commerce entre eux.
i Obstacles : routes insuffisantes, économies peu complémentaires, contrôles et tracasseries, égoïsmes nationaux, insécurité. Solutions : corridors, usines communes, application réelle des textes.
T Le bilan de l'intégration se fait en trois colonnes. | Range chaque constat.
Réalisation :: une même monnaie de Libreville à N'Djamena ; un seul droit de douane pour les produits venus du dehors ; une Bourse régionale à Douala ; un pont entre Yagoua et Bongor
Obstacle :: six pays qui vendent surtout du pétrole ou du bois brut ; un camion fouillé vingt fois entre deux capitales ; un commerçant refoulé malgré la libre circulation ; une ligne aérienne qui oblige à passer par l'Europe
Solution :: publier et punir les abus aux postes de contrôle ; répartir les usines entre les pays membres ; relier les réseaux électriques voisins
B Commerce transfrontalier du Cameroun en 2024, en milliards de FCFA arrondis à 5, d'après l'INS. Ventes informelles : Tchad, 110 ; Nigeria, 65 ; Centrafrique, 40 de moins que le Nigeria ; Guinée équatoriale, 10 ; Gabon, la moitié de la Guinée équatoriale. Ventes déclarées : 140 vers le Tchad, 30 vers la Centrafrique. | Règle chaque barre.
Inf. Tchad = 110
Inf. Nigeria = 65
Inf. RCA = 25
Inf. G. équat. = 10
Inf. Gabon = 5
Décl. Tchad = 140
Décl. RCA = 30
V Les sigles et les mots de l'intégration doivent être maniés avec précision. | Complète chaque phrase.
La banque centrale commune, installée à Yaoundé, est la [BEAC].
La commission qui surveille les banques de la zone est la [COBAC].
Le franc CFA garde une valeur fixe par rapport à l'[euro].
Un même droit de douane pour les produits du dehors s'appelle le [tarif] extérieur commun.
Plus vaste que la CEMAC, la [CEEAC] s'étend du Tchad à l'Angola.
Un accord vise un marché unique pour toute l'Afrique : la [ZLECAf].
Présenter les mêmes comptes et limiter la dette, c'est respecter les critères de [convergence].
+ dollar ~ La valeur du dollar change chaque jour par rapport au franc CFA. ; CEDEAO ~ La CEDEAO réunit des pays d'Afrique de l'Ouest. ; mondialisation ; plafond
G Pour garder une monnaie solide, les États de la CEMAC surveillent leurs comptes : inflation de 3 % au plus, dette publique de 70 % du PIB au plus. | Calcule et règle la valeur.
Dette d'un État : 95 % du PIB : points au-dessus du plafond => 25 | 0 100 5
Inflation de 4,5 % : points au-dessus du plafond => 1.5 | 0 10 0.5
PIB de 30 000 milliards, dette de 12 000 : dette en % du PIB => 40 % | 0 100 5
Commerce total 200, dont 8 avec des membres : part intérieure => 4 % | 0 50 1
Produit de 10 000 F venu d'Asie, taxe de 20 % : prix à l'arrivée => 12000 F | 0 20000 500
Le même produit fabriqué au Gabon et vendu au Cameroun, sans taxe => 10000 F | 0 20000 500
# La mondialisation
@ g06 Les ressorts de la mondialisation
= g0-acteurs Facteurs et acteurs de la mondialisation
i La mondialisation est la mise en relation croissante des économies, des sociétés et des cultures du monde.
i Facteurs : révolution des transports (conteneur, avion), télécommunications, baisse des droits de douane, circulation des capitaux.
i Acteurs : firmes multinationales, États, organisations internationales (OMC, FMI, Banque mondiale), diasporas, ONG, mais aussi réseaux criminels.
F Le monde a rétréci par à-coups : à chaque invention, des distances se sont effacées. | Place chaque étape en face de sa date.
1858 @ Un premier câble télégraphique traverse l'Atlantique
1869 @ Le canal de Suez ouvre la route courte vers l'Asie
1914 @ Le canal de Panama relie deux océans
1956 @ Un navire américain transporte des conteneurs
1962 @ Le satellite Telstar transmet des images de télévision
1969 @ Premier vol du Boeing 747, l'avion gros-porteur
1991 @ Le Web s'ouvre au public
2002 @ Le câble sous-marin SAT-3 dessert Douala
T Qui fait tourner le monde ? Des acteurs aux intérêts parfois opposés. | Range chaque action selon son acteur.
Une firme multinationale :: fabriquer dans dix pays et vendre dans cent ; placer son siège là où l'impôt est faible ; afficher le même logo à Lagos et à Lima
Un État :: signer un accord de pêche avec son voisin ; relever ses droits de douane sur l'acier ; délivrer ou refuser un visa
Une organisation internationale :: juger un conflit commercial entre deux gouvernements ; prêter de l'argent à un pays en échange de réformes ; surveiller les règles du commerce de 166 pays
Une ONG ou une diaspora :: vacciner des enfants grâce à des dons privés ; envoyer chaque mois de l'argent au village ; dénoncer une mine polluante par une campagne en ligne
O Un téléphone vendu à Bafoussam a fait plusieurs fois le tour du monde. | Range les étapes de sa fabrication.
des ingénieurs dessinent le modèle en Californie > des fournisseurs achètent le cobalt extrait au Congo > une raffinerie chinoise purifie le cobalt acheté > une usine coréenne fabrique des batteries avec le cobalt purifié > des ouvriers assemblent les batteries, les écrans et les puces > un avion emporte les appareils assemblés vers Dubaï > un grossiste de Dubaï revend les appareils à un commerçant camerounais > une boutique de Bafoussam expose le téléphone en vitrine
X Une simple boîte de métal a changé le commerce plus que bien des traités. | Complète le texte avec les étiquettes.
Avant 1956, on chargeait les navires sac par sac : un cargo restait des jours, voire des semaines, à [quai].
Le [conteneur] a tout simplifié : une grue le soulève du camion et le pose sur le navire, sans l'ouvrir. Comme ses dimensions sont les [mêmes] partout, il passe aussi sur un [train].
Le coût du transport s'est effondré. Envoyer une chemise d'Asie en Afrique ne représente plus qu'une petite [part] de son prix.
Les usines peuvent donc s'éloigner de leurs clients : la baisse du coût du transport a permis les [délocalisations].
Revers : quand un seul [canal] se bouche, comme Suez en mars 2021, des centaines de navires attendent.
+ secret ; différentes ~ Il faudrait alors une grue par pays. ; hausse ; volcan
= g0-flux Les flux de la mondialisation
i Cinq familles de flux : marchandises, capitaux, informations, services, personnes. Les capitaux et les informations circulent presque librement ; les personnes, beaucoup moins.
i Plus de 80 % du volume des marchandises voyage par mer, entre quelques grandes façades portuaires et par des passages obligés.
i Avantages : marchés, technologies, investissements, prix. Inconvénients : dépendance, concurrence, crises qui se propagent, pollution, fuite des cerveaux et des capitaux.
W Les routes maritimes passent par quelques portes étroites. Gibraltar sépare l'Europe de l'Afrique ; Panama coupe l'Amérique centrale ; Ormuz ferme le golfe Persique ; Malacca sépare la Malaisie de Sumatra ; le cap de Bonne-Espérance contourne l'Afrique par le sud. | Place chaque passage.
Gibraltar @ -5.5 36
Panama @ -79.7 9
Malacca @ 100.5 3.5
Ormuz @ 56.5 26.5
Le Cap @ 18.5 -34.3
B Trafic des ports de conteneurs en 2024, en millions de conteneurs de 20 pieds, arrondi à un nombre pair : Shanghai, 52 ; Singapour, 10 de moins ; Ningbo, 40 ; Shenzhen, 34 ; Qingdao, 30 ; Busan, en Corée, 24 ; Rotterdam, premier port d'Europe, 14 ; Tanger Med, premier port d'Afrique, 10. | Règle le trafic de chaque port.
Shanghai = 52
Singapour = 42
Ningbo = 40
Shenzhen = 34
Qingdao = 30
Busan = 24
Rotterdam = 14
Tanger Med = 10
R Un flux n'est pas toujours une marchandise. | Relie chaque terme à la situation qui l'illustre.
l'investissement direct étranger => un groupe turc bâtit une usine à Douala
le transfert de fonds => une infirmière de Montréal paie la scolarité de ses neveux à Mbouda
le commerce en ligne => un lycéen commande une calculatrice livrée depuis la Chine
l'externalisation => un centre d'appels de Yaoundé répond aux clients d'une société belge
la spéculation => des titres sont achetés puis revendus en quelques secondes
le commerce équitable => une coopérative de cacao reçoit un prix minimum garanti
le tourisme international => des retraités allemands passent une semaine au Kenya
S Une épreuve zéro demandait les avantages et les inconvénients de la mondialisation pour un pays en développement. | Dans chaque phrase, touche l'inconvénient.
{Le téléphone relie le planteur aux marchés}, mais [le cours du café s'effondre sans prévenir].
[Les poulets congelés ruinent les éleveurs], {tandis que les ménages paient moins cher}.
{Une usine étrangère recrute mille personnes} ; [elle part dès que les salaires montent].
[Les meilleurs médecins sont recrutés ailleurs], {même si leurs envois aident les familles}.
{La diaspora investit dans l'immobilier}, alors que [des bénéfices filent vers des paradis fiscaux].
{Les étudiants suivent des cours en ligne}, or [les langues locales y sont absentes].
@ g07 Les pôles de l'économie mondiale
= g0-foyers-moteurs Les foyers moteurs
i La Triade (Amérique du Nord, Europe occidentale, Asie de l'Est) concentre l'essentiel des échanges, des sièges de firmes et de la recherche. La Russie pèse surtout par ses matières premières et son armée.
i Points communs : grandes métropoles, façades maritimes, capitaux, main-d'œuvre qualifiée, marché intérieur riche.
i Fragilités : vieillissement, dette, dépendance énergétique, rivalités commerciales, inégalités internes.
B Exportations de marchandises en 2023, en centaines de milliards de dollars arrondies, d'après l'ONU : Chine, 34 ; États-Unis, 20 ; Allemagne, 3 de moins que les États-Unis ; Japon, France et Italie, 7 chacun ; Corée du Sud, 6 ; Afrique du Sud, 1. | Règle les exportations de chaque pays.
Chine = 34
États-Unis = 20
Allemagne = 17
Japon = 7
France = 7
Italie = 7
Corée du Sud = 6
Afrique du Sud = 1
W La nuit, les foyers moteurs brillent en chapelets de villes. De Boston à Washington, sur l'Atlantique ; autour de Londres et du Rhin ; de Tokyo à Osaka ; dans le delta de la rivière des Perles, près de Hong Kong ; dans la baie de San Francisco ; Moscou commande un foyer plus isolé. | Place chaque foyer.
San Francisco @ -122 37.6
Boston-Wash. @ -74.5 40.5
Rhin-Londres @ 5 51
Moscou @ 37.6 55.8
Tokyo-Osaka @ 137.5 35
Perles @ 113.5 22.8
T Trois foyers, trois visages de la puissance économique. | Range chaque élément dans le foyer qui convient.
Amérique du Nord :: la bourse de Wall Street ; le dollar ; les géants du numérique de la Silicon Valley ; un accord entre Washington, Ottawa et Mexico
Union européenne :: un marché unique de 27 États ; une banque centrale à Francfort ; des avions Airbus construits par plusieurs pays ; le port de Rotterdam
Asie de l'Est :: la zone économique de Shenzhen ; des groupes coréens présents dans l'électronique et les navires ; une agglomération de 33 millions d'habitants autour de Tokyo ; des usines en flux tendu inventées chez Toyota
X En moins de cinquante ans, la Chine est passée d'un pays rural et pauvre au rang de deuxième économie du monde. | Complète le texte avec les étiquettes.
En 1978, Deng Xiaoping lance les réformes : les paysans peuvent vendre une partie de leur récolte et des zones [spéciales] accueillent les firmes étrangères sur la [côte].
Des dizaines de millions de ruraux partent travailler dans les usines : ce sont les [mingong], une main-d'œuvre peu payée.
En 2001, l'entrée à l'[OMC] ouvre aux produits chinois les marchés du monde entier. Depuis 2013, le pays finance des ports et des voies ferrées à l'étranger : les nouvelles [routes] de la soie.
Aujourd'hui, les salaires montent et la population [diminue]. La Chine mise donc sur la recherche, les batteries et les voitures [électriques].
+ explose ~ La population chinoise recule depuis 2022. ; montagne ~ Les ports sont au bord de la mer. ; mandarins ; FAO
= g0-emergents Les pays émergents
i Un pays émergent connaît une croissance forte et durable, s'industrialise, exporte des produits de plus en plus élaborés et pèse davantage dans la politique mondiale.
i Les BRICS (Brésil, Russie, Inde, Chine, Afrique du Sud) se sont élargis en 2024 et 2025, notamment à l'Égypte, à l'Éthiopie, à l'Iran, aux Émirats arabes unis et à l'Indonésie.
i Limites : inégalités très fortes, pauvreté persistante, dépendance aux matières premières ou aux capitaux étrangers, pollution.
F Un sigle inventé par un banquier est devenu une organisation. | Place chaque étape en face de sa date.
2001 @ L'économiste Jim O'Neill invente le sigle BRIC
2009 @ Premier sommet des quatre pays, en Russie
2011 @ L'Afrique du Sud participe à son premier sommet
2014 @ Le groupe décide de créer sa banque de développement
2023 @ À Johannesburg, le groupe invite de nouveaux pays
2024 @ L'Égypte et l'Éthiopie deviennent membres
2025 @ L'Indonésie rejoint le groupe
R Chaque pays émergent a sa spécialité, et parfois sa faiblesse. | Relie chaque pays à son portrait économique.
le Brésil => premier producteur de café et de canne à sucre, constructeur d'avions
le Mexique => des milliers d'usines d'assemblage tournées vers le voisin du nord
l'Inde => des logiciels, des médicaments et 1,4 milliard d'habitants
l'Afrique du Sud => de l'or, du platine et l'économie la plus industrialisée de son continent
l'Indonésie => un archipel riche en nickel et en huile de palme
le Viêt Nam => un nouvel atelier qui attire des usines quittant la Chine
l'Argentine => les céréales et la viande de la Pampa
S Un pays peut briller à l'exportation et laisser une partie de son peuple dans l'ombre. | Dans chaque phrase, touche la limite de l'émergence.
{São Paulo aligne ses tours}, mais [au moins un habitant sur dix y vit en favela].
[Le tiers des travailleurs sud-africains est sans emploi], {dans l'économie la plus équipée d'Afrique}.
{L'Inde envoie une sonde sur la Lune} ; [des millions de paysans restent très pauvres].
{Le Mexique exporte des voitures}, or [leurs brevets appartiennent à des firmes étrangères].
[L'air de Delhi rend malade en hiver], {alors que la croissance dépasse 6 % par an}.
{L'Indonésie raffine son nickel}, tandis que [ses forêts reculent].
G Une croissance forte change un pays en une génération. Pour le temps de doublement, divise 70 par le taux. | Calcule et règle la valeur.
Croissance de 7 % par an : le PIB double en => 10 ans | 0 100 1
Croissance de 2 % par an : le PIB double en => 35 ans | 0 100 1
PIB doublé en 10 ans, puis encore en 10 ans : multiplié par => 4 | 0 20 1
Exportations : 300 de produits bruts, 200 de produits industriels : part industrielle => 40 % | 0 100 5
Le dixième le plus riche reçoit 45 sur 100, le plus pauvre 1 : rapport => 45 | 0 100 1
Brésil : 212 millions d'habitants, 8,5 millions de km² : densité, environ => 25 hab./km² | 0 200 1
@ g08 L'Afrique dans le monde, la méthode du baccalauréat
= g0-afrique-monde L'Afrique et le Cameroun face à la mondialisation
i L'Afrique réalise environ 3 % des exportations mondiales (3,3 % en 2024 selon Afreximbank) alors qu'elle compte près d'un habitant du monde sur cinq.
i Elle vend surtout des produits bruts et commerce peu avec elle-même : environ 14 % de ses échanges déclarés en 2024.
i Pistes : transformer sur place, appliquer la ZLECAf, négocier ensemble, former, relier ports, routes et réseaux.
A Quelques villes africaines servent de portes sur le monde. Tanger, au Maroc, a le premier port à conteneurs du continent ; Le Caire touche Suez ; Lagos est la capitale économique du Nigeria ; Nairobi accueille des agences de l'ONU ; Johannesburg possède la plus grande bourse d'Afrique ; Dakar est la pointe ouest du continent. | Place chaque ville.
Tanger @ -5.8 35.7
Le Caire @ 31.2 30
Lagos @ 3.4 6.5
Nairobi @ 36.8 -1.3
Johannesburg @ 28 -26.2
Dakar @ -17.4 14.7
B Investissements étrangers reçus en 2024, en dizaines de milliards de dollars arrondies à un nombre pair, d'après la CNUCED : pays développés, 64 ; Asie en développement, 60 ; Amérique latine, 16 ; Afrique, 10. À eux seuls, les États-Unis ont reçu 28, la Chine 12 et l'Égypte 4. | Règle chaque barre.
P. développés = 64
Asie = 60
Am. latine = 16
Afrique = 10
États-Unis = 28
Chine = 12
Égypte = 4
G Un exposé convaincant chiffre la place de l'Afrique. Données arrondies de 2024. | Calcule et règle la valeur.
97 milliards d'investissements sur 1 509 dans le monde : part, environ => 6 % | 0 100 1
Égypte : 47 des 97 milliards reçus par l'Afrique : part, environ => 48 % | 0 100 1 | 1
1,5 milliard d'Africains sur 8,2 milliards d'humains : part, environ => 18 % | 0 100 1
Sur 100 dollars de commerce africain, 14 entre Africains : avec le reste du monde => 86 % | 0 100 1
1 t de fèves : 5 000 dollars, en chocolat : 20 000 : valeur multipliée par => 4 | 0 20 1
Prix du cacao : de 10 000 à 5 000 dollars la tonne : baisse => 50 % | 0 100 5
X Conclusion d'une copie de baccalauréat sur le Cameroun et la mondialisation. | Complète le texte avec les étiquettes.
Le Cameroun participe à la mondialisation, mais surtout comme fournisseur de produits [bruts] et comme marché pour des produits finis.
Pour mieux en profiter, il peut d'abord [transformer] son cacao, son bois et son coton : la valeur [ajoutée] resterait dans le pays.
Il doit ensuite former des techniciens et les [retenir], car un ingénieur parti ne fait pas tourner une usine de Douala.
Il gagnerait aussi à négocier avec ses voisins : une communauté de plusieurs dizaines de millions de clients pèse plus qu'un pays [isolé].
Enfin, la contrebande et la [corruption] découragent les entreprises honnêtes : sans règles appliquées, aucun de ces efforts ne portera ses [fruits].
+ gaspiller ; luxueux ~ Le pays vend des matières premières, pas des objets de luxe. ; élargi ~ C'est le pays seul qui pèse peu. ; prudence
= g0-methode Croquis, graphiques, tableaux et paragraphe
i Graphique : des bâtons pour comparer, une courbe pour une évolution, un cercle pour les parts d'un total (1 % = 3,6°), une pyramide pour les âges. Toujours un titre, des axes nommés, une unité, une source.
i Commenter : nature et source du document, idée générale, faits chiffrés, explication, limites.
i Croquis : légende organisée, aplats pour les surfaces, lignes et flèches pour les flux, points pour les villes, noms écrits à l'horizontale.
G Au baccalauréat, un diagramme circulaire se prépare par le calcul : 100 % valent 360°. | Calcule et règle la valeur.
Une part de 25 % : angle => 90 ° | 0 360 5
Une part de 40 % : angle => 144 ° | 0 360 2
Lagdo : 72 MW sur un total de 720 MW : angle => 36 ° | 0 360 2
Échelle de 1 cm pour 5 millions : longueur du bâton pour 30 millions => 6 cm | 0 20 0.5
Une part de 120° dans un cercle : pourcentage, environ => 33 % | 0 100 1 | 1
Densités de 10 à 200 : hauteur du plus grand bâton à 1 cm pour 25 => 8 cm | 0 20 0.5
T Un mauvais choix de graphique rend un bon tableau illisible. | Range chaque série de données sous la représentation la plus adaptée.
Une courbe :: la population du pays de 1960 à 2024 ; le cours du cacao mois après mois ; la production de volaille de 2005 à 2015
Des bâtons :: la densité de quatre régions la même année ; le nombre d'immigrés dans dix pays ; la puissance de cinq barrages
Un cercle :: les parts des sources dans l'électricité produite ; la répartition de cent emplois par secteur ; la part de chaque région dans le troupeau national
Une carte à plages de couleurs :: les climats du Cameroun ; l'étendue de la forêt dense ; les zones agricoles du pays
S Un correcteur annote des croquis et des graphiques. | Dans chaque phrase, touche l'erreur de méthode.
{Le titre est clair}, mais [la légende mélange les villes, les climats et les fleuves].
[Les axes ne portent aucune unité], {alors que la courbe est bien tracée}.
{Les couleurs sont soignées} ; [le désert est en vert et la forêt en rouge vif].
{Le candidat cite trois chiffres} ; [l'année et la source manquent].
[L'échelle change au milieu de l'axe], {ce qui rend la fin de la courbe trompeuse}.
{La carte montre les ports}, mais [les flux maritimes sont dessinés par des points].
{Le constat est juste}, or [le candidat recopie le tableau sans rien expliquer].
P Un bon paragraphe suit un fil : une idée, une explication, un exemple, un bilan. Les mots de liaison t'aident à le retrouver. | Remets chaque paragraphe dans l'ordre.
D'abord, le Littoral est la région la plus dense. > En effet, le port y attire des usines et des bureaux. > Ainsi, Douala dépassait trois millions d'habitants en 2020. > La densité s'explique donc ici par l'économie.
Le document 1 est un tableau. > Publié par l'INS, il porte sur l'année 2024. > On y lit que les achats dépassent largement les ventes. > Cet écart s'appelle un déficit commercial. > Il s'explique surtout par la vente de produits bruts.
La Sanaga est d'abord une source d'énergie. > Son débit et ses chutes ont permis de bâtir plusieurs barrages. > Celui de Nachtigal, par exemple, atteint 420 MW. > Cette électricité fait tourner les usines d'Édéa et de Douala. > Le fleuve est donc un moteur de l'industrie.
Le tourisme reste pourtant fragile. > Certaines zones sont en effet déconseillées aux voyageurs. > À cette insécurité s'ajoute le prix élevé des billets d'avion. > Pour surmonter ces deux obstacles, il faut agir sur la sécurité et sur les tarifs.
Certes, la mondialisation ouvre des marchés aux planteurs. > Mais elle les soumet aussi à des prix décidés ailleurs. > Entre 2024 et 2025, par exemple, le cacao a battu des records, puis reculé. > Pour réduire ce risque, les planteurs peuvent varier leurs cultures. > En somme, l'ouverture profite à ceux qui s'y préparent.
Trois villes dominent ce croquis : Douala, Yaoundé et Garoua. > La première est reliée aux deux autres par un figuré en ligne. > Ce trait représente les axes de transport. > Plus il est épais, plus le trafic est important.
`, { classe: { curriculum: "CM-FR", level: "TERMINALE" } });
