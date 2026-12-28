import { fiches } from "../cep/fiches";

export const INFORMATIQUE_5E = fiches("COMPUTER_SCIENCE", String.raw`
# Traitement de l'information et production des documents
@ i01 Mon espace de travail
= i5-session Compte, session et mot de passe
i Un compte utilisateur réunit un nom, un mot de passe et des droits. L'administrateur peut tout régler ; l'utilisateur ordinaire travaille seulement dans son espace.
i Un mot de passe solide est long, différent pour chaque compte et sans information personnelle. On ferme ou on verrouille sa session avant de partir.
T Au collège de Sangmélima, seul le professeur a un compte administrateur. | Range chaque action selon le compte nécessaire.
N'importe quel compte :: changer son propre mot de passe ; écrire une rédaction ; ranger ses propres dossiers ; choisir son fond d'écran ; verrouiller sa session
Compte administrateur :: créer le compte d'un nouvel élève ; supprimer le compte d'un ancien élève ; installer un logiciel pour tous ; lire les dossiers de tous les comptes ; transformer un élève en administrateur
O Une nouvelle élève arrive en 5e : le professeur lui prépare un compte. | Remets les étapes dans l'ordre.
Le professeur ouvre sa session d'administrateur > Le professeur va dans les paramètres > Le professeur ouvre la rubrique des comptes > Le professeur choisit « Ajouter un compte » > Le professeur saisit le nom de l'élève et un mot de passe provisoire > Le professeur ferme sa session d'administrateur > L'élève ouvre sa session avec le mot de passe provisoire > L'élève remplace le mot de passe provisoire par un secret
G Plus un code a de combinaisons, plus il est difficile à deviner. | Règle le nombre de codes possibles.
Un code d'un seul chiffre, de 0 à 9 => 10 codes | 0 100 1
Un code de 2 chiffres, de 00 à 99 => 100 codes | 0 200 5
Un code de 3 chiffres, de 000 à 999 => 1000 codes | 0 2000 100
Un code de 4 chiffres, de 0000 à 9999 => 10000 codes | 0 20000 1000
Un code d'une seule lettre minuscule, sans accent => 26 codes | 0 50 1
Un code de 2 lettres minuscules : 26 fois 26 => 676 codes | 500 800 2
S Un compte vaut ce que vaut la prudence de son propriétaire. | Touche ce qui met le compte en danger.
{Le mot de passe a douze caractères}, mais [il est écrit sous le clavier].
[Hervé choisit sa date de naissance], alors qu'{il connaît les conseils}.
{Zara change son mot de passe}, puis [elle le donne à sa meilleure amie].
{La séance est finie}, et [Loïc part en laissant sa session ouverte].
[Le même mot de passe sert partout], même si {il mélange chiffres et lettres}.
{Le code est secret}, mais [Ruth le tape devant toute la classe].
= i5-bureau Le bureau et les fenêtres
i Une fenêtre peut être réduite, agrandie, restaurée, déplacée, étirée ou fermée. Réduire n'arrête pas l'application ; fermer l'arrête.
i Les paramètres (ou panneau de configuration) règlent l'affichage, le son, la date, la souris, les imprimantes.
R Plusieurs applications peuvent rester ouvertes, à condition de savoir manier leurs fenêtres. | Relie chaque geste à son effet.
Cliquer sur Réduire => la fenêtre se cache, mais l'application continue
Cliquer sur Agrandir => la fenêtre occupe tout l'écran
Cliquer sur Restaurer => la fenêtre reprend sa taille d'avant
Cliquer sur la croix => l'application s'arrête
Tirer la barre de titre => la fenêtre change de place
Tirer un bord => la fenêtre s'élargit
Tirer la barre de défilement => on voit la suite du contenu
V Quand quelque chose est mal réglé, on ouvre la bonne rubrique des paramètres. | Complète avec le nom de la rubrique.
L'horloge a trois heures de retard : ouvre [Date et heure].
Les lettres et les icônes sont trop petites sur l'écran : ouvre [Affichage].
Le pointeur file trop vite sous ta main : ouvre [Souris].
Une touche écrit Q à la place de A : ouvre [Clavier].
On n'entend plus rien dans les haut-parleurs : ouvre [Son].
Les documents ne sortent pas sur la bonne machine : ouvre [Imprimantes].
+ Corbeille ; Batterie ; Webcam
S Un camarade explique les fenêtres, mais il se trompe à chaque fois. | Touche le geste qui ne convient pas.
{Pour agrandir la fenêtre}, [clique sur la croix].
[Vide la corbeille] {pour changer le fond d'écran}.
{Pour déplacer la fenêtre}, [tire la barre de défilement].
[Éteins l'écran] {pour fermer une application}.
{Pour retrouver une fenêtre réduite}, [redémarre l'ordinateur].
{Pour voir deux fenêtres à la fois}, [agrandis la première en plein écran].
P Sur l'ordinateur, une manœuvre est une petite suite de gestes. | Remets les gestes de la manœuvre dans l'ordre.
ouvrir les paramètres > choisir Affichage > augmenter la taille des lettres > fermer les paramètres
faire un clic droit sur le bureau > choisir Nouveau > choisir Dossier > taper son nom > appuyer sur Entrée
placer le pointeur sur le bord > appuyer sur le bouton gauche > tirer vers la droite > relâcher le bouton
ouvrir la corbeille > choisir le fichier effacé > cliquer sur Restaurer > le retrouver dans son dossier d'origine
brancher la clé > ouvrir son contenu > ouvrir la photo > fermer la photo > éjecter la clé
ouvrir la calculatrice > la réduire > lire l'énoncé caché derrière elle > rouvrir la calculatrice > faire le calcul
@ i02 Connaître et protéger sa machine
= i5-caracteristiques Les caractéristiques d'un ordinateur
i Le processeur se mesure en gigahertz (GHz), la mémoire vive et le disque en gigaoctets (Go), l'écran en pouces.
i Un logiciel a aussi ses caractéristiques : nom, version, taille, langue, licence.
R À Douala, une vendeuse lit l'étiquette d'un ordinateur à un client. | Relie chaque caractéristique à sa valeur.
La vitesse du processeur => 2,4 GHz
La mémoire vive, vidée à l'arrêt => 8 Go
Le disque, gardé sans courant => 1 To
La diagonale de l'écran => 15,6 pouces
La finesse de l'image => 1 920 × 1 080 pixels
L'autonomie de la batterie => 6 heures
La masse de l'appareil => 1,8 kg
B Le collège compare la mémoire vive de six ordinateurs. Poste A : 4 Go. Poste B : le double de A. Poste C : le double de B. Poste D : autant que A et B réunis. Poste E : la moitié de A. Poste F : autant que B et C réunis. | Monte chaque barre à la mémoire vive, en gigaoctets.
Poste A = 4
Poste B = 8
Poste C = 16
Poste D = 12
Poste E = 2
Poste F = 24
T Une fiche technique décrit à la fois la machine et ses programmes. | Range chaque caractéristique.
Du matériel :: 8 Go de mémoire vive ; un processeur à quatre cœurs ; un écran de 15 pouces ; un disque de 512 Go ; quatre ports USB ; une batterie amovible
Du logiciel :: version 12.1 ; menus en français et en anglais ; licence libre ; nom de l'éditeur ; dernière mise à jour en mars ; ouvre les fichiers .odt et .docx
S Un vendeur pressé a mélangé les unités sur ses fiches. | Touche la caractéristique impossible de chaque fiche.
Fiche 1 : {écran de 15 pouces}, {mémoire vive de 8 Go}, [processeur de 3 kg].
Fiche 2 : [écran de 17 GHz], {disque de 500 Go}, {batterie de 5 heures}.
Fiche 3 : {processeur de 2 GHz}, [mémoire vive de 4 pouces], {masse de 2 kg}.
Fiche 4 : {écran de 14 pouces}, [disque de 1 000 litres], {deux ports USB}.
Fiche 5 : [batterie de 9 octets], {mémoire vive de 16 Go}, {disque de 2 To}.
Fiche 6 : {processeur à deux cœurs}, {écran de 11 pouces}, [clavier de 12 GHz].
= i5-mise-a-jour Mises à jour et antivirus
i Une mise à jour corrige les défauts d'un logiciel, ferme des failles et ajoute parfois des fonctions.
i Un virus est un programme nuisible qui se recopie. L'antivirus le cherche, le bloque ou le met en quarantaine ; il doit être mis à jour souvent.
O Aminatou reçoit une clé USB trouvée dans le bus : elle ne l'ouvre pas tout de suite. | Remets ses gestes dans l'ordre.
Mettre l'antivirus à jour > Brancher la clé sans ouvrir ses fichiers > Choisir la clé dans l'antivirus > Lancer l'analyse > Attendre la fin de l'analyse > Lire le rapport > Mettre en quarantaine les fichiers dangereux > Ouvrir les autres fichiers
T Tous les problèmes d'ordinateur ne viennent pas d'un virus. | Range chaque signe.
Un virus est possible :: des publicités s'ouvrent toutes seules ; des fichiers changent de nom sans toi ; l'antivirus s'est désactivé tout seul ; des messages partent de ton compte sans toi ; tes dossiers deviennent des raccourcis
Le matériel est abîmé :: du jus a coulé sur le clavier ; l'écran est fendu ; le câble de la souris est coupé ; le ventilateur grince ; la prise du chargeur est tordue
X Un logiciel est comme une moustiquaire : un petit trou suffit pour laisser entrer l'ennemi. | Complète le texte.
Les pirates cherchent des trous, appelés [failles], dans les logiciels.
L'auteur publie alors une [mise à jour] qui les bouche.
Il faut une [connexion] à Internet pour la télécharger.
Avant une grande installation, on fait une [sauvegarde] de ses documents.
À la fin, le système demande parfois de [redémarrer] l'ordinateur.
L'antivirus aussi se met à jour, car de nouveaux [virus] apparaissent chaque jour.
+ housse ; imprimante ; calculatrice ; dessiner
G Entretenir ses logiciels prend du temps et de la place. | Règle chaque valeur.
Télécharger 600 Mo à 10 Mo par seconde dure => 60 s | 0 120 5
Analyser 40 000 fichiers à 1 000 fichiers par minute dure => 40 min | 0 120 5
Une analyse commence à 14 h 10 et dure 35 min. Elle finit à 14 h => 45 min | 0 60 1
Une mise à jour tous les 7 jours. En 28 jours, cela fait => 4 fois | 0 20 1
Taille d'une sauvegarde de 120 photos de 5 Mo => 600 Mo | 0 1000 50
Il reste 12 Go libres. Après une mise à jour de 5 Go, il reste => 7 Go | 0 20 1
@ i03 Fichiers et raisonnement
= i5-dossiers L'arborescence et le chemin d'accès
i Les dossiers s'emboîtent : un dossier peut contenir des fichiers et d'autres dossiers. Cette organisation s'appelle l'arborescence.
i Le chemin d'accès donne tous les dossiers à ouvrir, du plus grand au plus petit, puis le nom du fichier.
P Le chemin d'accès part du disque ou de la clé, va du dossier le plus large au plus précis et finit au fichier. | Remets les morceaux du chemin dans l'ordre.
Clé USB > Musique > Musique de la chorale > Chants de Noël > cantique.mp3
Disque D > Collège > Cours de 5e > Anglais de 5e > leçon3.odt
Disque D > Photos > Photos de famille > Mariage de Tata > gâteau.jpg
Documents > Courrier > Lettres à la mairie > demande.odt
Carte mémoire > Vidéos > Vidéos de sport > Matchs de football > finale.mp4
Disque externe > Livres > Contes du Cameroun > la tortue.pdf
V Documents contient les dossiers École et Maison. École contient les dossiers Maths et SVT. Dans Maths : devoir.odt et fractions.odt. Dans SVT : graine.jpg. Dans Maison : ndolé.odt. | Complète chaque phrase.
La photo de la graine est rangée directement dans le dossier [SVT].
Les dossiers Maths et SVT sont placés directement dans le dossier [École].
Le dossier qui contient directement deux textes est [Maths].
La recette de cuisine est rangée directement dans le dossier [Maison].
De Maths, on remonte dans École, puis on remonte encore dans [Documents].
Le chemin de la recette est Documents\Maison\[ndolé.odt].
+ Corbeille ; Musique ; graine.odt ~ La graine est une image : graine.jpg.
R L'explorateur retrouve un fichier perdu si on lui donne un bon critère. L'étoile remplace n'importe quels caractères. | Relie chaque recherche à ce qu'elle trouve.
*.jpg => toutes les images JPG
exposé* => les fichiers dont le nom commence par « exposé »
*2026* => les fichiers dont le nom contient 2026
Modifié : aujourd'hui => les fichiers changés depuis ce matin
Taille : plus de 1 Go => les fichiers très lourds
*.mp3 => les sons et les chansons MP3
G Couper enlève, copier ajoute : compte bien. | Règle chaque nombre.
Un dossier a 3 sous-dossiers de 12 fichiers. Nombre de fichiers => 36 | 0 60 1
Un dossier a 40 fichiers. On en coupe 15 vers une clé. Il en reste => 25 | 0 60 1
Un dossier a 40 fichiers. On en copie 15 vers une clé. Il en reste => 40 | 0 60 1
Deux textes de 3 Mo et une vidéo de 44 Mo. Taille du dossier => 50 Mo | 0 100 1
On supprime 8 fichiers, on en restaure 5. Fichiers encore dans la corbeille => 3 | 0 20 1
Nombre de dossiers dans le chemin Documents\École\Maths\devoir.odt => 3 | 0 10 1
= i5-graphes Graphes à sens unique et tâches partagées
i Dans un graphe orienté, chaque lien a un sens, comme une rue à sens unique : on ne peut pas le prendre à l'envers.
i Une ressource (personne, machine, salle) ne sert qu'à une tâche à la fois : deux tâches qui la demandent doivent se suivre.
G Des rues à sens unique : A→B 3 km ; B→C 4 km ; A→C 9 km ; C→D 2 km ; B→D 8 km. | Règle chaque valeur.
Longueur du chemin A-B-D => 11 km | 0 20 1
Longueur du chemin A-B-C-D => 9 km | 0 20 1
Plus courte distance de A à C => 7 km | 0 20 1
Plus courte distance de B à D => 6 km | 0 20 1
Nombre de chemins différents de A à D => 3 | 0 10 1
Nombre de chemins de D vers A => 0 | 0 10 1
T Cinq rues à sens unique relient quatre carrefours : A→B, B→C, C→D, D→A et B→D. | Range chaque trajet.
Trajet permis :: A-B-C ; B-D-A ; C-D-A-B ; A-B-D ; D-A-B-C ; B-C-D
Trajet interdit : une rue est prise à l'envers :: B-A-D ; A-B-A ; D-C-B ; D-B-C ; C-B-D ; A-D-A
O Madame Ngo Bassa coud un uniforme scolaire. Chaque tâche dépend de la précédente. | Remets les tâches dans l'ordre.
Prendre les mesures de l'élève > Dessiner le patron sur du papier > Poser le patron sur le tissu > Couper le tissu > Épingler les morceaux ensemble > Coudre les morceaux > Faire essayer l'uniforme > Faire les retouches > Livrer l'uniforme
S Deux tâches se gênent quand elles demandent la même ressource au même moment. | Touche la ressource disputée.
{La 5e A} et {la 5e B} veulent [le vidéoprojecteur] à dix heures.
{Deux frères} doivent taper leur exposé sur [le seul ordinateur] de la maison.
{Le pain} et {le poulet} doivent cuire dans [l'unique four].
[Le professeur de musique] est attendu {à la chorale} et {au conseil de classe} à midi.
{La mairie} et {l'école} ont réservé [la même salle] samedi.
{L'affiche} et {le bulletin} attendent [l'imprimante couleur].
@ i04 Le traitement de texte
= i5-saisie Sélectionner, déplacer, corriger
i On sélectionne avant d'agir : double-clic pour un mot, triple-clic pour un paragraphe, Ctrl + A pour tout le document.
i Le presse-papiers garde ce que l'on copie ou coupe, jusqu'à la copie suivante. Le correcteur ne voit pas toutes les fautes : on relit toujours.
R Bien sélectionner, c'est la moitié du travail. | Relie chaque geste à ce qu'il sélectionne.
Double-cliquer sur un mot => ce mot seulement
Cliquer trois fois de suite dans un paragraphe => le paragraphe entier
Cliquer dans la marge, à gauche d'une ligne => cette ligne
Taper Ctrl + A => tout le document
Maintenir Maj et cliquer plus loin => tout ce qui va du curseur jusqu'au clic
Maintenir Maj et taper la flèche droite => un seul caractère de plus
O Dans son récit, Boris a écrit la fin avant le milieu. Il faut déplacer un paragraphe. | Remets les gestes dans l'ordre.
Repérer le paragraphe mal placé > Sélectionner le paragraphe mal placé > Choisir Couper > Placer le curseur au bon endroit > Choisir Coller > Relire l'ensemble du récit > Enregistrer la nouvelle version
S Le correcteur laisse passer un mot qui existe, même s'il n'a rien à faire là. | Touche le mot à remplacer.
Le [pécheur] rentre avec sa pirogue et ses filets.
Elle boit un [vert] d'eau fraîche.
Nous avons mangé du [poison] braisé au marché.
Mon petit frère a mal aux [dans] depuis hier.
Le boulanger pétrit la pâte du [pin] avant l'aube.
Le bébé dort sur le dos de sa [mer].
X Copier et couper se servent d'une mémoire que l'on ne voit pas. | Complète le texte.
Quand on choisit Copier, le texte sélectionné est gardé dans le [presse-papiers].
Si l'on choisit [Couper], il disparaît en plus de sa place.
La commande [Coller] le fait apparaître à l'endroit du [curseur].
On peut répéter ce geste [plusieurs] fois : le texte revient toujours.
Mais une nouvelle copie prend sa place : l'ancien texte est alors [remplacé].
+ Annuler ; zoom ; imprimé ; ruban
= i5-mise-en-forme Mettre en forme et imprimer
i On met en forme les caractères (gras, taille, couleur), les paragraphes (alignement, interligne) et la page (marges, orientation).
i Avant d'imprimer, on regarde l'aperçu, puis on choisit l'imprimante, les pages et le nombre de copies.
V L'alignement et l'orientation dépendent du document. | Complète avec le bon réglage.
Le titre d'une affiche se place au milieu de la ligne : il est [centré].
Dans un journal, les deux bords du texte sont bien droits : il est [justifié].
La signature d'une lettre se place souvent du côté droit : elle est [alignée à droite].
Un tableau très large demande une page couchée : l'orientation [paysage].
Une lettre s'écrit sur une page debout : l'orientation [portrait].
Pour écarter les lignes d'un texte, on augmente l'[interligne].
+ souligné ; italique ; exposant
T Avant de cliquer, demande-toi ce que tu veux transformer. | Range chaque réglage.
Les caractères :: le gras ; la taille 14 ; la couleur bleue ; le souligné ; le choix de la police
Le paragraphe :: l'alignement à droite ; l'interligne double ; le retrait de la première ligne ; l'espace avant le paragraphe
La page :: l'orientation paysage ; les marges de 2 cm ; le format A4 ; le numéro en bas de chaque feuille
G Imprimer coûte cher : on calcule avant d'appuyer. | Règle chaque nombre.
Un document de 4 pages pour 30 élèves, en recto => 120 feuilles | 0 200 5
Le même, en recto verso => 60 feuilles | 0 200 5
Imprimer les pages 3 à 7 => 5 pages | 0 20 1
Imprimer les pages 2 et 5 à 8 => 5 pages | 0 20 1
Un document de 9 pages en recto verso => 5 feuilles | 0 20 1
8 pages à 25 F la page => 200 F | 0 500 25
S Pour la kermesse, chaque équipe a fait une affiche. Il reste des défauts. | Touche le défaut de chaque affiche.
{Le titre est très gros}, mais [il est écrit en jaune sur du blanc].
{Le lieu est indiqué}, mais [l'heure a été oubliée].
[Le texte emploie neuf polices différentes], même si {chaque phrase est juste}.
{Les marges sont régulières}, mais [les lettres sont trop petites pour être lues de loin].
{L'image est belle}, mais [elle cache la moitié du titre].
[Tout est souligné], si bien que {plus rien ne ressort}.
# Recherche et communication sur Internet
@ i05 Découvrir Internet
= i5-internet Internet et ses services
i Internet est un réseau mondial qui relie des milliers de réseaux. Le Web n'est qu'un de ses services : ce sont les pages reliées par des liens.
i Une page demandée est envoyée par un serveur, un ordinateur toujours prêt à répondre.
F Internet a grandi pas à pas, d'abord dans les universités. | Place chaque événement en face de sa date.
1969 @ Des universités américaines relient leurs ordinateurs
1971 @ Le premier courriel est envoyé entre deux machines
1983 @ Le réseau adopte un langage commun, TCP/IP
1991 @ Les premières pages web s'ouvrent au public
1997 @ Le Cameroun se connecte à Internet
2001 @ L'encyclopédie libre Wikipédia est créée
R Internet rend des services très différents. | Relie chaque service à ce qu'il permet.
Le Web => lire des pages reliées par des liens
Le courrier électronique => envoyer une lettre et des fichiers à une adresse
La messagerie instantanée => échanger de courts messages en direct
La visioconférence => se voir et se parler à plusieurs
Le forum => lire des questions et des réponses classées par sujet
Le transfert de fichiers => déposer de gros fichiers sur un serveur
La radio en ligne => écouter une émission sans antenne radio
X En une seconde, une page peut traverser la mer pour arriver jusqu'à ton écran. | Complète le récit de son voyage.
Ton [navigateur] envoie une demande à un ordinateur lointain, le [serveur].
Celui-ci découpe la page en petits morceaux, les [paquets].
À chaque carrefour, un [routeur] choisit leur chemin.
Beaucoup voyagent dans des [câbles] posés au fond des océans.
À l'arrivée, les morceaux sont remis dans l'[ordre] et la page s'affiche.
+ timbre ; désordre ; clavier ; haut-parleur
S Tout ne demande pas une connexion : beaucoup de travaux se font hors ligne. | Touche l'action qui a besoin d'Internet.
{Elle additionne ses dépenses dans un tableur}, puis [elle envoie le fichier à sa tante].
[Il regarde la météo du jour à Maroua], puis {il éteint son téléphone}.
{Fatou lit un livre déjà téléchargé}, puis [elle cherche un mot dans une encyclopédie en ligne].
[Jean appelle son oncle en vidéo] après {avoir retouché une photo}.
{Le secrétaire imprime une lettre}, puis [il relève les courriels du collège].
{On écoute un disque} pendant que [le logiciel télécharge sa mise à jour].
= i5-acces Se connecter à Internet
i Le fournisseur d'accès (FAI) vend la connexion. Le modem adapte les signaux entre la ligne et l'ordinateur.
i Le débit est la quantité de données transmise par seconde. 1 octet = 8 bits : à 8 mégabits par seconde, on reçoit 1 Mo par seconde.
R Il existe plusieurs routes pour arriver à Internet. | Relie chaque moyen d'accès à sa description.
La fibre optique => la lumière circule dans un fil de verre
L'ADSL => les données passent par la ligne de téléphone en cuivre
La 4G => le téléphone parle à une antenne du réseau mobile
Le satellite => une parabole sert dans un village isolé
Le Wi-Fi => une borne émet des ondes dans la maison ou l'école
Le partage de connexion => un téléphone sert de borne à un ordinateur
T Le collège de Yokadouma compare des offres. | Range chaque question du directeur.
Sur le prix :: Combien coûte le forfait par mois ? ; L'installation est-elle payante ? ; Y a-t-il une réduction pour les écoles ? ; Que paie-t-on si l'on dépasse le forfait ?
Sur la qualité :: Quel est le débit ? ; Les coupures sont-elles fréquentes ? ; En combien de jours répare-t-on une panne ?
Sur la couverture :: La fibre passe-t-elle dans le quartier ? ; Où se trouve l'antenne la plus proche ? ; Le signal traverse-t-il la forêt jusqu'ici ?
G Avant de payer un forfait, on calcule. Les prix sont des exemples. | Règle chaque valeur.
Une heure de vidéo consomme 1 Go. Avec 5 Go, on regarde => 5 h | 0 20 1
À 2 Mo par seconde, un fichier de 60 Mo arrive en => 30 s | 0 100 5
Un débit de 8 mégabits par seconde donne, par seconde => 1 Mo | 0 10 1
Sur un forfait de 10 Go, 6,5 Go sont consommés. Il reste => 3.5 Go | 0 10 0.5
À 500 F le gigaoctet, 3 Go coûtent => 1500 F | 0 5000 100
30 Go à répartir sur 30 jours font, par jour => 1 Go | 0 10 1
B Une élève mesure ce que consomme une heure d'usage, en mégaoctets. Pages web : 30. Musique : le double. Jeu : autant que pages et musique réunies. Appel vidéo : dix fois les pages. Vidéo simple : le double de l'appel vidéo. Vidéo nette : 300 de plus que la vidéo simple. | Monte chaque barre à la consommation, en mégaoctets.
Pages web = 30
Musique = 60
Jeu = 90
Appel vidéo = 300
Vidéo simple = 600
Vidéo nette = 900
@ i06 Naviguer et chercher
= i5-url Les adresses des sites
i Une adresse web (URL) se lit dans l'ordre : le protocole https://, le nom de domaine, son extension (.cm, .org, .com), puis le chemin de la page.
i Le cadenas ou le « s » de https montre que l'échange est chiffré. Il ne prouve pas que le site est honnête.
P Toutes ces adresses sont inventées, mais elles respectent les règles. | Remets les morceaux de l'adresse dans l'ordre.
https:// > www. > ecole-exemple > .cm > /notes.html
https:// > meteo-exemple > .org > /maroua.html
https:// > fr. > encyclo-exemple > .org > /volcan.html
https:// > boutique-exemple > .com > /livres > /atlas.html
https:// > www. > journal-exemple > .net > /sport > /resultats.html
https:// > musee-exemple > .cm > /salles > /masques.html
R L'extension donne une idée du pays ou du genre d'organisme. | Relie chaque extension à son origine.
.cm => Cameroun
.ng => Nigeria
.fr => France
.org => à l'origine, des organisations sans but commercial
.com => à l'origine, des entreprises commerciales
.edu => surtout des universités américaines
.gov => l'administration des États-Unis
S Une adresse bien écrite n'a ni espace, ni virgule, ni signe oublié, doublé ou à l'envers. | Touche l'adresse mal écrite.
{https://www.exemple.cm} ou [https://www exemple.cm]
[htps://livres.exemple.org] ou {https://livres.exemple.org}
{https://sport.exemple.com} ou [https://sport.exemple,com]
[https://www..exemple.fr] ou {https://www.exemple.fr}
{https://eau.exemple.org/lac} ou [https:\\eau.exemple.org\lac]
[https:/exemple.net/photos] ou {https://exemple.net/photos}
X De page en page, on suit des liens : on dit que l'on navigue. | Complète le texte.
Un clic sur un lien [hypertexte] ouvre une autre page.
Son adresse apparaît alors dans la [barre d'adresse].
Le petit [cadenas] indique que l'échange est chiffré : un curieux ne peut pas le lire en route.
Mais il ne garantit pas que le site est [honnête].
La première page d'un site s'appelle la page d'[accueil].
Si une page a été supprimée, un message d'[erreur] 404 s'affiche.
+ corbeille ; ventilateur ; adieu ; bleu
= i5-recherche Bien chercher sur le Web
i Un bon mot-clé est précis. Quand un mot a plusieurs sens, on en ajoute un second pour lever le doute.
i Un résultat montre un titre, une adresse et un extrait. On compare plusieurs pages, puis on note ses sources.
V Un même mot peut avoir deux sens : le second mot-clé guide le moteur. | Complète chaque recherche.
Pour cuisiner le fruit, tape « avocat » et [recette].
Pour découvrir le métier, tape « avocat » et [tribunal].
Pour élever un petit animal blanc, tape « souris » et [rongeur].
Pour acheter un appareil, tape « souris » et [sans fil].
Pour savoir quand décolle l'avion, tape « vol Garoua » et [horaires].
Pour savoir combien de kilomètres parcourt le fleuve, tape « Sanaga » et [longueur].
+ joli ; bonjour ; chose
T Chaque résultat de recherche se lit en trois parties. | Range chaque morceau, tiré de pages inventées.
Titre du résultat :: Les volcans du Cameroun, dossier complet ; Tout savoir sur le lac Nyos ; Visiter le mont Cameroun
Adresse de la page :: geologie.exemple.cm/volcans ; www.exemple.org/lac-nyos ; voyage.exemple.com/mont-cameroun
Extrait de la page :: … le sommet dépasse 4 000 mètres, et la montée dure… ; … en 1986, un nuage de gaz sort du lac et tue… ; … les coulées de lave ont coupé la route de… ; … prévoyez de l'eau, un guide et des vêtements…
O Rachel veut mettre une photo de la chute d'Ekom-Nkam dans son exposé. | Remets ses gestes dans l'ordre.
Taper des mots-clés précis > Repérer une belle photo > Vérifier que l'auteur autorise son usage > Faire un clic droit sur la photo > Choisir « Enregistrer l'image sous… » > Choisir son dossier et valider > Insérer la photo dans l'exposé > Écrire dessous le nom de l'auteur
S Un chercheur prudent remarque les détails. | Touche l'indice qui doit faire douter.
{La page est bien décorée}, mais [aucun auteur n'est nommé].
{Le tableau donne la population de la ville}, mais [ses chiffres datent de 1987].
[Le résultat porte la mention « sponsorisé »], même si {son titre est attirant}.
{Trois sites donnent la même altitude}, mais [celui-ci annonce le double].
{Le logo ressemble à celui du ministère}, mais [l'adresse finit par un nom inconnu].
[Le texte promet de guérir toutes les maladies], et {il est écrit sans faute}.
@ i07 Communiquer avec prudence
= i5-courriel Lire et écrire un courriel
i Un courriel poli a un objet clair, une salutation, un texte court, une formule de politesse et une signature.
i Répondre écrit à l'expéditeur ; répondre à tous écrit aussi aux autres ; transférer envoie le message à une nouvelle personne.
R La messagerie range les messages et propose plusieurs commandes. | Relie chaque élément à son rôle.
Répondre => écrire à l'expéditeur seul
Répondre à tous => écrire à l'expéditeur et aux autres destinataires
Transférer => envoyer le message reçu à une nouvelle personne
Le trombone => joindre un fichier
Les brouillons => messages commencés, mais pas encore envoyés
Les indésirables => publicités et messages suspects mis de côté
La boîte de réception => messages qui viennent d'arriver
P Un courriel suit toujours le même plan. | Remets les parties du message dans l'ordre.
Objet : absence de lundi > Bonjour Monsieur, > Je serai au dispensaire lundi matin. > Merci de votre compréhension. > Nadège, 5e B
Objet : photos de la sortie > Bonjour à tous, > Vous trouverez les photos de Limbé ci-jointes. > À bientôt, > Le club nature
Objet : question sur l'exercice 4 > Bonjour Madame, > Faut-il faire aussi la partie B ? > Merci d'avance. > Idriss, 5e A
Objet : invitation à la fête > Chère Tante, > Nous fêtons samedi les 80 ans de Grand-père. > Peux-tu venir avec tes enfants ? > Je t'embrasse. > Chantal
Objet : livre emprunté > Bonjour Ahmadou, > Je te rends ton livre vendredi. > Amicalement, > Steve
Objet : réunion du club > Bonjour, > La réunion aura lieu mardi à 15 h, en salle 6. > Apportez un cahier ce jour-là. > Cordialement, > Le président du club
T L'objet est la première chose que lit le destinataire. | Range chaque objet.
Objet clair :: Absence de Nadège, 5e B, lundi ; Photos de la sortie à Limbé ; Question sur l'exercice 4 de maths ; Réunion du club mardi à 15 h ; Demande de certificat de scolarité
Objet à revoir :: Salut ; URGENT !!!!!! ; Un truc à te dire ; Lis ça ; aaa ; Coucou, c'est moi
S Avant de cliquer sur Envoyer, on se relit toujours. | Touche ce qu'il faut corriger avant l'envoi.
{Le message est poli}, mais [la photo annoncée n'est pas jointe].
{L'objet est clair}, mais [tout le texte est en MAJUSCULES].
[Le message pour le professeur commence par « Yo ! »], mais {il est bien signé}.
{La pièce jointe est là}, mais [l'adresse du destinataire n'a pas de signe @].
[Le message n'est pas signé], alors que {le professeur a trois cents élèves}.
{Le texte est court}, mais [il dévoile à toute la classe la maladie d'un ami].
= i5-communaute Communautés en ligne et pièges
i Une communauté virtuelle réunit des personnes autour d'un sujet. Elle a des règles et des modérateurs.
i Personne d'honnête ne demande ton mot de passe ou ton code. En cas de menace ou d'insultes : garder les preuves, bloquer, signaler, en parler à un adulte.
S Ces messages inventés ressemblent à ceux que les escrocs envoient chaque jour. | Touche la partie qui révèle l'arnaque.
{Ici le service clients.} [Donnez-nous votre code secret.]
{Félicitations !} [Payez 2 000 F pour toucher votre million.]
{Bonjour, c'est ton cousin.} [Envoie vite l'argent, n'appelle personne.]
[Partage à vingt amis ou ton compte sera fermé.] {Bonne soirée.}
{Votre colis est arrivé.} [Tapez ici le numéro de votre carte.]
[Gagnez 300 000 F par semaine sans travailler.] {Merci de votre attention.}
R Pour entrer dans un groupe en ligne, il faut en connaître les mots. | Relie chaque mot à son sens.
Le modérateur => personne qui fait respecter les règles du groupe
La charte => texte des règles que chacun accepte
Le pseudonyme => nom choisi pour ne pas montrer le vrai
Le profil => page qui présente un membre
Bloquer => empêcher quelqu'un de t'écrire
Signaler => avertir les responsables d'un contenu grave
Se désinscrire => quitter la communauté
T Une publication peut être copiée en une seconde et rester des années. | Range chaque contenu selon la décision à prendre.
Je peux le publier :: la photo de mon dessin ; mon avis poli sur un roman ; la date de la kermesse ouverte à tous ; ma recette de beignets
Je demande d'abord l'accord :: la photo de groupe de la classe ; la voix enregistrée d'un ami ; la vidéo où ma cousine danse ; le poème d'une camarade
Je ne le publie jamais :: mon mot de passe ; l'adresse et le plan de la maison ; le code du téléphone de Papa ; la carte d'identité de Maman
V Le harcèlement en ligne n'est jamais la faute de la victime. | Complète chaque conseil.
On t'insulte dans un groupe : garde des [captures] d'écran comme preuves.
Ne reste pas seul : parles-en vite à un [adulte] de confiance.
Pour que l'agresseur ne puisse plus t'écrire, utilise la commande [Bloquer].
Pour avertir les responsables du site, utilise la commande [Signaler].
On te réclame ton mot de passe : ne donne [rien], même à un ami.
Un inconnu te propose un rendez-vous secret : réponds [non] et raconte-le à tes parents.
+ Partager ; oui ; inconnu ; excuses
`, { classe: { curriculum: "CM-FR", level: "CINQUIEME" } });
