/**
 * CEP, CM2 : cultures nationales, une leçon par centre d'intérêt du programme.
 * Le programme ne fixe pas la langue : tout est en français, sans mot attribué à tort à une langue.
 * Les contes sont écrits pour P2 ; les proverbes sont donnés sans origine précise.
 */
import { fiches } from "./fiches";

export const CULTURES = fiches("CULTURES_NATIONALES", String.raw`
# nature, village et école
@ n01 La nature dans nos proverbes et nos contes
= cu-phenomenes Le ciel, la pluie et le vent
i Un proverbe parle d'une chose simple, comme la pluie, pour donner un conseil sur la vie.
i Pour comprendre un proverbe : je cherche l'image, puis le conseil caché derrière.
R Des proverbes sur la nature. | Relie chaque proverbe à son conseil.
Petit à petit, la pluie remplit la rivière. => De petits efforts répétés donnent un grand résultat.
Après la pluie, le beau temps. => Les moments difficiles finissent par passer.
Qui sème le vent récolte la tempête. => Celui qui cherche les ennuis les trouve.
Il n'y a pas de fumée sans feu. => Une rumeur a souvent une cause.
T Qu'annonce le ciel au village ? | Range chaque signe.
Il va pleuvoir :: de gros nuages noirs ; le tonnerre au loin ; un vent frais qui se lève d'un coup
Il va faire beau :: un ciel bleu sans nuage ; une nuit pleine d'étoiles ; un soleil clair au réveil
O Les travaux suivent les saisons. | Remets les moments dans l'ordre, du début à la fin.
on défriche le champ > les premières pluies tombent > on sème > on sarcle > on récolte > on fait la fête des récoltes
T Phénomène naturel ou action de l'homme ? | Range chaque mot.
Phénomène naturel :: l'orage ; l'harmattan ; l'arc-en-ciel ; l'éruption d'un volcan
Action de l'homme :: le feu de brousse allumé pour chasser ; le barrage ; le puits ; le champ de maïs
= cu-plantes-animaux Les plantes et les animaux
i Dans les contes, les animaux parlent et agissent comme des hommes. La tortue y est souvent rusée, l'hyène gourmande.
i La fin d'un conte donne une leçon : c'est la morale.
O Un conte : la tortue et l'éléphant. | Remets l'histoire dans l'ordre.
L'éléphant se moque de la tortue. > La tortue propose une course. > Elle cache ses sœurs sur le chemin. > L'éléphant croit la voir toujours devant. > Épuisé, il abandonne. > Il ne se moque plus des petits.
R Des proverbes avec des plantes et des animaux. | Relie chaque proverbe à son conseil.
On ne juge pas l'arbre à son écorce. => Il ne faut pas se fier à l'apparence.
Quand on suit l'éléphant, on évite la rosée. => Un aîné expérimenté protège celui qui le suit.
Un seul doigt ne ramasse pas la farine. => On a besoin des autres pour réussir.
L'arbre sans racines tombe au premier vent. => Il faut connaître et garder ses origines.
T Que fait-on de ces plantes ? | Range chaque plante selon son usage principal.
On la mange :: le macabo ; le plantain ; l'igname ; le mil
On fabrique avec :: le raphia ; le bambou ; le rotin
T Animal domestique ou sauvage ? | Range chaque animal.
Domestique :: la chèvre ; la poule ; le mouton ; le canard
Sauvage :: la panthère ; le gorille ; la girafe ; l'antilope
@ n02 Le village et la ville
= cu-traditions Le village et ses traditions
i Une tradition se transmet des aînés aux plus jeunes : fêtes, danses, plats, cérémonies.
i Une cérémonie a un ordre : on prépare, on accueille, on célèbre, on remercie.
R De grandes fêtes du Cameroun. | Relie chaque fête à son lieu.
le Ngondo => Douala, au bord du Wouri
le Nguon => Foumban
la Fête nationale du 20 mai => tout le pays
la course de l'espoir => Buéa, au mont Cameroun
R Un mot pour chaque moment de la vie. | Relie chaque cérémonie à ce qu'elle célèbre.
la naissance => l'arrivée d'un enfant
le mariage => l'union de deux personnes et de deux familles
l'intronisation => l'installation d'un nouveau chef
les funérailles => l'hommage à une personne décédée
la fête des récoltes => la fin des travaux des champs
O Annoncer un mariage au village. | Remets les étapes dans l'ordre.
les deux familles se rencontrent > elles choisissent une date > on invite les parents et les voisins > on prépare le repas > on célèbre le mariage > on remercie les invités
T Transmettre ou oublier ? | Range chaque geste.
Il fait vivre la tradition :: écouter les contes des grands-parents ; apprendre une danse du village ; parler sa langue maternelle ; visiter un musée
Il la fait oublier :: se moquer de la langue des anciens ; abîmer un objet ancien ; refuser d'écouter les aînés
= cu-ville La politesse et la sécurité
i Avec une personne inconnue ou un étranger, on salue, on parle calmement et on dit « vous ».
i Policiers, gendarmes et sapeurs-pompiers s'occupent de la sécurité de tous.
T Un étranger demande son chemin. | Range chaque réponse.
Polie :: Bonjour, je peux vous aider ? ; Je ne sais pas, mais demandons à cette dame. ; Le marché est tout droit, bonne journée !
Impolie :: Débrouille-toi ! ; Tu parles bizarrement ! ; Qu'est-ce que tu veux, toi ?
R Qui s'occupe de quoi ? | Relie chaque personne à son travail.
le sapeur-pompier => éteindre les incendies et secourir
le policier => protéger les habitants et régler la circulation
le gardien de nuit => surveiller un bâtiment pendant la nuit
l'infirmier => soigner les blessés
T À la maison, la sécurité est l'affaire de tous. | Range chaque geste.
Prudent :: ranger les médicaments en hauteur ; éteindre le feu avant de sortir ; fermer la bouteille de gaz après la cuisson
Dangereux :: jouer avec des allumettes ; toucher une prise avec les mains mouillées ; laisser un bébé seul près du puits
O Du bruit la nuit : un incendie chez le voisin. | Remets les gestes dans l'ordre.
je me réveille et je vois les flammes > je préviens un adulte > nous sortons de la maison > l'adulte appelle les pompiers au 118 > nous restons loin du feu
@ n03 L'école
= cu-classe Le maître et l'élève
i Le maître explique, montre, corrige. L'élève écoute, cherche, s'exerce.
i Autrefois comme aujourd'hui, on apprend aussi des aînés : au champ, à l'atelier, le soir au coin du feu.
T Qui fait quoi en classe ? | Range chaque action.
Surtout le maître :: préparer la leçon ; corriger les cahiers ; faire l'appel
Surtout l'élève :: apprendre sa leçon ; faire ses devoirs ; lever le doigt pour répondre
R On apprend partout. | Relie chaque savoir à la personne qui le transmet le mieux.
lire une leçon de grammaire => le maître
modeler une marmite => la potière
soigner une plaie => l'infirmière
forger une houe => le forgeron
O Une journée d'école. | Remets les moments dans l'ordre.
se laver et s'habiller > saluer ses parents > marcher jusqu'à l'école > se mettre en rang > suivre les leçons > rentrer et faire ses devoirs
P Des consignes de classe. | Remets les mots de chaque phrase dans l'ordre.
Le maître > écrit > la date > au tableau.
Les élèves > écoutent > l'histoire > en silence.
Awa > range > ses cahiers > dans son sac.
Nous > récitons > ensemble > la leçon > d'hier.
= cu-utilite À quoi sert l'école
i L'école aide à lire, à compter, à vivre avec les autres et à choisir plus tard son métier.
i Ce qu'on apprend à l'école sert aussi à la maison, au marché et au village.
R Chaque savoir est utile dehors. | Relie chaque savoir à une situation.
savoir lire => comprendre la notice d'un médicament
savoir calculer => vérifier la monnaie au marché
savoir écrire => remplir une fiche ou envoyer une lettre
connaître la carte => préparer un voyage
T Une raison valable ? | Range chaque phrase.
Un argument pour l'école :: Elle prépare à un métier. ; On y apprend à vivre ensemble. ; On y découvre d'autres cultures.
Pas un argument :: Mon sac est bleu. ; La cour a deux manguiers. ; Hier, il a plu.
R Des proverbes sur le savoir. | Relie chaque proverbe à son conseil.
Petit à petit, l'oiseau fait son nid. => On réussit avec de la patience.
C'est en forgeant qu'on devient forgeron. => On progresse en s'exerçant.
Un vieillard qui meurt, c'est une bibliothèque qui brûle. => Il faut recueillir le savoir des anciens.
Celui qui demande son chemin ne se perd pas. => Il ne faut pas avoir honte de poser des questions.
P Pourquoi aller à l'école ? | Remets les mots de chaque phrase dans l'ordre.
L'école > nous > ouvre > les yeux.
Je > lis > la lettre > de ma tante.
Ma sœur > calcule > le prix > du sac de riz.
Plus tard, > je > choisirai > un métier > utile.
# métiers et voyages
@ n04 Les métiers
= cu-metiers Artisans et professionnels
i Un artisan fabrique ou répare de ses mains : potier, forgeron, vannier, tisserand.
i Pour présenter un métier : le nom, le lieu, les outils, l'utilité.
R Chaque artisan a sa matière. | Relie chaque artisan à ce qu'il travaille.
le potier => l'argile
le forgeron => le fer
le vannier => le rotin et le raphia
le menuisier => le bois
le bijoutier => l'or et l'argent
R À chacun son outil. | Relie chaque métier à son outil.
le tisserand => le métier à tisser
le pêcheur => le filet
le cultivateur => la houe
la couturière => la machine à coudre
le maçon => la truelle
T Fabriquer ou rendre un service ? | Range chaque métier.
Il fabrique un objet :: le potier ; le menuisier ; le tisserand ; le forgeron
Il rend un service :: l'infirmier ; le chauffeur ; l'enseignant ; le policier
O Une marmite en terre. | Remets les étapes du potier dans l'ordre.
chercher l'argile > la pétrir avec de l'eau > modeler la marmite > la laisser sécher > la cuire au feu > la vendre au marché
= cu-entreprise Créer sa petite entreprise
i Avant d'ouvrir : trouver une idée utile, compter l'argent nécessaire, choisir le lieu, puis commencer petit.
i Un bon conseil dit quoi faire et pourquoi, sans donner d'ordre brutal.
O Mama Rose veut ouvrir un atelier de couture. | Remets les étapes dans l'ordre.
elle cherche ce dont les gens ont besoin > elle compte l'argent nécessaire > elle loue un petit local > elle achète une machine > elle ouvre l'atelier > elle sert ses premiers clients
T Ton oncle veut ouvrir une boutique. | Range chaque conseil.
Bon conseil :: Note chaque jour ce que tu vends. ; Accueille bien les clients. ; Commence petit, puis agrandis.
Mauvais conseil :: Dépense tout le premier jour. ; Vends des produits périmés. ; Ne rends jamais la monnaie juste.
R Le vocabulaire du commerce. | Relie chaque mot à son sens.
le client => la personne qui achète
le bénéfice => ce qui reste quand on a payé les dépenses
l'épargne => l'argent mis de côté
la dette => l'argent que l'on doit rendre
le fournisseur => celui qui vend la marchandise au commerçant
T Dépense ou recette pour la vendeuse de beignets ? | Range chaque ligne.
Dépense :: acheter la farine ; acheter l'huile ; payer le bois de chauffe
Recette :: vendre 20 beignets ; vendre la bouillie ; recevoir une commande déjà payée
@ n05 Les voyages
= cu-preparatifs Préparer un voyage
i Avant de partir : choisir la date, acheter le billet, faire son sac, prévenir la famille.
i On choisit le moyen de transport selon la distance, le prix et le chemin.
O Demain, Moussa part chez sa grand-mère. | Remets les préparatifs dans l'ordre.
choisir la date > acheter le billet > préparer son sac > dire au revoir > monter dans le car > arriver chez grand-mère
R Où prend-on chaque moyen de transport ? | Relie chaque moyen au lieu.
le train => la gare ferroviaire
l'avion => l'aéroport
le car => la gare routière
le bateau => le port
la pirogue => la rive du fleuve
T Que mettre dans le sac ? | Range chaque chose pour trois jours au village.
Utile :: des vêtements propres ; une brosse à dents ; de l'eau à boire ; une lampe de poche
À laisser à la maison :: la télévision ; un matelas ; toutes ses chaussures ; une armoire
T Par la terre, l'eau ou l'air ? | Range chaque moyen de transport.
Terre :: le car ; la moto ; le train
Eau :: la pirogue ; le bateau ; le bac
Air :: l'avion ; l'hélicoptère
= cu-recit Raconter un voyage
i Un compte rendu répond à : qui, où, quand, comment, et se termine par ce qu'on a ressenti.
i Une émotion se nomme : la joie, la peur, la surprise, la fatigue, la tristesse.
O Le récit de Nadine. | Remets son voyage à Kribi dans l'ordre.
Samedi, nous avons pris le car à l'aube. > En route, nous avons mangé du bâton de manioc. > À midi, j'ai vu la mer pour la première fois. > L'après-midi, nous avons joué sur la plage. > Le soir, nous sommes rentrés, fatigués et heureux.
R Les émotions du voyage. | Relie chaque phrase à l'émotion.
J'ai sauté de bonheur en voyant ma cousine. => la joie
Mon cœur battait fort sur le pont qui bougeait. => la peur
Je n'avais jamais imaginé une chute si haute ! => la surprise
J'ai pleuré en quittant mes grands-parents. => la tristesse
Je me suis endormi dès mon arrivée. => la fatigue
R Les questions du compte rendu. | Relie chaque question à sa réponse.
Qui ? => ma tante et moi
Où ? => à Limbé
Quand ? => pendant les congés de Pâques
Comment ? => en car
Pourquoi ? => pour rendre visite à la famille
T Un fait ou un avis ? | Range chaque phrase.
Un fait :: Le car est parti à 7 heures. ; Nous étions quatre. ; Le billet coûtait 3 000 francs.
Un avis :: C'était un beau voyage. ; La route m'a paru trop longue. ; Le meilleur moment, c'était la plage.
# santé, loisirs et ciel
@ n06 La santé
= cu-sante Rester en bonne santé
i Se laver les mains, boire de l'eau potable, dormir sous une moustiquaire et bien manger protègent la santé.
i Quand on est malade, on prévient un adulte et on va au centre de santé.
T Bon ou mauvais pour la santé ? | Range chaque habitude.
Bon :: se laver les mains avant de manger ; dormir sous une moustiquaire ; boire de l'eau potable ; manger des fruits lavés
Mauvais :: boire l'eau du marigot ; laisser l'eau stagner près de la maison ; manger des aliments non couverts
R À chaque précaution sa raison. | Relie chaque geste à ce qu'il évite.
dormir sous une moustiquaire => les piqûres de moustiques
se laver les mains au savon => les microbes sur les aliments
se brosser les dents => les caries
porter des chaussures => les blessures aux pieds
R Des proverbes sur la santé. | Relie chaque proverbe à son conseil.
Mieux vaut prévenir que guérir. => Il faut se protéger avant de tomber malade.
La santé est la première richesse. => Rien ne vaut un corps en bonne santé.
Qui cache sa maladie ne peut être soigné. => Il faut dire ce dont on souffre.
O Paul a de la fièvre. | Remets les moments dans l'ordre.
Paul se sent chaud et fatigué > il prévient sa mère > ils vont au centre de santé > l'infirmier l'examine > il prend le traitement donné > il guérit
= cu-remedes Les remèdes, avec prudence
i Beaucoup de plantes sont utilisées par la tradition. Une plante peut aussi être un poison : un enfant n'en prend jamais seul.
i Un remède, traditionnel ou de pharmacie, se prend seulement avec un adulte, à la bonne dose, et se garde hors de portée des petits.
T Prudent ou dangereux ? | Range chaque conduite devant un remède.
Prudent :: demander à un adulte ; lire la date de péremption ; aller au centre de santé ; garder le remède dans un récipient propre et fermé
Dangereux :: goûter une plante inconnue ; doubler la dose pour guérir plus vite ; prendre le médicament d'un autre
O De la plante au flacon. | Remets les étapes d'un fabricant de remèdes dans l'ordre.
il reconnaît la bonne plante > il la cueille > il la lave > il la fait sécher à l'ombre > il la range dans un flacon propre > il écrit le nom et la date
R Qui aide les malades ? | Relie chaque personne à son rôle.
le médecin => examiner et choisir le traitement
le pharmacien => fournir les médicaments et expliquer la dose
l'infirmier => faire les soins et les pansements
le tradipraticien => soigner avec les savoirs de la tradition
T Que dit l'étiquette d'un remède ? | Range chaque information.
Elle doit y être :: le nom du produit ; la dose ; la date de péremption
Elle est inutile :: la couleur du sac ; le nom du chien du vendeur ; le temps qu'il fait
@ n07 Sports et loisirs
= cu-lutte Les règles du jeu
i Une règle dit ce qui est permis, ce qui est interdit et comment on gagne.
i La lutte traditionnelle est un sport ancien de plusieurs régions du Cameroun. On y gagne avec force et respect.
O Un combat de lutte traditionnelle. | Remets les moments dans l'ordre.
les lutteurs entrent dans le cercle > ils se saluent > l'arbitre donne le signal > l'un des deux fait tomber l'autre > l'arbitre désigne le vainqueur > les lutteurs se serrent la main
T Une règle ou autre chose ? | Range chaque phrase.
C'est une règle :: On commence au signal. ; Il est interdit de mordre. ; Celui qui tombe a perdu.
Ce n'est pas une règle :: Il fait chaud ce matin. ; Les spectateurs chantent. ; Mon frère aime la lutte.
T Bon ou mauvais joueur ? | Range chaque conduite.
Bon joueur :: féliciter le vainqueur ; respecter l'arbitre ; aider l'adversaire à se relever
Mauvais joueur :: tricher ; crier sur l'arbitre ; frapper après la fin
R Les mots du sport. | Relie chaque mot à son sens.
l'arbitre => celui qui fait respecter les règles
l'adversaire => celui contre qui l'on joue
le vainqueur => celui qui gagne
le match nul => personne ne gagne
le public => ceux qui regardent
= cu-jeux Les jeux de chez nous
i Le songo se joue à deux, avec des graines que l'on déplace dans des trous.
i Beaucoup de jeux se fabriquent avec presque rien : une corde, des cailloux, une roue, un morceau de bois.
R Chaque jeu a son matériel. | Relie chaque jeu à ce qu'il faut.
le songo => un plateau à trous et des graines
la corde à sauter => une corde
la toupie => un morceau de bois taillé en pointe
la course de roues => une vieille roue et un bâton
la marelle => un dessin tracé au sol et un caillou
O Une partie de cache-cache. | Remets les moments dans l'ordre.
on choisit celui qui compte > il ferme les yeux et compte > les autres se cachent > il ouvre les yeux et cherche > il trouve le dernier joueur > on change de compteur
T Seul, à deux ou en groupe ? | Range chaque jeu selon la façon habituelle de jouer.
Seul :: faire tourner une toupie ; pousser sa roue
À deux :: le songo ; le jeu de dames
En groupe :: le cache-cache ; le tir à la corde ; la ronde chantée
P Expliquer un jeu. | Remets les mots de chaque phrase dans l'ordre.
Chaque joueur > lance > son caillou.
On > saute > dans les cases > à cloche-pied.
Le joueur > ramasse > les graines > du trou.
Celui qui > touche > la ligne > passe > son tour.
@ n08 Le ciel et les contes
= cu-astres Les astres
i Le Soleil est une étoile. La Terre est une planète. La Lune tourne autour de la Terre.
i Les anciens regardaient le ciel pour compter les jours, choisir le moment de semer et trouver leur chemin.
R Quel astre ? | Relie chaque astre à sa description.
le Soleil => l'étoile qui nous éclaire et nous chauffe
la Lune => elle tourne autour de la Terre
la Terre => la planète où nous vivons
Mars => la planète rouge
Saturne => la planète aux grands anneaux
T Le jour ou la nuit ? | Range ce qu'on voit d'habitude.
Le jour :: le Soleil haut dans le ciel ; le ciel bleu ; les ombres courtes de midi
La nuit :: les étoiles ; la Voie lactée ; un ciel tout noir
O Une journée du Soleil. | Remets les moments dans l'ordre.
l'aube > le lever du soleil > midi > le coucher du soleil > le crépuscule > la nuit noire
T À quoi servait le ciel aux anciens ? | Range chaque idée.
Vrai usage :: compter les mois avec la lune ; trouver sa direction avec les étoiles ; lire l'heure avec les ombres
Impossible :: attraper une étoile à la main ; marcher sur le Soleil ; ranger la Lune dans un panier
= cu-conte Dire un conte
i Un conte a un début, un problème, des épreuves, une fin et une morale.
i Un conte du ciel explique souvent, avec de l'imagination, pourquoi le monde est ainsi. La science l'explique autrement.
O Un conte : pourquoi la Lune se montre la nuit. | Remets l'histoire dans l'ordre.
Le Soleil et la Lune brillaient ensemble. > Les hommes ne pouvaient plus dormir. > Le chef du village leur demanda de l'aide. > La Lune proposa de veiller sur la nuit. > Depuis, chacun brille à son tour.
R Les parties d'un conte. | Relie chaque partie à son exemple.
le début => Il était une fois un village sans eau.
le problème => Un serpent gardait la seule source.
l'action du héros => La petite Bih chanta et l'endormit.
la fin => Tout le village but et dansa.
la morale => La douceur réussit là où la force échoue.
T Conte ou science ? | Range chaque explication.
Dans un conte :: La Lune est une reine timide. ; Le tonnerre est un géant en colère. ; Les étoiles sont des feux de chasseurs.
En science :: La Lune tourne autour de la Terre. ; Le Soleil est une étoile. ; La Terre tourne sur elle-même.
T Le bon conteur. | Range chaque façon de faire.
Il captive le public :: changer de voix selon le personnage ; regarder ceux qui écoutent ; faire une pause avant la surprise
Il perd le public :: parler trop bas ; tourner le dos ; raconter la fin en premier
`);
