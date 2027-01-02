/** CEP, CM2 : éducation artistique, travaux pratiques, éducation physique : ce qui se corrige tout seul (vocabulaire, ordre des gestes, règles, sécurité). */
import { fiches } from "./fiches";

export const ARTS = fiches("EDUCATION_ARTISTIQUE", String.raw`
# arts et musique
@ r01 Les couleurs et les arts visuels
= ar-couleurs Les couleurs
i Couleurs primaires en peinture : rouge, bleu, jaune. En les mélangeant deux à deux, on obtient orange, vert, violet.
i Couleurs chaudes : rouge, orange, jaune. Couleurs froides : bleu, vert, violet.
R Mélange deux peintures. | Relie chaque mélange à la couleur obtenue.
bleu + jaune => vert
rouge + jaune => orange
rouge + bleu => violet
noir + blanc => gris
rouge + blanc => rose
T Primaire ou secondaire ? | Range chaque couleur.
Primaire :: le rouge ; le bleu ; le jaune
Secondaire :: le vert ; l'orange ; le violet
T Chaude ou froide ? | Range chaque chose selon sa couleur habituelle.
Couleur chaude :: une flamme ; une orange mûre ; un piment rouge ; le soleil couchant
Couleur froide :: la mer ; une feuille de manioc ; la glace ; l'herbe
O Tu peins un paysage. | Remets les gestes dans l'ordre.
observer le paysage > tracer au crayon > préparer les couleurs > peindre le ciel et le fond > peindre les détails > laisser sécher > laver les pinceaux
= ar-techniques Les techniques
i Modeler : donner une forme à l'argile. Sculpter : enlever de la matière. Imprimer : laisser une marque. Tisser : croiser des fils.
i Chaque matière a ses outils : ciseau à bois, tour ou mains pour l'argile, métier pour le tissu.
R Chaque geste a un nom. | Relie chaque technique à sa description.
modeler => donner une forme à l'argile avec les mains
sculpter => tailler le bois ou la pierre
imprimer => laisser une marque avec un tampon
tisser => croiser des fils
restaurer => réparer une œuvre abîmée
T À plat ou en volume ? | Range chaque œuvre.
À plat :: une peinture ; une photo ; un dessin ; une affiche
En volume :: une statue ; un masque ; une poterie ; un tabouret sculpté
R Au Cameroun, les artisans sont connus. | Relie chaque objet à sa matière.
le tabouret royal => le bois et les perles
la jarre => l'argile
le ndop => le coton teint en bleu
le panier => le rotin ou le raphia
la cloche ancienne => le métal
O Du bloc d'argile au vase. | Remets les étapes dans l'ordre.
extraire l'argile > enlever les cailloux > pétrir avec de l'eau > façonner le vase > laisser sécher à l'ombre > cuire au feu > décorer ou vernir
@ r02 La musique
= ar-instruments Les instruments
i Trois familles : à cordes, à vent, à percussion (on frappe ou on secoue).
i Demande-toi ce qui vibre : une corde, l'air ou une peau.
T Comment le son est-il produit ? | Range chaque instrument.
Cordes :: la guitare ; le mvet ; le violon ; la harpe
Vent :: la flûte ; la trompette ; la corne ; le saxophone
Percussion :: le tam-tam ; le balafon ; les maracas ; la cloche
R Des mots de la musique. | Relie chaque mot à son sens.
le rythme => la suite des sons longs et courts
la mélodie => l'air que l'on chante
une chorale => un groupe qui chante
le refrain => la partie qui revient
le couplet => la partie qui change
T Grave ou aigu ? | Range chaque son.
Son grave :: un gros tambour ; le rugissement du lion ; une contrebasse
Son aigu :: un sifflet ; le cri d'un poussin ; une petite flûte
O Du plus doux au plus fort. | Range ces sons.
un murmure > une conversation > un cri > un tam-tam tout proche > un avion qui décolle
= ar-notes Les notes et leur durée
i Les notes montent ainsi : do, ré, mi, fa, sol, la, si. On les écrit sur une portée de cinq lignes.
i Une ronde vaut 4 temps, une blanche 2, une noire 1, une croche un demi-temps. Un point ajoute la moitié de la durée.
O Monte la gamme. | Range les notes, de la plus grave à la plus aiguë.
do > ré > mi > fa > sol > la > si
R Chaque figure dure un certain temps. | Relie chaque figure à sa durée.
la ronde => 4 temps
la blanche pointée => 3 temps
la blanche => 2 temps
la noire pointée => 1 temps et demi
la noire => 1 temps
la croche => un demi-temps
R Additionne les durées. | Relie chaque groupe à sa durée totale.
une blanche et une noire => 3 temps
deux blanches => 4 temps
deux croches => 1 temps
une noire et une croche => 1 temps et demi
une ronde et une noire => 5 temps
T Une mesure à 2, 3 ou 4 temps ? | Range chaque groupe selon son nombre de temps.
2 temps :: deux noires ; une blanche ; quatre croches
3 temps :: une blanche et une noire ; trois noires ; une blanche pointée
4 temps :: une ronde ; deux blanches ; quatre noires
@ r03 Théâtre, danse et contes
= ar-theatre Le théâtre et la danse
i Au théâtre : les acteurs jouent des personnages, le metteur en scène dirige, les répliques sont les paroles.
i En danse, on suit le rythme, on se place dans l'espace et on regarde les autres.
R Des mots du théâtre. | Relie chaque mot à son sens.
un acteur => une personne qui joue un personnage
une réplique => ce que dit un personnage
le décor => ce qui montre le lieu
le metteur en scène => celui qui dirige les acteurs
les coulisses => l'endroit caché derrière la scène
O La classe monte une pièce. | Remets les étapes dans l'ordre.
choisir l'histoire > écrire les répliques > partager les rôles > apprendre son texte > répéter ensemble > jouer devant le public
T Pour jouer, on utilise sa voix et son corps. | Range chaque conseil.
La voix :: parler fort ; bien articuler ; changer de ton pour un vieux roi
Le corps :: faire des gestes ; se tourner vers le public ; montrer la peur avec le visage
T Tragédie ou comédie ? | Range chaque situation.
Elle fait rire :: un roi glisse sur une banane ; un voleur se trompe de maison ; un avare compte ses haricots
Elle rend triste :: un héros meurt pour son peuple ; une mère perd son fils ; deux amis se quittent pour toujours
= ar-culture Notre patrimoine
i Le patrimoine, c'est ce que nos anciens nous ont laissé : contes, danses, langues, monuments, savoir-faire.
i Un conte africain a souvent des animaux qui parlent et finit par une leçon.
T Que nous ont laissé les anciens ? | Range chaque élément.
On peut le toucher :: un masque ; un palais ; un tam-tam ; une pipe sculptée
On ne peut pas le toucher :: une danse ; un conte ; une langue ; une recette transmise
R Chaque fête ou lieu a sa place. | Relie chaque nom à sa description.
le Ngondo => la fête des peuples de la côte, au bord du Wouri
le Nguon => la grande fête du royaume bamoun
le musée de Foumban => les objets des rois bamoun
le Musée national => l'ancien palais présidentiel, à Yaoundé
R Les animaux des contes ont un caractère. | Relie chaque animal à son caractère habituel.
la tortue => lente mais très rusée
le lion => fort et autoritaire
la hyène => gourmande et trompée
le lièvre => malin et rapide
T Comment garder notre patrimoine vivant ? | Range chaque action.
Il le protège :: apprendre sa langue maternelle ; enregistrer les contes des anciens ; visiter un musée
Il le met en danger :: vendre un masque ancien en cachette ; se moquer des danses du village ; laisser un palais s'écrouler
# travaux pratiques
@ r04 Artisanat et maison
= ar-artisanat Fabriquer de ses mains
i Avant de couper, on mesure et on trace. Avant de coller, on essaie.
i Un outil coupant se porte pointe vers le bas et se range après usage.
R Le bon outil pour le bon travail. | Relie chaque travail à l'outil.
couper du papier => les ciseaux
enfoncer un clou => le marteau
scier une planche => la scie
serrer une vis => le tournevis
mesurer => le mètre
coudre => l'aiguille
O Tu fabriques un panier. | Remets les étapes dans l'ordre.
cueillir les tiges > les fendre > les laisser sécher > les mouiller pour les assouplir > croiser le fond > monter les côtés > finir le bord
T Prudent ou dangereux ? | Range chaque geste.
Prudent :: couper loin de ses doigts ; porter des lunettes pour poncer ; ranger la scie
Dangereux :: courir avec des ciseaux ; laisser traîner un clou ; toucher la lame pour l'essayer
T Recycler, c'est donner une deuxième vie. | Range chaque déchet selon ce qu'on peut en faire.
Un jouet ou un pot :: une boîte de conserve ; une bouteille en plastique ; un vieux pneu
Du compost :: des épluchures ; des feuilles mortes ; des fruits pourris
= ar-domestique Cuisiner, laver, coudre
i En cuisine : se laver les mains, laver les légumes, garder les manches des casseroles vers l'intérieur.
i On trie le linge : blanc, couleur, très sale. On lit l'étiquette avant de repasser.
O Tu prépares une salade de fruits. | Remets les étapes dans l'ordre.
se laver les mains > laver les fruits > les éplucher > les couper > les mélanger > servir > nettoyer la table
O Tu recouds un bouton. | Remets les étapes dans l'ordre.
choisir un fil de la bonne couleur > enfiler l'aiguille > faire un nœud > placer le bouton > passer plusieurs fois dans les trous > arrêter le fil > couper le fil
T Laver à part ou ensemble ? | Range chaque vêtement.
Linge blanc :: une chemise blanche ; un drap blanc ; des chaussettes blanches
Linge de couleur :: un pagne rouge ; un pantalon bleu ; une robe verte
T Le bon geste à la cuisine. | Range chaque geste.
Bon geste :: couvrir les aliments ; bien cuire la viande ; laver le couteau après la viande crue
Mauvais geste :: goûter puis remettre la cuillère ; laisser le poisson au soleil ; tousser sur la marmite
@ r05 Le jardin et le petit élevage
= ar-jardin Le jardin de l'école
i On prépare la terre, on sème, on arrose, on désherbe, on récolte. Le matin ou le soir, l'eau s'évapore moins.
i Une plante a besoin d'eau, de lumière, d'air et d'une bonne terre.
O Le jardin de l'école, du début à la fin. | Remets les étapes dans l'ordre.
choisir le terrain > défricher > labourer > ajouter du compost > semer > arroser > désherber > récolter
R Chaque outil a son rôle. | Relie chaque outil à son usage.
la houe => retourner la terre
la machette => couper les herbes
l'arrosoir => donner de l'eau
le râteau => rassembler les feuilles
la brouette => transporter la terre
T Que mange-t-on dans la plante ? | Range chaque légume.
La racine ou le tubercule :: la carotte ; le manioc ; l'igname
La feuille :: le chou ; la laitue ; le folong
Le fruit :: la tomate ; le gombo ; l'aubergine
T Un bon jardinier. | Range chaque geste.
Il aide la plante :: arroser le soir ; enlever les mauvaises herbes ; mettre du paillage
Il nuit à la plante :: semer trop serré ; arroser à midi en plein soleil ; marcher sur les planches
= ar-elevage Le petit élevage
i Un bon éleveur donne de l'eau propre, une nourriture adaptée, un abri sec et des soins.
i Un animal malade se met à l'écart des autres ; on appelle le vétérinaire.
R Chaque animal nous donne quelque chose. | Relie chaque animal à un produit.
la poule => les œufs
la vache => le lait
l'abeille => le miel
le mouton => la laine
le bœuf => le cuir
R Où vit chaque animal de l'élevage ? | Relie chaque animal à son abri.
la poule => le poulailler
le lapin => le clapier
le porc => la porcherie
le mouton => la bergerie
l'abeille => la ruche
T Bien ou mal soigner ses poules ? | Range chaque geste.
Bien :: nettoyer l'abri chaque jour ; changer l'eau ; les vacciner ; les enfermer la nuit
Mal :: laisser une poule morte avec les autres ; donner du pain moisi ; les entasser
O De l'œuf à la poule qui pond. | Remets les étapes dans l'ordre.
la poule pond > elle couve vingt et un jours > le poussin sort > il grandit et perd son duvet > la jeune poule a ses plumes > elle pond à son tour
`);

export const SPORT = fiches("EPS", String.raw`
# bien bouger
@ p01 Avant et après l'effort
= sp-echauffement S'échauffer et récupérer
i On s'échauffe avant l'effort pour préparer le cœur et les muscles. Après, on ralentit, on s'étire et on boit.
i Pendant l'effort, le cœur bat plus vite et on respire plus fort : c'est normal.
O Une séance de sport bien menée. | Remets les étapes dans l'ordre.
se mettre en tenue > trottiner doucement > faire tourner les chevilles et les bras > faire l'activité > marcher pour se calmer > s'étirer > boire et se laver
T Avant, pendant ou après l'effort ? | Range chaque phrase.
Avant :: s'échauffer ; vérifier le terrain ; lacer ses chaussures
Pendant :: le cœur bat vite ; on transpire ; on respire fort
Après :: s'étirer ; se doucher ; se reposer
R Le corps parle. | Relie chaque signe à ce qu'il faut faire.
J'ai très soif. => Je bois de l'eau par petites gorgées.
J'ai un point de côté. => Je ralentis et je souffle.
Ma cheville est gonflée. => J'arrête et je préviens le maître.
J'ai la tête qui tourne. => Je m'assois à l'ombre.
T Bonne ou mauvaise idée avant de courir ? | Range chaque idée.
Bonne idée :: boire un peu d'eau ; mettre des chaussures adaptées ; s'échauffer dix minutes
Mauvaise idée :: manger un gros plat juste avant ; courir en plein soleil de midi ; partir à fond sans s'échauffer
= sp-sante Le sport et la santé
i Bouger chaque jour rend le cœur, les os et les muscles plus solides, et aide à mieux dormir.
i Le sport apprend aussi à gagner sans se vanter et à perdre sans se fâcher.
T Le sport fait du bien de plusieurs façons. | Range chaque bienfait.
Au corps :: un cœur plus solide ; des muscles plus forts ; plus de souffle
À l'esprit :: moins de stress ; plus de confiance ; une meilleure concentration
Au groupe :: des amis ; l'esprit d'équipe ; le respect des règles
T Fair-play ou non ? | Range chaque conduite.
Fair-play :: serrer la main de l'adversaire ; aider un joueur tombé ; accepter la décision de l'arbitre
Pas fair-play :: insulter l'arbitre ; simuler une faute ; se moquer des perdants
R Chaque effort demande une qualité. | Relie chaque exercice à la qualité qu'il développe.
courir 20 minutes => l'endurance
courir 60 mètres => la vitesse
porter une charge => la force
marcher sur une poutre => l'équilibre
toucher ses pieds => la souplesse
O Du plus calme au plus intense. | Range ces activités.
dormir > être assis > marcher > trottiner > courir très vite
@ p02 L'athlétisme
= sp-courses Courir
i Course de vitesse : courte et très rapide. Course de fond : longue, on garde ses forces. Relais : on se passe un témoin.
i Au départ : « À vos marques », « Prêts », puis le signal. Partir avant, c'est un faux départ.
O Le départ d'une course. | Remets les moments dans l'ordre.
« À vos marques » > « Prêts » > le signal > la course > le passage de la ligne d'arrivée
T Vitesse ou endurance ? | Range chaque course.
Vitesse :: 60 mètres ; 100 mètres ; 200 mètres
Endurance :: 3 000 mètres ; 10 000 mètres ; le marathon
R Quatre coureurs, quatre temps au 60 mètres. | Relie chaque place au bon temps.
premier => 9,1 secondes
deuxième => 9,8 secondes
troisième => 10,2 secondes
quatrième => 11 secondes
R Des mots de la piste. | Relie chaque mot à son sens.
le témoin => le bâton du relais
le couloir => la bande où l'on court
le chronomètre => l'appareil qui mesure le temps
une haie => un obstacle à franchir
un faux départ => partir avant le signal
= sp-sauts-lancers Sauter et lancer
i Un saut a quatre moments : l'élan, l'appel, le vol, la réception.
i Quand quelqu'un lance, personne ne se tient devant lui.
O Le saut en longueur. | Remets les moments dans l'ordre.
prendre son élan > accélérer > poser le pied d'appel sur la planche > s'envoler > retomber dans le sable > sortir par l'avant
T Courir, sauter ou lancer ? | Range chaque épreuve.
Course :: le relais ; le 100 mètres ; le marathon
Saut :: la longueur ; la hauteur ; la perche
Lancer :: le poids ; le javelot ; le disque
O Cinq élèves sautent en longueur. | Range ces sauts, du plus court au plus long.
1,95 m > 2,05 m > 2,40 m > 2,48 m > 3,10 m
T Sécurité au lancer. | Range chaque conduite.
Prudent :: attendre le signal pour ramasser ; rester derrière le lanceur ; vérifier que la zone est vide
Dangereux :: traverser pendant un lancer ; lancer vers ses camarades ; jouer avec le poids
@ p03 Les sports collectifs
= sp-ballon Les règles des sports de ballon
i Football : 11 joueurs. Handball : 7. Volley-ball : 6. Basket-ball : 5. On compte les joueurs d'une équipe sur le terrain.
i Au football, seul le gardien peut utiliser ses mains, dans sa surface.
R Combien de joueurs par équipe sur le terrain ? | Relie chaque sport au nombre.
le football => 11
le handball => 7
le volley-ball => 6
le basket-ball => 5
T Quel sport ? | Range chaque phrase.
Football :: On marque dans un but avec le pied. ; Un corner se tire dans l'angle. ; Le match dure deux fois 45 minutes.
Basket-ball :: On marque dans un panier. ; On dribble avec la main. ; Un tir peut valoir trois points.
Volley-ball :: On envoie le ballon par-dessus un filet. ; Trois touches par équipe au plus. ; On sert derrière la ligne.
R L'arbitre fait respecter les règles. | Relie chaque signe à son sens au football.
le carton jaune => un avertissement
le carton rouge => l'exclusion du joueur
un coup de sifflet => le jeu s'arrête ou reprend
le drapeau levé de l'assistant => un hors-jeu ou une sortie
T Règle respectée ou faute au football ? | Range chaque action.
Permis :: tirer de la tête ; passer à un coéquipier ; faire une touche avec les mains
Interdit :: pousser un joueur dans le dos ; arrêter le ballon de la main ; faire un croche-pied
= sp-equipe Attaquer et défendre
i En attaque : garder le ballon, avancer, marquer. En défense : reprendre le ballon, protéger son but.
i Un bon coéquipier passe, se démarque et encourage.
T Attaque ou défense ? | Range chaque action.
Attaque :: tirer au but ; se démarquer ; faire une passe en avant ; dribbler
Défense :: marquer un adversaire ; intercepter une passe ; protéger son but ; revenir vite derrière
R Chaque joueur a un poste. | Relie chaque poste de football à son rôle.
le gardien => arrêter les tirs
le défenseur => empêcher d'approcher du but
le milieu => relier la défense et l'attaque
l'attaquant => marquer des buts
O Une belle action de jeu. | Remets les moments dans l'ordre.
le défenseur récupère le ballon > il passe au milieu > le milieu avance > l'attaquant se démarque > il reçoit la passe > il tire > but !
T L'esprit d'équipe se voit. | Range chaque phrase.
Joueur d'équipe :: Bien joué, on continue ! ; Je suis libre, passe ! ; C'est ma faute, je reviens défendre.
Joueur seul :: Je garde le ballon pour moi. ; Tu es nul, sors ! ; Je ne reviens pas défendre.
`);
