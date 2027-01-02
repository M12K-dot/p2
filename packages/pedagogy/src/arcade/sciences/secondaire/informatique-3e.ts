import { fiches } from "../cep/fiches";

export const INFORMATIQUE_3E = fiches("COMPUTER_SCIENCE", String.raw`
# Architecture et représentation de l'information
@ i01 L'ordinateur de l'intérieur
= i3-architecture L'architecture de von Neumann
i Dans ce modèle, le programme et les données sont rangés dans la même mémoire. Le processeur, la mémoire et les entrées-sorties communiquent par des bus.
i Le processeur réunit l'unité de commande, l'unité arithmétique et logique (UAL) et des registres.
R Au cœur de la machine, chaque organe a une seule mission. | Relie chaque élément à sa fonction.
L'unité de commande => décode les instructions et donne les ordres
L'unité arithmétique et logique => calcule et compare
Les registres => très petites mémoires placées dans le processeur
Le bus de données => transporte les valeurs
Le bus d'adresses => indique quelle case de la mémoire est visée
Le bus de commande => porte les signaux « lire » et « écrire »
La mémoire morte => garde les instructions du premier démarrage
O Le programme demande d'additionner deux nombres rangés en mémoire. | Remets dans l'ordre le trajet de cette instruction.
Le processeur demande l'instruction à la mémoire > L'instruction arrive par le bus de données > L'unité de commande décode l'instruction > Le processeur demande les deux nombres à la mémoire > Les deux nombres arrivent dans les registres > L'UAL additionne les deux nombres > Le résultat est placé dans un registre > Le résultat est écrit en mémoire
T Toutes les mémoires ne se ressemblent pas : durée, taille et usage changent. | Range chaque description.
Mémoire vive (RAM) :: elle se vide quand le courant s'arrête ; elle contient le texte que l'on est en train de taper ; on ajoute une barrette pour ouvrir plus de programmes ; elle reçoit une copie du système au démarrage
Mémoire morte (ROM) :: elle contient les toutes premières instructions ; elle est lue avant même que le disque soit trouvé ; elle garde son contenu sans courant, mais on n'y range pas ses fichiers
Mémoire de masse :: elle garde les photos pendant des années ; le disque SSD en est un exemple ; la clé USB en est un exemple ; elle se compte souvent en téraoctets
X Avant les années 1950, changer de calcul pouvait prendre des jours. | Complète le texte.
Sur les premières machines, il fallait déplacer des [câbles] pour changer de calcul.
En 1945, John von Neumann décrit une machine où le [programme] est rangé en [mémoire], comme les données.
Le [processeur] y lit les instructions l'une après l'autre.
Des dispositifs d'[entrée], comme le clavier, fournissent les données.
Des dispositifs de [sortie], comme l'écran, donnent les résultats.
Des [bus] relient tous ces éléments.
+ antennes ; écran tactile ; souris ; papier
= i3-maintenance La maintenance informatique
i Préventive : avant la panne. Corrective : réparer après la panne. Évolutive : améliorer la machine ou le logiciel.
i La défragmentation regroupe les morceaux de fichiers d'un disque à plateaux ; elle est inutile sur un disque SSD.
i Une partition est une partie d'un disque, utilisée comme un disque à part.
T Le technicien d'un lycée de Bertoua classe ses interventions du mois. | Range chaque intervention.
Maintenance préventive :: dépoussiérer les ventilateurs ; vérifier l'onduleur chaque trimestre ; programmer une analyse antivirus chaque lundi ; sauvegarder le serveur chaque soir
Maintenance corrective :: remplacer une alimentation grillée ; réinstaller un système qui ne démarre plus ; éliminer un virus qui bloque un poste ; changer une touche cassée
Maintenance évolutive :: ajouter de la mémoire vive ; remplacer un disque à plateaux par un SSD plus rapide ; installer une version dotée de nouvelles fonctions
V Le système propose des outils pour prendre soin du disque. | Complète avec le nom de l'opération.
Les morceaux d'un fichier sont dispersés sur un disque à plateaux : on lance la [défragmentation].
Un disque unique est coupé en deux parties, C et D : c'est le [partitionnement].
Des milliers de fichiers temporaires occupent la place : on lance le [nettoyage].
On prépare une partition vide en effaçant toute son organisation : c'est le [formatage].
On copie ses documents ailleurs avant une opération risquée : c'est la [sauvegarde].
On enlève un logiciel avec tous ses composants : c'est la [désinstallation].
+ pagination ; mise à la ligne ; numérotation
B Un disque de 500 Go est analysé. Système : 60 Go. Programmes : le tiers du système. Textes : la moitié des programmes. Photos : quatre fois les programmes. Vidéos : le double des photos. Le reste est libre. | Monte chaque barre à l'espace occupé, en gigaoctets.
Système = 60
Programmes = 20
Textes = 10
Photos = 80
Vidéos = 160
Libre = 170
S Un dépanneur débutant va trop vite. | Touche le geste imprudent.
{Il défragmente le disque à plateaux}, puis [il coupe le courant au milieu].
[Elle formate la partition sans avoir copié ses photos], bien que {le message l'ait prévenue}.
{Il nettoie le ventilateur}, mais [la machine est restée branchée].
{Elle retire un vieux jeu}, puis [elle efface des fichiers du système au hasard].
{Il analyse tous les postes}, mais [avec un antivirus vieux de trois ans].
[Il installe un programme pirate], alors qu'{une version libre existe}.
@ i02 Mesurer et coder l'information
= i3-unites Les unités de mesure en informatique
i Le bit vaut 0 ou 1. Un octet compte 8 bits. En classe, on prend 1 Ko = 1 024 octets, 1 Mo = 1 024 Ko, 1 Go = 1 024 Mo, 1 To = 1 024 Go.
i Pour passer à l'unité plus petite, on multiplie par 1 024 ; pour passer à la plus grande, on divise.
G Ici, 1 Ko = 1 024 octets, et de même d'une unité à la suivante. | Règle le résultat de chaque conversion.
4 octets, en bits => 32 bits | 0 100 1
2 Ko, en octets => 2048 octets | 0 4096 64
3 Go, en Mo => 3072 Mo | 0 8192 64
5 120 Mo, en Go => 5 Go | 0 20 1
Un débit de 40 mégabits par seconde, en mégaoctets par seconde => 5 Mo | 0 40 1
Une image de 8 000 pixels, à 1 bit par pixel, en octets => 1000 octets | 0 4000 50
R Une fiche technique mélange des unités très différentes. | Relie chaque unité à ce qu'elle mesure.
Le hertz et ses multiples => la fréquence du processeur
Le bit par seconde => le débit d'une connexion
La page par minute => la vitesse d'une imprimante
Le pouce => la diagonale d'un écran
Le point par pouce => la finesse d'une impression ou d'une numérisation
Le pixel => le nombre de points d'une image à l'écran
Le tour par minute => la rotation d'un disque à plateaux
B Un explorateur affiche des tailles en Mo : photo 3 ; chanson 4 ; lettre 0,5 ; affiche 1 ; exposé 2,5 ; dictée 1,5. | Convertis avec 1 Mo = 1 024 Ko et monte chaque barre, en Ko.
Photo = 3072
Chanson = 4096
Lettre = 512
Affiche = 1024
Exposé = 2560
Dictée = 1536
S Un grand nombre ne veut pas dire une grande capacité : tout dépend de l'unité. | Touche la plus grande capacité de chaque ligne.
{900 Mo} [2 Go] {15 000 Ko}
[3 To] {800 Go} {90 000 Mo}
{100 octets} {640 bits} [1 Ko]
{1 Mo} [2 000 Ko] {900 000 octets}
{16 bits} [3 octets] {20 bits}
{500 Go} {0,4 To} [600 000 Mo]
= i3-codage Coder une information
i Une donnée est un élément brut ; elle devient une information quand on lui donne un sens. Coder, c'est la transformer selon une règle.
i Le code ASCII donne un nombre à chaque caractère : 65 pour A, 66 pour B, et ainsi de suite ; 97 pour a ; 48 pour le chiffre 0. Il compte 128 codes.
G En ASCII : A = 65, a = 97 et 0 = 48. Les lettres et les chiffres se suivent dans l'ordre. | Règle chaque valeur.
Code de la lettre D => 68 | 0 128 1
Code de la lettre e minuscule => 101 | 0 128 1
Code du chiffre 7 => 55 | 0 128 1
Code de la lettre J => 74 | 0 128 1
Écart entre le code d'une majuscule et celui de sa minuscule => 32 | 0 128 1
À un octet par caractère, taille du mot BREVET => 6 octets | 0 50 1
V Décoder, c'est suivre la règle à l'envers. A = 65, B = 66, C = 67… jusqu'à Z = 90. | Complète avec le mot codé.
Les codes 66, 65, 67 cachent le mot [BAC].
Les codes 82, 73, 90 cachent le mot [RIZ].
Les codes 77, 73, 76 cachent le mot [MIL].
Les codes 76, 65, 67 cachent le mot [LAC].
Les codes 83, 69, 76 cachent le mot [SEL].
Les codes 66, 85, 83 cachent le mot [BUS].
+ SAC ; ROI ; BAL ; MER
T Des données structurées suivent un modèle fixe, comme les colonnes d'un tableau ; les autres non. | Range chaque ensemble.
Données structurées :: le tableau des notes d'une classe ; la liste des contacts, avec nom et numéro ; le fichier des livres d'une bibliothèque ; le relevé des températures heure par heure ; le registre des naissances
Données non structurées :: une photo de mariage ; un message vocal ; le texte libre d'une lettre ; la vidéo d'un match ; un dessin numérisé
R Ces notions reviennent dans presque toutes les épreuves. | Relie chaque terme à sa définition ou à son exemple.
Une donnée => 38,5, sans autre précision
Une information => « Ali a 38,5 °C : il a de la fièvre »
Le codage => transformer un message selon une règle
Le décodage => retrouver le message de départ
Unicode => donne un code aux caractères de très nombreuses langues
Une image matricielle => grille de pixels, qui devient floue si on l'agrandit trop
Une image vectorielle => formes calculées, nettes à toutes les tailles
@ i03 Les systèmes de numération
= i3-binaire Le système binaire
i En base 2, on n'écrit qu'avec 0 et 1. De droite à gauche, les rangs valent 1, 2, 4, 8, 16, 32…
i Vers la base 10, on additionne les rangs qui portent un 1. Vers la base 2, on divise par 2 et on lit les restes du dernier au premier.
G Exemple : 110 en base 2 vaut 4 + 2, soit 6. | Règle la valeur décimale de chaque nombre binaire.
101 en base 2 => 5 | 0 63 1
1010 en base 2 => 10 | 0 63 1
1111 en base 2 => 15 | 0 63 1
10000 en base 2 => 16 | 0 63 1
11001 en base 2 => 25 | 0 63 1
101010 en base 2 => 42 | 0 63 1
V Un nombre décimal n'a qu'une écriture en base 2, si l'on n'ajoute pas de zéro inutile à gauche. | Complète avec l'écriture binaire.
Le nombre 6 s'écrit [110] en base 2.
Le nombre 9 s'écrit [1001] en base 2.
Le nombre 12 s'écrit [1100] en base 2.
Le nombre 13 s'écrit [1101] en base 2.
Le nombre 17 s'écrit [10001] en base 2.
Le nombre 20 s'écrit [10100] en base 2.
+ 1002 ~ Le chiffre 2 n'existe pas en base 2. ; 1011 ; 10010 ; 111
O On cherche l'écriture de 26 en base 2, par divisions successives. | Remets les étapes dans l'ordre.
26 divisé par 2 donne 13, reste 0 > 13 divisé par 2 donne 6, reste 1 > 6 divisé par 2 donne 3, reste 0 > 3 divisé par 2 donne 1, reste 1 > 1 divisé par 2 donne 0, reste 1 > On lit les restes du dernier au premier > On obtient 11010 > On vérifie : 16 + 8 + 2 = 26
S Pour comparer deux nombres binaires, on regarde d'abord leur longueur, puis les chiffres à partir de la gauche. | Touche le plus grand nombre de chaque ligne, en base 2.
{1011} [1100] {111}
[10000] {1111} {1010}
{101} {11} [110]
{10011} [10100] {1111}
{1000} [1001] {111}
{11011} {10111} [11100]
= i3-bases Octal, hexadécimal et calcul binaire
i La base 8 utilise les chiffres de 0 à 7. La base 16 utilise 0 à 9, puis A = 10, B = 11, C = 12, D = 13, E = 14, F = 15.
i Dans un nombre à deux chiffres en base 16, celui de gauche se multiplie par 16. En base 2, 1 + 1 = 10 : on pose 0 et on retient 1.
T Un nombre n'est bien écrit que si tous ses chiffres existent dans la base choisie. | Range chaque écriture sous la plus petite base qui l'accepte.
Base 2 :: 101 ; 1110 ; 10011
Base 8 :: 27 ; 106 ; 754
Base 10 :: 98 ; 180 ; 209
Base 16 :: 1F ; A7 ; 3C
G Exemple : 2B en base 16 vaut 2 × 16 + 11, soit 43. En base 8, 13 vaut 1 × 8 + 3, soit 11. | Règle la valeur décimale.
17 en base 8 => 15 | 0 100 1
20 en base 8 => 16 | 0 100 1
45 en base 8 => 37 | 0 100 1
1A en base 16 => 26 | 0 100 1
2F en base 16 => 47 | 0 100 1
FF en base 16 => 255 | 100 300 1
V Tous ces calculs sont posés en base 2. | Complète avec le résultat, en base 2.
101 + 10 = [111]
11 + 1 = [100]
101 + 101 = [1010]
110 + 11 = [1001]
111 + 1 = [1000]
1000 - 10 = [110]
1100 - 1 = [1011]
+ 112 ~ Le chiffre 2 n'existe pas en base 2. ; 202 ~ Le chiffre 2 n'existe pas en base 2. ; 10010
R Un chiffre de la base 16 remplace exactement quatre bits : c'est pour cela que les informaticiens l'aiment. | Relie chaque chiffre hexadécimal à ses quatre bits.
3 => 0011
7 => 0111
9 => 1001
A => 1010
C => 1100
E => 1110
F => 1111
# Tableur et citoyenneté numérique
@ i04 Les fonctions et les graphiques du tableur
= i3-fonctions Fonctions et références
i SOMME, MOYENNE, MAX, MIN, NB et RANG travaillent sur une plage : =SOMME(C2:C7). SI choisit entre deux résultats : =SI(condition;si vrai;si faux).
i À la recopie, une référence relative change (B2 devient B3) ; le signe $ bloque ce qui le suit ($F$1 ne change jamais).
G Les cellules B2 à B6 contiennent 12 ; 8 ; 15 ; 10 ; 5. | Règle le résultat de chaque formule.
=SOMME(B2:B6) => 50 | 0 100 1
=MOYENNE(B2:B6) => 10 | 0 100 1
=MAX(B2:B6)-MIN(B2:B6) => 10 | 0 100 1
=NB(B2:B6) => 5 | 0 100 1
=SOMME(B2:B3)*2 => 40 | 0 100 1
=SI(B3>=10;1;0) => 0 | 0 10 1
=SOMME(B2;B6) => 17 | 0 100 1
V La colonne C contient les notes sur 20 de six élèves, de C2 à C7. | Complète avec la formule qui répond à la question.
Total des six notes : [=SOMME(C2:C7)]
Moyenne de la classe : [=MOYENNE(C2:C7)]
Meilleure note : [=MAX(C2:C7)]
Note la plus basse : [=MIN(C2:C7)]
Nombre de notes déjà saisies : [=NB(C2:C7)]
Place de l'élève de la ligne 2 dans le classement : [=RANG(C2;C2:C7)]
« Admis » dès 10, sinon « Refusé » : [=SI(C2>=10;"Admis";"Refusé")]
+ =SOMME(C2;C7) ~ Le point-virgule n'additionne que ces deux cellules. ; MAX(C2:C7) ~ Il manque le signe =. ; =SI(C2>10;"Admis";"Refusé") ~ Avec >, un élève qui a exactement 10 serait refusé.
T La cellule C2 contient =SI(B2<10;"Refusé";SI(B2<14;"Admis";"Mention")). | Range chaque note de B2 selon le mot affiché.
Refusé :: 9,75 ; 4 ; 7,5 ; 9,99
Admis :: 10 ; 12 ; 13,5 ; 11,25
Mention :: 14 ; 15,5 ; 18 ; 14,25
R Une formule est écrite dans la ligne 2, puis recopiée dans la même colonne jusqu'à la ligne 5. | Relie chaque formule à ce qu'elle devient en ligne 5.
=B2*C2 => =B5*C5
=B2*$F$1 => =B5*$F$1
=$F$1*2 => =$F$1*2
=B$1+C2 => =B$1+C5
=SOMME(B$2:B2) => =SOMME(B$2:B5)
=B2/B$8 => =B5/B$8
= i3-graphiques Graphiques et mise en forme conditionnelle
i Courbe : une évolution dans le temps. Histogramme : une comparaison entre des catégories. Secteurs : les parts d'un tout.
i La mise en forme conditionnelle change la couleur d'une cellule quand sa valeur remplit une condition.
T Un graphique mal choisi cache ce que l'on veut montrer. | Range chaque série de données sous le graphique qui convient le mieux.
Courbe : évolution dans le temps :: la température relevée à Maroua chaque heure ; la taille d'une fille de 0 à 15 ans ; le prix du cacao, semaine après semaine
Histogramme : comparaison :: le nombre de livres lus dans quatre classes ; les buts marqués par six équipes ; la hauteur de cinq sommets ; la superficie de cinq régions
Secteurs : parts d'un tout :: la répartition d'un budget familial, en % ; la part de chaque culture dans un champ ; la composition de l'air, en %
B Lis les cellules l'une après l'autre. B2 : 20. B3 : =B2*3. B4 : =B3-B2. B5 : =SOMME(B2:B4). B6 : =MOYENNE(B2:B4). B7 : =MAX(B2:B5)-B2. | Monte chaque barre à la valeur affichée par la cellule.
B2 = 20
B3 = 60
B4 = 40
B5 = 120
B6 = 40
B7 = 100
O Le club de lecture veut présenter ses chiffres sous forme d'histogramme. | Remets les étapes dans l'ordre.
Saisir les données avec leurs titres > Sélectionner la plage de données > Ouvrir l'onglet Insertion > Choisir l'histogramme > Le graphique apparaît dans la feuille > Donner un titre au graphique et nommer ses axes > Regarder l'aperçu avant impression > Imprimer la feuille
S Règle de mise en forme : une note strictement inférieure à 10 passe en rouge. | Touche toutes les notes qui deviennent rouges.
Awa : {12} [8] {15} {10}
Blaise : [9,5] {11} [6] {14}
Clarisse : {10} {13} {17} [9]
Djibril : [7] [4,5] {10,5} {12}
Estelle : {16} {10} [9,9] {18}
Fabien : [3] {11,5} [8,25] {20}
@ i05 La citoyenneté numérique
= i3-verifier Vérifier une information
i Une infox est une fausse nouvelle diffusée pour tromper. On vérifie l'auteur, la date, le lieu et l'image, puis on recoupe avec plusieurs sources indépendantes.
i Partager une fausse nouvelle, même sans le vouloir, c'est l'aider à grandir.
T Il y a plusieurs façons de tromper avec une image ou un titre. | Range chaque exemple.
Image vraie, mais hors de son contexte :: une inondation de 2010 présentée comme celle d'hier ; une foule de stade présentée comme une manifestation ; une route d'un autre pays présentée comme la nôtre
Contenu fabriqué ou truqué :: une voix imitée par un logiciel ; un visage collé sur le corps d'un autre ; un communiqué inventé, avec un logo copié ; une capture d'écran retouchée
Titre trompeur :: « Drame ! » pour un simple retard de bus ; un titre que l'article dément plus bas ; un titre qui promet un secret jamais révélé
X Une vidéo annonce : « Toutes les écoles ferment dès demain ! » Blandine, élève à Limbé, ne se précipite pas. | Complète le récit de sa vérification.
Elle cherche d'abord l'[auteur] de la vidéo : personne ne la signe.
Elle regarde ensuite la [date] : elle n'est indiquée nulle part.
Elle lance alors une recherche par [image] et retrouve la même scène, filmée trois ans plus tôt.
La plaque d'une voiture montre même que c'est dans un autre [pays].
Enfin, le site [officiel] du ministère n'annonce rien.
Elle ne [transfère] donc pas la vidéo et explique pourquoi à son groupe.
+ musique ; efface ; école ; couleur
R Le vocabulaire de l'information en ligne s'est enrichi en quelques années. | Relie chaque terme à sa définition.
Une infox => fausse nouvelle diffusée pour tromper
Un hypertrucage => vidéo ou voix fabriquée par logiciel pour imiter quelqu'un
Un influenceur => personne très suivie, souvent payée pour vanter un produit
Un piège à clics => titre accrocheur qui sert seulement à attirer des visites
Une source => origine d'une information, que l'on peut retrouver
Recouper => comparer plusieurs sources qui ne dépendent pas l'une de l'autre
Un algorithme de recommandation => il propose ce qui ressemble à ce que tu as déjà regardé
S Un faux est presque parfait… sauf un détail. | Touche le détail qui trahit le faux.
{Le communiqué porte un cachet}, mais [il parle du 31 juin].
{La photo montrerait le marché de Garoua}, mais [on y voit la mer].
[Le témoin n'a ni nom ni ville], alors que {son récit est très long}.
{La photo serait prise à midi}, mais [les ombres sont immenses].
{Le logo est celui du ministère}, mais [l'adresse du site n'a rien à voir].
{Un journal connu est cité}, mais [il n'a jamais publié cet article].
= i3-cybercriminalite Cybercriminalité et données personnelles
i Au Cameroun, la loi du 21 décembre 2010 punit la cybercriminalité ; celle du 23 décembre 2024 protège les données personnelles.
i Une donnée personnelle permet de reconnaître quelqu'un. Les données dites sensibles (santé, croyances, opinions) demandent encore plus de prudence.
R Derrière un écran, un délit reste un délit. | Relie chaque délit à un exemple.
L'usurpation d'identité => ouvrir un compte au nom et avec la photo d'un voisin
L'accès frauduleux => entrer dans l'ordinateur d'une mairie sans autorisation
L'hameçonnage => imiter le message d'une banque pour obtenir un code
Le cyberharcèlement => humilier la même élève chaque jour dans un groupe
Le chantage => menacer de publier une photo si l'on n'est pas payé
La contrefaçon => vendre des copies interdites d'un logiciel
Le sabotage => détruire les fichiers d'une entreprise à distance
T Un formulaire en ligne pose souvent plus de questions que nécessaire. | Range chaque renseignement.
Donnée personnelle courante :: le nom et le prénom ; le numéro de téléphone ; l'adresse électronique privée ; l'adresse du domicile
Donnée personnelle sensible :: le résultat d'une analyse de sang ; la religion ; l'opinion politique ; la maladie dont on souffre
Renseignement qui ne désigne personne :: l'altitude du mont Oku ; les horaires du train ; le prix d'un sac de ciment ; le nombre d'habitants d'une ville
V On se protège avec des outils, mais aussi avec des droits. | Complète avec le bon terme.
Un code reçu sur le téléphone s'ajoute au mot de passe : c'est la [double authentification].
Un message que personne ne peut lire sans la clé est un message [chiffré].
Avant d'utiliser tes données, un service honnête demande ton [consentement].
Le petit fichier qu'un site dépose pour se souvenir de ta visite est un [cookie].
Le dispositif qui filtre les connexions venues d'Internet est le [pare-feu].
Tout ce que l'on laisse derrière soi en ligne forme les [traces numériques].
+ publipostage ; raccourci ; imprimé ; diaporama
F Les attaques et les lois avancent ensemble, avec parfois un temps de retard. | Place chaque événement en face de sa date.
1971 @ Creeper, premier programme qui se propage en réseau
1988 @ Le ver Morris bloque des milliers de machines
2000 @ Loi camerounaise sur le droit d'auteur
2002 @ Création de l'ANTIC, agence publique du numérique
2010 @ Loi camerounaise contre la cybercriminalité
2017 @ Le rançongiciel WannaCry frappe le monde entier
2024 @ Loi camerounaise sur les données personnelles
# Algorithmique et développement logiciel
@ i06 Variables et conditions
= i3-variables Variables, constantes et exécution
i Une constante garde la même valeur ; une variable peut changer. Leur déclaration se place avant Début.
i Incrémenter, c'est augmenter une variable d'un pas : i ← i + 1. Décrémenter, c'est la diminuer : i ← i - 1.
X L'algorithme VolumeCiterne calcule le volume d'eau d'une citerne ronde, de rayon r et de hauteur h. | Complète ses lignes.
[Constante] pi = 3,14
[Variables] r, h, v : [réel]
Début, puis [Écrire]("Rayon et hauteur ?")
[Lire](r, h)
v ← [pi] * r * r * h
Écrire("Volume : ", v), puis [Fin]
+ chaîne ~ Un volume est un nombre. ; Sinon ; 31,4 ; FinPour
G Fais tourner l'algorithme à la main, de gauche à droite. | Règle la valeur finale demandée.
c ← 0 ; c ← c + 1 ; c ← c + 1. Valeur de c => 2 | 0 50 1
n ← 10 ; n ← n - 1 ; n ← n - 3. Valeur de n => 6 | 0 50 1
a ← 3 ; b ← 5 ; a ← a + b ; b ← a - b. Valeur de b => 3 | 0 50 1
a ← 2 ; a ← a * a ; a ← a * a. Valeur de a => 16 | 0 50 1
s ← 12 ; s ← s + 8 ; m ← s / 2. Valeur de m => 10 | 0 50 1
x ← 20 ; x ← x / 4 + 1. Valeur de x => 6 | 0 50 1
R Le sujet du BEPC demande souvent de reconnaître chaque ligne d'un algorithme. | Relie chaque ligne à son nom.
Algorithme Facture => l'en-tête
Constante tva = 0,1925 => la déclaration d'une valeur qui ne changera pas
Variable prix : réel => la déclaration d'une valeur qui pourra changer
Lire(prix) => une instruction d'entrée
Écrire(total) => une instruction de sortie
total ← prix * 2 => l'affectation du résultat d'un produit
n ← n + 1 => une incrémentation
n ← n - 1 => une décrémentation
S Chaque ligne contient trois éléments d'un algorithme, dont un fautif. | Touche l'élément fautif : mauvais type, constante modifiée, variable oubliée ou instruction placée trop tôt.
{Variable n : entier} [n ← "douze"] {Écrire(n)}
{Constante pi = 3,14} [pi ← 4] {Écrire(pi)}
{Variable nom : chaîne} {Lire(nom)} [nom ← nom / 2]
{Variable t : réel} [Écrire(t)] {Lire(t)}
{Variables a, b : réel} {Lire(a, b)} [c ← a + b]
{Variable s : entier} {s ← 0} [s + 5 ← s]
= i3-conditions La structure Si… Alors… Sinon
i Si la condition est vraie, on exécute les instructions après Alors ; sinon, celles après Sinon. FinSi ferme la structure.
i Avec ET, les deux conditions doivent être vraies ; avec OU, une seule suffit. « >= » se lit « supérieur ou égal à ».
G Prix d'un car : Si âge < 12 Alors prix ← 500 Sinon prix ← 1 000 FinSi. Puis : Si bagages > 2 Alors prix ← prix + 300 FinSi. | Règle le prix affiché pour chaque passager.
Âge 10 ans, 1 bagage => 500 F | 0 2000 100
Âge 12 ans, 0 bagage => 1000 F | 0 2000 100
Âge 11 ans, 3 bagages => 800 F | 0 2000 100
Âge 40 ans, 2 bagages => 1000 F | 0 2000 100
Âge 40 ans, 4 bagages => 1300 F | 0 2000 100
Âge 8 ans, 2 bagages => 500 F | 0 2000 100
T On donne a = 5 et b = 8. | Range chaque condition selon sa valeur.
Vraie :: a < b ; a + b = 13 ; a > 3 ET b > 3 ; a > 6 OU b > 6 ; b - a = 3 ; b >= 8
Fausse :: a = b ; a > b ; a > 3 ET b > 10 ; a > 6 OU b < 8 ; a * 2 < b ; b / 2 > a
O L'algorithme affiche « Admis » dès 10 et « Refusé » en dessous. | Remets ses lignes dans l'ordre.
Algorithme Résultat > Variable note : réel > Début > Lire(note) > Si note >= 10 Alors Écrire("Admis") > Sinon Écrire("Refusé") > FinSi > Fin
V Un seul signe change tout le sens d'une condition. | Complète avec le bon mot ou le bon signe.
Une note valable va de 0 à 20 : Si note >= 0 [ET] note <= 20 Alors…
Réduction pour les moins de 12 ans et les plus de 65 ans : Si âge < 12 [OU] âge > 65 Alors…
L'eau gèle à 0 °C et en dessous : Si température [<=] 0 Alors…
On est admis à partir de 10, 10 compris : Si note [>=] 10 Alors…
Remise à partir du quatrième article, pas avant : Si articles [>] 3 Alors…
La porte s'ouvre avec le code exact 2580 : Si code [=] 2580 Alors…
Ce qu'il faut faire quand la condition est fausse s'écrit après [Sinon].
+ ← ~ La flèche range une valeur, elle ne compare pas. ; Début ; Variable
@ i07 Répéter et représenter
= i3-boucles La boucle Pour
i La boucle Pour répète des instructions un nombre connu de fois. Le compteur avance de 1 à chaque tour.
i Pour faire un total, on met une variable à 0 avant la boucle, puis on lui ajoute une valeur à chaque tour.
G Chaque suite d'instructions contient une boucle Pour. | Règle la valeur demandée.
s ← 0 ; Pour i de 1 à 4 Faire s ← s + i FinPour. Valeur de s => 10 | 0 60 1
s ← 0 ; Pour i de 1 à 6 Faire s ← s + 5 FinPour. Valeur de s => 30 | 0 60 1
p ← 1 ; Pour i de 1 à 3 Faire p ← p * 2 FinPour. Valeur de p => 8 | 0 60 1
p ← 1 ; Pour i de 1 à 4 Faire p ← p * i FinPour. Valeur de p => 24 | 0 60 1
c ← 20 ; Pour i de 1 à 4 Faire c ← c - 3 FinPour. Valeur de c => 8 | 0 60 1
Pour i de 3 à 7 Faire… FinPour. Nombre de tours => 5 | 0 60 1
O L'algorithme calcule la moyenne de cinq notes données une par une. | Remets ses lignes dans l'ordre.
Variables i : entier ; note, somme : réel > Début > somme ← 0 > Pour i de 1 à 5 Faire > Lire(note) > somme ← somme + note > FinPour > Écrire(somme / 5) > Fin
B Une élève épargne : s ← 100, puis Pour i de 1 à 6 Faire s ← s + 100 * i FinPour. Au tour 1, elle ajoute 100 ; au tour 2, elle ajoute 200, et ainsi de suite. | Monte chaque barre à la valeur de s à la fin du tour.
Tour 1 = 200
Tour 2 = 400
Tour 3 = 700
Tour 4 = 1100
Tour 5 = 1600
Tour 6 = 2200
T Avant d'écrire un algorithme, on choisit la structure qui convient. | Range chaque besoin.
Boucle Pour :: lire les 40 notes d'une classe ; afficher la table de multiplication par 7 ; additionner les nombres de 1 à 100 ; imprimer 12 étiquettes, une par mois
Structure Si :: afficher « pair » ou « impair » ; accorder une remise au-delà de 10 000 F ; refuser un mot de passe trop court ; choisir le plus grand de deux nombres
Suite d'instructions simples :: calculer l'aire d'un rectangle ; convertir 3 h en minutes ; échanger les valeurs de deux variables ; calculer le périmètre d'un carré
= i3-organigramme Organigramme et vie d'un logiciel
i Dans un organigramme, l'ovale marque le début et la fin, le parallélogramme une entrée ou une sortie, le rectangle un calcul, le losange une question.
i Un logiciel naît en étapes : analyser, concevoir, coder, tester, livrer, puis maintenir.
R Un organigramme se lit en suivant les flèches. Chaque forme a un sens. | Relie chaque symbole à ce qu'il représente.
L'ovale => le début ou la fin
Le parallélogramme => une donnée lue ou un résultat affiché
Le rectangle => un calcul ou une affectation
Le losange => une question, avec deux sorties : oui et non
La flèche => le sens de la lecture
Le petit cercle => le raccord entre deux morceaux du dessin
T On traduit un algorithme en dessin, ligne par ligne. | Range chaque élément dans le symbole qui convient.
Parallélogramme :: Lire(prix) ; Écrire(total) ; Écrire("Merci") ; Lire(a, b)
Rectangle :: total ← prix * 3 ; i ← i + 1 ; somme ← 0 ; moyenne ← somme / 5
Losange :: note >= 10 ? ; stock = 0 ? ; a > b ? ; âge < 12 ?
O Avant d'arriver sur ton téléphone, une application passe par plusieurs étapes. | Remets les étapes dans l'ordre.
Analyser le besoin de l'utilisateur > Écrire le cahier des charges > Concevoir l'algorithme > Traduire l'algorithme dans un langage de programmation > Tester le programme > Corriger les erreurs trouvées > Livrer le logiciel > Assurer sa maintenance
X Une coopérative de cacao de Mbalmayo veut un logiciel pour suivre ses pesées. | Complète le récit avec les acteurs et les mots du métier.
La coopérative commande et paie le logiciel : c'est le [client].
L'[analyste] l'écoute et décrit le besoin.
Le [développeur] écrit ensuite le programme, ligne par ligne, dans un langage : c'est le code [source].
Un outil, le [compilateur], traduit ces lignes en langage [machine].
Le [testeur] essaie le programme et y cherche des erreurs, appelées [bogues].
+ pixels ; tableur ; imprimeur ; postal
`, { classe: { curriculum: "CM-FR", level: "TROISIEME" } });
