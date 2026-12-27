import { fiches } from "../cep/fiches";

export const INFORMATIQUE_1RE = fiches("COMPUTER_SCIENCE", String.raw`
# Environnement numérique et multimédia
@ i01 Commander la machine, traiter l'image et le son
= i1-commandes Installer et commander un système
i Dans l'invite de commande : CD change de dossier (CD .. remonte d'un niveau), DIR affiche, MD crée un dossier, REN renomme, COPY copie, DEL supprime un fichier.
i Une partition est une portion du disque ; la formater, c'est y préparer un système de fichiers en effaçant son contenu. Un point de restauration permet de retrouver les réglages d'une date antérieure.
R Sans souris ni icônes, quelques lettres suffisent. | Relie chaque commande à son effet.
DIR => affiche la liste des fichiers et des dossiers
CD => change de dossier courant
MD => crée un dossier
RD => supprime un dossier vide
REN => change le nom d'un fichier
COPY => fait un double d'un fichier
DEL => supprime un fichier
CLS => efface l'écran de la fenêtre
V L'écran affiche C:\Eleves\Paul>, où se trouve le fichier tp.txt. La clé USB porte la lettre E. | Complète avec la commande à taper.
Entrer dans le sous-dossier Cours : [CD Cours]
Remonter au dossier Eleves : [CD ..]
Aller directement à la racine du disque : [CD \]
Créer un dossier Exercices : [MD Exercices]
Donner à tp.txt le nom td.txt : [REN tp.txt td.txt]
Copier tp.txt sur la clé : [COPY tp.txt E:\]
Supprimer tp.txt : [DEL tp.txt]
+ REN td.txt tp.txt ~ Le nom actuel se place en premier, le nouveau en second. ; COPY E:\ tp.txt ~ On écrit d'abord ce que l'on copie, puis la destination. ; MD ..
O Le notebook d'André n'a pas de lecteur de CD et son système est à réinstaller. | Remets les étapes dans l'ordre.
Sauvegarder ses fichiers personnels > Créer une clé USB d'installation > Démarrer l'ordinateur sur la clé USB > Créer et formater la partition principale > Copier les fichiers du système sur la partition formatée > Redémarrer sur le disque dur > Créer le compte de l'utilisateur > Installer les pilotes manquants
T On ne réinstalle pas tout pour un simple blocage. | Range chaque situation sous le remède le plus raisonnable.
Fermer le programme bloqué :: une seule application ne répond plus ; un jeu est figé, mais la souris bouge encore ; un document reste blanc dans un seul logiciel
Revenir à un point de restauration :: un pilote installé hier brouille l'affichage ; le système est instable depuis la dernière mise à jour ; un réglage modifié ce matin a coupé le son partout
Libérer de l'espace :: le disque est plein à 99 % ; aucun nouveau fichier ne peut être enregistré ; la corbeille contient 30 Go
Réinstaller le système :: le disque vient d'être remplacé par un disque vide ; un virus a détruit les fichiers du système ; la machine ne démarre plus, même en mode sans échec
= i1-multimedia Image, son et vidéo en chiffres
i Pixels d'une image = largeur × hauteur. Taille en octets = pixels × bits par pixel ÷ 8. À 200 ppp, un pouce (2,54 cm) contient 200 pixels.
i Débit d'une vidéo non compressée = taille d'une image × nombre d'images par seconde.
G Aucune compression ici : on calcule la taille brute. | Règle chaque valeur.
Image de 40 pixels sur 50 : nombre de pixels => 2000 pixels | 0 4000 50
Image de 40 pixels sur 50, en 24 bits par pixel : taille => 6000 octets | 0 10000 100
Image de 40 pixels sur 50, en 256 couleurs, soit 8 bits par pixel : taille => 2000 octets | 0 10000 100
Photo large de 5 pouces, numérisée à 200 ppp : pixels en largeur => 1000 pixels | 0 2000 50
Son : 8 000 mesures par seconde, 8 bits, une voie. Taille d'une seconde => 8000 octets | 0 20000 100
Vidéo : 10 pixels sur 10, 3 octets par pixel, 30 images par seconde. Débit => 9000 octets/s | 0 20000 100
R L'extension d'un fichier annonce la manière dont il a été enregistré. | Relie chaque extension à son usage.
.jpg => photo compressée, avec une légère perte
.png => image compressée sans perte, fond transparent possible
.svg => dessin vectoriel, net à toutes les tailles
.gif => courte animation limitée à 256 couleurs
.wav => son non compressé
.mp3 => son compressé, avec perte
.mp4 => vidéo compressée accompagnée de son
.pdf => document qui garde sa mise en page partout
S Compare sans tout calculer : une seule grandeur change souvent. Rien n'est compressé, et la qualité est la même quand elle n'est pas précisée. | Touche le fichier le plus lourd de chaque ligne.
{image 100 × 100 en 8 bits} [image 100 × 100 en 24 bits] {image 50 × 50 en 24 bits}
[son stéréo de 10 secondes] {son mono de 10 secondes} {son mono de 5 secondes}
{1 minute de vidéo à 2 Mbit/s} [1 minute de vidéo à 8 Mbit/s] {3 minutes de vidéo à 2 Mbit/s}
{photo de 2 pouces sur 3 à 100 ppp} [photo de 2 pouces sur 3 à 300 ppp] {photo de 4 pouces sur 6 à 100 ppp}
{image 200 × 100 en 16 bits} {image 100 × 100 en 24 bits} [image 200 × 200 en 16 bits]
{son de 1 minute en 8 bits à 22 kHz} [son de 1 minute en 16 bits à 44 kHz] {son de 1 minute en 16 bits à 22 kHz}
X Nina prépare l'affiche de la fête de son lycée, à Nkoteng. | Complète le récit de son travail.
Elle [numérise] une vieille photo avec un scanner réglé sur 300 points par pouce.
Elle [recadre] l'image pour enlever un bord déchiré, puis augmente la [luminosité], car la photo est sombre.
Elle écrit le titre sur un [calque] séparé, pour pouvoir le déplacer sans toucher à la photo.
Elle garde un fichier de travail modifiable, puis [exporte] une copie au format JPEG.
Sur le site du lycée, la photo [compressée] se charge plus vite, mais elle a perdu un peu de [qualité].
+ vectorielle ; durée ; efface
# Systèmes d'information et bases de données
@ i02 Organiser l'information
= i1-si Le système d'information d'une organisation
i Un système d'information réunit des personnes, du matériel, des logiciels, des données et des règles pour collecter, stocker, traiter et diffuser l'information.
i Le système de pilotage décide ; le système opérant produit ; le système d'information relie les deux.
T L'entreprise Bafang Couture emploie quarante personnes. | Range chaque activité dans le bon sous-système.
Système de pilotage :: la directrice fixe les prix de la saison ; le conseil décide d'ouvrir une boutique à Garoua ; la direction choisit un nouveau fournisseur
Système d'information :: la comptable saisit les factures ; un tableau de bord est envoyé à la directrice ; le logiciel calcule le total des ventes ; la secrétaire transmet les commandes à l'atelier
Système opérant :: le chauffeur livre les uniformes ; les couturiers assemblent les vestes ; le vendeur emballe la commande ; le magasinier range les rouleaux de tissu
O Cinquante uniformes : une commande, beaucoup d'informations qui circulent. | Remets les étapes dans l'ordre.
Le client commande cinquante uniformes > Le service commercial enregistre la commande > Le magasinier vérifie le stock de tissu > L'atelier coupe et coud les uniformes > Un contrôleur vérifie les uniformes cousus > Le livreur remet les uniformes au client > Le client paie la facture > La comptable enregistre le paiement > La directrice consulte le bilan de la vente
R Un hôpital vit au rythme de l'information. | Relie chaque fonction ou notion à son exemple.
Collecter => saisir le nom et l'âge du malade à son arrivée
Stocker => conserver les dossiers pendant des années
Traiter => calculer la durée moyenne d'attente
Diffuser => afficher la liste des médecins de garde
Acteur interne => l'infirmier du service
Acteur externe => l'entreprise qui livre les médicaments
Procédure => la suite de règles à suivre pour une admission
X À Batouri, la pharmacie de l'hôpital a changé sa façon de travailler. | Complète le récit.
Avant, les sorties de médicaments étaient notées dans un [cahier], que deux personnes ne pouvaient pas lire en même temps.
Le nouveau système est dit [automatisé], parce qu'un logiciel fait les calculs.
Le pharmacien n'écrit plus chaque sortie qu'une seule [fois].
Les données sont gardées sur un [serveur] et [sauvegardées] chaque nuit.
Quand un stock devient trop bas, une [alerte] part vers la direction.
La directrice voit les chiffres du jour et [décide] plus tôt.
+ manuel ~ Ce mot décrit l'ancien système. ; clavier ; oubliées
= i1-tables Tables, champs, enregistrements
i Une table range des données de même nature. Une colonne est un champ ; une ligne est un enregistrement. Chaque champ a un type : texte, nombre, date, oui ou non.
i Un numéro de téléphone est un texte : on ne calcule pas avec lui, et son premier signe compte.
G Table ELEVE (matricule, nom, sexe, classe, annee) : (1, Abena, F, 1re C, 2009) ; (2, Bouba, M, 1re C, 2008) ; (3, Chedjou, M, 1re D, 2009) ; (4, Djamila, F, 1re C, 2010) ; (5, Essomba, M, 1re D, 2008) ; (6, Fotso, F, 1re D, 2009). | Règle chaque nombre.
Nombre de champs de la table => 5 | 0 40 1
Nombre d'enregistrements => 6 | 0 40 1
Enregistrements dont la classe est 1re C => 3 | 0 40 1
Enregistrements dont le sexe est F et la classe 1re C => 2 | 0 40 1
Enregistrements dont l'année est supérieure à 2008 => 4 | 0 40 1
Nombre de valeurs rangées dans la table => 30 | 0 40 1
Nombre de champs après l'inscription de deux autres élèves => 5 | 0 40 1
T Le bon type évite des erreurs et permet de trier ou de calculer. | Range chaque champ sous le type qui convient.
Texte :: le nom du patient ; le numéro de téléphone ~ On ne calcule pas avec, et le signe + serait perdu. ; l'adresse ; le numéro de la plaque d'une voiture
Nombre :: le prix ; la quantité en stock ; la taille en centimètres
Date :: le jour de la naissance ; l'échéance d'un prêt ; le jour de l'inscription
Oui ou non :: « le livre est prêté » ; « l'élève est interne » ; « la facture est payée »
S Dans la table NOTE, les champs sont : numéro (entier), nom (texte), naissance (date, jour/mois/année) et moyenne (de 0 à 20). | Touche la valeur que la base doit refuser.
{101} {Abena} {12/03/2009} [24,5]
{102} {Bouba} [31/02/2008] {11}
{103} {Chedjou} {17/09/2009} [douze]
[A-7] {Djamila} {05/11/2010} {14}
{105} {Essomba} [2009] {8,5}
{106} {Fotso} [25/13/2009] {13}
{107} {Haman} {30/06/2009} [-3]
R Une base de données a son vocabulaire, et chaque mot est précis. | Relie chaque terme à sa définition.
Une base de données => ensemble organisé de données reliées entre elles
Une table => données de même nature, en lignes et en colonnes
Un champ => une colonne, par exemple « prix »
Un enregistrement => une ligne, par exemple tout ce que l'on sait d'un élève
Un SGBD => logiciel qui crée et gère les bases de données
Une requête => question posée à la base
Un formulaire => écran qui facilite la saisie
Un état => présentation des données prête à être imprimée
@ i03 Relier et interroger
= i1-cles Clés et contraintes d'intégrité
i La clé primaire identifie chaque enregistrement : elle est unique et jamais vide. Une clé étrangère reprend la clé primaire d'une autre table pour créer un lien.
i Contraintes : de clé (unique, non vide), de domaine (valeur permise), de référence (la valeur citée existe dans l'autre table).
T Deux élèves peuvent porter le même nom et être nés le même jour. | Peut-on faire de ce champ une clé primaire ? Range chaque champ.
Bonne clé primaire :: le matricule de l'élève ; le numéro de la facture ; le numéro d'immatriculation de la moto ; le code du produit ; le numéro du dossier médical
Mauvaise clé primaire :: le nom de famille ; la date de naissance ; la ville ; le prix du produit ; la moyenne ; le prénom et la classe
S Chaque ligne donne une table et trois de ses champs. | Touche la clé étrangère, celle qui renvoie à une autre table.
COMMANDE : {numCommande} {dateCommande} [numClient]
LIVRE : {isbn} {titre} [codeAuteur]
RENCONTRE : {numRencontre} {dateRencontre} [codeStade]
PATIENT : {numPatient} {nomPatient} [codeMedecin]
VILLE : {codeVille} {nomVille} [codeRegion]
ELEVE : {matricule} {nomEleve} [codeClasse]
PRODUIT : {reference} {prixProduit} [codeFournisseur]
R CLASSE contient les codes 1C, 1D et TC. ELEVE contient matricule, nom, note et codeClasse ; le matricule 12 existe déjà. | Relie chaque opération à la réponse de la base.
Ajouter un élève dans la classe 1Z => refus : cette classe n'existe pas dans CLASSE
Ajouter un second élève de matricule 12 => refus : la clé primaire serait en double
Ajouter un élève sans matricule => refus : la clé primaire serait vide
Supprimer la classe 1C, qui a des élèves => refus : ces élèves renverraient à une classe disparue
Donner la note 25 sur 20 => refus : la valeur sort du domaine permis
Écrire « douze » dans le champ note => refus : la valeur n'a pas le bon type
Ajouter l'élève 40 dans la classe TC => accord : toutes les règles sont respectées
X La bibliothèque de Mbanga a appris à ses dépens qu'une seule table ne suffit pas. | Complète le récit.
Au début, tout était noté dans une seule [table] : le nom et l'adresse du lecteur étaient recopiés à chaque prêt.
Cette répétition s'appelle la [redondance].
Quand Awa a déménagé, il a fallu corriger son [adresse] sur trente lignes, et une seule [erreur] suffisait à tout brouiller.
On a donc séparé les données en trois : LECTEUR, LIVRE et PRET. Dans PRET, le numéro du lecteur est une clé [étrangère].
Il renvoie à la clé [primaire] de LECTEUR.
Désormais, l'adresse n'est écrite qu'une seule [fois].
+ secrète ; sauvegarde ; formule
= i1-requetes Requêtes simples
i SELECT champs FROM table WHERE condition ORDER BY champ. L'étoile * signifie « tous les champs » ; DESC trie du plus grand au plus petit.
i AND : les deux conditions sont vraies ; OR : une seule suffit. LIKE 'S%' : le texte commence par S. Un texte s'écrit entre apostrophes.
G Table produit (nom, categorie, prix, stock) : (Cahier, papeterie, 500, 40) ; (Stylo, papeterie, 150, 0) ; (Savon, hygiène, 300, 25) ; (Règle, papeterie, 200, 12) ; (Dentifrice, hygiène, 900, 8) ; (Ampoule, maison, 1000, 0). | Règle le nombre de lignes données par SELECT nom FROM produit, suivi de chaque condition.
WHERE prix < 500 => 3 lignes | 0 10 1
WHERE stock = 0 => 2 lignes | 0 10 1
WHERE categorie = 'papeterie' AND stock > 0 => 2 lignes | 0 10 1
WHERE categorie = 'hygiène' OR categorie = 'papeterie' => 5 lignes | 0 10 1
WHERE prix >= 900 AND stock > 0 => 1 ligne | 0 10 1
WHERE prix > 1000 => 0 ligne | 0 10 1
(aucune condition) => 6 lignes | 0 10 1
V La table produit contient les champs nom, categorie, prix et stock. | Complète chaque requête.
Nom et prix de tous les produits : [SELECT] nom, prix FROM produit;
Tous les champs de la table : SELECT [*] FROM produit;
Produits épuisés : SELECT nom FROM produit [WHERE] stock = 0;
Du moins cher au plus cher : SELECT nom FROM produit [ORDER BY] prix;
Du plus cher au moins cher : SELECT nom FROM produit ORDER BY prix [DESC];
Papeterie encore en stock : SELECT nom FROM produit WHERE categorie = 'papeterie' [AND] stock > 0;
Hygiène ou maison : SELECT nom FROM produit WHERE categorie = 'hygiène' [OR] categorie = 'maison';
Noms qui commencent par S : SELECT nom FROM produit WHERE nom [LIKE] 'S%';
+ SORT ~ En SQL, on trie avec ORDER BY. ; INSERT ; FOR
P Une requête SQL se lit presque comme une phrase. | Remets les morceaux dans l'ordre.
SELECT > nom, prix > FROM > produit > WHERE > stock = 0;
SELECT * > FROM eleve > WHERE classe = '1re C' > ORDER BY > nom;
SELECT > titre > FROM > livre > WHERE > annee >= 2020;
SELECT nom > FROM client > WHERE ville = 'Kribi' > AND > age < 30;
SELECT > nom, telephone > FROM > medecin > ORDER BY > nom;
SELECT ville > FROM client > WHERE pays = 'Tchad' > ORDER BY ville > DESC;
S Stock et prix : Cahier, papeterie, 500 F, 40 ; Stylo, papeterie, 150 F, 0 ; Savon, hygiène, 300 F, 25 ; Règle, papeterie, 200 F, 12 ; Dentifrice, hygiène, 900 F, 8 ; Ampoule, maison, 1 000 F, 0. | Sur chaque ligne, touche tous les produits qui remplissent la condition.
prix < 500 : {Cahier} [Stylo] [Savon] {Ampoule}
stock = 0 : {Savon} [Stylo] {Règle} [Ampoule]
categorie = 'hygiène' : [Savon] {Cahier} [Dentifrice]
prix >= 900 AND stock > 0 : [Dentifrice] {Ampoule} {Cahier}
nom LIKE 'S%' : [Stylo] [Savon] {Dentifrice}
categorie = 'maison' OR prix < 200 : [Stylo] [Ampoule] {Règle}
# Pages web
@ i04 Écrire une page en HTML
= i1-html La structure et les balises
i Une balise ouvrante <p> se ferme par </p>. L'en-tête <head> contient des informations sur la page ; <body> contient ce que le visiteur voit.
i Les balises s'emboîtent comme des boîtes : la dernière ouverte se ferme la première.
O Voici le squelette de toute page web. | Remets les lignes du fichier dans l'ordre.
<!DOCTYPE html> > <html lang="fr"> > <head> > <title>Mon lycée</title> > </head> > <body> > <h1>Bienvenue</h1> > </body> > </html>
R Une balise dit au navigateur ce que représente chaque morceau de texte. | Relie chaque balise à son rôle.
<h1> => titre le plus important de la page
<p> => paragraphe
<br> => passage à la ligne
<strong> => texte important, affiché en gras
<em> => mot sur lequel on insiste, affiché en italique
<title> => texte de l'onglet du navigateur
<hr> => ligne horizontale de séparation
<!-- ... --> => commentaire, invisible pour le visiteur
S Le navigateur essaie de deviner, mais la page s'affiche mal. | Touche la balise mal écrite.
{<h1>} Bienvenue [<h1>]
{<p>} Bonjour à tous [</h2>]
[<strong] Attention {</strong>}
{<em>} Important [<em/>]
{<title>} Lycée de Bafia [</titre>]
{<body>} Le texte de la page [<\body>]
[(p)] Une phrase {</p>}
V Une page est un texte ordinaire, entrecoupé de balises. | Complète chaque morceau de code.
Un grand titre : <h1>Club de sciences[</h1>]
Un paragraphe : [<p>]Nous nous réunissons le mercredi.</p>
Le texte de l'onglet : [<title>]Club</title>
Deux lignes dans le même paragraphe : Lundi[<br>]Mardi
Un mot en gras : <strong>Attention[</strong>] au chien
Un mot en italique : <em>Vraiment[</em>] tous
La partie visible de la page : [<body>] … </body>
+ <ligne> ; <h1/> ; </br/>
= i1-liens Liens, images, listes et tableaux
i Lien : <a href="page.html">texte</a>. Image : <img src="photo.jpg" alt="description">. Un attribut s'écrit dans la balise ouvrante.
i Liste à puces <ul>, liste numérotée <ol>, élément <li>. Tableau <table>, ligne <tr>, cellule <td>, cellule de titre <th>.
V Un attribut précise le travail de la balise. | Complète avec l'attribut qui manque.
Un lien vers une autre page : <a [href]="contact.html">Nous écrire</a>
Le fichier à afficher : <img [src]="logo.png">
Le texte lu à un visiteur aveugle : <img src="carte.png" [alt]="Carte de la région">
La largeur de l'image : <img src="photo.jpg" [width]="300">
Un lien qui s'ouvre dans un nouvel onglet : <a href="cours.pdf" [target]="_blank">Cours</a>
Une cellule étendue sur deux colonnes : <td [colspan]="2">Total</td>
Une cellule étendue sur trois lignes : <td [rowspan]="3">Matin</td>
+ link ; image ; lignes
P Chaque boîte doit être fermée avant celle qui la contient. | Remets les morceaux de code dans l'ordre.
<ul> > <li> > Cahier > </li> > </ul>
<body> > <h1> > Accueil > </h1> > </body>
<p> > <a href="plan.html"> > Voir le plan > </a> > </p>
<table> > <tr> > <td> > Douala > </td> > </tr> > </table>
<ol> > <li> > <strong> > Premier > </strong> > </li> > </ol>
<div> > <p> > <em> > Merci > </em> > </p> > </div>
T Un lien peut mener très loin ou juste un peu plus bas. | Range chaque attribut selon l'endroit où il conduit.
Un autre site :: href="https://www.exemple.org" ; href="https://www.exemple.cm/infos.html" ; href="http://bibliotheque.exemple"
Une autre page du même site :: href="contact.html" ; href="cours/algo.html" ; href="../index.html"
Un endroit de la page ouverte :: href="#horaires" ; href="#haut" ; href="#plan"
Un message à écrire :: href="mailto:club@exemple.cm" ; href="mailto:bureau@exemple.cm"
G Compter les balises, c'est déjà imaginer la page. | Règle chaque nombre.
Un tableau contient 5 <tr> de 4 <td> chacun : nombre de cellules => 20 | 0 40 1
Une ligne de 6 colonnes a une cellule colspan="3" : nombre de <td> de la ligne => 4 | 0 40 1
Une liste <ol> compte 8 <li> : numéro affiché devant le dernier => 8 | 0 40 1
Un menu contient 5 liens : nombre de balises </a> => 5 | 0 40 1
De <h1> à <h6> : nombre de niveaux de titres => 6 | 0 40 1
Deux listes, l'une de 3 éléments, l'autre de 7 : nombre de balises <li> => 10 | 0 40 1
@ i05 Formulaires et mise en forme
= i1-formulaires Les formulaires
i Un formulaire <form> contient des champs <input>, des zones de texte <textarea>, des listes <select>. L'attribut name donne au serveur le nom de chaque donnée.
i Boutons radio : un seul choix. Cases à cocher : plusieurs choix. method="post" n'affiche pas les données dans l'adresse de la page ; method="get" les y affiche.
R Le même mot, input, crée des champs très différents selon son type. | Relie chaque type à ce que voit le visiteur.
type="text" => une ligne pour écrire librement
type="password" => des points à la place des caractères tapés
type="radio" => un rond : un seul choix dans le groupe
type="checkbox" => un carré à cocher : plusieurs choix possibles
type="date" => un calendrier
type="file" => un bouton pour joindre un document
type="submit" => un bouton pour envoyer le formulaire
type="number" => un champ réservé aux valeurs numériques
T Le lycée de Tibati met l'inscription de ses clubs en ligne. | Range chaque question sous le champ qui convient le mieux.
Boutons radio : un choix, liste courte :: es-tu interne ou externe ? ; ta série : A, C ou D ? ; viendras-tu : oui ou non ?
Liste déroulante : un choix, longue liste :: ta commune de naissance ; ton année de naissance, de 1990 à 2020 ; ton pays
Cases à cocher : plusieurs choix :: les langues que tu parles ; les sports que tu pratiques ; tes jours disponibles
Zone de texte :: raconte ton expérience ; explique ton projet en quelques phrases ; tes remarques
O Awa s'inscrit au club de théâtre depuis son téléphone. | Remets dans l'ordre le trajet de ses réponses.
Awa remplit les champs du formulaire > Awa appuie sur le bouton d'envoi > Le navigateur vérifie les champs obligatoires > Le navigateur envoie les données au serveur > Le serveur contrôle les données reçues > Le serveur enregistre les données dans la base > Le serveur renvoie une page de confirmation > Le navigateur affiche la confirmation
V Chaque champ a sa balise ou son type. | Complète le code du formulaire.
Début du formulaire : <[form] action="inscription.php" method="post">
Champ du nom : <input type="[text]" name="nom">
Champ du code, masqué par des points : <input type="[password]" name="code_secret">
Message de plusieurs lignes : <[textarea] name="message" rows="5">
Liste déroulante : <[select] name="region">
Un choix de cette liste : <[option]>Adamaoua</option>
Bouton d'envoi : <input type="[submit]" value="Envoyer">
Texte affiché devant un champ : <[label] for="nom">Ton nom</label>
+ formulaire ; liste ; envoyer
= i1-css Mettre en forme avec CSS
i HTML dit ce qu'est un élément, CSS dit comment il s'affiche. Une déclaration s'écrit propriété: valeur;
i Sélecteurs : p vise tous les paragraphes, .note vise class="note", #titre vise id="titre". Un id l'emporte sur une classe, une classe sur un simple nom de balise.
R Changer une ligne de style change toute la page. | Relie chaque déclaration à son effet.
color: blue; => écrit le texte en bleu
background-color: yellow; => colorie le fond en jaune
font-size: 20px; => fixe la taille des lettres
font-weight: bold; => met le texte en gras
text-align: center; => place le texte au milieu
border: 1px solid black; => trace un trait fin autour de l'élément
padding: 10px; => crée un espace entre la bordure et le contenu
margin: 10px; => crée un espace à l'extérieur de la bordure
T La feuille de style dit : p en vert, .alerte en rouge, #titre en bleu. Rien d'autre n'est prévu. | Range chaque élément selon la couleur de son texte.
Vert :: <p>Bonjour</p> ; <p>Fin du texte</p> ; <p class="note">Merci</p>
Rouge :: <p class="alerte">Danger</p> ~ La classe l'emporte sur le nom de la balise. ; <h2 class="alerte">Stop</h2> ; <li class="alerte">Retard</li>
Bleu :: <h1 id="titre">Accueil</h1> ; <p id="titre">Plan</p> ; <p id="titre" class="alerte">Infos</p> ~ L'identifiant l'emporte sur la classe.
Couleur habituelle :: <h2>Programme</h2> ; <h3 class="note">Lieu</h3> ; <li>Samedi</li>
S Une seule faute, et le navigateur ignore la déclaration. | Touche la déclaration mal écrite.
{color: red;} [font-size = 20px;] {margin: 5px;}
[colour: blue;] {color: blue;} {background-color: white;}
{font-weight: bold;} [text-align: centre;] {padding: 4px;}
{width: 200px;} [height: 200 px;] {border: none;}
[background color: yellow;] {color: black;} {margin: 0;}
{font-size: 18px;} {color: #FF0000;} [color: #GG0000;]
[font-style, italic;] {font-style: italic;} {width: 50%;}
G Un bloc a un contenu large de 200 px. De chaque côté : padding de 10 px, border de 5 px, margin de 20 px. | Règle chaque largeur.
Contenu et padding des deux côtés => 220 px | 100 300 5
Contenu, padding et bordures => 230 px | 100 300 5
Place totale occupée, margin comprise => 270 px | 100 300 5
Bloc large de 25 % dans une page de 1 200 px => 300 px | 0 600 10
Texte en 2em, quand 1em vaut 16 px => 32 px | 0 100 1
Trois colonnes égales dans une page de 900 px, sans espace entre elles => 300 px | 0 600 10
# Algorithmique et programmation
@ i06 Les tableaux
= i1-tableaux Ranger des valeurs dans un tableau
i Un tableau contient plusieurs valeurs de même type sous un seul nom. T[3] désigne la case d'indice 3 : l'indice est la place, T[3] est le contenu.
i En algorithmique, les indices vont souvent de 1 à N. En langage C, ils vont de 0 à N - 1.
G Tableau T, indices de 1 à 6 : 12 ; 7 ; 15 ; 4 ; 9 ; 20. Chaque question part de ce tableau. | Règle la valeur demandée.
Valeur de T[3] => 15 | 0 40 1
Valeur de T[2] + T[4] => 11 | 0 40 1
Indice de la plus petite valeur => 4 | 0 40 1
Valeur de T[5] après T[5] ← T[5] + 1 => 10 | 0 40 1
Valeur de T[1] après T[1] ← T[6] => 20 | 0 40 1
Valeur de T[T[4] - 2] => 7 | 0 40 1
Nombre de cases du tableau => 6 | 0 40 1
T Une valeur, plusieurs valeurs du même genre, ou plusieurs informations différentes sur une même chose ? | Range chaque donnée sous la structure qui convient.
Variable simple :: l'âge d'un élève ; le prix d'un billet ; le total d'une facture
Tableau :: les 12 recettes d'une année ; les températures relevées heure par heure ; les notes de 40 élèves ; les âges des 11 joueurs d'une équipe
Enregistrement :: le nom, l'âge et la taille d'un joueur ; la marque, le prix et la couleur d'une moto ; le titre, l'auteur et l'année d'un livre
B T[1] ← 2 ; puis Pour i de 2 à 7 Faire T[i] ← T[i-1] + i FinPour. Ainsi, T[2] vaut T[1] + 2. | Monte chaque barre à la valeur de la case.
T[1] = 2
T[2] = 4
T[3] = 7
T[4] = 11
T[5] = 16
T[6] = 22
T[7] = 29
O Cinq notes sont saisies, puis la première reçoit un point de plus. | Remets les lignes de l'algorithme dans l'ordre.
Variables T : tableau[1..5] de réels ; i : entier > Début > Pour i de 1 à 5 Faire > Lire(T[i]) > FinPour > T[1] ← T[1] + 1 > Écrire("Première note corrigée : ", T[1]) > Fin
= i1-parcours Parcourir un tableau
i Somme : s ← 0, puis s ← s + T[i]. Compteur : c ← 0, puis c ← c + 1 si la condition est vraie.
i Maximum : m ← T[1], puis, pour chaque case suivante, si T[i] > m alors m ← T[i].
R Ces petits programmes parcourent un tableau T de N cases. | Relie chacun à ce qu'il fait.
s ← 0 ; pour chaque i : s ← s + T[i] => additionne toutes les valeurs
m ← T[1] ; pour chaque i : si T[i] > m, m ← T[i] => cherche la plus grande valeur
m ← T[1] ; pour chaque i : si T[i] < m, m ← T[i] => cherche la plus petite valeur
c ← 0 ; pour chaque i : si T[i] >= 10, c ← c + 1 => compte les valeurs d'au moins 10
Pour chaque i : T[i] ← 0 => remet toutes les cases à zéro
Pour chaque i : U[i] ← T[i] => recopie T dans un autre tableau
Pour i de N à 1, pas -1 : Écrire(T[i]) => affiche les valeurs de la dernière à la première
G Tableau des notes, indices de 1 à 6 : 8 ; 14 ; 3 ; 11 ; 9 ; 15. | Règle le résultat de chaque parcours.
Somme des notes => 60 | 0 100 1
Moyenne des notes => 10 | 0 20 1
Plus grande note => 15 | 0 20 1
Nombre de notes supérieures ou égales à 10 => 3 | 0 20 1
Indice de la plus petite note => 3 | 0 20 1
Écart entre la plus grande et la plus petite note => 12 | 0 20 1
V Un parcours se prépare avant la boucle et se termine après elle. Le tableau a N cases, à partir de l'indice 1. | Complète chaque affectation ou chaque borne.
Somme, avant la boucle : s ← [0]
Produit, avant la boucle : p ← [1]
Somme, à chaque tour : s ← [s + la case i]
Compteur, quand la condition est vraie : c ← [c + 1]
Moyenne, après la boucle : moyenne ← [s / N]
Indice de la dernière case : [N]
Maximum, avant la boucle, même si toutes les valeurs sont négatives : m ← [la première case]
+ c + la case i ~ On compte les cases, on n'additionne pas leur contenu. ; N + 1 ~ Cette case n'existe pas. ; s * N
S On cherche le maximum en lisant de gauche à droite. La première valeur est le premier maximum provisoire. | Touche chaque valeur qui devient le maximum provisoire.
[5] {3} [8] {7} [12] {9}
[14] {2} {14} {6} [15]
[1] [2] [3] {0} [9]
[20] {19} {18} [21] {4}
[7] {7} [8] {8} [10]
[3] [11] {10} {5} [13]
[6] {1} [9] {2} {8} {9}
@ i07 Sous-programmes et langage C
= i1-sousprogrammes Procédures et fonctions
i Une fonction calcule et renvoie une valeur ; une procédure exécute une action. Dans l'en-tête, les paramètres sont formels ; dans l'appel, ils sont effectifs.
i Une variable locale n'existe que dans son sous-programme ; une variable globale est connue de tout le programme.
G Double(x) renvoie 2 * x ; Plus3(x) renvoie x + 3. On calcule toujours la parenthèse intérieure d'abord. | Règle la valeur renvoyée.
Double(5) => 10 | 0 50 1
Plus3(Double(4)) => 11 | 0 50 1
Double(Plus3(4)) => 14 | 0 50 1
Double(Double(3)) => 12 | 0 50 1
Plus3(2) + Double(2) => 9 | 0 50 1
Double(Plus3(Double(1))) => 10 | 0 50 1
T Demande-toi si le programme attend une réponse ou seulement une action. | Range chaque sous-programme.
Fonction : renvoie une valeur :: calculer le PGCD de deux nombres ; convertir un prix et rendre le résultat ; dire si un nombre est premier, vrai ou faux ; trouver le plus grand de trois nombres ; compter les voyelles d'un mot et rendre ce nombre
Procédure : exécute une action :: afficher le menu ; tracer une ligne d'étoiles ; imprimer un reçu ; effacer l'écran ; jouer un son d'alerte
V Fonction Prix(pu, q : entier) : entier ; Variable t : entier ; t ← pu * q ; Retourner t. Le programme principal déclare total, puis exécute total ← Prix(500, 3). | Complète avec le terme exact ou la valeur.
Dans l'en-tête, pu et q sont des paramètres [formels].
Dans l'appel, 500 et 3 sont des paramètres [effectifs].
La variable t, connue de la fonction seule, est [locale].
La variable total, connue de tout le programme, est [globale].
L'instruction qui rend le résultat est [Retourner].
À la fin, total contient [1500].
L'expression Prix(500, 3) est un [appel] de la fonction.
+ 503 ~ La fonction multiplie, elle n'additionne pas. ; constants ; Lire
O Un programme calcule le prix d'une commande de cafés avec la fonction Prix. | Remets dans l'ordre ce qui se passe pendant l'exécution.
Le programme principal lit le prix et la quantité > Le programme principal appelle la fonction Prix > Les deux valeurs sont copiées dans les paramètres > La fonction calcule le produit > La fonction renvoie le résultat > Le programme principal range ce résultat dans total > Le programme principal affiche total
= i1-langagec Du pseudo-code au langage C
i int : entier ; float : réel ; char : caractère. Chaque instruction se termine par un point-virgule. scanf a besoin du signe & devant une variable simple.
i Un seul signe = range une valeur ; deux signes == comparent. Entre deux entiers, / donne le quotient entier et % le reste.
R Même idée, autre langue. | Relie chaque ligne de pseudo-code à sa traduction en C.
Lire(n), où n est entier => scanf("%d", &n);
Écrire(n), où n est entier => printf("%d", n);
Écrire("Bonjour") => printf("Bonjour");
n ← n + 1 => n++;
Variable x : réel => float x;
Variable n : entier => int n;
Si n = 0 => if (n == 0)
TantQue n < 10 => while (n < 10)
S Le compilateur est un lecteur très sévère. | Touche la partie de chaque programme qui contient l'erreur.
{int n;} {scanf("%d", &n);} [printf("%d", n)]
{int a = 5;} [if (a = 5)] {printf("cinq");}
{float x;} [scanf("%f", x);] {printf("%f", x);}
[Int n;] {n = 3;} {n++;}
{int i;} [for (i = 0, i < 5, i++)] {printf("%d", i);}
{int s = 0;} {s = s + 4;} [print("%d", s);]
{char c = 'A';} [float y = 2,5;] {int z = 2;}
P Chaque ligne est un petit programme, ou une partie de programme. | Remets les instructions dans l'ordre.
#include <stdio.h> > int main() { > printf("Bonjour"); > return 0; > }
int n; > scanf("%d", &n); > n = n * 2; > printf("%d", n);
int i; > for (i = 1; i <= 3; i++) { > printf("%d", i); > }
float r; > scanf("%f", &r); > float a = 3.14 * r * r; > printf("%f", a);
int n = 10; > while (n != 0) { > n = n - 1; > } > printf("Fin");
int a = 4, b = 7; > int t = a; > a = b; > b = t; > printf("%d %d", a, b);
G Toutes les variables sont de type int. | Règle la valeur finale demandée.
x = 7 / 2; Valeur de x => 3 | 0 50 1
x = 17 % 5; Valeur de x => 2 | 0 50 1
n = 3; n++; n = n * 2; Valeur de n => 8 | 0 50 1
s = 0; for (i = 1; i <= 4; i++) s = s + i; Valeur de s => 10 | 0 50 1
n = 20; while (n > 5) n = n - 6; Valeur de n => 2 | 0 50 1
for (i = 0; i < 5; i++) Nombre de tours => 5 | 0 50 1
`, { classe: { curriculum: "CM-FR", level: "PREMIERE" } });
