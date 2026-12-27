import { fiches } from "../cep/fiches";

export const INFORMATIQUE_2NDE = fiches("COMPUTER_SCIENCE", String.raw`
# Environnement numérique
@ i01 La machine et son système
= i2-architecture Processeur, mémoires et performances
i Le processeur répète un cycle : chercher l'instruction, la décoder, l'exécuter, ranger le résultat. Sa fréquence se mesure en gigahertz : 1 GHz correspond à un milliard de cycles par seconde.
i Plus une mémoire est proche du processeur, plus elle est rapide, petite et chère : registres, cache, mémoire vive, puis disques.
O Le processeur attend moins longtemps quand la donnée est tout près de lui. | Range les mémoires de la plus rapide à la plus lente.
Registres du processeur > Cache de niveau 1 > Cache de niveau 2 > Cache de niveau 3 > Mémoire vive > Disque SSD > Disque dur à plateaux > Bande magnétique d'archives
T Avant d'acheter une pièce, il faut savoir laquelle freine la machine. | Range chaque symptôme sous le composant à renforcer.
Mémoire vive :: tout se fige dès que dix onglets sont ouverts ; le système déplace sans cesse des données vers le disque ; trois logiciels ouverts ensemble suffisent à ralentir la machine
Stockage :: il ne reste plus de place pour enregistrer une vidéo ; le vieux disque à plateaux met deux minutes à lancer le système ; les photos débordent sur des clés USB
Processeur :: un calcul dure toute la nuit, le processeur restant à 100 % ; la compression d'une vidéo prend des heures, mémoire presque vide
Carte graphique :: un jeu en 3D saccade dès que le décor est détaillé ; aucune prise ne permet de brancher un second écran
G Dans ces calculs, 1 octet compte 8 bits et le constructeur du disque prend 1 Go = 1 000 Mo. | Règle le résultat.
Deux barrettes de 8 Go ; on en remplace une par 16 Go : mémoire totale => 24 Go | 0 64 1
Bus de données de 64 bits : octets transportés en une fois => 8 octets | 0 64 1
Adresses de 10 bits : nombre de cases que l'on peut désigner => 1024 cases | 0 2048 16
Copie de 6 Go à 500 Mo par seconde : durée => 12 s | 0 60 1
Copie de 6 Go à 100 Mo par seconde : durée => 60 s | 0 120 1
Processeur à 3 GHz, 2 cycles par opération : milliards d'opérations par seconde => 1.5 | 0 6 0.5
S Une annonce recopiée trop vite mélange les unités. | Touche la caractéristique impossible.
{Processeur à 4 cœurs} {Mémoire vive de 8 Go} [Fréquence de 3 Go]
{Disque SSD de 512 Go} [Écran de 15 gigahertz] {Clavier français}
{Écran de 15,6 pouces} [Mémoire vive de 2,4 pouces] {Wi-Fi}
{Processeur à 2,5 GHz} {Batterie de 45 Wh} [Disque de 7 mégapixels]
{Imprimante à 20 pages par minute} [Souris de 500 Go] {Caméra de 2 mégapixels}
{Clé USB de 64 Go} {Câble réseau de 5 m} [Clavier de 1 To]
{Alimentation de 400 W} [Ventilateur de 16 Go] {Boîtier en métal}
= i2-systeme Le système d'exploitation et les chemins
i Le système d'exploitation gère le matériel, les fichiers, les programmes en cours et les utilisateurs. Un pilote lui permet de parler à un appareil.
i Un chemin absolu part de la racine du disque (D:\). Un chemin relatif part du dossier courant ; deux points (..) désignent le dossier parent.
R Ces mots reviennent dès que l'on décrit un système. | Relie chaque terme à sa définition.
Le noyau => partie centrale du système, chargée en mémoire en permanence
Un processus => programme en cours d'exécution
Un pilote => petit programme qui permet de commander un appareil
Une interface graphique => fenêtres, icônes et menus manipulés à la souris
Une ligne de commande => écran où l'on tape des ordres au clavier
Un système multitâche => il fait avancer plusieurs programmes en même temps
Un système de fichiers => manière d'organiser les fichiers sur un disque
Une session => espace personnel ouvert après l'identification
T Un seul chef d'orchestre, quatre grandes missions. | Range chaque action du système.
Gérer les fichiers :: renommer un dossier ; déplacer un document ; vider la corbeille
Gérer le matériel :: installer le pilote d'une imprimante ; reconnaître la clé USB que l'on branche ; régler la luminosité de l'écran
Gérer les programmes en cours :: partager le temps du processeur ; fermer une application qui ne répond plus ; réserver de la mémoire à un logiciel
Gérer les utilisateurs :: ouvrir une session ; limiter les droits d'un compte invité ; exiger un nouveau mot de passe
V Sur le disque D, le dossier Lycee contient deux dossiers : Cours et Notes. Cours contient algo.txt ; Notes contient seq1.xls et seq2.xls. Le dossier courant est D:\Lycee\Cours. | Complète avec le bon chemin.
Chemin absolu de seq1.xls : [D:\Lycee\Notes\seq1.xls]
Chemin absolu de algo.txt : [D:\Lycee\Cours\algo.txt]
Chemin relatif de algo.txt : [algo.txt]
Chemin relatif de seq2.xls : [..\Notes\seq2.xls]
Racine du disque : [D:\]
Chemin absolu du dossier parent du dossier courant : [D:\Lycee]
+ Notes\seq1.xls ~ Ce chemin chercherait un dossier Notes à l'intérieur de Cours. ; D:\Notes\seq1.xls ~ Il manque le dossier Lycee. ; ..\seq2.xls ~ Le fichier n'est pas directement dans Lycee.
S Le système d'exploitation est accompagné de nombreux logiciels d'application, qu'il ne faut pas confondre avec lui. | Touche ce qui n'est pas un élément du système.
{noyau} {gestionnaire de fichiers} [tableur]
{pilote de la carte son} [logiciel de comptabilité] {planificateur de tâches}
{gestion de la mémoire} {interface graphique} [jeu d'échecs]
[retouche de photos] {ligne de commande} {gestion des comptes}
{système de fichiers} [traitement de texte] {noyau}
{gestionnaire de tâches} {pilote de l'imprimante} [lecteur de musique acheté en ligne]
@ i02 Nombres et codes
= i2-conversions Passer d'une base à l'autre
i Un chiffre hexadécimal remplace 4 bits ; un chiffre octal remplace 3 bits. On découpe le nombre binaire à partir de la droite.
i Pour revenir en base 10, on multiplie chaque chiffre par le poids de son rang : 1, 16, 256 en base 16 ; 1, 8, 64 en base 8.
V 1010 vaut A, 1111 vaut F : on traduit paquet par paquet. | Complète avec l'écriture demandée.
1111 0000 en base 2 s'écrit [F0] en base 16.
1010 0101 en base 2 s'écrit [A5] en base 16.
0011 1100 en base 2 s'écrit [3C] en base 16.
1000 0001 en base 2 s'écrit [81] en base 16.
101 110 en base 2 s'écrit [56] en base 8.
111 001 en base 2 s'écrit [71] en base 8.
110 100 010 en base 2 s'écrit [642] en base 8.
+ 5A ~ 5A vaut 0101 1010 : les deux paquets sont inversés. ; 36 ; C3 ; 0F
G Exemple : C8 en base 16 vaut 12 × 16 + 8, soit 200. | Règle la valeur en base 10.
1101 0110 en base 2 => 214 | 100 300 1
377 en base 8 => 255 | 100 300 1
3E en base 16 => 62 | 0 200 1
100 en base 8 => 64 | 0 200 1
1011 0001 en base 2 => 177 | 100 300 1
B4 en base 16 => 180 | 100 300 1
145 en base 8 => 101 | 0 200 1
O Le même dessin, 10, vaut deux, huit ou seize selon la base. | Range ces nombres du plus petit au plus grand.
1010 en base 2 > 14 en base 8 > 1111 en base 2 > 10 en base 16 > 25 en base 8 > 1F en base 16 > 50 en base 10 > 100 en base 8 > 64 en base 16
S Sur chaque ligne, trois écritures désignent le même nombre. | Touche celle qui désigne un autre nombre.
{12 en base 10} {1100 en base 2} {C en base 16} [12 en base 8]
{25 en base 10} {11001 en base 2} {31 en base 8} [1A en base 16]
{64 en base 10} [1000 en base 8] {40 en base 16} {100 en base 8}
{20 en base 10} {10100 en base 2} [20 en base 16] {24 en base 8}
{30 en base 10} {1E en base 16} {36 en base 8} [11100 en base 2]
{9 en base 10} [11 en base 2] {11 en base 8} {1001 en base 2}
{255 en base 10} {FF en base 16} [777 en base 8] {377 en base 8}
= i2-representation Coder des textes et des couleurs
i Avec n bits, on peut écrire 2 puissance n codes différents : 3 bits donnent 8 codes, 8 bits en donnent 256.
i Une couleur RVB est un mélange de rouge, de vert et de bleu, chacun de 0 à 255. #FF8000 signifie : rouge FF, vert 80, bleu 00.
G Chaque bit supplémentaire double le nombre de codes. | Règle chaque valeur.
Nombre de codes différents sur 5 bits => 32 codes | 0 200 1
Nombre de codes différents sur 7 bits => 128 codes | 0 200 1
Nombre de codes différents sur 8 bits => 256 codes | 0 512 4
Plus petit nombre de bits pour coder les 26 lettres => 5 bits | 0 16 1
Plus petit nombre de bits pour coder les 12 mois => 4 bits | 0 16 1
Plus petit nombre de bits pour donner un code à 100 élèves => 7 bits | 0 16 1
R FF, c'est la lumière au maximum ; 00, c'est la lampe éteinte. | Relie chaque code à sa couleur.
#FF0000 => rouge
#00FF00 => vert
#0000FF => bleu
#FFFF00 => jaune
#FF00FF => magenta
#000000 => noir
#FFFFFF => blanc
#808080 => gris moyen
B Une image de 1 000 pixels est enregistrée plusieurs fois, sans compression, en changeant seulement le nombre de bits par pixel. | Monte chaque barre à la taille du fichier, en octets.
1 bit = 125
4 bits = 500
8 bits = 1000
16 bits = 2000
24 bits = 3000
32 bits = 4000
X Pourquoi certains vieux logiciels remplacent-ils les accents par des signes étranges ? | Complète l'explication.
L'ordinateur ne connaît que deux états, notés 0 et 1 : ce sont les [bits].
Pour écrire un texte, chaque [caractère] reçoit un numéro.
Le code [ASCII], né aux États-Unis, n'avait que 128 numéros : pas de place pour les lettres [accentuées].
La norme [Unicode] en prévoit bien plus, y compris pour les lettres ɓ, ɗ et ŋ de plusieurs langues camerounaises.
Si l'auteur et le lecteur n'utilisent pas le même [codage], le texte devient illisible.
+ écran ; binaires ; imprimante
@ i03 Communiquer
= i2-reseaux Réseau local, supports et débits
i Le commutateur relie les postes d'un réseau local ; le routeur relie ce réseau à un autre, comme Internet.
i Le débit se mesure en bits par seconde, la taille d'un fichier en octets. Pour trouver la durée, on multiplie la taille par 8, puis on divise par le débit.
L Voici le réseau de la salle informatique d'un lycée d'Ambam. | Place chaque nom sur le schéma.
reseau-local
+ onduleur ; imprimante ; vidéoprojecteur
G Exemple : 10 Mo, c'est 80 mégabits ; à 8 mégabits par seconde, il faut 10 secondes. | Règle le résultat.
Fichier de 100 Mo, débit de 8 mégabits par seconde : durée => 100 s | 0 200 1
Fichier de 50 Mo, débit de 20 mégabits par seconde : durée => 20 s | 0 200 1
Débit de 40 mégabits par seconde, en mégaoctets par seconde => 5 Mo/s | 0 40 1
Fichier de 30 Mo reçu en 60 secondes : débit => 4 Mbit/s | 0 40 1
Cinq postes se partagent 100 mégabits par seconde : part de chacun => 20 Mbit/s | 0 100 1
Commutateur de 24 ports, dont 2 vers d'autres appareils : postes possibles => 22 postes | 0 48 1
V Le bon support dépend de la distance, du débit et des obstacles. | Complète avec le support le mieux adapté.
Relier deux immeubles distants de 800 m à très haut débit : [fibre optique]
Relier un ordinateur fixe au commutateur, à 10 m, avec des prises RJ45 : [paire torsadée]
Relier des écouteurs au téléphone posé à côté : [Bluetooth]
Connecter les téléphones des clients au réseau de l'hôtel : [Wi-Fi]
Donner Internet à un village très isolé, loin de toute antenne terrestre : [satellite]
Rester connecté dans un car, avec le forfait de son téléphone : [4G]
+ HDMI ~ Ce câble transporte l'image vers un écran. ; prise secteur ; infrarouge
S Un bon dépanneur ne s'arrête pas au symptôme. | Touche la cause de la panne, et non son effet.
{Un seul poste n'a plus de réseau} : [son câble est coupé].
{Les douze postes sont isolés d'un coup} : [le commutateur n'est plus alimenté].
[L'antenne est derrière un mur très épais], et {le Wi-Fi est faible dans la salle 6}.
{Les postes se voient, mais aucun site ne s'ouvre} : [le lien vers Internet est rompu].
[Deux postes ont reçu la même adresse IP], et {un message de conflit s'affiche}.
{La vidéo s'arrête sans cesse} : [trente téléphones partagent la même borne].
{Un site s'ouvre par son adresse IP, mais pas par son nom} : [le serveur DNS ne répond plus].
= i2-internet Internet : adresses et protocoles
i Une adresse IPv4 compte quatre nombres de 0 à 255, séparés par des points. Le DNS traduit le nom d'un site en adresse IP.
i Un protocole est un ensemble de règles qui permet à deux machines de se comprendre. HTTPS est la version chiffrée de HTTP.
S Une seule erreur, et le message ne part pas. | Touche l'adresse IPv4 impossible.
{192.168.1.10} [192.168.300.1] {10.0.0.5}
[172.16.4] {172.16.4.9} {172.20.0.1}
{8.8.8.8} {41.202.10.7} [256.10.1.1]
{10.10.10.10} [10.10.10.10.10] {10.10.10.1}
{127.0.0.1} [192.168.-1.4] {192.168.1.4}
[192.168.1.A] {192.168.1.1} {192.168.1.11}
O Moins d'une seconde sépare le clic de l'affichage. Pourtant, il se passe beaucoup de choses. | Remets les étapes dans l'ordre.
L'utilisateur saisit l'adresse du site dans le navigateur > Le navigateur demande l'adresse IP du site au serveur DNS > Le serveur DNS renvoie l'adresse IP > Le navigateur envoie une demande au serveur web > Le serveur web cherche la page demandée > Le serveur web envoie le fichier HTML > Le navigateur demande les images citées dans le fichier HTML > Le navigateur affiche la page complète
R Chaque service d'Internet parle sa propre langue. | Relie chaque protocole à son rôle.
HTTPS => consulter une page web par un échange chiffré
SMTP => envoyer un courriel
IMAP => lire ses courriels en les laissant sur le serveur
FTP => transférer des fichiers vers un serveur
DNS => trouver l'adresse IP qui correspond à un nom de site
DHCP => donner automatiquement une adresse IP à un appareil
TCP => découper un message en paquets et vérifier leur arrivée
F Un réseau de quelques machines est devenu mondial en une génération. | Place chaque événement en face de sa date.
1969 @ Premières machines reliées par le réseau ARPANET
1971 @ Premier courriel envoyé d'une machine à une autre
1983 @ ARPANET adopte les protocoles TCP/IP
1989 @ Tim Berners-Lee propose le World Wide Web
1993 @ Le navigateur Mosaic popularise le web
1998 @ Création de l'entreprise Google
2001 @ Naissance de l'encyclopédie Wikipédia
2011 @ Les derniers grands blocs d'adresses IPv4 sont distribués
@ i04 Protéger l'information
= i2-securite Principes de sécurité et menaces
i Confidentialité : seules les personnes autorisées lisent. Intégrité : rien n'est modifié sans droit. Disponibilité : le service répond quand on en a besoin. Authentification : on est sûr de l'identité.
i Un virus s'attache à un fichier ; un ver se propage seul ; un cheval de Troie se cache dans un programme d'apparence utile.
T Un expert ne demande pas seulement « qui a attaqué ? », mais « quel principe est touché ? ». | Range chaque incident.
Confidentialité :: un élève lit les bulletins des autres ; une liste de mots de passe circule ; un dossier médical est affiché à l'accueil
Intégrité :: une note passe de 8 à 18 sans autorisation ; le montant d'un virement est modifié en route ; un mot est ajouté dans un contrat déjà signé
Disponibilité :: le site des résultats est saturé le jour J ; une coupure de courant arrête le serveur ; un disque en panne rend la bibliothèque numérique muette
Authentification :: un message se fait passer pour le proviseur ; un faux site imite celui du lycée ; un inconnu ouvre un compte au nom d'un autre
R Pour se défendre, il faut reconnaître l'ennemi. | Relie chaque menace à sa description.
Un virus => s'attache à un fichier et agit quand on l'ouvre
Un ver => se propage seul de machine en machine par le réseau
Un cheval de Troie => se cache dans un programme d'apparence utile
Un rançongiciel => chiffre les fichiers et réclame de l'argent
Un logiciel espion => recueille en secret ce que fait l'utilisateur
Un publiciel => affiche des publicités non désirées
Une bombe logique => se déclenche à une date ou à une condition prévue
Un réseau de machines zombies => ordinateurs commandés à distance à l'insu de leurs propriétaires
G Un programme pirate essaie toutes les possibilités, l'une après l'autre. | Règle chaque valeur.
Code de 2 chiffres : nombre de codes possibles => 100 codes | 0 200 5
Code de 3 chiffres : nombre de codes possibles => 1000 codes | 0 2000 50
Code de 4 chiffres, 50 essais par seconde : durée pour tout essayer => 200 s | 0 400 10
Code de 2 lettres minuscules sans accent : nombre de codes => 676 codes | 400 800 4
Un chiffre de plus dans un code multiplie les possibilités par => 10 | 0 50 1
Une lettre minuscule de plus les multiplie par => 26 | 0 50 1
S La protection est bonne, mais un détail la rend inutile. | Touche la faille.
{Le serveur est dans une salle fermée}, mais [la clé pend à la porte].
{Les mots de passe sont longs}, mais [ils sont collés sous les claviers].
{L'antivirus est installé}, mais [sa mise à jour date d'il y a deux ans].
{Le Wi-Fi demande un mot de passe}, mais [c'est le nom du lycée].
{Chaque professeur a son compte}, mais [tous ont les droits d'administrateur].
{Le pare-feu filtre les connexions}, mais [un élève a branché sa propre borne].
{Le code est demandé deux fois}, mais [la session reste ouverte toute la nuit].
= i2-sauvegarde Sauvegarder et chiffrer
i Règle 3-2-1 : trois copies des données, sur deux supports différents, dont une dans un autre lieu.
i Sauvegarde complète : on copie tout. Incrémentielle : on copie ce qui a changé depuis la dernière sauvegarde.
i Chiffrer, c'est rendre un message illisible sans la clé. Le chiffre de César décale chaque lettre d'un même nombre de rangs.
V Jules César décalait chaque lettre de trois rangs : A devient D, B devient E… et X revient à A. | Complète avec le mot chiffré ou déchiffré.
Le mot BAC, une fois chiffré, devient [EDF].
Le mot NOTE, une fois chiffré, devient [QRWH].
Le mot LYCEE, une fois chiffré, devient [OBFHH].
Le mot ZEBU, une fois chiffré, devient [CHEX].
Le message VDOOH cache le mot [SALLE].
Le message FRXUV cache le mot [COURS].
+ YXZ ~ Ici, les lettres de BAC ont reculé au lieu d'avancer. ; TABLE ; LIVRE ; WXYZ
G Le dimanche, le lycée de Yokadouma copie tout : 40 Go. Du lundi au samedi, une sauvegarde incrémentielle copie chaque soir 2 Go de nouveautés. | Règle chaque valeur.
Place occupée par toutes les copies de la semaine => 52 Go | 0 300 2
Place occupée si l'on copiait 40 Go chaque jour, sept jours => 280 Go | 0 400 10
Panne jeudi matin : nombre de copies incrémentielles à relire => 3 | 0 10 1
Durée de la copie du dimanche, à 2 Go par minute => 20 min | 0 120 1
Durée de la copie d'un soir de semaine, à 2 Go par minute => 1 min | 0 120 1
Semaines complètes que peut garder un disque de 208 Go => 4 | 0 20 1
O Un message réclame de l'argent pour « libérer » les fichiers du secrétariat. On ne paie pas : on agit. | Remets les étapes dans l'ordre.
Débrancher le poste du réseau > Prévenir l'administrateur > Identifier le rançongiciel > Effacer le disque infecté > Réinstaller le système > Installer les mises à jour > Restaurer les fichiers depuis une copie saine > Vérifier les fichiers restaurés > Reconnecter le poste au réseau
T Beaucoup de gens croient avoir une copie, jusqu'au jour de la panne. | Range chaque solution.
Vraie copie de secours :: un disque externe débranché après la copie ; un espace en ligne protégé par un code ; un second serveur dans un autre bâtiment ; un disque rangé chez l'intendant et testé chaque mois
Fausse sécurité :: un dossier « copie » sur le même disque ; le même fichier, renommé ; un raccourci vers le document sur une clé ; une clé toujours branchée au poste ; une capture d'écran du dossier ; une copie jamais relue depuis quatre ans
# Traitement des données
@ i05 Le tableur, outil d'analyse
= i2-tableur Fonctions conditionnelles
i NB.SI(plage;critère) compte les cellules qui remplissent le critère. SOMME.SI(plage;critère;plage à additionner) additionne les valeurs correspondantes.
i ET est vrai si toutes les conditions sont vraies ; OU, si au moins une l'est : =SI(ET(B2>=10;C2>=10);"Admis";"Refusé").
G Colonne A, lignes 2 à 7 : Riz ; Mil ; Riz ; Maïs ; Mil ; Riz. Colonne B, mêmes lignes, en sacs : 10 ; 4 ; 6 ; 12 ; 8 ; 5. | Règle le résultat de chaque formule.
=NB.SI(A2:A7;"Riz") => 3 | 0 50 1
=SOMME.SI(A2:A7;"Riz";B2:B7) => 21 | 0 50 1
=SOMME.SI(A2:A7;"Mil";B2:B7) => 12 | 0 50 1
=NB.SI(B2:B7;">=8") => 3 | 0 50 1
=SOMME(B2:B7) => 45 | 0 50 1
=SI(ET(B2>5;B3>5);1;0) => 0 | 0 10 1
=SI(OU(B2>5;B3>5);20;30) => 20 | 0 50 1
V Un magasin note ses ventes des lignes 2 à 30 : la ville en colonne B, le montant en colonne C. La cellule F1 contient le taux de commission. | Complète avec la formule qui convient.
Nombre de ventes faites à Kribi : [=NB.SI(B2:B30;"Kribi")]
Total des ventes faites à Kribi : [=SOMME.SI(B2:B30;"Kribi";C2:C30)]
Nombre de ventes d'au moins 5 000 F : [=NB.SI(C2:C30;">=5000")]
Montant de la plus grosse vente : [=MAX(C2:C30)]
Commission de la ligne 2, à recopier vers le bas : [=C2*$F$1]
Montant moyen d'une vente : [=MOYENNE(C2:C30)]
+ =NB(B2:B30;"Kribi") ~ NB compte des nombres et n'accepte pas de critère. ; =C2*F1 ~ À la ligne suivante, F1 deviendrait F2. ; =SOMME(B2:B30) ~ La colonne B contient des villes.
R Un message d'erreur est une aide : il dit où chercher. | Relie chaque message à sa cause.
#DIV/0! => la formule divise par zéro ou par une cellule vide
##### => la colonne est trop étroite pour afficher le nombre
#NOM? => le nom de la fonction est mal écrit
#VALEUR! => un calcul utilise du texte à la place d'un nombre
#REF! => la formule cite une cellule qui a été supprimée
#N/A => la valeur recherchée est introuvable
Référence circulaire => la formule utilise sa propre cellule
S Toutes les cellules de B2 à B9 contiennent des nombres. Sur chaque ligne, deux formules donnent toujours le même résultat. | Touche celle qui est fausse ou qui donne autre chose.
{=SOMME(B2:B4)} {=B2+B3+B4} [=B2:B4]
{=MOYENNE(B2:B5)} {=SOMME(B2:B5)/4} [=SOMME(B2:B5)/5]
{=B2*10%} {=B2/10} [=B2*10]
{=B2^2} {=B2*B2} [=B2*2]
{=SI(B2>=10;"Oui";"Non")} {=SI(B2<10;"Non";"Oui")} [=SI(B2>10;"Oui";"Non")]
{=B2-B2*20%} {=B2*80%} [=B2-20%]
{=NB.SI(B2:B9;">=10")} {=8-NB.SI(B2:B9;"<10")} [=NB(B2:B9)]
= i2-donnees Trier, filtrer, résumer
i Trier change l'ordre des lignes. Filtrer masque des lignes sans les effacer. On peut trier selon deux critères : le second départage les égalités du premier.
i Un tableau croisé dynamique regroupe les lignes et calcule un total par catégorie. La validation des données refuse une saisie interdite.
O Huit élèves : Awa, 2nde A, 12 ; Bello, 2nde C, 15 ; Chantal, 2nde A, 17 ; Daniel, 2nde C, 9 ; Élise, 2nde B, 14 ; Fadi, 2nde B, 10 ; Grâce, 2nde A, 8 ; Hamidou, 2nde C, 13. On trie par classe de A à C, puis par note décroissante. | Range les prénoms dans l'ordre obtenu.
Chantal > Awa > Grâce > Élise > Fadi > Bello > Hamidou > Daniel
T Un filtre ne garde que les lignes où la région est l'Ouest et où le prix est strictement inférieur à 500 F. | Range chaque ligne du tableau.
Ligne affichée :: Avocat, Ouest, 200 F ; Chou, Ouest, 350 F ; Carotte, Ouest, 450 F ; Poireau, Ouest, 300 F ; Tomate, Ouest, 499 F
Ligne masquée :: Café, Ouest, 2 500 F ; Haricot, Ouest, 500 F ~ 500 n'est pas strictement inférieur à 500. ; Arachide, Nord, 450 F ; Banane, Littoral, 100 F ; Oignon, Extrême-Nord, 300 F ; Pomme de terre, Ouest, 600 F
B Ventes de sacs de ciment, dans l'ordre de saisie : Kribi 20 ; Edéa 10 ; Limbé 30 ; Kribi 30 ; Buea 10 ; Edéa 40 ; Limbé 40 ; Kumba 20 ; Buea 50 ; Kribi 10 ; Tiko 30 ; Kumba 20. Un tableau croisé dynamique calcule le total par ville. | Monte chaque barre à ce total.
Buea = 60
Edéa = 50
Kribi = 60
Kumba = 40
Limbé = 70
Tiko = 30
X La secrétaire d'un lycée de Mora prépare le conseil de classe avec un tableur. | Complète le récit avec les bons outils.
Pour classer les élèves du premier au dernier, elle lance un [tri].
Pour ne voir que les internes, elle applique un [filtre] : les autres lignes ne sont pas effacées, mais seulement [masquées].
Pour que personne ne tape 25 sur 20, elle définit une règle de [validation].
Pour garder les titres visibles quand elle descend, elle [fige] la première ligne.
Pour comparer les classes d'un coup d'œil, elle insère un [graphique].
Pour que tout tienne sur une seule page, elle réduit l'[échelle] d'impression.
+ supprimées ~ Un filtre n'efface jamais rien. ; fusionne ; publipostage
# Algorithmique
@ i06 Calculer et choisir
= i2-variables Types, opérateurs, DIV et MOD
i a DIV b donne le quotient entier de a par b ; a MOD b donne le reste : 17 DIV 5 = 3 et 17 MOD 5 = 2. La barre / donne un résultat décimal.
i Un nombre n est pair si n MOD 2 = 0. Entre guillemets, "7" est un texte, pas un nombre.
G DIV partage, MOD garde ce qui reste. | Règle le résultat.
17 DIV 5 => 3 | 0 50 1
17 MOD 5 => 2 | 0 50 1
20 MOD 4 => 0 | 0 50 1
135 DIV 60 => 2 | 0 50 1
135 MOD 60 => 15 | 0 50 1
(12 + 8) DIV 3 => 6 | 0 50 1
a ← 7 ; b ← 3 ; a ← a + b ; b ← a - b ; a ← a - b. Valeur de a => 3 | 0 50 1
O Un chauffeur note ses trajets en minutes ; l'algorithme les affiche en heures et minutes. | Remets les lignes dans l'ordre.
Algorithme Duree > Variables total, h, m : entier > Début > Lire(total) > h ← total DIV 60 > m ← total - h * 60 > Écrire(h, " h ", m, " min") > Fin
V Une petite phrase cache toujours une opération. | Complète avec l'opérateur ou la valeur qui convient.
Nombre de billets de 1 000 F dans une somme s : s [DIV] 1000
Ce qui reste de s une fois ces billets retirés : s [MOD] 1000
Le nombre n est pair : n MOD 2 [=] 0
Dernier chiffre de n : n MOD [10]
Nombre n privé de son dernier chiffre : n DIV [10]
Carré de x : x [*] x
Les valeurs x et y sont différentes : x [≠] y
+ / ~ La barre garde la partie décimale : 2 500 / 1000 donne 2,5 billets. ; 2 ; ET
T Le type du résultat dépend de l'opération autant que des valeurs. | Range chaque expression selon le type de son résultat.
Entier :: 7 DIV 2 ; 3 * 4 ; 25 MOD 7
Réel :: 7 / 2 ; 3,5 + 1 ; 10 / 4
Booléen, vrai ou faux :: 5 > 3 ; 8 MOD 2 = 0 ; a < b OU a = b
Chaîne de caractères :: "7" + "2" ~ Entre guillemets, ce sont des textes : on obtient "72". ; "Bon" + "jour" ; "Salle " + "12"
= i2-conditions Conditions imbriquées
i Un Si peut en contenir un autre : dès qu'une condition est vraie, les Sinon qui suivent ne sont pas examinés.
i Pour « entre 1 et 31 », il faut deux tests reliés par ET : n >= 1 ET n <= 31. Un nombre ne peut pas être à la fois < 0 ET > 24.
G Facture d'eau : Si n <= 100 Alors p ← n * 50 Sinon p ← n * 80 FinSi ; puis Si p < 1 000 Alors p ← 1 000 FinSi. | Règle la valeur de p pour chaque consommation n.
n = 10 => 1000 F | 0 20000 100
n = 20 => 1000 F | 0 20000 100
n = 60 => 3000 F | 0 20000 100
n = 100 => 5000 F | 0 20000 100
n = 120 => 9600 F | 0 20000 100
n = 200 => 16000 F | 0 20000 100
T Si a = b ET b = c Alors Écrire("Équilatéral") Sinon Si a = b OU b = c OU a = c Alors Écrire("Isocèle") Sinon Écrire("Quelconque"). | Range chaque triplet a, b, c selon le message affiché.
Équilatéral :: 5, 5, 5 ; 7, 7, 7 ; 4, 4, 4
Isocèle :: 5, 5, 8 ; 6, 9, 9 ; 3, 4, 3 ; 7, 7, 2
Quelconque :: 3, 4, 5 ; 6, 7, 8 ; 5, 9, 10 ; 2, 4, 3
V Traduire une phrase en condition, c'est choisir le signe exact. | Complète chaque condition.
Le jour n est compris entre 1 et 31 : n >= 1 [ET] n <= 31
Le bureau est fermé le samedi et le dimanche : jour = "samedi" [OU] jour = "dimanche"
On peut diviser par x : x [≠] 0
Le nombre n est un multiple de 3 : n MOD 3 [=] 0
On est admis à partir de 10, 10 compris : note [>=] 10
La lettre pèse strictement moins de 20 g : masse [<] 20
Le car transporte au plus 40 passagers : passagers [<=] 40
+ ← ~ La flèche range une valeur : elle ne compare pas. ; > ~ Avec ce signe, un élève qui a exactement 10 serait refusé. ; SINON
S L'ordinateur obéit, même quand l'algorithme est absurde. | Touche la partie qui rend chaque algorithme faux.
{Lire(n)} {Si n MOD 2 = 0} [Alors Écrire("impair")] {Sinon Écrire("impair")}
{Lire(n)} {Si n < 0} [Alors Écrire("positif")] {Sinon Écrire("positif ou nul")}
{Lire(h)} [Si h < 0 ET h > 24] {Alors Écrire("Heure impossible")}
{Lire(x)} {Si x ≠ 0} {Alors Écrire(1 / x)} [Sinon Écrire(5 / x)]
{Lire(code)} [Si code ← 2580] {Alors Écrire("Ouvert")}
{Lire(a, b)} {Si a < b} [Alors Écrire("Le plus petit est ", b)] {Sinon Écrire("Le plus petit est ", b)}
{Lire(t)} {Si t < 0} {Alors Écrire("Gel")} [Sinon t < 10 Écrire("Frais")]
@ i07 Répéter et vérifier
= i2-boucles Pour, Tant que, Répéter
i Pour : le nombre de tours est connu. TantQue : on teste avant chaque tour, il peut n'y en avoir aucun. Répéter… Jusqu'à : on teste après, il y a toujours au moins un tour.
i TantQue continue si la condition est vraie ; Répéter s'arrête quand la condition devient vraie.
G Fais tourner chaque boucle à la main, sans sauter de tour. | Règle la valeur finale demandée.
n ← 1 ; TantQue n < 50 Faire n ← n * 2 FinTantQue. Valeur de n => 64 | 0 100 1
n ← 20 ; TantQue n > 6 Faire n ← n - 4 FinTantQue. Valeur de n => 4 | 0 100 1
n ← 10 ; TantQue n < 5 Faire n ← n + 1 FinTantQue. Valeur de n => 10 | 0 100 1
n ← 3 ; Répéter n ← n + 5 Jusqu'à n > 20. Valeur de n => 23 | 0 100 1
n ← 30 ; Répéter n ← n + 1 Jusqu'à n > 5. Valeur de n => 31 | 0 100 1
s ← 0 ; Pour i de 1 à 10 par pas de 3 Faire s ← s + i FinPour. Valeur de s => 22 | 0 100 1
T Trois questions : connaît-on le nombre de tours ? Sinon, faut-il tester avant ou après ? | Range chaque besoin sous la boucle qui convient.
Pour :: afficher les 20 premiers carrés ; compter à rebours de 100 à 0 ; saisir les ventes des 12 mois ; imprimer 30 étiquettes
Tant que, peut-être aucun tour :: vider une citerne qui est peut-être déjà vide ; lire les lignes d'un fichier qui est peut-être vide ; rembourser des dettes, s'il y en a
Répéter, au moins un tour :: demander un code jusqu'à ce qu'il soit juste ; lancer un dé jusqu'à obtenir 6 ; afficher un menu jusqu'au choix « Quitter »
B n ← 12, puis on répète : si n est pair, n ← n DIV 2 ; sinon, n ← 3 * n + 1. | Monte chaque barre à la valeur de n à la fin du tour.
Tour 1 = 6
Tour 2 = 3
Tour 3 = 10
Tour 4 = 5
Tour 5 = 16
Tour 6 = 8
Tour 7 = 4
O Le jeu du nombre secret : l'ordinateur dit seulement si l'essai est trop petit. | Remets les lignes de l'algorithme dans l'ordre.
Variables secret, essai : entier > Début > secret ← 37 > Répéter > Écrire("Ton nombre ?") > Lire(essai) > Si essai < secret Alors Écrire("Plus grand !") FinSi > Jusqu'à essai = secret > Fin
= i2-trace Comprendre et corriger un algorithme
i Une boucle est infinie si rien, dans son corps, ne rapproche de la fin. Avant une somme, s ← 0 ; avant un produit, p ← 1.
i Pour i de a à b fait b - a + 1 tours. Faire la trace, c'est noter la valeur de chaque variable à chaque ligne.
S L'un de ces algorithmes ne s'arrête jamais, un autre oublie tout à chaque tour… | Touche la ligne à corriger.
{n ← 5} {TantQue n > 0 Faire} [n ← n + 1] {FinTantQue}
[p ← 0] {Pour i de 1 à 4 Faire} {p ← p * i} {FinPour} {Écrire("Produit : ", p)}
{s ← 0} {Pour i de 1 à 5 Faire} [s ← i] {FinPour} {Écrire("Somme : ", s)}
{Pour i de 1 à 5 Faire} [s ← 0] {Lire(x)} {s ← s + x} {FinPour} {Écrire("Total : ", s)}
{Lire(n)} {TantQue n < 0 Faire} [Écrire(n)] {FinTantQue}
{c ← 0} {TantQue c < 3 Faire} {Écrire("Bonjour")} [c ← 1] {FinTantQue}
R Lire un algorithme, c'est retrouver l'intention de son auteur. | Relie chaque suite d'instructions à ce qu'elle fait.
s ← 0 ; Pour i de 1 à n : s ← s + i => additionne les entiers de 1 à n
p ← 1 ; Pour i de 1 à n : p ← p * i => multiplie entre eux les entiers de 1 à n
p ← 1 ; Pour i de 1 à n : p ← p * 2 => calcule 2 puissance n
s ← 0 ; Pour i de 1 à n : s ← s + 2 => calcule le double de n
c ← 0 ; TantQue n > 0 : n ← n DIV 10 ; c ← c + 1 => compte les chiffres de n
t ← a ; a ← b ; b ← t => échange les valeurs de a et de b
TantQue a >= b : a ← a - b => laisse dans a le reste de la division de a par b
Si a > b Alors m ← a Sinon m ← b => range dans m la plus grande des deux valeurs
V Les erreurs se cachent dans les bornes et dans les valeurs de départ. | Complète avec le bon nombre.
Pour calculer une somme, on commence par s ← [0]
Pour calculer un produit, on commence par p ← [1]
Pour compter à rebours, on écrit : Pour i de 10 à 1 par pas de [-1]
La boucle « Pour i de 5 à 12 » fait [8] tours.
Avec « Pour i de 1 à 10 par pas de 4 », la dernière valeur de i est [9].
Une boucle de 3 tours en contient une autre de 4 tours : l'instruction du centre est exécutée [12] fois.
+ 7 ~ De 5 à 12 compris, il y a 12 - 5 + 1 tours. ; 10 ; 3
P Une ligne mal placée suffit à tout fausser. | Remets chaque morceau d'algorithme dans l'ordre.
s ← 0 > Pour i de 1 à 10 Faire > s ← s + i > FinPour > Écrire(s)
Variable n : entier > Début > Répéter > Lire(n) > Jusqu'à n >= 0 > Fin
Lire(a, b) > t ← a > a ← b > b ← t > Écrire(a, b)
Lire(prix) > Si prix >= 10000 Alors > prix ← prix * 0,9 > FinSi > Écrire(prix)
Lire(n) > p ← n > TantQue p < 100 Faire > p ← p * 2 > FinTantQue > Écrire(p)
m ← 0 > Pour i de 1 à 8 Faire > Lire(x) > Si x >= m Alors m ← x FinSi > FinPour > Écrire(m)
Pour i de 1 à 3 Faire > Pour j de 1 à 2 Faire > Écrire(i, j) > FinPour (j) > FinPour (i)
`, { classe: { curriculum: "CM-FR", level: "SECONDE" } });
