import { fiches } from "../cep/fiches";

export const GEOGRAPHIE_2NDE = fiches("GEOGRAPHY", String.raw`
# Représenter et comprendre la Terre
@ g01 La carte, outil du géographe
= g2-carte-topo Lire une carte topographique
i Une carte est une image réduite, plane et conventionnelle d'une partie de la Terre. Elle porte un titre, une légende, une échelle, une orientation et une source.
i Distance réelle = distance sur la carte × dénominateur de l'échelle. Au 1/50 000, 1 cm vaut 500 m ; au 1/200 000, 1 cm vaut 2 km.
i Une courbe de niveau relie des points de même altitude. L'équidistance est l'écart entre deux courbes voisines ; des courbes serrées indiquent une forte pente. Pente en % = dénivelé ÷ distance × 100.
G Avant de tracer une piste vers son village, un ingénieur calcule sur deux cartes, au 1/50 000 et au 1/200 000. | Calcule et règle la valeur.
Carte au 1/50 000 : 7 cm entre deux ponts => 3.5 km | 0 20 0.5
Carte au 1/200 000 : 6 cm entre deux villages => 12 km | 0 40 1
14 km à dessiner au 1/200 000 : longueur sur la carte => 7 cm | 0 20 0.5
Équidistance 40 m, 5 intervalles montés : dénivelé => 200 m | 0 500 20
Dénivelé de 200 m sur 2 000 m de distance : pente => 10 % | 0 50 1
Sur une autre carte, 4 cm valent 1 km : dénominateur, en milliers => 25 | 0 250 5
S Des élèves de Seconde commentent un extrait de carte topographique de la région de Dschang. | Dans chaque phrase, touche la conclusion fausse.
{Les courbes sont très serrées} : [la pente est donc douce].
{Deux courbes voisines portent 1 400 et 1 440} : [l'équidistance est de 80 m].
{Des courbes fermées vont de 1 500 (bord) à 1 640 (centre)} : [c'est une cuvette].
{La rivière coule vers le sud} : [l'altitude augmente donc vers le sud].
{La carte est au 1/50 000} : [un centimètre y vaut cinq kilomètres].
{La flèche du nord pointe vers le haut} : [l'est se trouve donc à gauche].
{La légende donne au vert le sens de « forêt »} : [ce vert indique une basse altitude].
O Une coupe topographique montre le relief de profil, comme si l'on tranchait la colline au couteau. | Range les étapes de sa construction.
choisir sur la carte les extrémités A et B de la coupe > poser une bande de papier le long de la ligne AB > marquer sur la bande chaque courbe coupée et son altitude > tracer un axe vertical assez haut pour la plus forte altitude relevée > placer la bande sous l'axe horizontal du graphique > pointer chaque altitude au-dessus de sa marque > relier les points par une ligne souple > écrire le titre, l'orientation et les échelles sur la coupe finie
T Sur un croquis, la forme du signe dépend de la forme de l'objet. On dessine ici le Cameroun entier sur une page de cahier. | Range chaque objet selon le figuré qui lui convient.
Figuré ponctuel :: la ville de Bertoua ; le port de Kribi ; le sommet du mont Cameroun ; l'aéroport de Garoua
Figuré linéaire :: la voie ferrée Douala-Ngaoundéré ; le cours de la Sanaga ; la frontière avec le Gabon ; l'oléoduc Tchad-Cameroun
Figuré de surface :: la forêt dense ; le domaine du climat sahélien ; les fortes densités de l'Ouest ; le bassin cotonnier
= g2-localisation Localiser : coordonnées, projections, satellites
i La latitude se compte depuis l'équateur (0 à 90° nord ou sud), la longitude depuis le méridien de Greenwich (0 à 180° est ou ouest). Un degré de latitude vaut environ 111 km.
i La Terre tourne de 15° par heure : on ajoute des heures vers l'est, on en retire vers l'ouest.
i Toute projection déforme. Mercator garde les angles mais grossit les terres proches des pôles ; Peters garde les surfaces mais étire les formes. Un SIG superpose des couches d'informations.
W Cinq équipes de recherche partagent leurs coordonnées : Yaoundé 4° N, 12° E ; Pékin 40° N, 116° E ; Ottawa 45° N, 76° O ; Brasília 16° S, 48° O ; Canberra 35° S, 149° E. | Place chaque capitale. Le long pointillé du milieu est l'équateur, les deux autres sont les tropiques.
Yaoundé @ 11.5 3.9
Pékin @ 116.4 39.9
Ottawa @ -75.7 45.4
Brasília @ -47.9 -15.8
Canberra @ 149.1 -35.3
G Le Cameroun vit à l'heure GMT + 1. Une hôtesse prépare ses correspondances. | Calcule et règle la valeur.
Il est 12 h à Yaoundé : heure à Tokyo (GMT + 9) => 20 h | 0 24 1
Il est 12 h à Yaoundé : heure à New York en hiver (GMT - 5) => 6 h | 0 24 1
Écart de 75° de longitude : écart d'heure solaire => 5 h | 0 12 1
Départ de Yaoundé à 10 h, 13 h de vol : heure à Pékin (GMT + 8), le lendemain => 6 h | 0 24 1
Kousseri 12° N, Ambam 2° N : distance nord-sud, à 111 km par degré => 1110 km | 0 2000 10
Une ville à 30° N, une autre à 15° S : écart en latitude => 45 ° | 0 180 5
R Un géographe choisit son outil selon la question qu'il se pose. | Relie chaque outil à ce qui le caractérise.
la projection de Mercator => conserve les angles : les marins y tracent leur cap
la projection de Peters => conserve les surfaces : l'Afrique y retrouve sa vraie taille
la projection centrée sur le pôle Nord => sert de fond au drapeau de l'ONU
le récepteur GPS => calcule sa position grâce à plusieurs satellites
l'image satellite => montre d'un seul coup l'étendue d'un feu ou d'une crue
le système d'information géographique => superpose des couches de données sur un même territoire
la photographie aérienne => couvre une région par bandes d'images prises d'un avion
X Après une forte crue de la Bénoué, une commune veut savoir où interdire de construire. | Complète le texte avec les étiquettes.
Un technicien parcourt les quartiers touchés : son [GPS] enregistre la position de chaque maison. Une image [satellite], prise le jour de la crue, montre l'étendue de l'eau.
Sur l'ordinateur, il superpose ces informations comme des feuilles transparentes : ce sont les [couches] du système d'information géographique.
Le logiciel compare la limite de l'eau et l'[altitude] du terrain, puis colorie les zones [inondables].
La carte finale porte une [légende] qui explique chaque couleur. Elle aide à prendre une [décision], mais ne la prend pas : c'est le conseil municipal qui vote.
+ boussole ~ La boussole indique le nord, elle n'enregistre pas une position. ; volcaniques ; sécheresse ; longitudes
@ g02 Une planète active
= g2-structure-terre La structure interne du globe
i On connaît l'intérieur du globe par les ondes des séismes : leur vitesse change brusquement au Moho (base de la croûte), vers 2 900 km (base du manteau) et vers 5 150 km (limite du noyau interne).
i La croûte continentale est épaisse (environ 35 km, jusqu'à 70 km sous les montagnes) et granitique ; la croûte océanique est mince (5 à 10 km), basaltique et plus dense.
i La lithosphère, rigide, comprend la croûte et le haut du manteau. Elle repose sur l'asthénosphère, plus chaude et ductile.
L Les ondes sismiques servent d'échographie à la planète : elles révèlent des enveloppes emboîtées. | Pose chaque enveloppe à sa place.
globe-terrestre
+ atmosphère ; hydrosphère ; fosse océanique
R Chaque enveloppe a sa composition et son comportement. | Relie chaque enveloppe ou limite à sa description.
la croûte continentale => riche en granite, épaisse d'environ 35 km, et bien plus sous les montagnes
la croûte océanique => basaltique, mince de 5 à 10 km, renouvelée aux dorsales
la lithosphère => couche rigide découpée en plaques
l'asthénosphère => partie ductile du manteau, sur laquelle glissent les plaques
le noyau externe => métal liquide où naît le champ magnétique
le noyau interne => boule de fer restée solide malgré plus de 5 000 °C
le Moho => limite entre la croûte et le manteau
G Le rayon de la Terre est d'environ 6 370 km ; les forages les plus profonds dépassent à peine 12 km. | Calcule ou règle la valeur.
Profondeur de la limite entre manteau et noyau => 2900 km | 0 7000 50
Profondeur de la limite entre noyau externe et noyau interne => 5150 km | 0 7000 50 | 1
Rayon 6 370 km, noyau à partir de 2 900 km : rayon du noyau => 3470 km | 2000 4000 10 | 1
25 °C en surface, 30 °C de plus par km : température à 3 km => 115 °C | 0 200 5
Onde à 8 km/s : temps pour parcourir 400 km => 50 s | 0 100 5
Croûte de 70 km sous l'Himalaya, 35 km ailleurs : épaisseur en plus => 35 km | 0 100 5
S Un scientifique sépare toujours ce qu'il observe de ce qu'il en déduit. | Dans chaque phrase, touche l'observation.
[Certaines ondes disparaissent au-delà de 2 900 km], {car le noyau externe est liquide}.
{Les plaques bougent encore}, puisque [deux balises GPS s'écartent de 2 cm par an].
[Au fond d'une mine, la roche est à 50 °C], {car l'intérieur du globe est chaud}.
[Les ondes accélèrent vers 35 km de profondeur], {car la roche y devient plus dense}.
{Le noyau est sans doute riche en fer}, car [le globe a une densité de 5,5 et le granite de 2,7].
[Une lave rejette des morceaux de péridotite], {roche venue du manteau}.
{La croûte s'épaissit sous les montagnes} : [les ondes n'y atteignent le Moho qu'à 70 km].
= g2-plaques De la dérive des continents aux plaques
i En 1912, Alfred Wegener affirme que les continents formaient un seul bloc, la Pangée, avant de s'écarter. Ses preuves : forme des côtes, fossiles, roches et traces de glaciers semblables.
i Depuis les années 1960, la tectonique des plaques explique ce mouvement : une douzaine de grandes plaques rigides se déplacent de quelques centimètres par an.
i Trois mouvements : divergence (dorsales, rifts), convergence (subduction, collision), coulissage (failles).
F Il a fallu un demi-siècle pour que l'idée de Wegener, d'abord rejetée, devienne une théorie acceptée. | Place chaque étape en face de sa date.
1912 @ Wegener expose l'idée de la dérive des continents
1915 @ Son livre sur l'origine des continents et des océans paraît
1930 @ Wegener meurt au Groenland, sans avoir convaincu
1962 @ Hess propose que les fonds océaniques s'élargissent
1963 @ Vine et Matthews lisent l'aimantation des fonds marins
1965 @ Wilson décrit les failles entre plaques qui coulissent
1968 @ Le Pichon calcule le mouvement de six grandes plaques
1977 @ Une carte mondiale des fonds, de Heezen et Tharp, paraît
L Au large du Chili, une plaque lourde s'enfonce sous une plaque plus légère : c'est la subduction. | Légende la coupe.
subduction
+ dorsale ; noyau interne ; glacier
T Le mouvement de deux plaques décide des paysages et des catastrophes à leur frontière. | Range chaque fait selon le mouvement.
Divergence :: le fond de l'Atlantique s'élargit ; le rift est-africain se creuse ; du basalte neuf sort d'une dorsale ; l'Islande se fend peu à peu
Convergence :: le fond du Pacifique plonge sous les Andes ; l'Inde soulève l'Himalaya ; une fosse de 11 km borde les Mariannes ; des volcans explosifs s'alignent au Japon
Coulissage :: la faille de San Andreas secoue la Californie ; la faille nord-anatolienne traverse la Turquie ; deux plaques frottent sans créer ni détruire de croûte
W Chaque lieu illustre une frontière de plaques. L'Islande est posée sur la dorsale atlantique ; la Californie borde le Pacifique nord ; les Andes longent l'Amérique du Sud ; le rift est-africain traverse le Kenya ; l'Himalaya ferme l'Inde au nord ; le Japon est à l'est de l'Asie. | Place chaque lieu.
Islande @ -18.5 64.8
Californie @ -120 36.5
Andes @ -70 -20
Himalaya @ 85 28
Japon @ 138.5 36.5
Rift @ 36 0.5
# Le relief de la Terre
@ g03 Roches et forces internes
= g2-roches Les trois familles de roches
i Une roche magmatique naît d'un magma refroidi : lentement en profondeur (roche plutonique, à cristaux visibles, comme le granite) ou vite en surface (roche volcanique, comme le basalte).
i Une roche sédimentaire naît de dépôts tassés et cimentés, souvent en couches : grès, argile, calcaire, houille.
i Une roche métamorphique est une roche transformée par la chaleur et la pression, sans fondre : le granite donne du gneiss, le calcaire du marbre, le grès du quartzite.
T Dans la salle de géographie, une collection attend d'être étiquetée. | Range chaque échantillon dans sa famille.
Magmatique plutonique :: un granite rose à gros cristaux ; un gabbro sombre et grenu ; une diorite grise à cristaux visibles
Magmatique volcanique :: le basalte du mont Cameroun ; la pouzzolane de Djoungo ; une pierre ponce qui flotte
Sédimentaire :: le grès de Garoua ; une argile rouge à briques ; un calcaire plein de coquilles ; la houille noire
Métamorphique :: le gneiss des collines de Yaoundé ; le marbre de Bidzar ; un quartzite très dur ; un micaschiste en feuillets
O Une roche n'est jamais éternelle : elle peut changer plusieurs fois de famille. | Range l'histoire, du granite au quartzite.
un massif de granite affleure au soleil > l'eau et la chaleur désagrègent le granite en grains de sable > la pluie emporte les grains de sable vers une rivière > la rivière dépose le sable au fond d'un bassin > de nouvelles couches recouvrent et tassent le sable > un ciment naturel soude les grains de sable en grès > le grès s'enfonce et subit chaleur et pression > le grès recristallise en quartzite
V Le vocabulaire des roches est précis : un mot de travers et l'explication s'écroule. | Complète chaque phrase.
Une roche née du refroidissement d'un magma est [magmatique].
Les cristaux du granite se voient à l'œil nu : sa structure est [grenue].
Les couches superposées d'un grès s'appellent des [strates].
Une coquille conservée dans un calcaire est un [fossile].
Chauffé et comprimé sans fondre, le calcaire devient du [marbre].
Le granite, chauffé et comprimé, devient du [gneiss], reconnaissable à ses bandes claires et sombres.
La transformation d'une boue molle en roche dure est la [diagenèse].
+ cratères ; éruption ~ L'éruption fait sortir la lave, elle ne durcit pas la boue. ; liquide ; pétrole
R Les carrières et les mines du Cameroun vivent des roches. | Relie chaque roche à son emploi.
la pouzzolane des cônes volcaniques => un ajout broyé dans les usines de ciment
le marbre de Bidzar => des carreaux polis pour les halls et les tombes
le gneiss concassé => le ballast, lit de pierres sous les rails
l'argile des bas-fonds => des poteries et des briques cuites
le sable de rivière => le mortier, une fois mêlé au ciment et à l'eau
la bauxite de l'Adamaoua => l'aluminium, après une longue transformation
= g2-seismes-volcans Séismes, volcans et risques
i Un séisme naît au foyer, quand une faille cède. L'épicentre est le point de la surface situé juste au-dessus. La magnitude mesure l'énergie libérée, l'intensité mesure les effets.
i Un volcan à lave fluide est effusif ; un volcan à lave visqueuse est explosif. Au Cameroun, volcans et lacs de cratère s'alignent sur la Ligne du Cameroun, loin des bords de plaque.
i Risque = aléa (le phénomène) × enjeux (les personnes et les biens exposés). On réduit surtout l'exposition.
L Sous une colline tranquille, une cassure ancienne bouge d'un seul coup : la secousse part de là et gagne la surface. | Légende la coupe du séisme.
seisme
+ cratère ; dorsale ; coulée de lave
C De l'Atlantique aux monts Mandara, une ligne de volcans anciens ou actifs traverse le pays. Du sud au nord : le mont Cameroun, toujours actif ; le Manengouba et ses deux lacs ; le mont Oku ; le Tchabal Mbabo, dans l'Adamaoua ; les pitons du pays kapsiki, près du Nigeria. | Place chaque massif.
mont Cameroun @ 9.17 4.22
Manengouba @ 9.83 5.03
mont Oku @ 10.5 6.2
Tchabal Mbabo @ 12.05 7.25
pitons kapsiki @ 13.6 10.5
T En avril 1999, une coulée du mont Cameroun a coupé la route littorale près de Bakingili. Un tel événement s'analyse avec trois mots. | Range chaque élément.
Aléa (le phénomène) :: une coulée de lave qui avance ; une secousse de magnitude 5 ; une pluie de cendres ; un gaz mortel qui s'échappe d'un lac de cratère
Enjeux (ce qui est exposé) :: un village au pied du volcan ; une raffinerie au bord de la mer ; des plantations sur les cendres fertiles ; une route très fréquentée
Prévention :: une station de sismographes ; une carte des zones dangereuses ; un tuyau qui dégaze le lac Nyos ; un exercice d'évacuation au lycée
G Les ondes P arrivent les premières, les ondes S ensuite : leur retard donne la distance du séisme. | Calcule et règle la valeur.
Ondes P à 6 km/s : temps pour parcourir 120 km => 20 s | 0 60 1
Ondes S à 3 km/s : temps pour parcourir 120 km => 40 s | 0 60 1
Ondes P en 10 s, ondes S en 20 s : retard des ondes S => 10 s | 0 60 1
Magnitude 6 au lieu de 5 : amplitude des ondes multipliée par => 10 | 0 100 5
Lave à 200 m par heure : temps pour atteindre une route à 3 km => 15 h | 0 48 1
Mont Cameroun : années entre les éruptions de 1982 et de 1999 => 17 ans | 0 50 1
@ g04 L'érosion et les formes du relief
= g2-erosion L'érosion et les glissements de terrain
i L'érosion comprend trois temps : l'altération ou l'arrachement, le transport, puis l'accumulation. L'altération est mécanique (la roche éclate) ou chimique (l'eau transforme ses minéraux).
i Agents : eau de pluie, rivières, vent, glaciers, mer. L'eau est le principal, même dans beaucoup de régions sèches.
i Un glissement de terrain réunit une pente, un sol gorgé d'eau et souvent une faute humaine : talus taillé, arbres coupés, maisons mal placées.
T Un grain de sable du lac Tchad a peut-être commencé sa vie dans les monts Mandara. | Range chaque fait selon l'étape de l'érosion.
Altération sur place :: l'alternance de chaud et de froid fait éclater un bloc ; l'eau change peu à peu les feldspaths en argile ; une racine élargit une fissure ; une croûte rouge se détache du granite
Transport :: un mayo charrie du sable en août ; l'harmattan soulève une poussière fine ; un glacier porte des blocs sur son dos
Accumulation :: un delta gagne sur la mer ; du limon recouvre la plaine après la crue ; une dune grandit derrière un buisson ; un cône de débris se forme au pied d'une falaise
R Chaque agent signe son œuvre par une forme. | Relie chaque agent à la forme qu'il laisse.
une rivière qui s'enfonce => une vallée en V ou des gorges
un glacier de montagne => une vallée en U, au fond large
le vent chargé de sable => un rocher en champignon, usé à la base
les vagues au pied d'une falaise => une arche, puis un pan de côte effondré
l'eau qui dissout le calcaire => des grottes et des gouffres
le ruissellement sur un versant nu => des ravines parallèles
l'altération du granite sous climat chaud => un chaos de grosses boules
X Dans la nuit du 28 au 29 octobre 2019, un versant s'est effondré à Ngouache, un quartier de Bafoussam : plus de quarante personnes ont péri. Un professeur explique comment un tel versant cède. | Complète le texte avec les étiquettes.
Tout commence par des jours de [pluie]. L'eau s'[infiltre] dans un sol épais et argileux, qui devient lourd et glissant.
Plus la [pente] est forte, plus la masse est attirée vers le bas. Si des habitants ont taillé le pied du versant pour bâtir, ils ont supprimé son [appui].
Si les arbres ont été coupés, plus aucune [racine] ne retient la terre.
Pour éviter un nouveau drame, il faut interdire ces terrains à la construction, [drainer] l'eau par des fossés et [reboiser] le haut du versant.
+ sécheresse ~ Un sol sec est plus léger et glisse moins. ; évapore ~ L'eau qui s'évapore n'alourdit pas le sol. ; irriguer ~ Irriguer ajouterait de l'eau. ; lave
G L'érosion semble lente, mais elle se compte. | Calcule et règle la valeur.
Averse de 60 mm sur 1 hectare : volume d'eau tombé => 600 m³ | 0 2000 50
Versant nu : 40 t de terre perdues par ha, couvert : 2 t. Terre sauvée sur 5 ha => 190 t | 0 400 5
Falaise qui recule de 50 cm par an : recul en 30 ans => 15 m | 0 50 1
Dune qui avance de 15 m par an : temps pour atteindre un puits à 120 m => 8 ans | 0 30 1
Un centimètre de sol formé en 200 ans : temps pour 30 cm => 6000 ans | 0 10000 100
Ravin creusé de 25 cm par an : profondeur après 8 ans => 2 m | 0 10 0.5
= g2-formes-relief Reliefs des continents et des océans
i Plaine : terrain plat où les rivières coulent presque à la surface. Plateau : terrain plat entaillé de vallées. Montagne : fortes pentes et fort dénivelé.
i Les continents réunissent des socles anciens et usés (Afrique, Canada), des bassins sédimentaires et des chaînes récentes (Andes, Alpes, Himalaya).
i Sous la mer : plateau continental (jusque vers 200 m), talus, plaine abyssale (4 000 à 6 000 m), dorsales et fosses (près de 11 000 m aux Mariannes).
B Le plus haut sommet de chaque continent, arrondi à 500 m et donné en centaines de mètres : l'Everest (Asie), 90 ; l'Aconcagua (Amérique du Sud), 20 de moins ; le Denali (Amérique du Nord) et le Kilimandjaro (Afrique), 60 chacun ; l'Elbrouz (Europe), 5 de moins que le Kilimandjaro ; le mont Vinson (Antarctique) et le Puncak Jaya (Océanie), 50 chacun. | Règle la hauteur de chaque sommet.
Everest = 90
Aconcagua = 70
Denali = 60
Kilimandjaro = 60
Elbrouz = 55
Mont Vinson = 50
Puncak Jaya = 50
O Un navire de recherche quitte Kribi vers l'ouest et sonde le fond jusqu'au milieu de l'Atlantique. | Range les formes dans l'ordre où il les rencontre.
la plage de Kribi > le plateau continental, peu profond > le talus continental, en forte pente > le glacis de sédiments, au pied du talus > la plaine abyssale, plate et sombre > les flancs de la dorsale océanique > le fossé d'effondrement, au sommet de la dorsale
S Le relief naît de deux forces : l'une construit depuis l'intérieur de la Terre, l'autre use depuis l'extérieur. | Dans chaque phrase, touche la force interne.
[Le choc entre l'Inde et l'Asie] soulève l'Himalaya, {que les glaciers rabotent}.
{Les pluies usent lentement} l'Adamaoua, porté à mille mètres par [un soulèvement ancien].
[Des éruptions répétées] ont bâti le mont Cameroun, {où les torrents creusent des ravins}.
{Des rivières élargissent} le fossé du Rift, né d'[une cassure de la croûte].
[Une faille] a fait monter ce bloc, {puis le vent a émoussé ses arêtes}.
{Le gel fait éclater} les sommets des Andes, nés de [la plongée d'une plaque].
W Les reliefs les plus élevés sont jeunes à l'échelle de la Terre. Les Rocheuses longent l'ouest de l'Amérique du Nord, les Andes celui de l'Amérique du Sud ; les Alpes sont en Europe ; l'Himalaya est au nord de l'Inde ; la fosse des Mariannes, le point le plus profond des mers, est dans le Pacifique, au sud du Japon. | Place chaque relief.
Rocheuses @ -113 46
Andes @ -70 -22
Alpes @ 10 46.3
Himalaya @ 86 28
Mariannes @ 142.2 11.4
# Climats, eaux, sols et milieux vivants
@ g05 L'atmosphère et les climats
= g2-circulation La circulation de l'atmosphère
i Le Soleil chauffe plus l'équateur que les pôles. L'air chaud monte (basses pressions équatoriales), redescend vers 30° de latitude (hautes pressions subtropicales, régions sèches).
i Le vent va des hautes vers les basses pressions. La rotation de la Terre le dévie vers sa droite dans l'hémisphère nord, vers sa gauche dans l'hémisphère sud.
i Facteurs du climat : latitude, altitude, éloignement de la mer, courants marins, relief, végétation.
O L'air de la zone chaude tourne en boucle, comme l'eau d'une marmite. | Range les étapes, à partir de l'équateur.
le Soleil chauffe fortement la surface près de l'équateur > l'air équatorial, chaud et humide, s'élève > la vapeur d'eau se condense et de fortes pluies tombent > l'air d'altitude, devenu sec, s'écarte vers les tropiques > l'air sec redescend vers 30° de latitude > de hautes pressions et un ciel clair s'installent vers 30° > les alizés repartent vers l'équateur, près du sol > les alizés des deux hémisphères se rejoignent
X Au Cameroun, deux masses d'air se disputent le ciel : c'est la clé des saisons. | Complète le texte avec les étiquettes.
En janvier, l'anticyclone du [Sahara] envoie vers le sud un vent sec et chargé de poussière, l'[harmattan].
En juillet, le continent surchauffé devient une zone de [basses] pressions. Il attire l'air humide de l'anticyclone de [Sainte-Hélène], centré sur l'Atlantique sud.
En franchissant l'équateur, ce vent est dévié vers la [droite] et prend le nom de [mousson].
Le contact entre les deux masses d'air s'appelle le front [intertropical]. Il monte jusqu'à l'extrême nord du pays en août, puis redescend vers la côte : les pluies le suivent.
+ gauche ~ Dans l'hémisphère nord, la déviation se fait vers la droite. ; hautes ~ Un sol très chaud fait monter l'air : la pression y baisse. ; Groenland ; polaire
R Deux villes de même latitude peuvent avoir des climats très différents. | Relie chaque facteur à son effet.
la latitude => plus on va vers le pôle, plus les rayons du Soleil arrivent inclinés
l'altitude => il fait plus frais à Buea qu'à Limbé, pourtant voisine
l'éloignement de la mer => à Irkoutsk, 36 °C séparent janvier de juillet
un courant marin chaud => les ports de Norvège restent libres de glace en hiver
un courant marin froid => la côte de Namibie est un désert couvert de brouillard
un relief face au vent humide => Debundscha reçoit près de dix mètres de pluie par an
une vaste forêt => les arbres rejettent de la vapeur d'eau qui entretient les pluies
W En janvier, l'hiver règne au nord. L'air froid et lourd de la Sibérie forme un anticyclone ; une dépression tourne près de l'Islande ; d'autres anticyclones se tiennent sur les Açores, au large du Portugal, près de Sainte-Hélène, dans l'Atlantique sud, et près de l'île de Pâques, dans le Pacifique sud. | Place chaque centre d'action.
Sibérie @ 100 53
Islande @ -21 63.5
Açores @ -27 37.5
Ste-Hélène @ -8 -20
Pâques @ -106 -27
= g2-zones-climatiques Zones climatiques et diagramme
i Zone chaude, entre les tropiques : climats équatorial, tropical, désertique. Zones tempérées : océanique, méditerranéen, continental. Zones froides : climat polaire. La montagne modifie tous ces climats.
i Un mois est sec quand la pluie (en mm) est inférieure au double de la température (en °C) : P < 2T.
i Commenter un diagramme : situer la station, donner le total des pluies, la moyenne et l'amplitude des températures, compter les mois secs, nommer le climat, l'expliquer.
B Amplitude thermique = mois le plus chaud - mois le plus froid. Températures moyennes arrondies, en °C : Yaoundé, 25 et 23 ; Garoua, 33 et 26 ; Paris, 21 et 5 ; Rome, 26 et 8 ; Moscou, 20 et -6 ; Irkoutsk, 18 et -18. | Règle l'amplitude de chaque ville, en °C.
Yaoundé = 2
Garoua = 7
Paris = 16
Rome = 18
Moscou = 26
Irkoutsk = 36
T Chaque latitude a ses climats, mais aussi ses paysages. | Range chaque description dans sa zone.
Zone chaude :: deux saisons des pluies, sans aucun mois frais ; une mousson d'été très arrosée, un hiver sec ; moins de 100 mm d'eau par an et des dattiers ; un mil semé dès les premières pluies de juin
Zone tempérée :: un été sec, un hiver doux et des oliviers ; de la pluie en toute saison, sans grand froid ; un hiver à -10 °C et des étés chauds et orageux ; des arbres qui perdent leurs feuilles en automne
Zone froide :: un mois le plus chaud à 5 °C ; un sol gelé en profondeur toute l'année ; une nuit qui dure plusieurs semaines ; des mousses et des lichens, aucun arbre
V Devant un diagramme, on emploie les mots exacts. | Complète chaque phrase.
Quand la courbe des pluies passe sous celle des températures, le mois est [sec].
L'écart entre le mois le plus chaud et le mois le plus froid est l'[amplitude] thermique.
De la chaleur et de fortes pluies toute l'année : le climat est [équatorial].
Un été sec, un hiver doux et pluvieux : le climat est [méditerranéen].
Très loin des mers, un hiver glacial et un été chaud : le climat est [continental].
Le climat où il tombe moins de 250 mm par an, sous un ciel brûlant, est [désertique].
Pour tracer le diagramme, 20 mm de pluie occupent la même hauteur que [10] °C.
+ altitude ~ L'altitude est la hauteur d'un lieu au-dessus de la mer. ; humide ~ La courbe des pluies serait alors au-dessus. ; océanique ~ Le climat océanique est doux et pluvieux en toute saison. ; 40
S Un bon commentaire ne se contente pas de décrire : il explique. | Dans chaque phrase, touche l'explication.
{À Garoua, il tombe environ 1 000 mm par an}, car [la mousson n'y arrive que pour quelques mois].
{Août est le mois le plus arrosé} : [le front intertropical est alors au plus nord].
[Le ciel sans nuage laisse passer tout le rayonnement], {d'où 33 °C en moyenne en avril}.
{De novembre à mars, il ne pleut presque pas}, puisque [l'harmattan souffle du Sahara].
{À Douala, l'amplitude n'est que de 3 °C} : [l'océan et la faible latitude régularisent la chaleur].
[Le golfe de Guinée fournit sans cesse de la vapeur d'eau], {et Douala reçoit 3 600 mm par an}.
@ g06 Les eaux et les sols
= g2-hydrologie Bassins, débits et régimes
i Un bassin versant est tout l'espace dont les eaux se rejoignent dans un même cours d'eau. Débit (m³/s) = section du lit (m²) × vitesse (m/s).
i Le régime est la variation du débit dans l'année : pluvial (pluies), nival (neige), glaciaire (glace), ou complexe. Hautes eaux : crue ; plus basses eaux : étiage.
i L'eau douce représente environ 2,5 % de l'eau de la planète, surtout sous forme de glace. Sous 1 700 m³ par habitant et par an, un pays connaît le stress hydrique ; sous 1 000 m³, la pénurie.
G Une équipe d'hydrologues mesure des rivières, puis compare les pays. | Calcule et règle la valeur.
Lit de 50 m de large, 2 m de profondeur, courant de 1 m/s : débit => 100 m³/s | 0 500 5
Bassin qui reçoit 1 500 mm et en évapore 1 100 : eau écoulée => 400 mm | 0 2000 50
Débit de 10 m³/s : volume passé en une heure, en milliers de m³ => 36 | 0 100 1
20 milliards de m³ par an pour 10 millions d'habitants : eau par habitant => 2000 m³ | 0 5000 100
Crue de 1 200 m³/s, étiage de 60 m³/s : rapport => 20 | 0 50 1
100 L pour toute l'eau de la planète : part de l'eau douce => 2.5 L | 0 20 0.5
T Le régime d'un cours d'eau raconte le climat de son bassin. | Range chaque cours d'eau.
Une crue, à la saison des pluies :: la Bénoué, haute en septembre, très basse en mars ; le Sénégal, gonflé à la fin de l'été ; un mayo du Diamaré, à sec sept mois sur douze ; le Logone, qui inonde ses plaines en octobre
Deux hautes eaux, sans vrai manque :: le Nyong, nourri par deux saisons des pluies ; le Congo, alimenté des deux côtés de l'équateur ; l'Ogooué, au cœur de la forêt gabonaise
Une crue de fonte, au printemps ou en été :: un torrent des Alpes, presque arrêté en janvier ; une rivière de Sibérie, en crue au dégel de mai ; le haut Rhône, gonflé en juillet par les glaciers
X Un fleuve ignore les frontières : ses riverains doivent s'entendre. | Complète le texte avec les étiquettes.
Le bassin de la Bénoué s'étend sur le Cameroun et le Nigeria. Ce qui se passe en [amont] se ressent donc en [aval].
À Lagdo, un barrage mis en service au début des années 1980 garde l'eau de la saison des pluies. Il produit de l'électricité, permet d'[irriguer] des rizières et soutient le débit d'[étiage].
Mais l'eau qui ralentit dépose son [limon] : le lac se comble peu à peu et contient moins d'eau.
Quand la crue est trop forte, il faut ouvrir les [vannes] et prévenir à temps les riverains des deux pays.
Voilà pourquoi des États créent des organismes communs, comme la Commission du [bassin] du lac Tchad, née en 1964.
+ estuaire ~ La Bénoué se jette dans le Niger, loin de la mer. ; glacier ; saler ; volcan
B Produire un aliment consomme une eau qu'on ne voit pas : arrosage, fourrage, lavage. D'après les chercheurs Mekonnen et Hoekstra, en centaines de litres par kilo, arrondies à 5 : bœuf, 155 ; porc, 60 ; poulet, 15 de moins que le porc ; œufs, 35 ; riz, 10 de moins que les œufs ; blé, 20 ; maïs, la moitié du blé ; pomme de terre, la moitié du maïs. | Règle l'eau cachée dans un kilo de chaque aliment.
Bœuf = 155
Porc = 60
Poulet = 45
Œufs = 35
Riz = 25
Blé = 20
Maïs = 10
Pomme de terre = 5
= g2-sols La formation et la dégradation des sols
i Le sol est une couche meuble et vivante, née de l'altération de la roche mère et de la décomposition des débris végétaux et animaux. Ses couches s'appellent des horizons.
i Cinq facteurs : roche mère, climat, relief, êtres vivants, temps. Au Cameroun : sols ferrallitiques (forêt), ferrugineux (savane), volcaniques (Ouest), vertisols (Diamaré), hydromorphes (bas-fonds).
i Dégradation : lessivage, érosion, tassement, cuirasse ferrugineuse, excès de sel. Remède : garder le sol couvert et lui rendre de la matière organique.
O Un sol de quelques mètres demande des milliers d'années, un engin le détruit en une heure. | Range les étapes de sa formation.
la roche mère affleure, nue > l'eau et la chaleur fissurent la roche mère > des lichens et des mousses s'installent dans les fissures > de premiers débris végétaux s'accumulent entre les cailloux > des vers et des bactéries changent les débris végétaux en humus > des herbes puis des arbustes s'enracinent dans l'humus > l'eau de pluie entraîne l'argile et le fer en profondeur > des horizons bien distincts apparaissent sur la coupe
R La couleur d'un sol en dit long sur son histoire. | Relie chaque sol à son portrait.
le sol ferrallitique => rouge, très épais, lessivé par les pluies de la zone équatoriale
le sol ferrugineux tropical => ocre, parfois durci en cuirasse, sous la savane
le vertisol, ou karal => argile du Diamaré qui gonfle sous la pluie et se fend au sec
l'andosol => sombre et fertile, né de cendres volcaniques, autour de Foumbot
le sol hydromorphe => gorgé d'eau dans un bas-fond, bon pour le riz
le podzol => cendreux et acide, sous les conifères des pays froids
le sol salé de mangrove => vaseux, baigné par la marée, difficile à cultiver
C Une carte des sols aide à choisir une culture. Au Cameroun, les vertisols entourent Maroua ; les sols ferrugineux couvrent la cuvette de la Bénoué ; les andosols se trouvent près de Foumbot ; les sols ferrallitiques dominent au sud de Yaoundé ; les sols salés suivent l'estuaire du Wouri. | Place chaque type de sol.
vertisols @ 14.5 10.6
sols ferrugineux @ 13.6 8.8
andosols @ 10.6 5.5
sols ferrallitiques @ 12.3 3
sols salés @ 9.6 3.95
S Dans une vallée du Nord-Ouest, deux façons de cultiver se côtoient. | Dans chaque phrase, touche la pratique qui abîme le sol.
{Ngwa enfouit les tiges de maïs}, alors que [son voisin brûle tout chaque année].
{L'association sème des pois après le maïs}, mais [la ferme voisine refait du maïs depuis douze ans].
[Le tracteur laboure la pente de haut en bas], {tandis que l'oncle suit la courbe de niveau}.
{Les arbres du sommet sont gardés} ; en bas, [les bœufs piétinent la même parcelle toute la saison].
[On arrose avec une eau salée sans jamais drainer], {pourtant le puits voisin donne une eau douce}.
{Le compost est prêt}, mais [on laisse la terre nue pendant les grandes pluies].
@ g07 Les écosystèmes et leur équilibre
= g2-ecosystemes Écosystèmes et grands biomes
i Écosystème = biotope (le milieu : eau, sol, climat) + biocénose (les êtres vivants) + leurs relations.
i Les producteurs (plantes) fabriquent la matière, les consommateurs la mangent, les décomposeurs la recyclent.
i Un biome est un vaste écosystème lié à un climat : forêt dense, savane, steppe, désert, forêt tempérée, taïga, toundra.
T Au bord de l'estuaire du Wouri, la mangrove est un écosystème complet. | Range chaque élément observé par un groupe d'élèves.
Biotope (le milieu) :: une eau à demi salée ; une vase pauvre en oxygène ; deux marées par jour ; une chaleur constante
Biocénose (les êtres vivants) :: des palétuviers ; des crabes violonistes ; un martin-pêcheur ; des bactéries de la vase
Relations :: les crabes creusent la vase et l'aèrent ; les racines retiennent la boue ; les feuilles mortes nourrissent les crevettes ; l'oiseau régule le nombre de petits poissons
W Chaque climat porte son biome. La toundra couvre le nord du Canada ; la prairie, le centre des États-Unis ; la forêt dense, l'Amazonie ; la steppe sèche, le Sahel ; la taïga, la Sibérie ; la forêt de mousson, l'est de l'Inde et la Birmanie. | Place chaque biome.
Toundra @ -105 67
Prairie @ -100 41
Steppe sèche @ 5 15
Forêt dense @ -62 -5
Taïga @ 105 61
Mousson @ 95 21
B Combien de matière végétale un milieu fabrique-t-il ? D'après l'écologue Whittaker, en centaines de grammes par m² et par an, arrondies : forêt dense tropicale, 22 ; forêt tempérée, 10 de moins ; savane, 9 ; taïga, 1 de moins que la savane ; terres cultivées, 7 ; prairie, 6 ; toundra et désert, 1 chacun. | Règle la production de chaque milieu.
Forêt dense = 22
Forêt tempérée = 12
Savane = 9
Taïga = 8
Terre cultivée = 7
Prairie = 6
Toundra = 1
Désert = 1
O Un champ abandonné près d'Abong-Mbang ne reste pas longtemps vide : la forêt revient par étapes. | Range les étapes de ce retour.
le cultivateur abandonne son champ > des herbes couvrent la terre nue > des arbustes dépassent les herbes > des parasoliers, arbres au bois tendre, forment une première voûte > à l'ombre des parasoliers germent des arbres au bois dur > les arbres au bois dur dépassent les parasoliers > les parasoliers meurent, faute de lumière > une forêt proche de l'ancienne occupe la parcelle
= g2-ruptures Rompre et rétablir l'équilibre
i Causes naturelles de rupture : éruption, séisme, sécheresse, inondation. Causes humaines, aujourd'hui les plus fortes : déforestation, surpêche, pollution, urbanisation, espèces introduites, gaz à effet de serre.
i Conséquences : disparition d'espèces, désertification, sols perdus, pauvreté, maladies.
i Remèdes : aires protégées, reboisement, agroforesterie, contrôle des rejets, accords internationaux. Agir sur la cause vaut mieux que soulager l'effet.
R Dans un écosystème, retirer ou ajouter un élément fait bouger tous les autres. | Relie chaque action à sa conséquence.
des chaluts raclent une zone de ponte => les jeunes poissons disparaissent avant d'avoir pu se reproduire
trop d'engrais ruisselle vers un lac => des algues prolifèrent et privent l'eau d'oxygène
la jacinthe d'eau est introduite => un tapis de plantes flottantes bloque les pirogues
un barrage est bâti sans passage => les poissons migrateurs ne remontent plus la rivière
les éléphants sont décimés => de grosses graines de la forêt ne sont plus dispersées
les brûlis reviennent tous les deux ans => l'herbe remplace peu à peu la forêt
l'océan se réchauffe et s'acidifie => les coraux blanchissent
F Depuis cinquante ans, les États signent des accords pour protéger la planète. | Place chaque accord en face de sa date.
1971 @ Convention de Ramsar sur les zones humides
1972 @ Conférence de l'ONU sur l'environnement, à Stockholm
1973 @ Convention CITES sur le commerce des espèces menacées
1987 @ Protocole de Montréal pour sauver la couche d'ozone
1992 @ Sommet de la Terre à Rio de Janeiro
1997 @ Protocole de Kyoto sur les gaz à effet de serre
2015 @ Accord de Paris : contenir le réchauffement sous 2 °C
2022 @ Accord de Kunming-Montréal : protéger 30 % des terres
S Une pompe à eau soulage un village, mais elle ne fait pas revenir la forêt. | Dans chaque phrase, touche la mesure qui s'attaque à la cause.
{On distribue du poisson importé}, et surtout [on interdit les filets à mailles trop fines].
{Des camions-citernes ravitaillent le quartier}, pendant que [l'usine installe une station d'épuration].
{La commune cure les rigoles}, mais [elle contrôle aussi la vente des sachets plastiques].
[Des foyers améliorés réduisent la consommation de bois], {et l'on achète du charbon au loin}.
{Les vétérinaires soignent un éléphant blessé} ; [des écogardes démantèlent le réseau de braconniers].
{Le village reçoit des sacs de mil}, puis [il plante des haies contre le vent qui emporte sa terre].
G Une réserve publie son bilan annuel. | Calcule et règle la valeur.
200 éléphants il y a dix ans, 150 aujourd'hui : baisse => 25 % | 0 100 5
12 hectares à reboiser, 400 plants par hectare => 4800 plants | 0 10000 100
500 arbres plantés, 400 encore vivants : taux de survie => 80 % | 0 100 5
Forêt de 900 ha : 2 % coupés chaque année => 18 ha | 0 100 1
Territoire de 100 000 km², 30 % à protéger, en milliers de km² => 30 | 0 100 5
50 ha qui captent chacun 10 t de CO₂ par an : total en 5 ans => 2500 t | 0 5000 50
# Des ressources sous pression
@ g08 L'énergie et la ville
= g2-energie Ressources naturelles et énergie
i Une ressource est un élément de la nature que l'homme sait utiliser. Une ressource de stock s'épuise (pétrole, minerai) ; une ressource renouvelable se reconstitue, parfois à condition de la ménager (bois, poisson, sol).
i Pétrole, charbon et gaz fournissent encore environ 80 % de l'énergie consommée dans le monde. Ils rejettent du dioxyde de carbone, qui renforce l'effet de serre.
i La transition énergétique combine sobriété, efficacité et énergies peu polluantes : hydraulique, solaire, éolien, géothermie, nucléaire (débattu à cause de ses déchets et de ses risques).
T Toutes les richesses naturelles ne se gèrent pas de la même façon. | Range chaque ressource.
Stock qui s'épuise :: le pétrole de Rio del Rey ; le fer de Mbalam ; le gaz du bassin de Kribi ; un gisement d'uranium
Flux qui revient toujours :: le vent des monts Mandara ; la lumière du Soleil à Maroua ; la marée de l'estuaire
Renouvelable si on la ménage :: le bois de feu de la savane ; le poisson du lac Tchad ; un sol cultivé ; l'eau d'une nappe souterraine
B D'où vient l'électricité du monde ? En 2024, sur 100 kWh produits, d'après le centre d'études Ember, valeurs arrondies : charbon, 34 ; gaz, 22 ; hydraulique, 14 ; nucléaire, 5 de moins que l'hydraulique ; éolien, 8 ; solaire, la moitié de l'hydraulique ; le reste vient d'autres sources. | Règle la part de chaque source.
Charbon = 34
Gaz = 22
Hydraulique = 14
Nucléaire = 9
Éolien = 8
Solaire = 7
Autres = 6
X Changer d'énergie ne se fait pas en appuyant sur un bouton. | Complète le texte avec les étiquettes.
En brûlant, le charbon et le pétrole rejettent du [dioxyde de carbone], un gaz qui retient la chaleur : c'est l'effet de [serre].
De plus, ces ressources sont mal réparties : près de la moitié des réserves connues de pétrole se trouvent au [Moyen-Orient]. Un pays sans gisement doit [importer] son carburant et subit chaque hausse de prix.
Le soleil et le vent sont gratuits, mais [intermittents] : la nuit, un panneau ne produit rien. Il faut donc [stocker] l'électricité dans des batteries, dont le lithium et le cobalt viennent de [mines].
Consommer moins, c'est la [sobriété] : l'énergie la moins polluante est celle qu'on n'utilise pas.
+ oxygène ~ L'oxygène ne retient pas la chaleur. ; inépuisables ~ La suite de la phrase décrit un défaut, pas une qualité. ; Groenland ; gaspillage ~ Gaspiller, c'est consommer trop.
G Un gisement a une durée de vie que l'on peut estimer. Réserves ÷ production annuelle = années restantes. | Calcule et règle la valeur.
Réserves de 60 Mt, extraction de 3 Mt par an : durée => 20 ans | 0 100 1
Même gisement, extraction doublée (6 Mt par an) : durée => 10 ans | 0 100 1
Panneau de 300 W, 5 h de soleil : énergie produite => 1.5 kWh | 0 10 0.5
10 ampoules de 60 W remplacées par des lampes de 10 W : puissance gagnée => 500 W | 0 1000 50
Chaque m³/s qui chute de 40 m donne 400 kW : puissance pour 100 m³/s => 40 MW | 0 100 5
Sur 1 000 kWh produits, 250 perdus sur les lignes : pertes => 25 % | 0 100 5
= g2-urbanisation L'urbanisation et ses effets sur le milieu
i L'urbanisation est l'augmentation de la part des habitants vivant en ville. Taux d'urbanisation = population urbaine ÷ population totale × 100.
i Selon l'ONU (2025), les grandes villes réunissent 45 % des 8,2 milliards d'humains. Une mégapole compte au moins 10 millions d'habitants : il y en avait 8 en 1975, 33 en 2025.
i Effets sur le milieu : sols rendus imperméables, inondations, îlots de chaleur, air pollué, déchets, terres agricoles perdues.
W Selon l'ONU, Jakarta (Indonésie) était en 2025 la ville la plus peuplée du monde, devant Dacca (Bangladesh) et Tokyo (Japon). Le Caire est la première d'Afrique ; São Paulo est au Brésil, New York sur la côte est des États-Unis. | Place chaque mégapole.
Jakarta @ 106.8 -6.2
Dacca @ 90.4 23.8
Tokyo @ 139.7 35.7
Le Caire @ 31.2 30
São Paulo @ -46.6 -23.5
New York @ -74 40.7
R La ville transforme le milieu, puis le milieu se rappelle à la ville. | Relie chaque cause à son effet.
le béton et le goudron couvrent la terre => l'eau de pluie ruisselle et noie les bas quartiers
les murs gardent la chaleur du jour => les nuits sont plus chaudes qu'à la campagne
des milliers de vieux moteurs tournent => des particules fines irritent les poumons
les latrines touchent les puits => l'eau de la nappe se charge de microbes
la ville avale sa ceinture maraîchère => les légumes viennent de plus en plus loin
des rigoles restent pleines d'eau sale => les moustiques s'y multiplient
B Les deux plus grandes villes du Cameroun, en centaines de milliers d'habitants arrondies (recensements, puis projection de l'INS pour 2020) : Douala, 5 en 1976, 8 en 1987, 19 en 2005 ; Yaoundé, 3 en 1976, le double en 1987, 1 de moins que Douala en 2005 ; en 2020, elles sont à égalité avec 33. | Règle chaque barre.
Douala 1976 = 5
Douala 1987 = 8
Douala 2005 = 19
Douala 2020 = 33
Yaoundé 1976 = 3
Yaoundé 1987 = 6
Yaoundé 2005 = 18
Yaoundé 2020 = 33
G Une étude d'impact commence par des calculs simples. | Calcule et règle la valeur.
12 millions de citadins sur 20 millions d'habitants : taux d'urbanisation => 60 % | 0 100 5
Taux de 45 %, population de 8,2 milliards : citadins, en milliards => 3.7 | 0 10 0.1
Ville de 20 à 25 °C la nuit, campagne voisine à 21 °C : écart maximal => 4 °C | 0 15 1
Quartier de 40 ha, dont 30 bétonnés : part imperméable => 75 % | 0 100 5
Averse de 50 mm sur 10 ha de goudron : eau ruisselée => 5000 m³ | 0 10000 100
Ville de 600 000 habitants, 0,5 kg de déchets chacun par jour => 300 t | 0 1000 10
`, { classe: { curriculum: "CM-FR", level: "SECONDE" } });
