import { fiches } from "../cep/fiches";

export const INFORMATIQUE_6E = fiches("COMPUTER_SCIENCE", String.raw`
# Environnement informatique
@ i01 L'informatique et ses machines
= i6-domaines À quoi sert l'informatique
i L'informatique est la science du traitement automatique de l'information. Le mot réunit « information » et « automatique ».
i Un ordinateur reçoit des données, les traite, puis donne un résultat : entrée, traitement, sortie.
S Toute machine informatique travaille en trois temps : entrée, traitement, sortie. | Dans chaque phrase, touche le traitement.
{Tu tapes 12 × 8}, [la calculatrice multiplie] et {l'écran affiche 96}.
{On passe le savon devant le lecteur}, [la caisse cherche son prix] et {le ticket s'imprime}.
{La cliente tape son code}, [le guichet automatique vérifie le compte] et {les billets sortent}.
{Le professeur saisit les notes}, [le logiciel calcule la moyenne], puis {le bulletin s'imprime}.
{Le capteur mesure 31 °C}, [la machine compare cette valeur à la limite], puis {une alarme sonne}.
{La caméra filme ton visage}, [le téléphone le compare à l'image enregistrée] et {l'écran se déverrouille}.
T L'informatique est entrée dans presque tous les métiers. | Range chaque usage dans son domaine.
Santé :: lire une radiographie à l'écran ; garder le dossier d'un malade ; classer les analyses du laboratoire
Commerce et banque :: éditer la facture d'une cliente ; retirer de l'argent à un guichet automatique ; suivre le stock d'une boutique
Enseignement :: projeter une leçon en classe ; calculer les moyennes des élèves ; s'exercer avec un didacticiel
Transports :: guider un chauffeur par satellite ; suivre un avion au radar ; régler les feux d'un carrefour
F Les machines à calculer sont bien plus anciennes que les ordinateurs. | Place chaque événement en face de sa date.
1642 @ Blaise Pascal commence sa machine à calculer
1843 @ Ada Lovelace publie un programme pour une machine
1946 @ L'ENIAC, ordinateur géant, est présenté au public
1962 @ Le mot « informatique » apparaît en français
1971 @ Le premier microprocesseur est mis en vente
1981 @ Le PC, ordinateur personnel, arrive dans les bureaux
1989 @ Tim Berners-Lee imagine le Web
X Un ordinateur va très vite, mais il ne pense pas à notre place. | Complète le texte.
L'ordinateur suit les [instructions] d'un programme écrit par un être humain.
On lui donne d'abord des [données], par exemple les notes d'une classe.
Il les [traite] en moins d'une seconde.
Il affiche enfin un [résultat] : la moyenne de chaque élève.
Si une note est mal [saisie], la moyenne sera [fausse] elle aussi.
+ émotions ~ Une machine n'a pas d'émotions. ; juste ; courageuse ; oublie
= i6-materiel Le matériel de l'ordinateur
i L'unité centrale traite les données. Les périphériques sont les appareils reliés à elle : ils font entrer ou sortir des informations.
i Dans le boîtier, le processeur calcule, la mémoire vive garde le travail en cours, le disque conserve les fichiers et la carte mère relie le tout.
L Voici un poste de travail complet de la salle multimédia. | Place le nom de chaque élément.
ordinateur
+ carte mère ; microphone ; clé USB
R Le technicien ouvre le boîtier : chaque composant a son travail. | Relie chaque composant à son rôle.
Le processeur => exécute les calculs et les instructions
La mémoire vive (RAM) => garde le travail en cours et se vide à l'arrêt
La mémoire morte (ROM) => contient les instructions du tout premier démarrage
Le disque dur => conserve les documents même quand la machine est éteinte
La carte mère => relie entre eux tous les composants
Le bloc d'alimentation => distribue le courant électrique
Le ventilateur => empêche le processeur de trop chauffer
T Certains appareils font entrer les informations, d'autres les font sortir, d'autres encore font les deux. | Range chaque périphérique.
Entrée seulement :: le scanner ; la webcam ; le lecteur de codes-barres ; le microphone
Sortie seulement :: le vidéoprojecteur ; les haut-parleurs ; l'imprimante simple ; l'écran ordinaire
Entrée et sortie :: l'écran tactile ~ On le touche pour donner un ordre, et il affiche la réponse. ; la clé USB ~ On y lit des fichiers et on y en écrit. ; le casque avec micro ; l'imprimante qui numérise aussi
V À Maroua, une technicienne cherche la cause de chaque panne. | Complète avec l'élément en cause.
Le pointeur ne bouge plus : la [souris] est à changer.
La machine calcule, mais rien ne s'affiche : l'[écran] est débranché.
Aucune lettre ne s'écrit quand on tape : le [clavier] est hors service.
Le boîtier brûle les doigts, puis tout s'éteint : le [ventilateur] ne tourne plus.
Tous les documents enregistrés ont disparu : le [disque dur] est mort.
La vidéo passe sans aucun son : les [haut-parleurs] sont débranchés.
Le document reste blanc à la sortie : l'[imprimante] n'a plus d'encre.
+ scanner ; microphone ; tapis
@ i02 Les logiciels et la loi
= i6-logiciels Les familles de logiciels
i Un logiciel est un ensemble de programmes. Le système d'exploitation fait fonctionner la machine ; une application sert à une tâche de l'utilisateur.
i Un utilitaire protège ou entretient la machine et ses données : antivirus, compression, sauvegarde.
T Les logiciels forment trois grandes familles. | Range chaque travail dans la famille qui s'en charge.
Système d'exploitation :: démarrer avant tous les autres programmes ; partager la mémoire entre les programmes ; reconnaître la souris que l'on branche ; ouvrir et fermer les sessions
Application :: mettre une lettre en page ; retoucher une photo ; jouer une partie d'échecs ; calculer un budget
Utilitaire :: chercher les virus ; réduire la taille d'un gros fichier ; copier les données par sécurité ; réparer un disque abîmé
S Le matériel se touche ; le logiciel, lui, ne se touche pas. | Touche le logiciel dans chaque phrase.
{Le clavier} est neuf, mais [le système d'exploitation] est ancien.
[Le navigateur] s'ouvre quand on clique avec {la souris}.
Sur {cette clé USB}, Hamidou a copié [un jeu de dames].
{Le processeur} exécute [l'antivirus] sans s'arrêter.
[Le tableur] fait l'addition et {l'écran} montre le total.
{Le disque dur} est trop plein pour recevoir [un nouveau didacticiel].
R Un bon ouvrier choisit le bon outil. | Relie chaque besoin au logiciel qui convient.
Assembler le film du défilé du 11 février => un logiciel de montage vidéo
Éclaircir une photo trop sombre => un logiciel de retouche d'images
Apprendre les tables de multiplication en s'exerçant => un didacticiel
Tracer le plan d'une maison => un logiciel de dessin technique
Écouter une chanson enregistrée => un lecteur multimédia
Regrouper dix fichiers en un seul, plus léger => un logiciel de compression
Débarrasser la machine d'un programme nuisible => un antivirus
O Le professeur installe un nouveau didacticiel au collège de Mbouda. | Remets les étapes dans l'ordre.
Vérifier que l'ordinateur est assez puissant > Télécharger le programme sur le site de son auteur > L'analyser avec l'antivirus > Lancer l'installation > Lire la licence affichée > Accepter la licence > Attendre la fin de la copie des fichiers > Ouvrir le didacticiel pour l'essayer
= i6-droits Respecter les droits des auteurs
i Un logiciel appartient à son auteur. La licence dit ce que l'on a le droit de faire : installer, copier, modifier ou partager.
i Pirater, c'est copier ou utiliser un logiciel sans autorisation. Plagier, c'est présenter comme sien le travail d'un autre.
i Un logiciel libre peut être copié, modifié et partagé légalement.
R Ces mots sont écrits sur les contrats et dans les lois. | Relie chaque mot à son sens.
La licence => contrat qui fixe les droits de l'utilisateur
Le logiciel libre => chacun peut l'étudier, le modifier et le partager
La version d'essai => gratuite, mais seulement pour quelques jours ou semaines
La contrefaçon => copie illégale vendue comme un original
Le plagiat => recopier un texte et signer à la place de l'auteur
Le droit d'auteur => protège celui qui a créé une œuvre
La clé d'activation => code remis à l'acheteur pour débloquer le logiciel
T Un logiciel ne coûte parfois rien, mais il a toujours des règles. | Range chaque action.
Permis :: acheter une licence ; installer un logiciel libre au collège ; télécharger un logiciel gratuit chez son auteur ; tester un logiciel pendant la durée d'essai ; utiliser une photo libre de droits en citant son auteur
Interdit :: copier un jeu payant pour un ami ; vendre des disques gravés sans autorisation ; fabriquer de fausses clés d'activation ; signer l'exposé d'un autre ; installer sur vingt postes une licence prévue pour un seul
X Au cybercafé de Bertoua, un inconnu propose à Carine un jeu payant, « gratuit pour toi ». | Complète le récit.
Ce jeu est vendu par son [auteur], qui vit de son travail.
L'inconnu en a une [copie] faite sans autorisation.
Carine refuse : ce programme peut contenir un [virus] et il ne recevra aucune [mise à jour].
Elle choisit plutôt un jeu [libre], que chacun peut partager légalement.
Avant de l'installer, elle lit sa [licence] jusqu'au bout.
+ imprimante ; secret ; client ; souris
S Le club informatique écrit son règlement, mais une partie de chaque règle est contraire au droit. | Touche la partie à supprimer.
{On installe des logiciels libres} et [on recopie des films payants].
{On cite ses sources}, puis [on signe les textes des autres].
[On publie la clé d'activation du collège], mais {on note les logiciels installés}.
{On achète une licence pour un poste} et [on s'en sert sur dix postes].
[On efface le nom du photographe] quand {une image illustre un exposé}.
{On prête la salle aux autres classes} et [on leur vend des jeux copiés].
@ i03 Prendre la machine en main
= i6-demarrage Brancher, allumer, éteindre
i Un port est une prise de l'ordinateur. L'USB reçoit la plupart des périphériques, VGA et HDMI l'écran, RJ45 le câble du réseau.
i On éteint par le menu « Arrêter », jamais en coupant le courant : les fichiers ouverts pourraient être abîmés.
i Assieds-toi le dos droit, l'écran à une longueur de bras, et repose tes yeux souvent.
R Chaque prise a une forme différente, ce qui évite bien des erreurs. | Relie chaque prise à ce que l'on y branche.
Port USB => une clé de stockage ou une souris récente
Port VGA, à 15 trous => un écran ancien, sans le son
Port HDMI => un écran récent, avec l'image et le son
Port RJ45 => le câble du réseau
Petite prise ronde jack => des écouteurs
Prise du bloc d'alimentation => le cordon qui apporte le courant
O En salle multimédia, on ne touche à rien avant d'avoir regardé les câbles. | Remets les moments du démarrage dans l'ordre.
Vérifier que les câbles sont branchés > Allumer le régulateur de tension > Appuyer sur le bouton de l'unité centrale > La machine teste ses composants > Le système d'exploitation se charge > L'écran demande qui se connecte > L'élève tape son mot de passe > Le bureau s'affiche
S Le corps aussi doit être bien installé devant la machine. | Touche ce qui peut faire mal au dos, aux yeux ou aux poignets.
{Rachid a une bonne chaise}, mais [son nez touche presque l'écran].
[Bih reste assise trois heures sans se lever], pourtant {la salle est bien éclairée}.
{Yaya a les pieds à plat}, mais [il se tient plié en deux].
{L'écran est à une longueur de bras}, mais [le soleil se reflète dedans].
[Flore tape les poignets tordus], alors que {son clavier est bien placé}.
{Le clavier est à la bonne hauteur}, mais [Samuel joue jusqu'à minuit].
X La sonnerie retentit à Kribi : il faut éteindre les machines sans rien abîmer. | Complète le récit.
Solange [enregistre] son devoir, puis elle [ferme] chaque logiciel ouvert.
Elle ouvre le menu principal et choisit « [Arrêter] ».
Quand l'écran est devenu [noir], elle coupe le [régulateur] de tension.
Un camarade pressé a tiré sur la [prise] : son texte non enregistré est [perdu].
+ allume ; imprimé ; blanc
= i6-clavier Le clavier et la souris
i Le clavier a quatre zones : les touches alphanumériques, les touches de fonction (F1 à F12), les touches de direction et le pavé numérique.
i Cliquer choisit, double-cliquer ouvre, glisser déplace, le clic droit ouvre un menu d'actions.
T Le clavier est partagé en zones que l'on apprend à trouver sans chercher. | Range chaque touche dans sa zone.
Touches alphanumériques :: la lettre M ; la virgule ; la barre d'espace ; la lettre W
Touches de fonction :: F1 ; F5 ; F12
Touches de direction :: la flèche vers le haut ; la flèche vers la gauche ; la flèche vers le bas
Pavé numérique, à droite :: Verr. num. ; le 5 entouré des huit autres chiffres ; l'Entrée voisine du 3
V Une touche bien choisie évite dix gestes inutiles. | Complète avec le nom de la touche.
Pour une seule majuscule, on maintient [Maj] en tapant la lettre.
Pour un titre entier en majuscules, on active [Verr. maj.] une seule fois.
Pour commencer un nouveau paragraphe, on appuie sur [Entrée].
Pour effacer la lettre placée avant le curseur, on utilise [Retour arrière].
Pour effacer la lettre placée après le curseur, on utilise [Suppr].
Pour quitter un menu sans rien choisir, on appuie sur [Échap].
+ F1 ~ F1 ouvre l'aide. ; F5 ; Verr. num. ~ Cette touche active les chiffres du pavé numérique.
R Le pointeur change de forme pour te dire ce qui est possible. | Relie chaque forme à ce qu'elle annonce.
Une flèche => tu peux choisir un objet
Une main à l'index tendu => tu es sur un lien
Une barre en forme de I => tu es sur du texte à modifier
Un cercle qui tourne => la machine travaille, attends
Une double flèche => tu peux changer la taille de la fenêtre
Un cercle barré => l'action est impossible à cet endroit
S Certains ordres se donnent à la souris, d'autres au clavier. | Touche le geste fait avec la souris.
[Double-clique] sur l'icône, puis {tape ton nom}.
{Appuie sur Entrée} ou [clique] sur OK.
[Fais glisser] le fichier vers la corbeille, puis {appuie sur Échap}.
{Maintiens Ctrl} et [fais tourner la molette] pour agrandir la page.
[Fais un clic droit] sur la photo, puis {appuie sur la flèche du bas}.
{Tape l'adresse du site}, puis [pointe] le premier lien.
@ i04 Raisonner étape par étape
= i6-chemin Trouver le plus court chemin
i Un graphe représente les lieux par des points et les routes par des liens. La longueur d'un chemin est la somme des longueurs de ses liens.
i Méthode : recenser tous les chemins possibles, calculer la longueur de chacun, choisir la plus petite.
T Cinq villages : A, B, C, D et E. Les seules routes sont A-B, B-C, C-D, A-D et D-E. | Range chaque chemin.
Possible : toutes les routes existent :: A-B-C ; A-D-E ; B-C-D-E ; C-D-A ; B-A-D ; C-B-A
Impossible : une route manque :: A-C-D ; B-D-E ; C-E-D ; B-E-A ; A-B-D ; E-C-B
G Distances entre la maison (M), le marché (P), la fontaine (F) et l'école (E) : M-P 3 km ; M-F 2 km ; P-E 4 km ; F-E 6 km ; F-P 2 km. | Règle chaque valeur demandée.
Longueur du chemin M-P-E => 7 km | 0 20 1
Longueur du chemin M-F-E => 8 km | 0 20 1
Longueur du chemin M-P-F-E => 11 km | 0 20 1
Longueur du plus court chemin de la maison à l'école => 7 km | 0 20 1
Nombre de chemins de M à E sans repasser au même lieu => 4 | 0 10 1
Différence entre le chemin le plus long et le plus court => 4 km | 0 20 1
B Une livreuse de Douala va du dépôt D au client C. Les rues : D-A 2 km, D-B 4 km, D-E 5 km, A-B 1 km, A-E 2 km, A-C 7 km, B-C 3 km, E-C 5 km. | Monte chaque barre à la longueur du chemin, en kilomètres.
D-A-C = 9
D-B-C = 7
D-A-B-C = 6
D-B-A-C = 12
D-E-C = 10
D-A-E-C = 9
D-E-A-C = 14
X Mireille veut aller de la gare de Ngaoundéré au stade en marchant le moins possible. | Complète sa méthode.
Elle dessine un [graphe] : un point pour chaque lieu, un [lien] pour chaque rue.
Elle écrit sur chaque rue sa [longueur], en mètres.
Elle recense ensuite tous les [chemins] qui mènent au stade.
Pour chacun, elle fait la [somme] des distances.
Elle retient enfin le total le plus [petit].
+ grand ; couleur ; soustraction ~ On ajoute les longueurs, on ne les retire pas.
= i6-ordonner Ordonner des tâches
i Une tâche peut dépendre d'une autre : elle ne commence que lorsque la première est finie.
i Deux tâches indépendantes peuvent se faire en même temps par deux personnes ou deux machines : on dit qu'elles sont parallèles.
O Le club journal du collège prépare son premier numéro. | Remets les tâches dans l'ordre.
Choisir les sujets du journal > Donner un sujet à chaque élève > Écrire les articles > Corriger les fautes > Mettre les articles en page > Imprimer un exemplaire d'essai > Vérifier cet exemplaire > Imprimer les deux cents exemplaires > Distribuer le journal
T Deux personnes gagnent du temps seulement si leurs tâches sont indépendantes. | Range chaque couple de tâches.
En même temps, à deux :: éplucher l'igname et balayer la cour ; taper le texte et chercher des photos ; gonfler les ballons et installer les chaises ; faire cuire le riz et mettre la table ; laver la voiture et repasser les chemises
L'une doit attendre l'autre :: puiser l'eau et faire bouillir cette eau ; écrire la lettre et corriger ses fautes ; semer le maïs et le récolter ; couper le tissu et coudre les morceaux ; graver un disque et écouter ce disque
G Pour le repas : laver le riz (5 min), puis le cuire (25 min) ; couper les légumes (10 min), puis faire la sauce (20 min) ; tout à la fin, servir (5 min). | Règle chaque durée.
Une seule tâche à la fois, durée totale => 65 min | 0 100 5
Durée pour préparer le riz seul => 30 min | 0 100 5
Durée pour préparer la sauce, légumes compris => 30 min | 0 100 5
À deux, riz et sauce en même temps, sans servir => 30 min | 0 100 5
À deux, repas complet et servi => 35 min | 0 100 5
Temps gagné en travaillant à deux => 30 min | 0 100 5
S La phrase ne raconte pas toujours les tâches dans l'ordre où elles se font. | Touche la tâche à faire en premier.
{On enfile les chaussures} après [avoir mis les chaussettes].
[Le moule est graissé] avant que {la pâte y soit versée}.
{Le toit se pose} quand [les murs sont montés].
Dès que [le fer est chaud], {la couturière repasse la robe}.
{On ferme l'enveloppe} seulement si [la lettre est dedans].
{Le gâteau est décoré} une fois que [la cuisson est finie].
# Architecture de base des matériels et des logiciels
@ i05 Garder ses données
= i6-supports Les supports de sauvegarde
i Un support magnétique (disque dur à plateaux), optique (CD, DVD) ou flash (clé USB, carte mémoire) garde les fichiers sans courant.
i La taille d'un fichier se mesure en octets. Du plus petit au plus grand : octet, kilo-octet (Ko), méga-octet (Mo), giga-octet (Go), téra-octet (To).
i Pour un calcul rapide, on prend 1 Go = 1 000 Mo.
T Un laser, un aimant ou des puces : chaque support enregistre à sa façon. | Range chaque support dans sa famille.
Support magnétique :: le disque dur à plateaux ; l'ancienne disquette ; la bande magnétique
Support optique, lu par un laser :: le CD ; le DVD ; le disque Blu-ray
Mémoire flash, faite de puces :: la clé USB ; la carte mémoire du téléphone ; le disque SSD, sans pièce qui tourne ; la carte de l'appareil photo
O Un même objet du quotidien peut peser quelques octets ou des milliers de milliards d'octets. | Range du plus petit au plus grand.
Un message de 90 octets > Une page de texte de 4 Ko > Une petite image de 200 Ko > Une photo de 3 Mo > Un CD de 700 Mo > Un DVD de 4,7 Go > Une clé de 32 Go > Un disque de 500 Go > Un disque de 2 To
G Avant de copier, on calcule la place nécessaire. Ici, 1 Go = 1 000 Mo. | Règle chaque valeur.
Photos de 4 Mo que l'on peut mettre dans 100 Mo libres => 25 photos | 0 100 1
Chansons de 5 Mo sur un CD de 700 Mo => 140 chansons | 0 200 5
Place libre sur une clé de 16 Go qui contient déjà 9 Go => 7 Go | 0 16 1
Une clé de 8 Go, convertie en Mo => 8000 Mo | 0 10000 500
Vidéos de 2 Go sur une clé de 32 Go => 16 vidéos | 0 50 1
Un dossier contient 300 Mo d'images et 250 Mo de sons => 550 Mo | 0 1000 50
S Un support mal traité peut perdre des années de travail. | Touche le geste qui met les données en danger.
{Awa range ses disques dans leur boîte}, mais [la boîte reste en plein soleil].
[Élie retire la clé pendant la copie], alors que {l'écran affiche encore une barre}.
{Le disque externe est neuf}, mais [on le fait tomber de la table].
{Le DVD est propre}, mais [Paul écrit dessus avec une pointe de compas].
{Nadia garde deux copies}, mais [elle les met dans le même sac].
[La clé trempe dans l'eau de vaisselle], même si {elle a un capuchon}.
= i6-fichiers Fichiers et dossiers
i Le nom d'un fichier a deux parties séparées par un point : le nom choisi et l'extension, qui annonce le type (.odt texte, .jpg image, .mp3 son).
i Copier laisse l'original à sa place ; couper puis coller le déplace. Un fichier supprimé va d'abord à la corbeille.
V Chaque opération sur un fichier a un nom précis dans le menu. | Complète avec le nom de l'opération.
Pour avoir un double sans perdre l'original, on choisit [Copier], puis Coller.
Pour faire passer un fichier d'un dossier à un autre, on choisit [Couper], puis Coller.
Pour remplacer « doc1 » par « exposé sur l'eau », on choisit [Renommer].
Pour envoyer à la corbeille un fichier inutile, on choisit [Supprimer].
Pour faire revenir un fichier de la corbeille, on choisit [Restaurer].
Pour garder sur le disque le texte que l'on vient de taper, on choisit [Enregistrer].
+ Imprimer ; Quitter ; Actualiser
S Pauline a rangé ses fichiers trop vite : dans chaque dossier, un intrus s'est glissé. | Touche le fichier mal rangé.
Chansons : {hymne.mp3} {berceuse.mp3} [rédaction.odt] {balafon.mp3}
Photos : {plage.jpg} [refrain.mp3] {classe.png} {marché.jpg}
Vidéos : {match.mp4} {danse.mp4} [bulletin.xlsx]
Textes : {lettre.docx} [film.mp4] {conte.odt} {résumé.txt}
Tableaux de calcul : {notes.xlsx} [logo.png] {budget.ods}
Exposés à projeter : {volcans.pptx} {forêts.odp} [tambour.mp3]
O Le fichier « volcans » se trouve dans le mauvais dossier. On veut le déplacer. | Remets les gestes dans l'ordre.
Ouvrir le dossier où se trouve le fichier > Cliquer une fois sur le fichier > Choisir Couper > Aller dans le bon dossier > Choisir Coller > Vérifier que le fichier est arrivé > Fermer la fenêtre
T Le fichier « notes » est dans le dossier Sciences. Après chaque opération, y est-il encore ? | Range chaque opération.
Il est encore dans Sciences :: le copier, puis le coller ailleurs ; l'ouvrir, puis le fermer ; l'imprimer ; en changer le nom ; le joindre à un message ; en faire une copie sur une clé
Il n'est plus dans Sciences :: le couper, puis le coller ailleurs ; le glisser dans la corbeille ; le supprimer ; le déplacer vers Géographie ; supprimer tout le dossier Sciences
@ i06 Le système d'exploitation et l'entretien
= i6-systeme Le système d'exploitation
i Le système d'exploitation gère le processeur, la mémoire, les fichiers, les périphériques et les utilisateurs. Sans lui, aucune application ne démarre.
i Une session est l'espace personnel d'un utilisateur. On l'ouvre avec un nom et un mot de passe ; on la ferme avant de partir.
R L'écran du système est fait d'éléments que l'on retrouve partout. | Relie chaque élément à sa description.
Le bureau => premier écran affiché quand la session est ouverte
Une icône => petite image qui représente un fichier ou un programme
Une fenêtre => cadre dans lequel une application travaille
Une boîte de dialogue => petit cadre qui pose une question et attend ta réponse
La barre des tâches => bande où apparaissent les programmes ouverts
Un menu => liste de commandes que l'on déroule
La corbeille => lieu où attendent les fichiers supprimés
X On compare souvent le système d'exploitation à un chef d'orchestre. | Complète le texte.
Dès l'allumage, il est chargé dans la [mémoire] vive, avant toutes les applications.
Il partage le travail du [processeur] entre les programmes ouverts.
Il range les [fichiers] sur le disque et se souvient de leur place.
Il reconnaît les [périphériques], comme la souris ou l'imprimante.
Il protège chaque [session] par un mot de passe.
Un téléphone en a besoin aussi : [Android] en est un exemple.
+ ventilateur ; tableur ; boîtier ; papier
V Le système comprend aussi des ordres donnés au clavier : les raccourcis. | Complète avec le bon raccourci.
Tu es perdu dans un logiciel : la touche [F1] ouvre l'aide.
Tu veux fermer la fenêtre sans toucher la souris : tape [Alt + F4].
Tu veux passer d'une fenêtre à l'autre : tape [Alt + Tab].
Tu viens de faire une erreur et tu veux revenir en arrière : tape [Ctrl + Z].
Tu veux sélectionner tout le texte d'un seul coup : tape [Ctrl + A].
Tu veux garder ton travail sur le disque : tape [Ctrl + S].
+ Ctrl + P ~ Ce raccourci lance l'impression. ; F12 ; Alt + Z
O Trois classes se partagent les mêmes ordinateurs à Bafoussam : chacun a sa session. | Remets les gestes d'Issa dans l'ordre.
Choisir son nom sur l'écran d'accueil > Taper son mot de passe > Attendre que le bureau s'affiche > Ouvrir le logiciel de dessin > Faire son dessin > Enregistrer le dessin dans son dossier > Fermer le logiciel de dessin > Fermer la session > Laisser la place au suivant
= i6-entretien Entretenir et protéger la machine
i Avant de nettoyer, on éteint et on débranche. On utilise un pinceau sec et un chiffon à peine humide, jamais d'eau versée.
i Le régulateur stabilise la tension du courant. L'onduleur contient une batterie : il laisse le temps d'enregistrer et d'éteindre.
O La poussière de saison sèche bloque les touches et bouche les aérations. | Remets les gestes du nettoyage dans l'ordre.
Enregistrer son travail > Fermer les logiciels > Éteindre l'ordinateur > Le débrancher > Retourner le clavier pour faire tomber la poussière > Passer un chiffon à peine humide > Laisser sécher > Rebrancher > Rallumer pour vérifier que tout marche
T Une salle informatique bien équipée se défend contre plusieurs ennemis. | Range chaque protection.
Contre le courant instable :: le régulateur de tension ; l'onduleur ; la prise parafoudre
Contre la poussière :: la housse posée le soir ; le pinceau sec ; la bombe d'air sec
Contre la chaleur :: le climatiseur ; le ventilateur du boîtier ; les rideaux tirés en plein soleil
Contre le vol :: le câble antivol ; la grille aux fenêtres ; le cadenas de la porte
B Un responsable compte les pannes de l'année. Souris : 4. Clavier : le double de la souris. Alimentation : autant que souris et clavier réunis. Écran : la moitié de la souris. Virus : 2 de plus que l'alimentation. Disque : autant que souris et écran réunis. | Monte chaque barre au nombre de pannes.
Souris = 4
Clavier = 8
Alimentation = 12
Écran = 2
Virus = 14
Disque = 6
S Nettoyer, oui, mais pas n'importe comment ! | Touche l'erreur dans chaque phrase.
{L'ordinateur est débranché}, mais [on verse de l'eau sur le clavier].
[On frotte l'écran avec un tampon à récurer], même si {le geste est doux}.
{L'élève essuie la souris} et [pose son jus sur l'unité centrale].
[On ouvre le boîtier sans débrancher], alors que {le technicien l'a interdit}.
{La housse est propre}, mais [on couvre la machine encore allumée].
{L'onduleur bipe après la coupure}, et [on continue à jouer sans enregistrer].
@ i07 Écrire et chercher
= i6-texte Premiers pas en traitement de texte
i On tape « au kilomètre » : le logiciel passe seul à la ligne. La touche Entrée sert à commencer un nouveau paragraphe.
i Pas d'espace avant la virgule et le point, mais un espace après. Un espace avant et après les signes doubles : deux-points, point-virgule, ! et ?
R La fenêtre du traitement de texte ressemble à une table de travail bien rangée. | Relie chaque élément à son utilité.
La barre de titre => elle montre le nom du document ouvert
Le ruban => il regroupe les boutons par onglets
La règle => elle montre la largeur du texte sur la page
La zone de saisie => c'est la page blanche où l'on écrit
La barre d'état => elle indique, en bas, le numéro de la page
La barre de défilement => elle fait monter ou descendre un long texte
T Beaucoup de débutants appuient sur Entrée au bout de chaque ligne : c'est une erreur. | Range chaque moment.
J'appuie sur Entrée :: après le titre ; à la fin d'un paragraphe ; après chaque vers d'un poème ; après chaque produit d'une liste de courses ; après « Chère Tante, » au début d'une lettre
Je n'appuie pas :: quand la ligne arrive au bord de la page ; entre deux phrases du même paragraphe ; pour séparer deux mots ; au milieu d'un mot trop long ; après une virgule dans une phrase
S Les règles d'espacement rendent un texte facile à lire. | Touche le groupe où l'espace est mal placé ou manque.
{Le car part tôt} [, prends ton sac].
{Viens vite,} [le match a commencé!]
[Il a faim . Il mange.] {Je lui donne une mangue.}
{Achète du riz,} [du sel,du poisson.]
[Où est Moussa?] {Il dort encore.}
{Elle chante bien.} [Je l'écoute.Il fait nuit.]
X Achta a tapé « Le lac lac Tchad ». Elle relit son texte. | Complète le récit de sa correction.
Elle place le [curseur] juste après le second « lac ».
Elle appuie sur la touche [Retour arrière] pour l'effacer.
Plus bas, un mot est souligné en [rouge] : le correcteur signale une faute possible.
Un clic [droit] sur ce mot ouvre une liste de propositions.
Pour remplacer une phrase entière, elle la [sélectionne], puis tape la nouvelle.
Enfin, elle [enregistre] le document pour ne pas le perdre.
+ gauche ; clavier ; imprime ~ Imprimer ne garde pas le fichier sur le disque. ; ligne
= i6-navigateur Navigateur et moteur de recherche
i Le navigateur est un logiciel installé sur l'ordinateur : il affiche les pages. Le moteur de recherche est un site : il trouve des pages à partir de mots-clés.
i Le fournisseur d'accès vend la connexion à Internet.
T Trois acteurs se cachent derrière une simple recherche. | Range chaque phrase.
Le navigateur :: il est installé sur l'ordinateur ; il garde la liste de mes favoris ; il ouvre plusieurs onglets ; il a une barre d'adresse
Le moteur de recherche :: il reçoit des mots-clés ; il propose une liste de résultats ; il classe des milliards de pages ; il est lui-même un site web
Le fournisseur d'accès :: il vend un forfait de connexion ; il relie la maison au réseau ; il répare la ligne en panne
R La fenêtre du navigateur est pleine de boutons utiles. | Relie chaque élément à son utilité.
La barre d'adresse => on y écrit l'adresse du site
Le bouton Actualiser => il recharge la page ouverte
Le bouton Précédent => il ramène à la page d'avant
Un onglet => il garde une autre page ouverte dans la même fenêtre
Un favori => il retient l'adresse d'un site que l'on aime
L'historique => il liste les pages déjà visitées
B Yolande ajoute un mot à chaque essai et note le nombre de pages trouvées, en milliers. Essai 1, « eau » : 480. Essai 2, « eau lac » : la moitié. Essai 3, avec « cratère » : encore la moitié. Essai 4, avec « Cameroun » : encore la moitié. Essai 5, avec « Oku » : 20 de moins. Essai 6, avec « légende » : la moitié de l'essai 5. | Monte chaque barre.
Essai 1 = 480
Essai 2 = 240
Essai 3 = 120
Essai 4 = 60
Essai 5 = 40
Essai 6 = 20
S Des camarades donnent leurs conseils pour chercher sur Internet. | Touche la partie fausse de chaque phrase.
{Le navigateur affiche les pages}, et [le moteur de recherche est un câble].
{Je tape des mots-clés}, puis [je crois toujours le premier résultat].
[Fermer un onglet efface le site d'Internet], mais {je peux le rouvrir}.
{Un favori garde une adresse}, donc [le site marche sans connexion].
{Le pointeur devient une main sur un lien}, et [il faut taper ce lien au clavier].
[Une longue phrase vaut mieux que des mots précis], même si {elle est polie}.
`, { classe: { curriculum: "CM-FR", level: "SIXIEME" } });
