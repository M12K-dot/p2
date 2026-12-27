import { fiches } from "../cep/fiches";

export const INFORMATIQUE_TLE = fiches("COMPUTER_SCIENCE", String.raw`
# Réseaux, sécurité et droit
@ i01 Les réseaux en pratique
= i0-ip Adresses IP, classes et masques
i Classe A : premier nombre de 1 à 126, masque 255.0.0.0. Classe B : de 128 à 191, masque 255.255.0.0. Classe C : de 192 à 223, masque 255.255.255.0.
i Avec n bits pour la partie hôte, on peut brancher 2 puissance n moins 2 machines : la première adresse désigne le réseau, la dernière sert à la diffusion.
T Un seul nombre suffit pour connaître la classe : le premier. | Range chaque adresse IP dans sa classe.
Classe A :: 10.0.0.5 ; 41.205.3.9 ; 120.1.1.1 ; 100.200.1.7
Classe B :: 172.16.2.4 ; 150.10.0.7 ; 191.255.1.1 ; 128.3.3.3
Classe C :: 192.168.0.23 ; 200.10.10.10 ; 223.1.2.3 ; 195.4.4.4
V Le serveur d'un entrepôt de Douala a l'adresse 192.168.3.10 et le masque 255.255.255.0. | Complète la fiche de ce réseau.
Adresse du réseau : [192.168.3.0]
Première adresse que l'on peut donner à une machine : [192.168.3.1]
Dernière adresse que l'on peut donner à une machine : [192.168.3.254]
Adresse de diffusion, qui touche toutes les machines : [192.168.3.255]
Masque en notation courte : [/24]
Adresse par laquelle chaque machine se désigne elle-même : [127.0.0.1]
+ 192.168.3.256 ~ Un octet ne dépasse pas 255. ; /16 ; 192.168.4.1 ~ Cette adresse est dans un autre réseau.
G Exemple : un masque /29 laisse 3 bits aux hôtes, donc 8 adresses et 6 machines. | Règle chaque nombre.
Masque 255.255.255.0 : nombre maximal de machines => 254 machines | 0 400 2
Masque 255.255.255.192, soit /26 : nombre maximal de machines => 62 machines | 0 130 1
Masque 255.255.255.224, soit /27 : nombre maximal de machines => 30 machines | 0 130 1
Masque 255.255.255.240, soit /28 : nombre maximal de machines => 14 machines | 0 130 1
Nombre de bits d'une adresse IPv4 => 32 bits | 0 130 1
Masque 255.255.0.0 : nombre de bits de la partie réseau => 16 bits | 0 40 1
Masque /30 : nombre maximal de machines => 2 machines | 0 130 1
S Le masque est 255.255.255.0 partout : deux machines ne communiquent directement que si leurs trois premiers nombres sont les mêmes. | Sur chaque ligne, touche la machine isolée.
{192.168.1.2} {192.168.1.77} [192.168.2.2]
{10.0.5.1} [10.0.50.1] {10.0.5.200}
[172.16.4.9] {172.16.9.4} {172.16.9.40}
{200.1.1.1} {200.1.1.254} [200.1.11.1]
{192.168.0.10} [192.186.0.10] {192.168.0.100}
{41.202.7.3} {41.202.7.30} [41.220.7.3]
[150.7.1.12] {150.7.12.1} {150.7.12.11}
= i0-reseau Équipements, architectures et diagnostic
i Architecture client-serveur : un poste central rend des services aux autres. Poste à poste : chaque machine partage directement avec les autres.
i ipconfig affiche la configuration d'un poste ; ping vérifie qu'une machine répond.
X Un cybercafé de Maroua ouvre ses portes. Voici ce que contient son armoire technique. | Complète la description.
Le [modem] adapte le signal de la ligne aux données de l'ordinateur, et inversement.
Le [routeur] fait passer les paquets du réseau local vers Internet.
Le [commutateur] relie les postes de la salle et envoie chaque message au bon destinataire.
Un [câble] à paires torsadées, terminé par des prises RJ45, relie chaque poste.
Le [serveur] DHCP donne une [adresse] IP à chaque machine qui s'allume.
Le [pare-feu] bloque les connexions interdites.
+ onduleur ~ Il fournit du courant pendant une coupure. ; numériseur ; clavier
R Quelques commandes suffisent pour interroger un réseau. | Relie chaque commande à ce qu'elle fait.
ipconfig => affiche l'adresse IP, le masque et la passerelle du poste
ping => vérifie qu'une machine répond et mesure le temps de réponse
tracert => montre les routeurs traversés jusqu'à une machine
nslookup => interroge le DNS sur un nom de site
netstat => affiche les connexions ouvertes sur le poste
hostname => affiche le nom de l'ordinateur
arp -a => affiche les adresses MAC associées aux adresses IP connues
T Quatre téléphones n'ont pas besoin de la même organisation qu'un lycée entier. | Range chaque situation selon l'architecture.
Client-serveur :: un poste central répond aux demandes des autres ; les comptes de tous les élèves sont gérés au même endroit ; la panne d'une seule machine arrête le service pour tous ; la sauvegarde de tous les dossiers se fait en un seul lieu ; des milliers de visiteurs consultent le même site
Poste à poste :: deux téléphones s'échangent directement une vidéo ; chacun partage un dossier de son propre disque ; aucun administrateur n'est nécessaire pour trois postes ; chaque machine demande et rend des services ; l'arrêt d'un poste ne gêne pas les échanges entre les autres
O « Internet ne marche pas ! » Un technicien méthodique teste du plus proche au plus lointain. | Remets les tests dans l'ordre.
Regarder le câble et les voyants > Lire la configuration du poste avec ipconfig > Tester son propre poste avec ping 127.0.0.1 > Tester la passerelle du réseau local avec ping > Tester une adresse IP d'Internet avec ping > Tester un nom de site avec ping > Appeler le fournisseur d'accès, les résultats en main
@ i02 Sécurité et droit du numérique
= i0-securite Cryptographie et attaques
i Chiffrement symétrique : une seule clé, partagée en secret. Asymétrique : une clé publique pour chiffrer, une clé privée pour déchiffrer.
i Une fonction de hachage donne une empreinte de taille fixe ; on ne peut pas retrouver le message à partir d'elle.
T Trois outils, trois usages : aucun ne remplace les deux autres. | Range chaque description.
Chiffrement symétrique :: la même clé chiffre et déchiffre ; il faut d'abord transmettre la clé en secret ; le chiffre de César en est un exemple très ancien
Chiffrement asymétrique :: les clés vont par paires ; la clé publique peut être donnée à tout le monde ; seule la clé privée du destinataire ouvre le message ; il est lent : on l'utilise pour échanger une petite clé
Hachage :: il donne une empreinte de taille fixe ; il ne permet pas de revenir au message ; il sert à vérifier un mot de passe sans le conserver ; un seul caractère changé modifie toute l'empreinte
V Le « ou exclusif » compare deux bits : il donne 1 s'ils sont différents, 0 s'ils sont égaux. Beaucoup de chiffrements l'utilisent. | Complète avec le message chiffré.
Message 1010, clé 0110 : on obtient [1100].
Message 1111, clé 0101 : on obtient [1010].
Message 0011, clé 0101 : on obtient [0110].
Message 1001, clé 1110 : on obtient [0111].
Message 1100, clé 1100 : on obtient [0000].
Message 0101, clé 0000 : on obtient [0101].
Message 1000, clé 0111 : on obtient [1111].
+ 1110 ; 0001 ; 1011
O Paul veut écrire à Awa sans que personne d'autre puisse le lire. | Remets les étapes dans l'ordre.
Awa crée une clé publique et une clé privée > Awa donne sa clé publique à Paul > Paul chiffre son message avec la clé publique d'Awa > Paul envoie le message chiffré > Un pirate intercepte le message chiffré sans pouvoir le lire > Le message chiffré arrive chez Awa > Awa déchiffre le message avec sa clé privée > Awa lit le texte de Paul
R Connaître une attaque, c'est déjà commencer à la bloquer. | Relie chaque attaque à sa description.
L'hameçonnage => un faux message pousse la victime à donner ses identifiants
La force brute => un programme essaie tous les mots de passe possibles
Le déni de service => des milliers de demandes saturent un serveur
L'interception => un espion se glisse entre deux correspondants
L'injection SQL => un ordre destiné à la base est glissé dans un formulaire
Le rançongiciel => les fichiers sont chiffrés et une somme est réclamée
La porte dérobée => un accès secret est laissé dans un programme
= i0-droit Le droit du numérique
i Au Cameroun : loi de 2000 sur le droit d'auteur, lois du 21 décembre 2010 sur la cybersécurité et la cybercriminalité et sur les communications électroniques, loi du 23 décembre 2024 sur les données personnelles.
i Traiter des données personnelles exige un but précis, le strict nécessaire, une durée limitée et, en général, l'accord de la personne.
R Derrière chaque droit, il y a une situation très concrète. | Relie chaque droit ou principe à son exemple.
Le droit d'accès => demander à une boutique en ligne ce qu'elle sait de soi
Le droit de rectification => faire corriger une date de naissance fausse
Le droit d'opposition => refuser que son numéro serve à la publicité
Le droit à l'effacement => faire supprimer un vieux compte et son contenu
Le droit à l'image => refuser qu'une photo de soi soit publiée
Le droit d'auteur => décider qui peut copier la chanson que l'on a écrite
Le consentement => donner son accord, librement et avant la collecte
T « Tout le monde le fait » n'est pas un argument devant un juge. | Range chaque acte.
Permis :: citer deux lignes d'un livre en nommant l'auteur ; installer un logiciel libre sur dix postes ; partager la chanson que l'on a composée ; publier la photo d'un ami avec son accord ; faire une copie de secours d'un logiciel que l'on a acheté
Interdit :: diffuser un film piraté ; entrer dans le compte d'un camarade pour rire ; vendre une liste de clients sans leur accord ; signer de son nom la photo d'un autre ; publier l'adresse de quelqu'un pour lui nuire ; activer un logiciel payant avec un code volé
X Arlette a ouvert une boutique en ligne à Kribi. Elle a pris conseil avant de demander quoi que ce soit à ses clients. | Complète le récit.
Elle ne demande que les données [nécessaires] : un nom, un numéro et un quartier de livraison.
Elle explique à quoi ces données [servent] et combien de [temps] elle les garde.
La case d'acceptation n'est pas cochée d'avance : le client donne lui-même son [consentement].
Les données sont [chiffrées], et deux employées seulement ont la clé.
Un jour, un partenaire veut [acheter] son fichier : elle [refuse], car ses clients ne l'ont pas permis.
+ inutiles ; vendre ~ C'est Arlette qui vendrait, et le partenaire qui achèterait. ; accepte
F Le droit court derrière la technique, d'un traité à l'autre. | Place chaque texte ou événement en face de sa date.
1886 @ Convention de Berne sur le droit d'auteur
1983 @ Richard Stallman lance le projet de logiciel libre GNU
2000 @ Loi camerounaise sur le droit d'auteur
2001 @ Convention de Budapest sur la cybercriminalité
2010 @ Loi camerounaise contre la cybercriminalité
2014 @ Convention de Malabo de l'Union africaine
2018 @ Le RGPD s'applique dans l'Union européenne
2024 @ Loi camerounaise sur les données personnelles
# Modéliser et interroger les données
@ i03 De la réalité aux tables
= i0-mcd Le modèle conceptuel de données
i Une entité est un objet que l'on veut décrire ; ses propriétés la décrivent ; l'identifiant la distingue de toutes les autres. Une association, souvent un verbe, relie des entités.
i Cardinalités : le minimum, puis le maximum. 0,n : aucun, un ou plusieurs. 1,1 : un et un seul. 1,n : au moins un. 0,1 : au plus un.
T Avant de dessiner, on souligne les noms et les verbes du texte. | Range chaque mot du futur modèle.
Entité :: CLIENT ; PRODUIT ; MÉDECIN ; VILLE
Association :: acheter ; soigner ; habiter ; livrer
Propriété :: prix unitaire ; date de naissance ; poids du colis ; nombre d'habitants
V Dans chaque phrase, demande-toi : combien au minimum, combien au maximum ? | Complète avec la cardinalité, du côté du sujet de la phrase.
Un élève est inscrit dans une classe et une seule : [1,1]
Une équipe compte au moins un joueur, souvent plusieurs : [1,n]
Un lecteur emprunte aucun, un ou plusieurs livres : [0,n]
Un employé reçoit au plus une voiture de service : [0,1]
Une facture concerne exactement un client : [1,1]
Un nouveau médecin n'a encore aucun patient, les autres en ont plusieurs : [0,n]
Un film réunit au moins un acteur : [1,n]
Un chauffeur a au plus un permis valable : [0,1]
+ n,1 ~ On écrit d'abord le minimum, puis le maximum. ; 1,0 ; 2,n
S L'identifiant est unique et ne change pas. | Touche l'identifiant de chaque entité.
ÉLÈVE : {nom} {prénom} [matricule] {date de naissance}
VOITURE : {marque} {couleur} [immatriculation]
FACTURE : {date} [numéro de facture] {montant}
PRODUIT : [référence] {désignation} {prix}
VILLE : {nom de la ville} {population} [code de la ville]
COMPTE : {solde} [numéro de compte] {date d'ouverture}
LIVRE : {titre} [ISBN] {éditeur}
O La méthode MERISE avance du dialogue vers la machine. | Remets les étapes dans l'ordre.
Interroger les futurs utilisateurs > Dresser la liste des données utiles > Repérer les entités et leurs identifiants > Relier les entités par des associations > Fixer les cardinalités > Traduire le modèle en schéma de tables > Créer les tables dans le SGBD > Saisir les premières données
= i0-mld Du modèle aux tables
i Chaque entité devient une table ; son identifiant devient la clé primaire. Le signe # annonce une clé étrangère.
i Si un côté a pour maximum 1 (1,1 ou 0,1), sa table reçoit la clé de l'autre. Si les deux maximums sont n, l'association devient une table qui réunit les deux clés.
R Il suffit de regarder les maximums. | Relie chaque association à sa traduction en tables.
ÉLÈVE (1,1) est inscrit dans CLASSE (1,n) => ELEVE reçoit #codeClasse
LECTEUR (0,n) emprunte LIVRE (0,n) => nouvelle table EMPRUNT(#numLecteur, #isbn, dateEmprunt)
CLIENT (0,n) passe COMMANDE (1,1) => COMMANDE reçoit #numClient
ACTEUR (0,n) joue dans FILM (1,n) => nouvelle table JOUER(#numActeur, #numFilm)
VILLE (1,1) est située dans RÉGION (1,n) => VILLE reçoit #codeRegion
PATIENT (1,n) consulte MÉDECIN (0,n) => nouvelle table CONSULTATION(#numPatient, #numMedecin, dateConsultation)
JOUEUR (0,1) appartient à ÉQUIPE (1,n) => JOUEUR reçoit #codeEquipe
T Schéma : CLASSE(codeClasse, nom) ; ELEVE(matricule, nom, #codeClasse) ; MATIERE(codeMat, intitule) ; NOTE(#matricule, #codeMat, valeur). | Range chaque champ selon son rôle.
Clé primaire à lui seul :: codeClasse dans CLASSE ; matricule dans ELEVE ; codeMat dans MATIERE
Clé étrangère :: codeClasse dans ELEVE ; matricule dans NOTE ; codeMat dans NOTE
Simple donnée :: nom dans ELEVE ; valeur dans NOTE ; intitule dans MATIERE ; nom dans CLASSE
G Une association dont les deux maximums sont n donne une table de plus ; les autres n'en donnent pas. | Règle chaque nombre.
3 entités, 1 association 0,n et 1,n : nombre de tables => 4 | 0 20 1
2 entités, 1 association 1,1 et 0,n : nombre de tables => 2 | 0 20 1
4 entités, 2 associations n et n, 1 association 1,1 et 1,n : nombre de tables => 6 | 0 20 1
Table née d'une association n et n entre deux entités : nombre de clés étrangères => 2 | 0 20 1
30 élèves, 8 matières, une note par élève et par matière : lignes de NOTE => 240 lignes | 0 400 5
5 clients qui passent chacun 4 commandes : lignes de COMMANDE => 20 lignes | 0 40 1
S Un champ mal placé oblige à recopier la même information partout. | Touche le champ qui n'a rien à faire dans la table.
CLIENT : {numClient} {nom} {ville} [prixDuProduit]
PRODUIT : {reference} {designation} {prix} [nomDuClient]
COMMANDE : {numCommande} {dateCommande} {numClient} [adresseDuClient]
ELEVE : {matricule} {nom} {codeClasse} [effectifDeLaClasse]
LIVRE : {isbn} {titre} {codeAuteur} [prenomDeLAuteur]
MEDECIN : {numMedecin} {nom} {specialite} [poidsDuPatient]
VOL : {numVol} {dateVol} {codeAvion} [nomDuPassager]
@ i04 Le langage SQL
= i0-sql Créer, modifier, supprimer
i LDD, définition : CREATE, ALTER, DROP agissent sur la structure. LMD, manipulation : SELECT, INSERT, UPDATE, DELETE agissent sur les lignes. LCD, contrôle : GRANT et REVOKE donnent et retirent des droits.
i Sans WHERE, UPDATE et DELETE touchent toutes les lignes.
T Agit-on sur la structure, sur les lignes ou sur les droits ? | Range chaque commande ou chaque besoin.
LDD : définition :: CREATE ; ALTER ; DROP ; ajouter une colonne à une table
LMD : manipulation :: SELECT ; INSERT ; UPDATE ; DELETE ; corriger le prix d'un produit
LCD : contrôle des droits :: GRANT ; REVOKE ; permettre à la caissière de lire une table
V Un marchand de tissus de Mokolo gère son stock avec SQL. | Complète chaque commande.
Construire la table : [CREATE TABLE] tissu (code INT PRIMARY KEY, nom VARCHAR(30));
Ajouter une ligne : [INSERT INTO] tissu VALUES (1, 'wax');
Corriger un nom : [UPDATE] tissu SET nom = 'bazin' WHERE code = 1;
Changer un nom : UPDATE tissu [SET] nom = 'coton' WHERE code = 2;
Enlever une seule ligne : [DELETE FROM] tissu WHERE code = 3;
Ajouter une colonne : [ALTER TABLE] tissu ADD prix INT;
Faire disparaître la table et sa structure : [DROP TABLE] tissu;
+ ADD INTO ; MODIFY ; REMOVE
P Dans une commande SQL, chaque mot-clé annonce ce qui le suit. | Remets les morceaux dans l'ordre.
CREATE TABLE client ( > num INT PRIMARY KEY, > nom VARCHAR(40) > );
INSERT INTO > client (num, nom) > VALUES > (1, 'Njoya');
UPDATE > client > SET > ville = 'Buea' > WHERE > num = 1;
DELETE FROM > client > WHERE > ville IS NULL;
SELECT DISTINCT > ville > FROM > client > ORDER BY > ville ASC;
ALTER TABLE > client > ADD > telephone VARCHAR(15);
S Les champs nom et classe sont des textes. | Touche la partie de chaque commande qui contient l'erreur.
{SELECT nom, prix} {FROM produit} [WHEN prix > 500;]
{INSERT INTO client} [VALUES 5, 'Abena';]
{UPDATE produit} [prix = 600] {WHERE code = 4;}
[DELETE * FROM produit] {WHERE stock = 0;}
{SELECT nom} {FROM eleve} [WHERE classe = TC;]
{SELECT nom} [IN eleve] {ORDER BY nom;}
{CREATE TABLE ville (} [code INT PRIMARY,] {nom VARCHAR(30));}
= i0-jointure Jointures et calculs
i Une jointure réunit les lignes de deux tables quand la clé étrangère de l'une est égale à la clé primaire de l'autre.
i COUNT compte, SUM additionne, AVG calcule la moyenne, MAX et MIN cherchent les extrêmes. GROUP BY fait un calcul par groupe ; HAVING filtre les groupes.
G CLIENT (num, nom, ville) : (1, Abena, Kribi) ; (2, Bello, Garoua) ; (3, Chi, Bamenda) ; (4, Dora, Kribi). COMMANDE (id, montant, #num) : (10, 2000, 1) ; (11, 5000, 2) ; (12, 3000, 1) ; (13, 4000, 4) ; (14, 1000, 2). | Règle chaque résultat.
SELECT COUNT(*) FROM commande => 5 | 0 20 1
SELECT SUM(montant) FROM commande => 15000 | 0 20000 500
SELECT AVG(montant) FROM commande => 3000 | 0 20000 500
SELECT MAX(montant) FROM commande => 5000 | 0 20000 500
Nombre de lignes de la jointure entre CLIENT et COMMANDE => 5 | 0 20 1
Total des commandes des clients de Kribi => 9000 | 0 20000 500
Nombre de clients sans aucune commande => 1 | 0 20 1
S Clients : Abena, 1, Kribi ; Bello, 2, Garoua ; Chi, 3, Bamenda ; Dora, 4, Kribi. Commandes (numéro, montant, client) : 10, 2000, 1 ; 11, 5000, 2 ; 12, 3000, 1 ; 13, 4000, 4 ; 14, 1000, 2. | Touche tous les noms que donnerait chaque requête.
Clients ayant commandé : [Abena] [Bello] {Chi} [Dora]
Clients de Kribi : [Abena] {Bello} {Chi} [Dora]
Clients ayant une commande de plus de 3000 : {Abena} [Bello] {Chi} [Dora]
Clients ayant passé deux commandes : [Abena] [Bello] {Chi} {Dora}
Clients sans commande : {Abena} {Bello} [Chi] {Dora}
Client de la commande 13 : {Abena} {Bello} {Chi} [Dora]
Clients de Kribi ayant dépensé 5000 en tout : [Abena] {Bello} {Chi} {Dora}
V CLIENT (num, nom, ville) et COMMANDE (id, montant, #num) sont liées par le champ num. | Complète chaque requête.
SELECT nom, montant FROM client, commande WHERE client.num [=] commande.num;
SELECT nom, montant FROM client [JOIN] commande ON client.num = commande.num;
SELECT nom FROM client JOIN commande [ON] client.num = commande.num;
Nombre de commandes : SELECT [COUNT(*)] FROM commande;
Montant moyen : SELECT [AVG(montant)] FROM commande;
Total par client : SELECT num, SUM(montant) FROM commande [GROUP BY] num;
Totaux d'au moins 5 000 F : … GROUP BY num [HAVING] SUM(montant) >= 5000;
Chaque ville une seule fois : SELECT [DISTINCT] ville FROM client;
+ MOYENNE(montant) ~ En SQL, la moyenne se calcule avec AVG. ; LINK ; UNIQUE BY
O On cherche les villes qui comptent au moins deux commandes de 1 000 F ou plus. | Remets les morceaux de la requête dans l'ordre d'écriture.
SELECT ville, COUNT(*) > FROM client > JOIN commande > ON client.num = commande.num > WHERE montant >= 1000 > GROUP BY ville > HAVING COUNT(*) >= 2 > ORDER BY ville;
# Algorithmique et programmation
@ i05 Chercher et trier
= i0-recherche Recherche séquentielle et dichotomique
i Recherche séquentielle : on lit les cases une à une, dans n'importe quel tableau. Au pire, N comparaisons.
i Recherche dichotomique : le tableau doit être trié. On regarde la case du milieu et on élimine la moitié des cases à chaque étape : 1 000 cases, 10 étapes au plus.
T La dichotomie est très rapide, mais elle a une exigence. | Range chaque situation.
La dichotomie est possible :: un mot dans un dictionnaire ; un numéro dans une liste triée de matricules ; une note dans un tableau classé de la plus basse à la plus haute ; une date dans un registre tenu au jour le jour ; un nom dans l'annuaire du quartier
Il faut une recherche séquentielle :: une copie dans un tas mélangé ; un prix dans une liste notée au hasard ; une carte dans un jeu battu ; le propriétaire d'un numéro dans un annuaire classé par noms ; un nom dans une liste écrite par ordre d'arrivée
O Le tableau trié contient 3, 7, 12, 18, 25, 31, 40 (indices de 1 à 7). On cherche 25 par dichotomie. | Remets les étapes dans l'ordre.
On pose début = 1 et fin = 7 > La case du milieu, 4, contient 18 > 25 est plus grand que 18 : début passe à 5 > La case du milieu, 6, contient 31 > 25 est plus petit que 31 : fin passe à 5 > La case du milieu, 5, contient 25 > La valeur est trouvée à l'indice 5
V Voici les morceaux des deux algorithmes. Le tableau a N cases, à partir de l'indice 1. | Complète chaque ligne.
Avant de chercher, rien n'est trouvé : trouve ← [faux]
On continue si rien n'est trouvé et s'il reste des cases : TantQue trouve = faux [ET] i <= N
Recherche séquentielle, case suivante : i ← [i + 1]
Dichotomie, case du milieu : m ← [(debut + fin) DIV 2]
La valeur cherchée est plus grande que celle du milieu : debut ← [m + 1]
La valeur cherchée est plus petite que celle du milieu : fin ← [m - 1]
La valeur est absente quand debut [>] fin
+ OU ~ Avec OU, la recherche ne s'arrêterait pas au bon moment. ; m * 2 ; vrai
G On compte les cases examinées. | Règle chaque nombre.
Recherche séquentielle d'une valeur absente dans 200 cases => 200 cases | 0 400 5
Dichotomie dans 7 cases triées : nombre maximal d'étapes => 3 étapes | 0 20 1
Dichotomie dans 15 cases triées : nombre maximal d'étapes => 4 étapes | 0 20 1
Dichotomie dans 1 000 cases triées : nombre maximal d'étapes => 10 étapes | 0 20 1
Dans 3, 7, 12, 18, 25, 31, 40 : première valeur examinée par dichotomie => 18 | 0 40 1
Dans ce même tableau : cases lues par la recherche séquentielle de 25 => 5 cases | 0 20 1
= i0-tri Trier un tableau
i Tri par sélection : on cherche le plus petit élément de la partie non triée et on l'échange avec le premier de cette partie.
i Tri par insertion : on glisse chaque élément à sa place parmi ceux qui sont déjà triés. Tri à bulles : on échange deux voisins mal rangés, plusieurs fois de suite.
O On applique le tri par sélection au tableau 3, 5, 2, 7, 4, 1, 6. | Remets dans l'ordre les états successifs du tableau.
3, 5, 2, 7, 4, 1, 6 > 1, 5, 2, 7, 4, 3, 6 > 1, 2, 5, 7, 4, 3, 6 > 1, 2, 3, 7, 4, 5, 6 > 1, 2, 3, 4, 7, 5, 6 > 1, 2, 3, 4, 5, 7, 6 > 1, 2, 3, 4, 5, 6, 7
S À gauche de la barre, les éléments sont déjà triés ; à droite, il reste du travail. | Touche l'élément que le tri par sélection va placer maintenant.
{2} {5} / {14} [7] {11}
{1} {3} {4} / {9} {8} [6]
{10} / [12] {30} {25} {17}
{3} / {21} {8} [5] {13}
{0} {2} {6} {7} / {15} [9]
{11} {12} / {40} {33} [20] {28}
{4} {9} / [10] {18} {16}
B Tri à bulles du tableau 6, 3, 8, 2, 7, 4. Au premier passage, on compare les cases 1 et 2, puis 2 et 3, et ainsi de suite jusqu'aux cases 5 et 6 ; on échange chaque fois que la gauche est plus grande. | Monte chaque barre à la valeur de la case après ce premier passage.
Case 1 = 3
Case 2 = 6
Case 3 = 2
Case 4 = 7
Case 5 = 4
Case 6 = 8
G Le tri par sélection de n éléments fait n × (n - 1) ÷ 2 comparaisons. | Règle chaque nombre.
Comparaisons pour trier 5 éléments par sélection => 10 | 0 100 1
Comparaisons pour trier 10 éléments par sélection => 45 | 0 100 1
Comparaisons pour trier 20 éléments par sélection => 190 | 0 400 5
Tri à bulles de 3, 2, 1 : nombre total d'échanges => 3 | 0 20 1
Tri à bulles de 4, 3, 2, 1 : nombre total d'échanges => 6 | 0 20 1
Tri à bulles de 1, 2, 3, 5, 4 : nombre total d'échanges => 1 | 0 20 1
@ i06 Programmer avec méthode
= i0-fonctions Fonctions, passage de paramètres, récursivité
i Passage par valeur : le sous-programme travaille sur une copie. Passage par adresse (ou par référence) : il peut modifier la variable d'origine.
i Une fonction récursive s'appelle elle-même. Il lui faut un cas d'arrêt, et chaque appel doit s'en rapprocher.
G F(0) = 1 et F(n) = n * F(n - 1). S(0) = 0 et S(n) = n + S(n - 1). P(0) = 1 et P(n) = 2 * P(n - 1). | Règle la valeur renvoyée.
F(4) => 24 | 0 100 1
F(1) => 1 | 0 100 1
S(5) => 15 | 0 100 1
S(10) => 55 | 0 100 1
P(6) => 64 | 0 100 1
Nombre d'appels de F pour calculer F(3), le premier compris => 4 | 0 20 1
O F(0) = 1 et F(n) = n * F(n - 1). On demande F(3) : les appels descendent, puis les résultats remontent. | Remets les étapes dans l'ordre.
F(3) appelle F(2) > F(2) appelle F(1) > F(1) appelle F(0) > F(0) renvoie 1 > F(1) renvoie 1 × 1, soit 1 > F(2) renvoie 2 × 1, soit 2 > F(3) renvoie 3 × 2, soit 6
T Le sous-programme doit-il changer une variable du programme qui l'appelle ? | Range chaque besoin sous le mode de passage qui convient.
Par valeur : une copie suffit :: calculer une moyenne et la renvoyer ; dire si un nombre est pair ; afficher un montant ; renvoyer une température convertie ; comparer deux âges
Par adresse : l'original doit changer :: échanger les valeurs de deux variables ; remettre à zéro le compteur du programme ; augmenter de 10 % la variable prix du programme ; remplir une variable du programme avec une saisie ; trier sur place le tableau du programme
S Une fonction presque juste est une fonction fausse. | Touche la ligne qui contient l'erreur.
{Fonction Somme de 1 à n} {Si n = 0 Alors Retourner 0} [Sinon Retourner n + Somme(n)]
{Fonction Fact, produit de 1 à n} [Si n = 0 Alors Retourner 0] {Sinon Retourner n * Fact(n - 1)}
{Fonction Max(a, b)} {Si a > b Alors Retourner a} [Sinon Retourner a]
{Fonction Pair(n)} [Retourner n MOD 2 = 1]
{Fonction Moyenne(a, b)} [Retourner a + b / 2]
{Fonction Carre(x)} {y ← x * x} [Retourner x]
{Fonction Puissance de 2(n)} {Si n = 0 Alors Retourner 1} [Sinon Retourner 2 + Puissance(n - 1)]
= i0-langagec Programmer en langage C
i En C, un tableau de 5 cases va de l'indice 0 à l'indice 4. int T[5] réserve ses cases.
i for, while et do… while répètent ; do… while exécute toujours son bloc au moins une fois. ET s'écrit &&, OU s'écrit ||.
R Au baccalauréat, on demande souvent de nommer une ligne de programme. | Relie chaque ligne à son rôle.
i++; => incrémentation
int s = 0; => déclaration et initialisation
#include <stdio.h> => appel d'une bibliothèque
if (note >= 10) => condition
scanf("%d", &T[i]); => saisie d'une case de tableau
printf("%d", T[i]); => affichage d'une case de tableau
return 0; => fin normale du programme
/* À revoir */ => commentaire
G int T[5] = {4, 8, 1, 9, 3}; Toutes les autres variables sont des entiers. | Règle la valeur demandée.
Valeur de T[0] => 4 | 0 50 1
Valeur de T[4] => 3 | 0 50 1
s = 0; for (i = 0; i < 5; i++) s = s + T[i]; Valeur de s => 25 | 0 50 1
c = 0; for (i = 0; i < 5; i++) if (T[i] > 3) c++; Valeur de c => 3 | 0 50 1
m = T[0]; for (i = 1; i < 5; i++) if (T[i] > m) m = T[i]; Valeur de m => 9 | 0 50 1
Valeur de i juste après for (i = 0; i < 5; i++) => 5 | 0 50 1
Valeur de T[1] % 3 => 2 | 0 50 1
V Un signe oublié change le programme, ou l'empêche de fonctionner. | Complète chaque ligne de C.
for (i = 1; i <= n; [i++]) printf("%d", i);
int n; scanf("%d", [&n]);
if (a [==] b) printf("égaux");
if (x > 0 [&&] x < 10) printf("entre 0 et 10");
if (note < 0 [||] note > 20) printf("note impossible");
do n = n - 1; [while] (n > 0);
[#include] <stdio.h>
+ = ~ Un seul signe range une valeur : il ne compare pas. ; n ~ scanf doit connaître l'adresse de la variable. ; then
P Chaque programme commence par un commentaire qui annonce son but. | Remets les lignes dans l'ordre.
/* affiche 1 à 5 */ > int i = 1; > while (i <= 5) { > printf("%d", i); > i++; > }
/* somme de 1 à 10 */ > int s = 0; > for (int i = 1; i <= 10; i++) > s = s + i; > printf("%d", s);
/* plus grand de a et b */ > int m = a; > if (b >= m) > m = b; > printf("%d", m);
/* échange de a et b */ > int t = a; > a = b; > b = t;
/* saisie d'une note de 0 à 20 */ > do { > scanf("%d", &n); > } while (n < 0 || n >= 21); > printf("Merci");
/* affiche 3, 2, 1 puis Partez */ > int i = 3; > while (i != 0) { > printf("%d", i); > i--; > } > printf("Partez");
@ i07 JavaScript débutant
= i0-javascript Variables, conditions et boucles
i let crée une variable, const une constante. prompt rend toujours un texte : parseInt ou Number le transforme en nombre.
i Avec du texte, + colle : "12" + "5" donne "125". JavaScript distingue les majuscules des minuscules : alert n'est pas Alert.
R JavaScript permet à une page de réagir et de calculer. | Relie chaque instruction à son effet.
prompt("Ton nom ?") => demande une saisie et rend un texte
alert("Bravo") => ouvre une petite fenêtre avec un message
document.write("Bravo") => écrit dans la page
console.log(x) => affiche une valeur dans l'outil du développeur
parseInt("25") => transforme un texte en nombre entier
let n = 0; => crée une variable et lui donne une valeur
const PI = 3.14; => crée une valeur que l'on ne pourra pas réaffecter
// À revoir => commentaire, ignoré par le navigateur
G Attention aux guillemets : ils font toute la différence. | Règle le nombre affiché.
let x = 7; x = x + 3; alert(x); => 10 | 0 200 1
alert(parseInt("12") + 5); => 17 | 0 200 1
alert("12" + "5"); => 125 | 0 200 1
alert(17 % 5); => 2 | 0 200 1
let s = 0; for (let i = 1; i <= 4; i++) s = s + i; alert(s); => 10 | 0 200 1
alert("lycée".length); => 5 | 0 200 1
alert(Math.max(4, 9, 2)); => 9 | 0 200 1
S Le navigateur reste muet et la page ne fait rien. | Touche l'instruction fautive.
{let a = 5;} [alert "a";]
{const tva = 19;} [tva = 20;] {alert(tva);}
{let nom = "Ada";} [Alert(nom);]
{let x = 3;} [if x > 2] {alert("grand");}
{let total = 0;} [total + 5 = total;] {alert(total);}
[let 2notes = 12;] {let notes = 12;}
{let ville = "Buea";} [alert(vile);]
T Une même page mélange souvent plusieurs langages, et la base de données en ajoute un autre. | Range chaque ligne selon son langage.
HTML :: <h1>Accueil</h1> ; <a href="plan.html">Plan</a> ; <p>Bonjour</p>
CSS :: color: red; ; font-size: 12px; ; text-align: center;
JavaScript :: let n = 3; ; alert("Oui"); ; if (n > 2) n = 0;
SQL :: SELECT nom FROM eleve; ; DELETE FROM note; ; UPDATE prix SET valeur = 5;
= i0-evenements Événements et contrôle d'un formulaire
i Un événement (clic, envoi, changement) déclenche une fonction : <button onclick="calculer()">.
i document.getElementById("prix") trouve l'élément dont l'id est prix ; .value lit un champ ; .innerHTML change le contenu d'un élément de la page.
O La page additionne deux nombres sans interroger le serveur. | Remets dans l'ordre ce qui se passe.
L'élève saisit un nombre dans chaque champ > L'élève appuie sur le bouton « Additionner » > L'événement onclick appelle la fonction somme > La fonction lit les deux textes saisis > La fonction transforme les textes en nombres > La fonction additionne les nombres > La fonction écrit le résultat dans la page
R La page attend, puis réagit au bon moment. | Relie chaque événement à l'instant où il se produit.
onclick => le visiteur appuie une fois sur l'élément
ondblclick => le visiteur appuie deux fois de suite, très vite
onload => la page a fini de se charger
onsubmit => le formulaire est sur le point d'être envoyé
onchange => la valeur d'un champ vient d'être modifiée
onmouseover => le pointeur passe au-dessus de l'élément
onkeydown => une touche du clavier est enfoncée
onfocus => le curseur entre dans le champ
V Le champ a pour id prix ; le paragraphe vide a pour id message. | Complète chaque morceau de code.
Appeler la fonction quand on appuie : <button [onclick]="calculer()">Calculer</button>
Vérifier avant l'envoi : <form [onsubmit]="return verifier()">
Trouver le champ : let champ = document.[getElementById]("prix");
Lire ce que le visiteur a tapé : let texte = champ.[value];
Transformer ce texte en nombre : let prix = [Number](texte);
Écrire dans le paragraphe : document.getElementById("message").[innerHTML] = "Merci";
Relier un fichier de code à la page : <[script] src="calcul.js">
Annoncer une fonction : [function] calculer()
+ fonction ~ Les mots de JavaScript sont en anglais : function. ; onpress ; text
T La fonction verifier contrôle, dans cet ordre, le nom (non vide), l'âge (de 10 à 99), puis le courriel (il contient @). Elle s'arrête à la première erreur. | Range chaque saisie selon la réponse de la page.
Envoi accepté :: Awa, 16, awa@exemple.cm ; Bello, 10, bello@exemple.cm ; Chi, 99, chi@exemple.cm
Nom à corriger :: (vide), 17, dora@exemple.cm ; (vide), 5, essai@exemple.cm ~ L'âge est faux aussi, mais le nom est contrôlé en premier. ; (vide), 30, exemple.cm
Âge à corriger :: Fadi, 9, fadi@exemple.cm ; Grâce, 160, grace@exemple.cm ; Haman, 7, haman.exemple.cm
Courriel à corriger :: Ada, 18, ada.exemple.cm ; Jean, 45, jean ; Kemi, 21, kemi(a)exemple.cm
`, { classe: { curriculum: "CM-FR", level: "TERMINALE" } });
