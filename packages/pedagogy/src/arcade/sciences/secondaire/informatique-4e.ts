import { fiches } from "../cep/fiches";

export const INFORMATIQUE_4E = fiches("COMPUTER_SCIENCE", String.raw`
# Réseaux et système d'exploitation
@ i01 Les réseaux informatiques
= i4-reseaux Types, topologies et architectures
i Selon la distance : PAN (autour d'une personne), LAN (une salle, un bâtiment), MAN (une ville), WAN (un pays, le monde).
i La topologie est la façon de relier les postes : bus, étoile, anneau, arbre, maille.
i En client-serveur, un ordinateur central rend service aux autres. En poste à poste, tous sont égaux.
T Un réseau relie des machines pour partager des données, une imprimante ou une connexion. | Range chaque réseau selon son étendue.
PAN : autour d'une personne :: une montre reliée au téléphone ; des écouteurs sans fil ; un clavier sans fil et sa tablette
LAN : une salle ou un bâtiment :: les vingt postes de la salle multimédia ; les caisses d'un supermarché ; l'imprimante partagée du secrétariat
MAN : une ville :: les bâtiments d'une université dispersés dans Yaoundé ; les feux de Douala reliés au même centre ; les bibliothèques municipales d'une même ville
WAN : un pays ou le monde :: Internet ; une banque et ses agences des dix régions ; les bureaux d'une compagnie aérienne sur trois continents
R Le dessin du réseau décide de sa solidité et de son prix. | Relie chaque organisation à sa description.
Bus => tous les postes se branchent sur un même câble central
Étoile => chaque poste est relié à un seul appareil central
Anneau => chaque poste est relié à deux voisins, en boucle fermée
Maille complète => chaque poste est relié directement à tous les autres
Arbre => plusieurs étoiles se rejoignent, niveau après niveau
Client-serveur => une machine puissante répond aux demandes des autres
Poste à poste => chacun est à la fois celui qui demande et celui qui fournit
G Avant d'acheter du matériel, on compte les câbles et on imagine les pannes. | Règle chaque nombre.
Étoile de 8 postes autour d'un commutateur : nombre de câbles => 8 | 0 40 1
Anneau de 6 postes : nombre de câbles => 6 | 0 40 1
Maille complète de 4 postes : nombre de câbles => 6 | 0 40 1
Maille complète de 5 postes : nombre de câbles => 10 | 0 40 1
Étoile de 12 postes : un câble de poste est coupé. Postes isolés => 1 | 0 20 1
Étoile de 12 postes : le commutateur grille. Postes isolés => 12 | 0 20 1
S Chaque solution a un avantage et un inconvénient. | Touche l'inconvénient.
{En étoile, un câble coupé n'isole qu'un poste}, mais [l'appareil central est un point faible].
{Le bus demande peu de câble}, mais [une coupure arrête tout le monde].
{Le réseau maillé résiste aux pannes}, mais [il coûte cher en câbles].
{Une imprimante suffit pour tous}, mais [un virus passe vite d'un poste à l'autre].
{Le serveur centralise les fichiers}, mais [s'il s'arrête, le travail s'arrête aussi].
[Les fichiers sont éparpillés], même si {le poste à poste est simple à installer}.
= i4-equipements Équipements et adresses
i Le commutateur relie les postes d'un même réseau ; le routeur relie des réseaux différents ; le point d'accès relie les appareils sans fil.
i Une adresse IP (version 4) compte quatre nombres de 0 à 255, séparés par des points. Le DHCP la distribue ; le DNS traduit les noms de sites en adresses.
L Voici le réseau de la salle multimédia d'un lycée de Bamenda. | Place le nom de chaque équipement.
reseau-local
+ onduleur ; imprimante ; webcam
T Sur un réseau, deux machines n'ont jamais la même adresse IP. Mais toutes les écritures ne sont pas valables. | Range chaque écriture.
Adresse IP possible :: 192.168.1.10 ; 10.0.0.25 ; 172.16.4.200 ; 192.168.0.254 ; 41.202.7.9
Adresse IP impossible :: 192.168.1 ~ Il manque un nombre. ; 192.168.1.300 ~ Aucun nombre ne dépasse 255. ; 10.0.0.0.5 ~ Il y a cinq nombres. ; 256.10.4.1 ~ Aucun nombre ne dépasse 255. ; 192,168,1,12 ~ On sépare les nombres par des points.
O Un élève relie son ordinateur portable au Wi-Fi du collège. | Remets les étapes dans l'ordre.
Activer le Wi-Fi de l'ordinateur > Lire la liste des réseaux trouvés > Choisir le réseau du collège > Saisir la clé de sécurité > Le point d'accès accepte l'ordinateur > Un serveur attribue une adresse IP à l'ordinateur > Ouvrir une page web pour vérifier la connexion
V Chaque élément du réseau a une mission précise. | Complète avec le bon terme.
Dans la salle, tous les câbles des postes arrivent au [commutateur].
Entre le réseau du collège et Internet, les données traversent le [routeur].
Un téléphone rejoint le réseau sans câble grâce au [point d'accès Wi-Fi].
Chaque machine du réseau est repérée par son [adresse IP].
Quand tu tapes le nom d'un site, le [DNS] le traduit en adresse numérique.
Personne ne règle les adresses à la main : le [DHCP] les distribue.
Pour se comprendre, deux machines suivent les mêmes règles, appelées [protocole].
+ scanner ; tableur ; mot-clé
@ i02 Internet au service du travail
= i4-recherche Recherche avancée et téléchargement
i Des guillemets cherchent l'expression exacte ; le signe moins exclut un mot ; OR accepte l'un ou l'autre ; « site: » limite la recherche à un site ou à une extension.
i On télécharge depuis un site sûr, on analyse le fichier, puis on note la source : auteur, titre, site, date.
R Quelques signes suffisent pour rendre une recherche plus fine. | Relie chaque requête à ce qu'elle demande.
« forêt du Dja » entre guillemets => ces trois mots, exactement dans cet ordre
kora -match => des pages sur la kora, sans le mot match
volcan site:.cm => des pages sur les volcans, dans des sites en .cm
eau potable filetype:pdf => des documents PDF sur l'eau potable
café OR cacao => des pages sur le café, sur le cacao ou sur les deux
café cacao => des pages qui parlent à la fois des deux produits
B Un moteur imaginaire trouve 900 pages pour « café » et 600 pour « cacao ». Un tiers des pages sur le cacao parle aussi du café. Le signe moins exclut le mot qui le suit ; OR accepte l'un, l'autre ou les deux. | Monte chaque barre au nombre de pages trouvées.
café = 900
cacao = 600
café cacao = 200
café -cacao = 700
cacao -café = 400
café OR cacao = 1300
X Télécharger est facile ; le faire sans risque demande de la méthode. | Complète le texte.
Télécharger, c'est copier un fichier d'un [serveur] vers son ordinateur.
On lit d'abord l'[extension] : un fichier en .exe n'est pas un texte, c'est un [programme].
Le fichier arrive souvent dans le dossier [Téléchargements].
On le fait analyser par l'[antivirus] avant de l'ouvrir.
Pour retrouver le site plus tard, on l'ajoute aux [favoris], rangés par thème.
+ clavier ; corbeille ; diaporama ; commutateur
P Pour citer une page web, on écrit ici, dans l'ordre : l'auteur, le titre, le nom du site, la date de lecture. Ces sources sont inventées. | Remets la référence dans l'ordre.
NGONO E. > « Les lacs de cratère » > geologie.exemple.cm > consulté le 4 mai 2026
BELLO A. > « Le mil au Sahel » > www.exemple.org > consulté le 12 mars 2026
FOTSO R. > « Tisser le ndop » > musee.exemple.cm > consulté le 2 avril 2026
TABI J. > « La mangrove du Wouri » > nature.exemple.com > consulté le 9 juin 2026
MVOGO P. > « Histoire du rail » > archives.exemple.cm > consulté le 21 mai 2026
ALIOUM H. > « Le lac Tchad recule » > climat.exemple.org > consulté le 30 avril 2026
= i4-messagerie Une messagerie bien utilisée
i « À » : la personne qui doit agir ou répondre. « Cc » : une personne informée, visible de tous. « Cci » : une copie cachée, invisible pour les autres.
i L'hameçonnage est un faux message qui imite un service connu pour voler un mot de passe ou de l'argent.
T La présidente du club écrit au principal pour demander une salle. | Range chaque destinataire dans le bon champ.
À : il doit répondre ou agir :: le principal, qui prête la salle ; le gardien, qui doit ouvrir la porte ; la trésorière, qui doit payer le transport
Cc : informé, son adresse est visible :: le professeur qui suit le club et que tous connaissent ; la vice-présidente, tenue au courant devant tous ; le secrétaire du club, qui garde une trace officielle
Cci : son adresse doit rester cachée :: les 80 parents invités, qui ne se connaissent pas ; les 40 anciens élèves de la liste d'envoi ; les donateurs, qui veulent rester discrets ; les visiteurs du stand, inscrits par simple curiosité
S La véritable adresse d'un collège imaginaire finit toujours par @college-exemple.cm. Des escrocs l'imitent. | Touche l'adresse suspecte.
{principal@college-exemple.cm} ou [principal@college-exenple.cm]
[notes@college-exemple.com] ou {notes@college-exemple.cm}
{club@college-exemple.cm} ou [club@colege-exemple.cm]
[aide@college-exemple.cm.gagner.net] ou {aide@college-exemple.cm}
[college-exemple.cm@courrier-libre.net] ou {direction@college-exemple.cm}
{infirmerie@college-exemple.cm} ou [infirmerie@co11ege-exemple.cm]
G Un message semble gratuit, mais il occupe de la place et du temps. | Règle chaque nombre.
Limite de 20 Mo par message : photos de 4 Mo que l'on peut joindre => 5 photos | 0 20 1
Pour envoyer 12 de ces photos, il faut => 3 messages | 0 20 1
Un message a 1 adresse en À, 3 en Cc et 40 en Cci. Il est reçu par => 44 personnes | 0 60 1
Dans ce message, adresses que tout le monde peut lire => 4 | 0 60 1
Sur 50 courriels, 60 % sont indésirables, soit => 30 courriels | 0 50 1
Une chaîne : chacun écrit à 10 amis. Au 2e tour, messages envoyés => 100 | 0 200 10
R L'hameçonnage joue sur la peur, l'urgence ou l'envie. | Relie chaque indice à ce qu'il révèle.
« Cher utilisateur », sans ton nom => l'expéditeur ne sait pas qui tu es
« Il vous reste dix minutes » => on t'empêche de réfléchir
Un lien dont l'adresse n'a rien à voir avec le service => on t'attire sur un faux site
« Confirmez votre mot de passe » => aucun service sérieux ne réclame ce secret
Une pièce jointe .exe inattendue => elle peut installer un programme nuisible
« Vous avez gagné » à un jeu jamais joué => on t'appâte avec de l'argent
@ i03 Le système d'exploitation et la maintenance
= i4-systeme Rôles et démarrage du système
i Le système gère le processeur, la mémoire, les fichiers, les périphériques (grâce aux pilotes), les utilisateurs et l'affichage.
i Un raccourci est un simple lien vers un fichier ou un programme : l'effacer ne supprime pas l'original.
O Entre le bouton et le bureau, il se passe beaucoup de choses en quelques secondes. | Remets les étapes du démarrage dans l'ordre.
On appuie sur le bouton > Le courant alimente la carte mère > Le programme de la mémoire morte s'exécute > Le programme de démarrage teste la mémoire et les périphériques > Le programme de démarrage cherche le disque du système > Le système est copié en mémoire vive > L'écran de connexion s'affiche > L'utilisateur donne son mot de passe > Le bureau de l'utilisateur apparaît
R Le système d'exploitation est à la fois gendarme, magasinier et interprète. | Relie chaque fonction à un exemple.
Gérer le processeur => donner à chaque programme un temps de calcul
Gérer la mémoire vive => réserver une place à chaque programme ouvert
Gérer les fichiers => les nommer, les ranger et les retrouver sur le disque
Gérer les périphériques => commander l'imprimante grâce à son pilote
Gérer les utilisateurs => vérifier les mots de passe et les droits
Gérer l'interface => dessiner les fenêtres, les menus et le pointeur
B Le gestionnaire des tâches montre la mémoire vive occupée, en mégaoctets. Système : 1 200. Navigateur : 300 de moins que le système. Texte : le tiers du navigateur. Musique : la moitié du texte. Montage vidéo : le double du navigateur. Antivirus : autant que texte et musique réunis. | Monte chaque barre à la mémoire occupée.
Système = 1200
Navigateur = 900
Texte = 300
Musique = 150
Montage vidéo = 1800
Antivirus = 450
S Beaucoup d'utilisateurs se font des idées fausses sur leur système. | Touche l'idée fausse de chaque phrase.
{Un raccourci mène à un fichier}, donc [l'effacer détruit ce fichier].
{Un pilote fait marcher un périphérique}, et [c'est un petit câble].
{Fermer la session protège le compte}, et [cela éteint l'ordinateur].
{Deux dossiers peuvent contenir chacun un plan.pdf}, et [un même dossier peut en avoir deux].
{La veille économise l'énergie}, et [elle ferme tous les documents].
[Le bureau est un disque à part], même si {on y voit des icônes}.
= i4-maintenance Entretenir et se défendre
i La maintenance préventive évite la panne ; la maintenance corrective répare après la panne.
i Règle 3-2-1 : trois copies de ses données, sur deux supports différents, dont une loin de la maison.
R On dit souvent « virus » pour tout, mais il existe plusieurs programmes nuisibles. | Relie chaque programme à sa façon d'agir.
Le virus => il se cache dans un fichier et se recopie quand on l'ouvre
Le ver => il se propage tout seul à travers le réseau
Le cheval de Troie => il se fait passer pour un logiciel utile
Le rançongiciel => il chiffre les fichiers et réclame de l'argent
Le logiciel espion => il note en secret ce que tu fais et l'envoie
Le logiciel publicitaire => il affiche des annonces sans arrêt
T Le technicien devine l'ennemi aux traces qu'il laisse. | Range chaque dégât selon sa cause.
La poussière :: les aérations sont bouchées ; un tapis gris recouvre le ventilateur ; les touches frottent sur du sable
L'humidité ou un liquide :: les contacts ont rouillé ; une moisissure tache le disque optique ; du thé sucré colle les touches
Un choc :: l'écran est fendu en étoile ; le coin du boîtier est enfoncé ; la prise du chargeur est tordue
Un courant instable :: l'alimentation a grillé pendant l'orage ; la machine s'éteint à chaque baisse de tension
S Chaque semaine, le responsable de la salle note ses travaux. | Touche le travail de maintenance préventive, fait avant toute panne.
{Lundi : remplacer un clavier cassé.} [Mardi : dépoussiérer les boîtiers.]
[Mercredi : mettre l'antivirus à jour.] {Jeudi : effacer un virus.}
{Vendredi : réparer une prise brûlée.} [Samedi : sauvegarder le serveur.]
[Lundi : vérifier l'onduleur.] {Mardi : changer un écran noir.}
{Mercredi : récupérer des fichiers perdus.} [Jeudi : contrôler les câbles.]
[Vendredi : poser des housses.] {Samedi : remettre en marche un poste bloqué.}
X Après un vol au secrétariat, un collège de Kousseri ne veut plus jamais perdre ses dossiers. | Complète sa règle, dite 3-2-1.
Le collège garde [trois] exemplaires de chaque dossier.
Ils sont sur [deux] supports différents : un disque externe et un serveur, par exemple.
Au moins [un] exemplaire se trouve loin du bâtiment.
Ainsi, ni l'[incendie] ni les voleurs ne peuvent tout emporter.
Chaque mois, on [teste] une copie, car un fichier [illisible] ne sert à rien.
+ dix ; clavier ; colorie ; aucun ~ Il faut garder une copie ailleurs.
# Documents numériques et raisonnement algorithmique
@ i04 Un traitement de texte plus efficace
= i4-objets Objets, styles et table des matières
i On insère un tableau, une image, des puces, un en-tête ou un pied de page. L'en-tête et le pied de page se répètent sur chaque page.
i Un style applique d'un clic plusieurs réglages. Les styles de titre servent à fabriquer la table des matières.
R Le menu Insertion propose des objets que l'on confond souvent. | Relie chaque objet à sa description.
L'en-tête => texte répété en haut de chaque page
Le pied de page => texte répété en bas de chaque page
La lettrine => très grande première lettre d'un paragraphe
La puce => petit signe placé devant chaque élément d'une liste
La zone de texte => cadre que l'on pose où l'on veut dans la page
La note de bas de page => explication appelée par un petit numéro dans le texte
Le saut de page => fait commencer la suite sur une feuille nouvelle
O Le logiciel fabrique lui-même la table des matières, si le texte est bien préparé. | Remets les étapes dans l'ordre.
Écrire le texte de l'exposé > Repérer les titres des parties > Appliquer un style de titre à chaque titre repéré > Placer le curseur au début du document > Choisir « Insérer une table des matières » > Ajouter une partie oubliée > Mettre à jour la table avec cette partie ajoutée > Vérifier les nouveaux numéros de page
T Une même information peut être lisible ou illisible : tout dépend de sa présentation. | Range chaque contenu dans la forme qui lui convient.
Liste à puces : l'ordre ne compte pas :: les fournitures à acheter ; les qualités d'un bon délégué ; les langues parlées dans la classe ; les ingrédients du gâteau
Liste numérotée : l'ordre compte :: les étapes d'une recette ; le classement final du tournoi ; les gestes pour démarrer une machine
Tableau : lignes et colonnes :: les notes de dix élèves dans six matières ; l'emploi du temps de la semaine ; le prix et la quantité de chaque article ; les températures de cinq villes, mois par mois
G Un tableau de 5 lignes et 4 colonnes, un document de plusieurs pages : comptons. | Règle chaque nombre.
Cellules d'un tableau de 5 lignes et 4 colonnes => 20 | 0 50 1
Dans ce tableau, on fusionne 3 cellules en une. Il en reste => 18 | 0 50 1
Au tableau de départ, on ajoute une ligne. Cellules => 24 | 0 50 1
Lignes pour 30 élèves, avec une ligne de titres => 31 | 0 50 1
Un chapitre commence page 4 et occupe 6 pages. Le suivant commence page => 10 | 0 50 1
On ajoute 2 pages avant un titre placé page 9. Il passe page => 11 | 0 50 1
= i4-publipostage Le publipostage
i Le publipostage produit une lettre personnelle par destinataire, à partir d'une lettre type et d'un tableau de noms.
i La lettre type est le document principal ; le tableau est la source de données ; chaque colonne donne un champ ; chaque ligne est un enregistrement.
S Dans la lettre type, seuls quelques mots changent : ce sont les champs. Chaque famille reçoit la sienne. | Touche ce qui change d'une lettre à l'autre.
{Cher parent de} [BELLO Aïcha], {bonjour.}
{Votre enfant est élève en} [4e A].
{Sa moyenne du trimestre est de} [13,5] {sur 20.}
{Son numéro de table à l'examen blanc est le} [112].
{Il reste à payer} [7 500 F] {avant la fin du mois.}
{Le professeur principal vous recevra à} [9 h 40] {en salle des professeurs.}
O Le secrétaire du collège de Batouri doit inviter 300 familles, chacune par son nom. | Remets les étapes dans l'ordre.
Taper les noms et les classes dans un tableau > Enregistrer ce tableau > Le tableau enregistré, ouvrir la lettre type > Relier la lettre type au tableau > Insérer les champs aux bons endroits > Afficher l'aperçu des lettres > Lancer la fusion > Imprimer les 300 lettres
X Écrire trois cents fois la même lettre serait absurde. | Complète le texte avec les mots du publipostage.
La lettre type, commune à tous, est le [document principal].
Le tableau des familles est la [source de données].
Une colonne, par exemple « Nom », donne un [champ] à insérer dans la lettre.
Une ligne, avec tout ce qui concerne une famille, est un [enregistrement].
L'opération finale, qui mélange la lettre et le tableau, est la [fusion].
Elle produit autant de lettres que de [destinataires].
+ virus ; diapositive ; mot de passe ; formule
G Avant de lancer la fusion, on prévoit le papier et le temps. | Règle chaque nombre.
Tableau de 61 lignes, dont une ligne de titres : lettres produites => 60 | 0 100 1
On ne garde que la 4e A, soit 25 familles sur 60. Lettres évitées => 35 | 0 100 1
Une feuille d'étiquettes a 3 colonnes et 8 lignes. Étiquettes par feuille => 24 | 0 100 1
Pour 60 familles, à 24 étiquettes par feuille, il faut => 3 feuilles | 0 20 1
Écrire 60 lettres à la main, à 3 min chacune, prendrait => 180 min | 0 200 5
@ i05 Le tableur
= i4-cellules Classeur, feuilles, cellules et plages
i Un classeur contient des feuilles ; une feuille contient des cellules, repérées par la colonne puis la ligne : C5.
i Une plage se note par ses deux coins : B2:D4 va de B2 à D4, soit 3 colonnes et 3 lignes, donc 9 cellules.
G On note une plage par sa première et sa dernière cellule. | Règle le nombre de cellules de chaque plage.
B2:B9 => 8 cellules | 0 60 1
A1:C1 => 3 cellules | 0 60 1
B2:D4 => 9 cellules | 0 60 1
A1:E10 => 50 cellules | 0 60 1
C3:D8 => 12 cellules | 0 60 1
A5:F5 => 6 cellules | 0 60 1
S Une plage est un rectangle : on vérifie la colonne, puis la ligne. | Touche la cellule qui n'est pas dans la plage.
Plage B2:D4 → {C3} {D2} [E3] {B4}
Plage A1:C3 → {A3} [C4] {B2} {C1}
Plage C5:C12 → {C9} {C12} {C6} [D7]
Plage B3:E6 → [A4] {B3} {E5} {D6}
Plage D2:F9 → {E8} [D1] {F2} {D9}
Plage A7:G7 → {B7} {G7} [C8] {F7}
T Le tableur ne traite pas de la même façon un nombre, un texte, une date et une formule. | Range chaque contenu de cellule.
Nombre :: 1250 ; 12,5 ; -3
Texte :: Bafia ; 4e A ; Total de mai
Date :: 14/02/2026 ; 01/09/2025
Formule :: =B2+B3 ; =C4*2 ; =MOYENNE(B2:B9) ; =(A1+A2)/2
R La fenêtre du tableur a des éléments que le traitement de texte n'a pas. | Relie chaque élément à son rôle.
La zone de nom => montre l'adresse de la cellule choisie
La barre de formule => montre ce que contient vraiment la cellule
L'en-tête de colonne => porte une lettre
L'en-tête de ligne => porte un numéro
L'onglet, en bas => fait passer d'une feuille à une autre
La poignée de recopie => petit carré que l'on tire pour recopier une formule
Le classeur => le fichier entier, avec toutes ses feuilles
= i4-calculs Écrire et recopier une formule
i Une formule commence par =. Le tableur calcule d'abord les parenthèses, puis * et /, enfin + et -.
i Quand on recopie une formule vers le bas, les numéros de ligne augmentent ; vers la droite, les lettres de colonne avancent.
G La cellule A1 contient 6, A2 contient 4 et A3 contient 11. | Règle le résultat de chaque formule.
Résultat de =A1+A2*A3 => 50 | 0 150 1
Résultat de =(A1+A2)*A3 => 110 | 0 150 1
Résultat de =(A1+A2+A3)/3 => 7 | 0 150 1
Résultat de =A3-A1+A2 => 9 | 0 150 1
Résultat de =A1*A1-A3 => 25 | 0 150 1
Résultat de =A1/A2 => 1.5 | 0 10 0.5
B Une vendeuse de Foumbot note les quantités en B et les prix en C ; la colonne D contient =B2*C2, recopiée vers le bas. Bananes : 20 à 50 F. Mangues : 10 à 150 F. Oranges : 30 à 100 F. Ananas : 4 à 500 F. Papayes : 5 à 700 F. Citrons : 20 à 25 F. | Monte chaque barre à la valeur calculée en colonne D, en francs.
Bananes = 1000
Mangues = 1500
Oranges = 3000
Ananas = 2000
Papayes = 3500
Citrons = 500
V Recopier une formule fait gagner un temps précieux, à condition de prévoir ce qu'elle devient. | Complète avec la bonne formule.
D2 contient =B2*C2. Recopiée une ligne plus bas, elle devient [=B3*C3].
D2 contient =B2*C2. Recopiée en D7, elle devient [=B7*C7].
E2 contient =D2/2. Recopiée en E5, elle devient [=D5/2].
B10 contient =B8+B9. Recopiée en C10, elle devient [=C8+C9].
La moyenne des deux nombres placés en B2 et C2 s'écrit [=(B2+C2)/2].
Le total des trois cellules de B2 à B4 s'écrit [=B2+B3+B4].
+ =B2+C2/2 ~ Sans parenthèses, seule C2 est divisée par 2. ; =B3*C2 ~ Les deux numéros de ligne augmentent. ; B7*C7 ~ Il manque le signe =. ; =B8+B9
S Chaque question a deux réponses d'élèves, une juste et une fausse. | Touche la formule fausse.
Le double de A1 : {=A1*2} ou [=A1x2]
La moitié de C4 : [=C4:2] ou {=C4/2}
La moyenne de B2 et C2 : {=(B2+C2)/2} ou [=B2+C2/2]
Ce qui reste de B4 après avoir dépensé B5 : {=B4-B5} ou [=B5-B4]
10 % de D2 : {=D2*10/100} ou [=D2*10]
La somme de A1, A2 et A3 : [=A1+A3] ou {=A1+A2+A3}
Le prix de B2 cahiers à C2 francs : [=B2+C2] ou {=B2*C2}
@ i06 Le diaporama
= i4-diaporama Construire un diaporama lisible
i Une diapositive porte une idée, peu de mots et une image utile. Les lettres sont grandes et bien contrastées avec le fond.
i Le mode Normal sert à créer, la trieuse à changer l'ordre, le mode Diaporama à projeter.
T La diapositive aide celui qui écoute ; elle ne remplace pas celui qui parle. | Range chaque élément d'un exposé sur la mangrove.
Sur la diapositive :: le titre « La mangrove » ; trois mots-clés ; une photo de palétuvier avec sa légende ; un petit graphique ; la source de l'image
À dire à voix haute :: le bonjour à la classe ; l'explication détaillée du graphique ; le souvenir d'une visite à Tiko ; la réponse à une question ; les remerciements au professeur
R Un logiciel de présentation montre le même travail de plusieurs façons. | Relie chaque mode ou outil à son utilité.
Le mode Normal => créer et modifier une diapositive à la fois
La trieuse => voir toutes les diapositives en petit et changer leur ordre
Le mode Plan => lire seulement les titres et les textes
La page de commentaires => écrire les notes de celui qui parle
Le mode Diaporama => projeter en plein écran
Le masque => changer d'un coup l'aspect de toutes les diapositives
G Un bon exposé respecte son temps de parole. | Règle chaque nombre.
Exposé de 10 min, 1 min par diapositive. Diapositives => 10 | 0 60 1
12 diapositives de 30 s chacune durent => 6 min | 0 60 1
Trois élèves se partagent 15 min. Chacun parle => 5 min | 0 60 1
20 diapositives qui défilent seules, 15 s chacune, durent => 5 min | 0 60 1
4 groupes ont chacun 10 min d'exposé et 5 min de questions. En tout => 60 min | 0 100 1
S Le jury du concours d'exposés note aussi la qualité des diapositives. | Touche le défaut de chaque diapositive.
{Le fond est clair}, mais [les lettres sont jaune pâle].
{Le titre est exact}, mais [le texte compte vingt-cinq lignes].
[La photo est floue], même si {elle illustre bien le sujet}.
{Le graphique est juste}, mais [ses axes n'ont pas de nom].
{Les mots sont bien choisis}, mais [ils sont trop petits pour le dernier rang].
[Une musique couvre la voix], alors que {l'image se suffisait}.
= i4-projeter Animer et présenter
i L'animation fait bouger un élément dans une diapositive ; la transition fait passer d'une diapositive à la suivante.
i Peu d'effets, le même du début à la fin : l'auditoire doit écouter, pas compter les effets.
T Animation, transition et média : trois mots que l'on mélange souvent. | Range chaque effet.
Animation :: le titre arrive lettre par lettre ; les lignes de la liste apparaissent une à une ; une flèche grandit sur la carte ; la photo glisse vers le centre
Transition :: une diapositive pousse la précédente ; la page se tourne comme celle d'un livre ; la diapositive suivante apparaît en fondu
Média inséré :: le cri d'un oiseau enregistré ; un film de vingt secondes ; la voix d'un ancien du village
O Salomon veut que la photo des monts Mandara apparaisse seulement quand il clique. | Remets les gestes dans l'ordre.
Ouvrir la diapositive > Cliquer sur la photo > Ouvrir l'onglet des animations > Choisir un effet d'apparition > Régler le départ sur « Au clic » > Lancer le mode Diaporama > Cliquer pour faire apparaître la photo > Quitter le mode Diaporama
B Une élève chronomètre sa répétition, en secondes. Titre : 10. Plan : le double du titre. Photo : 10 de plus que le plan. Carte : le double de la photo. Graphique : autant que photo et carte réunies. Conclusion : le double du plan. | Monte chaque barre à la durée de la diapositive.
Titre = 10
Plan = 20
Photo = 30
Carte = 60
Graphique = 90
Conclusion = 40
X Le jour de l'exposé, le diaporama ne fait pas tout. | Complète le récit.
Mariama arrive en avance pour [brancher] le vidéoprojecteur.
Elle a gardé une copie de son travail sur une [clé USB].
Pendant l'exposé, elle regarde le [public] et non l'écran.
Elle ne [lit] pas ses diapositives mot à mot : elle les explique.
Elle parle assez [fort] pour être entendue au dernier rang.
À la fin, elle remercie la classe et répond aux [questions].
+ plafond ; efface ; bas ~ En parlant bas, on n'est pas entendu au dernier rang. ; virus
@ i07 Premiers algorithmes
= i4-algorithme Les parties d'un algorithme
i Un algorithme a un en-tête (son nom), une partie déclarative (ses variables) et un corps, entre Début et Fin.
i Une variable a un nom, un type et une valeur. Lire reçoit une valeur, Écrire l'affiche, ← range une valeur dans une variable.
O Cet algorithme calcule l'aire d'un champ rectangulaire. | Remets ses lignes dans l'ordre.
Algorithme AireChamp > Variables longueur, largeur, aire : réel > Début > Écrire("Donne la longueur et la largeur") > Lire(longueur, largeur) > aire ← longueur * largeur > Écrire("L'aire est ", aire) > Fin
R Trois instructions simples suffisent pour commencer : lire, écrire, affecter. | Relie chaque instruction à son effet.
Lire(a) => attend une valeur donnée par l'utilisateur et la range dans a
Écrire(a) => affiche la valeur de a
Écrire("a") => affiche la lettre a, quelle que soit la valeur
a ← 5 => range le nombre 5 dans a
a ← b => copie dans a la valeur de b
a ← a + 1 => augmente de 1 la valeur de a
T Le type d'une variable dit quelles valeurs elle peut recevoir. | Range chaque donnée selon le type qui convient.
Entier :: le nombre d'élèves d'une classe ; le nombre de places dans un car ; un numéro de page
Réel : nombre à virgule :: une taille de 1,64 m ; une température de 37,5 °C ; une moyenne de 12,75
Chaîne de caractères :: le nom d'une ville ; une adresse électronique ; un proverbe
Booléen : vrai ou faux :: « la porte est fermée » ; « l'élève est présent » ; « le mot de passe est juste »
S Chaque ligne est un petit algorithme de trois instructions. L'une est fausse ou arrive trop tôt. | Touche l'instruction à corriger.
{Lire(a)} {c ← a * 2} [Écrire(d)]
[c ← a + b] {Lire(a, b)} {Écrire(c)}
{Lire(prix)} {total ← prix * 3} [Lire(total)]
{Lire(rayon)} [diamètre ← 2 * r] {Écrire(diamètre)}
{a ← 4} [a + 1 ← a] {Écrire(a)}
[Écrire(note)] {Lire(note)} {Écrire("Merci")}
= i4-affectation Affecter et exécuter pas à pas
i L'affectation remplace l'ancienne valeur par la nouvelle : après a ← 7 puis a ← 2, a vaut 2.
i La partie droite se calcule d'abord : parenthèses, puis * et /, puis + et -. On exécute ligne par ligne, avec un tableau des valeurs.
G Exécute chaque suite d'instructions, de gauche à droite. | Règle la valeur demandée.
a ← 5 ; a ← a + 3. Valeur finale de a => 8 | 0 50 1
a ← 4 ; b ← a ; a ← 9. Valeur finale de b => 4 | 0 50 1
a ← 7 ; a ← 2. Valeur finale de a => 2 | 0 50 1
x ← 2 + 3 * 4. Valeur de x => 14 | 0 50 1
x ← (2 + 3) * 4. Valeur de x => 20 | 0 50 1
a ← 6 ; b ← a - 2 ; a ← a * b. Valeur finale de a => 24 | 0 50 1
a ← 10 ; b ← a / 2 ; a ← b + 1. Valeur finale de a => 6 | 0 50 1
P On ne peut utiliser une variable que si elle a déjà reçu une valeur. | Remets les instructions dans l'ordre.
Lire(côté) > périmètre ← côté * 4 > demi ← périmètre / 2 > Écrire(demi)
Lire(prix) > remise ← prix / 10 > net ← prix - remise > Écrire(net)
Lire(heures) > minutes ← heures * 60 > secondes ← minutes * 60 > Écrire(secondes)
Lire(n) > double ← n * 2 > quadruple ← double * 2 > suivant ← quadruple + 1 > Écrire(suivant)
Lire(rayon) > diamètre ← rayon * 2 > tour ← diamètre * 3,14 > Écrire(tour)
Lire(note1, note2) > somme ← note1 + note2 > moyenne ← somme / 2 > Écrire(moyenne)
T La variable n vaut 10. | Range chaque instruction selon ce que l'écran affiche.
L'écran affiche 10 :: Écrire(n) ; Écrire(n * 1) ; Écrire(n + 0) ; Écrire(100 / n)
L'écran affiche 20 :: Écrire(n * 2) ; Écrire(n + n) ; Écrire(30 - n)
L'écran affiche 5 :: Écrire(n / 2) ; Écrire(n - 5) ; Écrire((n + 5) / 3)
L'écran affiche la lettre n :: Écrire("n") ~ Entre guillemets, c'est un texte, pas la variable.
X Deux gobelets pleins ne peuvent pas échanger leur contenu sans un gobelet vide. C'est pareil pour deux variables a et b. | Complète le raisonnement.
Si l'on écrit a ← b, l'ancienne valeur de a est [perdue].
On prend donc une [troisième] variable, nommée c, qui sert de gobelet vide.
On écrit d'abord c ← [a], pour garder l'ancienne valeur.
On écrit ensuite a ← [b].
On écrit enfin b ← [c].
Les deux variables ont [échangé] leurs valeurs.
+ doublée ; première ; additionné ; d
`, { classe: { curriculum: "CM-FR", level: "QUATRIEME" } });
