/** CEP, CM2 : éducation civique et morale, technologies de l'information. Suit le curriculum officiel du niveau 3. */
import { fiches } from "./fiches";

export const CIVISME = fiches("ECM", String.raw`
# morale
@ e01 Se respecter et respecter les autres
= ec-respect Le respect
i Respecter quelqu'un, c'est lui parler poliment, l'écouter et ne pas toucher à ses affaires sans permission.
i Se respecter soi-même, c'est prendre soin de son corps, de son travail et de sa parole.
T Un geste peut respecter ou blesser. | Range chaque geste.
Respect :: saluer un ancien ; frapper avant d'entrer ; écouter sans couper la parole ; rendre un livre prêté
Manque de respect :: se moquer d'un bègue ; fouiller dans un sac ; insulter un voisin ; arriver en retard sans s'excuser
R Chaque situation demande une réponse polie. | Relie chaque situation à ce qu'il faut dire.
On t'offre une orange. => Merci beaucoup.
Tu bouscules quelqu'un. => Pardon, je ne l'ai pas fait exprès.
Tu veux passer. => Excusez-moi, s'il vous plaît.
Tu arrives le matin. => Bonjour, avez-vous bien dormi ?
Ton camarade a perdu son père. => Je suis de tout cœur avec toi.
T Se respecter, respecter les autres, respecter les lieux. | Range chaque action.
Soi-même :: se laver ; dormir assez ; refuser une cigarette
Les autres :: tenir une promesse ; céder sa place à un ancien ; parler doucement
Les lieux :: ne pas écrire sur les murs ; ramasser un papier ; fermer le robinet
R Le manque de respect a des suites. | Relie chaque acte à sa conséquence.
Il insulte un ami. => L'ami s'éloigne.
Elle ment souvent. => On ne la croit plus.
Il écoute les autres. => On l'écoute à son tour.
Elle soigne ses cahiers. => Elle est fière de son travail.
= ec-estime Estime de soi et opinion des autres
i Avoir l'estime de soi, c'est connaître ses qualités et ses limites sans se croire supérieur.
i Deux personnes peuvent avoir des opinions différentes et rester amies. Une opinion peut se discuter ; une insulte, non.
T Ces enfants parlent d'eux-mêmes. | Range chaque phrase.
Estime de soi :: J'ai raté, je vais recommencer. ; Je suis fier de mon dessin. ; Je peux demander de l'aide.
Manque de confiance :: Je suis nul en tout. ; Je n'essaie même pas. ; Personne ne peut m'aimer.
Vantardise :: Je suis meilleur que tous. ; Sans moi, vous êtes perdus. ; Je n'ai rien à apprendre.
T Un fait se vérifie, une opinion se discute. | Range chaque phrase.
Fait :: Yaoundé est la capitale. ; Ce sac pèse 5 kg. ; Il a plu hier.
Opinion :: Le football est le plus beau sport. ; Ce pagne est affreux. ; Le ndolé est meilleur que l'eru.
T Paul n'est pas d'accord avec Awa. | Range chaque réponse.
Il respecte son opinion :: Je comprends, mais je pense autrement. ; Explique-moi pourquoi. ; Tu as peut-être raison.
Il ne la respecte pas :: Tais-toi, c'est idiot ! ; Ton avis ne compte pas. ; Tu es une fille, tu ne sais pas.
O Pour bien discuter, avance pas à pas. | Remets les étapes dans l'ordre.
écouter l'autre jusqu'au bout > réfléchir > donner son avis calmement > expliquer ses raisons > chercher un accord
@ e02 Les qualités qui font grandir
= ec-honnetete Honnêteté et sincérité
i Être honnête, c'est ne pas voler, ne pas tricher et rendre ce qui n'est pas à soi. Être sincère, c'est dire la vérité.
i Dire la vérité demande parfois du courage, mais le mensonge finit souvent par se savoir.
T Le caissier rend trop de monnaie, un portefeuille traîne… | Range chaque conduite.
Honnête :: rendre la monnaie en trop ; avouer sa faute ; travailler sans copier ; remettre au maître un stylo trouvé
Malhonnête :: garder un téléphone trouvé ; copier à l'examen ; accuser un innocent ; fausser une balance
R Que ferait un enfant honnête ? | Relie chaque situation à la bonne conduite.
Tu casses un verre. => Tu le dis à tes parents.
Tu trouves un portefeuille. => Tu cherches son propriétaire.
Le maître compte un point de trop. => Tu le lui signales.
Un ami te demande de mentir. => Tu refuses.
Tu as perdu un livre prêté. => Tu t'excuses et tu le remplaces.
R La sagesse parle de l'honnêteté. | Relie chaque maxime à sa leçon.
Bien mal acquis ne profite jamais. => Le vol ne rend pas heureux.
Faute avouée est à moitié pardonnée. => Il vaut mieux dire la vérité.
Qui vole un œuf vole un bœuf. => Un petit vol en prépare un grand.
La vérité finit toujours par éclater. => Le mensonge ne dure pas.
T La corruption, c'est payer ou recevoir en cachette pour obtenir une faveur. | Range chaque situation.
Corruption :: payer pour avoir une bonne note ; donner de l'argent pour éviter une amende ; vendre une place à un concours
Ce n'est pas de la corruption :: payer son ticket au guichet ; remercier quelqu'un ; payer une amende contre un reçu
= ec-qualites Endurance, initiative, serviabilité, modestie
i Endurance : continuer malgré la fatigue. Initiative : agir sans attendre qu'on le demande. Serviabilité : aider sans rien attendre. Modestie : ne pas se vanter.
i Une qualité se montre par des actes, pas par des paroles.
R Chaque conduite montre une qualité. | Relie chaque conduite à la qualité.
Il finit la course malgré la fatigue. => l'endurance
Elle nettoie la classe avant qu'on le demande. => l'initiative
Il porte le seau d'une vieille dame. => la serviabilité
Première, elle félicite les autres. => la modestie
Il suit les conseils de ses parents. => l'obéissance
T Qualité ou défaut ? | Range chaque mot.
Qualité :: la patience ; le courage ; la générosité ; la politesse ; la franchise
Défaut :: la paresse ; l'orgueil ; l'avarice ; la jalousie ; la lâcheté
R Chaque défaut s'oppose à une qualité. | Relie chaque défaut à la qualité contraire.
l'orgueil => la modestie
la paresse => l'ardeur au travail
le mensonge => la sincérité
l'égoïsme => la générosité
la lâcheté => le courage
T Obéir, oui, mais pas à un ordre qui fait du mal. | Range chaque demande.
J'obéis :: Range ta chambre. ; Traverse au passage piéton. ; Prends ton médicament.
Je refuse et j'en parle à un adulte de confiance :: Vole ce téléphone. ; Suis cet inconnu. ; Garde ce secret qui te fait mal. ; Frappe ton camarade.
@ e03 Le bien, le mal et la propreté
= ec-bien-mal Distinguer le bien du mal
i Demande-toi : est-ce que cela fait du mal à quelqu'un ? Est-ce que j'aimerais qu'on me le fasse ?
i Voir une injustice et se taire, c'est la laisser continuer : parle à un adulte.
T Juge ces actions. | Range chaque action.
Bien :: défendre un enfant qu'on frappe ; partager son goûter ; consoler un ami ; dire la vérité
Mal :: maltraiter un chien ; répandre une rumeur ; exclure un handicapé du jeu ; détruire un champ
T Tu vois un grand qui prend l'argent d'un petit. | Range chaque réaction.
Bonne réaction :: prévenir le maître ; rester près du petit ; dire « arrête »
Mauvaise réaction :: rire ; filmer pour s'amuser ; partir sans rien dire ; aider le grand
R Un même geste peut réparer une faute. | Relie chaque faute à la réparation.
J'ai déchiré ton cahier. => Je le recolle ou je t'en donne un autre.
Je t'ai insulté. => Je te demande pardon.
J'ai sali la salle. => Je la nettoie.
J'ai pris ta place. => Je te la rends.
O Tu as fait une bêtise. Que faire ? | Remets les étapes dans l'ordre.
reconnaître sa faute > demander pardon > réparer si c'est possible > promettre de ne pas recommencer > tenir sa promesse
= ec-proprete La propreté partout
i Un corps propre, une maison propre et un quartier propre évitent beaucoup de maladies.
i Chacun est responsable des lieux qu'il partage avec les autres.
T La propreté se pratique partout. | Range chaque action.
Mon corps :: me brosser les dents ; me couper les ongles ; prendre un bain
Ma maison :: balayer la cour ; couvrir la poubelle ; laver les assiettes
Mon école et mon quartier :: effacer le tableau ; curer la rigole ; ramasser les sachets
R La saleté a des conséquences. | Relie chaque négligence à son danger.
des mains sales => des microbes dans la nourriture
de l'eau qui stagne => des moustiques
des dents non brossées => des caries
des ordures dans la rigole => une inondation
une latrine sans couvercle => des mouches
T Quand faut-il se laver les mains ? | Range chaque moment.
Avant :: manger ; préparer le repas ; toucher un bébé
Après :: être allé aux toilettes ; avoir joué dans la terre ; avoir touché un animal
O La classe organise son nettoyage. | Remets les étapes dans l'ordre.
former des équipes > partager le matériel > arroser un peu le sol > balayer > ramasser les ordures > les jeter dans la poubelle > se laver les mains
# droits, paix et sécurité
@ e04 Les droits de l'enfant
= ec-droits Connaître ses droits
i Tout enfant a droit à un nom, à une nationalité, à une famille, à l'école, à la santé, au jeu et à la protection.
i La Convention internationale des droits de l'enfant a été adoptée par l'ONU le 20 novembre 1989.
R Chaque scène montre un droit. | Relie chaque scène au droit de l'enfant.
On établit l'acte de naissance de Bih. => le droit à un nom
Ali est vacciné. => le droit à la santé
Rose va au CM2. => le droit à l'éducation
Issa joue au ballon. => le droit aux loisirs
On éloigne Paul d'un adulte violent. => le droit à la protection
On demande son avis à Awa. => le droit de s'exprimer
T Ces droits sont-ils respectés ? | Range chaque situation.
Droit respecté :: une fille va à l'école comme son frère ; un enfant handicapé joue avec tous ; un orphelin est accueilli
Droit bafoué :: un enfant travaille dans une mine ; une fille est mariée de force ; un élève est fouetté ; un bébé n'est pas déclaré
T Aider à la maison n'est pas exploiter. | Range chaque situation.
Aider normalement :: laver son assiette ; puiser un peu d'eau ; ranger son lit
Exploitation :: vendre toute la nuit ; porter des pierres au lieu d'aller à l'école ; travailler sans repos ni repas
O L'acte de naissance prouve qui l'on est. | Remets les étapes dans l'ordre.
l'enfant naît > le centre de santé remplit une déclaration > les parents vont au centre d'état civil > l'officier établit l'acte > l'enfant peut s'inscrire à l'examen
= ec-devoirs Droits de l'homme et devoirs
i À chaque droit correspond un devoir : j'ai droit à l'école, je dois travailler et respecter le maître.
i La Déclaration universelle des droits de l'homme date du 10 décembre 1948.
R Un droit va avec un devoir. | Relie chaque droit au devoir qui l'accompagne.
le droit à l'école => apprendre ses leçons
le droit de s'exprimer => écouter les autres
le droit à la santé => rester propre
le droit de jouer => respecter les règles du jeu
le droit à une famille => aider ses parents
T Droit ou devoir ? | Range chaque phrase.
Droit :: être soigné ; donner son avis ; se reposer ; être protégé
Devoir :: obéir à la loi ; respecter ses parents ; protéger la nature ; payer ses impôts, plus tard
T Tous les êtres humains naissent libres et égaux. | Range chaque situation.
Égalité :: la même note pour le même travail ; un juge qui écoute les deux parties ; une fille capitaine d'équipe
Discrimination :: refuser un élève à cause de son village ; payer moins une femme pour le même travail ; rejeter un malade
R Des personnes et des lieux protègent nos droits. | Relie chaque besoin à la bonne porte.
Un enfant est battu. => le centre social ou la police
Un enfant est malade. => le centre de santé
Un conflit entre deux adultes => le tribunal
Une naissance à déclarer => le centre d'état civil
Une fuite d'eau dans l'école => la mairie
@ e05 La paix et le vivre ensemble
= ec-paix Vivre ensemble en paix
i La paix, ce n'est pas seulement l'absence de guerre : c'est se parler, partager et régler les conflits sans violence.
i Le Cameroun compte plus de deux cents langues et plusieurs religions : cette diversité est une richesse.
T Ces paroles construisent ou détruisent la paix. | Range chaque parole.
Parole de paix :: Parlons-en calmement. ; Je te pardonne. ; Viens jouer avec nous. ; Partageons.
Parole de violence :: Je vais me venger. ; Ces gens-là sont tous pareils. ; Va-t'en d'ici ! ; Tais-toi !
O Deux élèves se disputent un ballon. | Remets les étapes de la réconciliation dans l'ordre.
se séparer pour se calmer > appeler un médiateur > laisser parler le premier > laisser parler le second > chercher une solution juste > se serrer la main
T Le vivre ensemble, c'est partout. | Range chaque geste selon le lieu.
À l'école :: inviter un nouvel élève à jouer ; prêter sa gomme ; travailler en groupe
Dans le car :: céder sa place ; parler doucement ; ne pas jeter ses déchets
Au centre de santé :: attendre son tour ; laisser passer une urgence ; ne pas crier près des malades
R Des mots pour la paix. | Relie chaque mot à son sens.
la tolérance => accepter que l'autre soit différent
le dialogue => se parler pour se comprendre
un médiateur => une personne qui aide à trouver un accord
la solidarité => s'aider les uns les autres
un compromis => un accord où chacun cède un peu
= ec-integration L'intégration nationale
i L'intégration nationale, c'est se sentir camerounais avant tout, quelle que soit sa région, sa langue ou sa religion.
i Le tribalisme, c'est préférer ou rejeter quelqu'un à cause de son origine : il divise le pays.
T Cette conduite unit-elle le pays ? | Range chaque conduite.
Elle unit :: apprendre la deuxième langue officielle ; soutenir ensemble l'équipe nationale ; accueillir un camarade d'une autre région ; goûter les plats d'ailleurs
Elle divise :: choisir ses amis selon la tribu ; se moquer d'un accent ; refuser un travailleur à cause de son nom
R Des exemples d'unité. | Relie chaque chose à ce qu'elle apporte à l'unité.
l'école => des enfants de partout apprennent ensemble
les Lions indomptables => tout le pays soutient la même équipe
le bilinguisme => francophones et anglophones se comprennent
la fête du 20 mai => tous célèbrent l'État unitaire
les routes => les régions se visitent
T Vrai ou faux ? | Range chaque phrase.
Vrai :: Le français et l'anglais ont la même valeur au Cameroun. ; Un Camerounais peut vivre dans toute région. ; L'État est laïc.
Faux :: Il faut parler une seule langue pour être camerounais. ~ Le pays a deux langues officielles et plus de deux cents langues nationales. ; Une région vaut mieux qu'une autre. ~ Toutes sont égales. ; L'État impose une religion. ~ L'État est laïc.
R L'union a ses proverbes. | Relie chaque phrase à son idée.
L'union fait la force. => Ensemble, on réussit mieux.
Un seul doigt ne ramasse pas un caillou. => On a besoin des autres.
Chacun chez soi. => Cette idée isole les gens.
Mon voisin est mon frère. => On s'aide entre voisins.
@ e06 La sécurité
= ec-route La route et les voyages
i Pour traverser : s'arrêter, regarder à gauche, à droite, encore à gauche, puis traverser sans courir.
i Feu rouge : on s'arrête. Feu orange : on s'arrête si on peut. Feu vert : on passe avec prudence.
O Tu dois traverser une route. | Remets les gestes dans l'ordre.
s'arrêter au bord du trottoir > regarder à gauche > regarder à droite > regarder encore à gauche > traverser sans courir
R Les panneaux parlent par leur forme et leur couleur. | Relie chaque signal à son sens.
le triangle au bord rouge => attention, danger
le rond rouge barré ou bordé de rouge => interdiction
le rond bleu => obligation
l'octogone rouge => arrêt obligatoire
le carré bleu => information
T Prudent ou dangereux ? | Range chaque conduite.
Prudent :: porter un casque à moto ; marcher sur le trottoir ; attacher sa ceinture ; porter des vêtements clairs la nuit
Dangereux :: jouer au ballon sur la chaussée ; s'accrocher à un camion ; monter à quatre sur une moto ; pencher la tête hors du car
T Avant et pendant un voyage. | Range chaque conseil.
Avant de partir :: vérifier les freins ; se reposer si on conduit ; prévenir sa famille
Pendant le voyage :: respecter la vitesse ; ne pas téléphoner au volant ; s'arrêter si on est fatigué
= ec-dangers À la maison, à l'école, au travail
i Garde les médicaments, le pétrole et les couteaux loin des petits enfants.
i Numéros utiles au Cameroun : 117 la police, 118 les pompiers, 113 la gendarmerie, 119 le secours médical.
R En cas de danger, appelle vite. | Relie chaque situation au bon numéro.
un incendie => le 118, les pompiers
un voleur dans la rue => le 117, la police
un malade très grave => le 119, le secours médical
un vol sur une route de campagne => le 113, la gendarmerie
T Chaque métier a sa protection. | Range chaque équipement.
Le maçon :: un casque ; des chaussures solides ; un échafaudage stable
Le soudeur :: un masque pour les yeux ; des gants épais ; un tablier en cuir
L'infirmière :: des gants à usage unique ; une blouse propre ; un masque sur le nez
T Danger à la maison ! | Range chaque situation.
Risque de brûlure :: une marmite au bord du feu ; une bougie près du rideau ; jouer avec des allumettes
Risque d'empoisonnement :: du pétrole dans une bouteille d'eau ; des médicaments par terre ; un fruit inconnu
Risque d'électrocution :: un fil dénudé ; une prise touchée avec les mains mouillées ; un cerf-volant près des lignes
O Le feu prend dans la cuisine. | Remets les gestes dans l'ordre.
crier « Au feu ! » > faire sortir tout le monde > s'éloigner de la fumée > appeler le 118 > donner l'adresse > attendre dehors les pompiers
# le citoyen et l'État
@ e07 Les symboles du Cameroun
= ec-emblemes Drapeau, devise, hymne
i Le drapeau a trois bandes verticales, vert, rouge et jaune, avec une étoile jaune au milieu de la bande rouge.
i Devise : Paix, Travail, Patrie. En anglais : Peace, Work, Fatherland. L'hymne est né à l'école de Foulassi en 1928.
R Chaque couleur a un sens. | Relie chaque élément du drapeau à ce qu'il représente.
le vert => la végétation, l'espoir
le rouge => le lien entre le nord et le sud
le jaune => le soleil et les savanes du nord
l'étoile => un seul pays, uni
O Lundi matin, l'école lève le drapeau. | Remets les moments dans l'ordre.
sonner la cloche > se mettre en rangs > faire silence > hisser le drapeau en chantant l'hymne > écouter le directeur > entrer en classe
R La devise en deux langues, l'hymne et le sceau. | Relie ce qui va ensemble.
Paix => Peace
Travail => Work
Patrie => Fatherland
l'hymne national => né à l'école de Foulassi
le sceau => la marque officielle de l'État
T Pendant l'hymne et le lever du drapeau. | Range chaque attitude.
Respectueuse :: se tenir droit ; faire silence ; s'arrêter de marcher ; enlever son chapeau
Irrespectueuse :: bavarder ; mâcher un chewing-gum ; laisser traîner le drapeau par terre ; rire
= ec-democratie La démocratie
i Dans une démocratie, le peuple choisit ses dirigeants par le vote, et tous obéissent à la même loi.
i La majorité décide, mais la minorité garde ses droits et sa parole.
T Démocratie ou non ? | Range chaque phrase.
Démocratie :: Les citoyens votent. ; Chacun peut donner son avis. ; La loi est la même pour tous. ; Les journaux sont libres.
Pas de démocratie :: Un seul décide pour tous. ; On punit ceux qui critiquent. ; Personne ne vote. ; Les juges obéissent au chef.
O La classe élit son délégué. | Remets les étapes dans l'ordre.
les candidats se présentent > ils expliquent leurs idées > chacun vote en secret > on ouvre l'urne > on compte les voix > on annonce l'élu > tous acceptent le résultat
R Le maître compte les voix. | Relie chaque résultat au nom de l'élu.
Ali 18, Rose 12 => Ali
Ali 9, Rose 21 => Rose
Bih 14, Ali 11, Rose 5 => Bih
Paul 16, Bih 8, Rose 6 => Paul
T La démocratie a des avantages, même à la maison. | Range chaque phrase.
Avantage de la démocratie :: les conflits se règlent par le vote ; les idées de tous comptent ; on peut changer de dirigeant
Danger pour la démocratie :: acheter des voix ; voter deux fois ; menacer les électeurs ; mentir sur les résultats
@ e08 Les pouvoirs et les élections
= ec-pouvoirs Les trois pouvoirs
i Le pouvoir législatif vote les lois : Assemblée nationale et Sénat. Le pouvoir exécutif les fait appliquer : président et gouvernement. Le pouvoir judiciaire juge.
i Les trois pouvoirs sont séparés pour que personne ne décide de tout.
T L'État a trois pouvoirs. | Range chaque institution ou personne.
Exécutif :: le président de la République ; le Premier ministre ; les ministres
Législatif :: l'Assemblée nationale ; le Sénat ; les députés
Judiciaire :: la Cour suprême ; les juges ; les tribunaux
R Qui fait quoi ? | Relie chaque personne à son rôle.
le président de la République => il est le chef de l'État
le Premier ministre => il dirige l'action du gouvernement
le député => il vote les lois
le juge => il rend la justice
le ministre => il s'occupe d'un domaine, comme la santé
O Une loi suit un chemin. | Remets les étapes dans l'ordre.
un projet de loi est écrit > les députés en discutent > l'Assemblée et le Sénat votent > le président promulgue la loi > elle est publiée > tout le monde doit la respecter
T Voter, appliquer ou juger ? | Range chaque action.
Voter la loi :: débattre d'un texte à l'Assemblée ; adopter le budget ; proposer un changement de loi
Appliquer la loi :: construire les écoles prévues ; nommer un préfet ; signer un décret
Juger :: écouter un témoin ; condamner un voleur ; libérer un innocent
= ec-elections Les élections
i Pour voter au Cameroun, il faut être camerounais, inscrit sur la liste électorale et avoir l'âge prévu par la loi : 20 ans.
i Pour être candidat : 23 ans pour un député, 35 ans pour le président, 40 ans pour un sénateur.
R Chaque élection désigne quelqu'un. | Relie chaque élection à la personne choisie.
l'élection présidentielle => le président de la République
les élections législatives => les députés
les élections municipales => les conseillers municipaux
les élections sénatoriales => des sénateurs
T Peut-elle être candidate aux élections législatives (23 ans au moins) ? | Range chaque personne camerounaise.
Oui, elle a l'âge :: Marthe, 24 ans ; Fatou, 45 ans ; Bih, 30 ans ; Rose, 61 ans
Non, elle est trop jeune :: Awa, 19 ans ; Clara, 22 ans ; Aline, 21 ans
O Le jour du vote. | Remets les gestes dans l'ordre.
présenter sa carte > prendre une enveloppe et les bulletins > entrer dans l'isoloir > mettre un bulletin dans l'enveloppe > glisser l'enveloppe dans l'urne > signer la liste
T Un vote doit être honnête. | Range chaque phrase.
Règle du vote :: le vote est secret ; une personne, une voix ; on compte devant témoins
Fraude :: voter à la place d'un mort ; payer un électeur ; cacher des bulletins
@ e09 L'administration et les lois
= ec-administration Les autorités administratives
i Région : gouverneur. Département : préfet. Arrondissement : sous-préfet. Commune : maire. Village : chef.
i Le gouverneur, le préfet et le sous-préfet sont nommés. Le maire est élu par le conseil municipal.
R Chaque territoire a son responsable. | Relie chaque territoire à celui qui le dirige.
la région => le gouverneur
le département => le préfet
l'arrondissement => le sous-préfet
la commune => le maire
le village => le chef
O Du plus grand au plus petit. | Range ces territoires.
le pays > la région > le département > l'arrondissement > le village ou le quartier
T Nommé ou élu ? | Range chaque responsable.
Nommé :: le gouverneur ; le préfet ; le sous-préfet ; le ministre
Élu :: le maire ; le député ; le conseiller municipal
R À qui s'adresser ? | Relie chaque besoin au bon bureau.
un acte de naissance => la mairie ou le centre d'état civil
une carte d'identité => le poste de police d'identification
un vaccin => le centre de santé
une inscription à l'école => la direction de l'école
un colis => le bureau de poste
= ec-lois Règle, règlement et loi
i Une règle dit ce qu'il faut faire. Un règlement réunit les règles d'un lieu. Une loi vaut pour tout le pays.
i Du plus fort au moins fort : la Constitution, la loi, le décret, l'arrêté, la décision.
O Un texte plus faible doit respecter un texte plus fort. | Range ces textes du plus fort au moins fort.
la Constitution > la loi > le décret > l'arrêté > la décision
T Règle de jeu, règlement intérieur ou loi ? | Range chaque phrase.
Règle d'un jeu :: On ne touche pas le ballon de la main au football. ; Le dé tombe sur six, on rejoue. ; On joue chacun son tour.
Règlement de l'école :: Les cours commencent à 7 h 30. ; Les élèves portent l'uniforme. ; On ne sort pas sans permission.
Loi du pays :: Le vol est puni. ; Le travail forcé est interdit. ; On doit déclarer une naissance.
R Qui ne respecte pas la loi s'expose à une sanction. | Relie chaque acte à sa suite.
rouler sans permis => une amende
voler => un jugement et peut-être la prison
tricher à l'examen => l'exclusion de l'examen
arriver en retard à l'école => une remarque dans le carnet
faire une faute au football => un coup franc
T À quoi sert le règlement de l'école ? | Range chaque phrase.
Avec un règlement respecté :: chacun connaît l'heure ; les plus petits sont protégés ; on travaille au calme
Sans règlement :: chacun crie ; les bagarres se multiplient ; les cours commencent n'importe quand
@ e10 Le Cameroun dans le monde
= ec-institutions Les organisations internationales
i Le Cameroun est membre de l'ONU, de l'Union africaine, de la CEMAC, du Commonwealth et de la Francophonie.
i Regarde le nom : santé, enfance, culture ou commerce ; il dit souvent le rôle de l'organisation.
R Chaque organisation a son rôle. | Relie chaque organisation à son rôle.
l'ONU => maintenir la paix dans le monde
l'UNICEF => protéger les enfants
l'OMS => s'occuper de la santé
l'UNESCO => s'occuper de l'éducation et de la culture
la FAO => lutter contre la faim
la FIFA => organiser le football mondial
T Monde ou Afrique ? | Range chaque organisation.
Le monde entier :: l'ONU ; l'OMS ; l'UNICEF ; l'UNESCO
L'Afrique ou une partie de l'Afrique :: l'Union africaine ; la CEMAC ; la CEEAC
R Chaque organisation a son siège dans une ville. | Relie chaque organisation à la ville de son siège.
l'ONU => New York
l'Union africaine => Addis-Abeba
la CEMAC => Bangui
l'UNESCO => Paris
l'OMS => Genève
T Pourquoi un pays rejoint-il une organisation ? | Range chaque phrase.
Avantage :: être aidé après une catastrophe ; vendre plus facilement ses produits ; régler un conflit par la discussion
Devoir :: payer sa contribution ; respecter les accords ; accepter les décisions communes
= ec-patrie Aimer et servir son pays
i Aimer sa patrie, c'est la connaître, respecter ses lois, protéger ses biens et bien faire son travail.
i Les biens publics (école, borne-fontaine, route, lampadaire) appartiennent à tous.
T Bien public ou bien privé ? | Range chaque chose.
Bien public :: la borne-fontaine ; le lampadaire de la rue ; les bancs de l'école publique ; le pont
Bien privé :: ton vélo ; la boutique d'Ali ; le champ de ta tante ; la moto du voisin
T Bon ou mauvais citoyen ? | Range chaque conduite.
Bon citoyen :: payer ses impôts ; signaler un câble tombé ; voter ; économiser l'eau
Mauvais citoyen :: casser une vitre de l'école ; arracher un panneau ; vendre un faux médicament ; brûler la brousse
R L'impôt revient aux citoyens. | Relie chaque dépense à celui qui en profite.
construire une école => les élèves
goudronner une route => les voyageurs
équiper un hôpital => les malades
installer des lampadaires => les passants de la nuit
O Le quartier veut réparer sa borne-fontaine. | Remets les étapes dans l'ordre.
constater la panne > réunir les voisins > écrire à la mairie > rassembler l'argent et les outils > faire la réparation > organiser l'entretien
@ e11 Réussir l'épreuve d'éducation civique
= ec-reussir-mots Les mots de la leçon
i Apprends la définition avec un exemple de ta vie : tu la retiendras mieux.
i Dans une définition, dis d'abord ce que c'est, puis à quoi cela sert.
R Retrouve la définition. | Relie chaque mot à son sens.
le citoyen => un membre d'un pays, avec des droits et des devoirs
la patrie => le pays auquel on appartient
la liberté => le droit de faire ce qui ne nuit pas aux autres
l'égalité => les mêmes droits pour tous
la justice => donner à chacun ce qui lui est dû
la laïcité => l'État n'impose aucune religion
T Personnes, textes ou lieux ? | Range chaque mot.
Personne :: le préfet ; le sénateur ; le juge
Texte :: la Constitution ; le décret ; le règlement intérieur
Lieu :: la mairie ; le tribunal ; le palais de l'Unité
R Que veut dire ce sigle ? | Relie chaque sigle à son sens.
ONU => Organisation des Nations unies
UA => Union africaine
OMS => Organisation mondiale de la santé
CEP => Certificat d'études primaires
CNI => carte nationale d'identité
T Trouve la partie du programme. | Range chaque question.
Morale :: Qu'est-ce que la modestie ? ; Pourquoi dire la vérité ? ; Que faire d'un objet trouvé ?
Droits et sécurité :: Cite un droit de l'enfant. ; Comment traverser une route ? ; Que faire en cas d'incendie ?
État et citoyenneté :: Qui vote les lois ? ; Quelle est la devise du pays ? ; Qui dirige une région ?
= ec-reussir-cas Résoudre un cas
i Pour un cas : dis ce qui se passe, dis si c'est bien ou mal, explique pourquoi, puis propose une solution.
i Appuie ta réponse sur une valeur (honnêteté, respect), un droit ou une loi.
O Réponds à un cas avec méthode. | Remets les étapes dans l'ordre.
lire le cas > dire quel est le problème > juger la conduite > expliquer pourquoi > proposer une bonne conduite
R Quelle valeur est en jeu ? | Relie chaque cas à la valeur.
Jean garde la monnaie en trop. => l'honnêteté
On rit d'un élève qui boite. => le respect
Une fille ne va pas à l'école. => le droit à l'éducation
On refuse un voisin à cause de sa langue. => l'intégration nationale
Un groupe casse le banc de l'école. => le respect des biens publics
T Quelle est la meilleure solution ? | Range chaque réponse à « Deux voisins se disputent une limite de champ ».
Bonne solution :: demander au chef de les écouter ; mesurer ensemble le terrain ; aller au tribunal s'il le faut
Mauvaise solution :: déplacer la borne la nuit ; brûler la récolte de l'autre ; se battre
T « Pourquoi faut-il payer l'impôt ? » | Range chaque réponse.
Bonne réponse :: L'impôt permet de construire des écoles et des routes. ; Grâce à l'impôt, l'État paie les médecins et les maîtres.
Réponse à revoir :: Parce que c'est comme ça. ; Pour les riches. ; Je ne sais pas.
`);

export const INFORMATIQUE = fiches("ICT", String.raw`
# connaître l'ordinateur
@ t01 L'ordinateur et ses logiciels
= ti-peripheriques Les parties de l'ordinateur
i Un périphérique d'entrée envoie des informations à l'ordinateur (clavier, souris). Un périphérique de sortie en reçoit (écran, imprimante).
i L'unité centrale traite les informations : c'est le cerveau de l'ordinateur.
T Entrée ou sortie ? | Range chaque périphérique.
Entrée :: le clavier ; la souris ; le microphone ; le scanner ; la webcam
Sortie :: l'écran ; l'imprimante ; les haut-parleurs ; le vidéoprojecteur
R Chaque élément a son rôle. | Relie chaque élément à son rôle.
le clavier => écrire du texte
la souris => déplacer le pointeur et cliquer
l'écran => afficher les images et le texte
l'imprimante => mettre un document sur papier
l'unité centrale => traiter les informations
la clé USB => transporter des fichiers
O Allumer et éteindre un ordinateur demande de l'ordre. | Remets les gestes dans l'ordre.
brancher la prise > allumer l'unité centrale > attendre l'ouverture du bureau > travailler > enregistrer son travail > fermer les programmes > éteindre avec le menu
T On peut toucher le matériel, pas le logiciel. | Range chaque chose.
Matériel :: le clavier ; le disque dur ; le câble ; l'écran
Logiciel :: le traitement de texte ; le système d'exploitation ; un jeu ; le navigateur
= ti-systeme Système d'exploitation et applications
i Le système d'exploitation fait marcher la machine : Windows, Linux, macOS, Android. Sans lui, aucune application ne s'ouvre.
i Une application sert à une tâche : écrire, dessiner, calculer, naviguer.
T Système ou application ? | Range chaque logiciel.
Système d'exploitation :: Windows ; Linux ; Android ; macOS
Logiciel d'application :: Word ; Excel ; Paint ; un navigateur ; un jeu d'échecs
R Choisis le bon logiciel. | Relie chaque tâche au logiciel.
écrire une lettre => un traitement de texte
calculer des dépenses => un tableur
faire un exposé avec des images => un logiciel de présentation
dessiner => un logiciel de dessin
visiter un site => un navigateur
T Que fait le système d'exploitation ? | Range chaque action.
C'est le rôle du système :: démarrer l'ordinateur ; ranger les fichiers ; reconnaître la souris ; ouvrir une application
C'est le rôle d'une application :: mettre un titre en gras ; additionner une colonne ; colorier une image
O De la machine à ton travail. | Remets la suite dans l'ordre.
j'appuie sur le bouton > le système d'exploitation démarre > le bureau s'affiche > j'ouvre une application > je crée mon document
@ t02 Les fichiers
= ti-fichiers Fichiers et dossiers
i Un fichier contient un travail (texte, image, son). Un dossier range plusieurs fichiers.
i La fin du nom dit le type : .docx texte, .jpg image, .mp3 son, .mp4 vidéo, .xlsx tableau.
T La fin du nom révèle le type. | Range chaque fichier.
Texte :: lettre.docx ; conte.txt ; rapport.odt
Image :: photo.jpg ; dessin.png ; logo.gif
Son ou vidéo :: chanson.mp3 ; film.mp4 ; voix.wav
T Où ranger ces fichiers ? | Range chaque fichier dans le bon dossier.
École :: devoir de maths ; récitation ; exposé sur le Nil
Famille :: photo de mariage ; anniversaire de Papa ; recette de grand-mère
Musique :: chanson de Noël ; hymne ; berceuse
R Des mots à connaître. | Relie chaque mot à son sens.
un fichier => un travail enregistré
un dossier => une boîte pour ranger des fichiers
la corbeille => l'endroit des fichiers supprimés
renommer => changer le nom
copier => faire un deuxième exemplaire
O Du plus petit au plus grand. | Range ces mesures de mémoire.
l'octet > le kilooctet > le mégaoctet > le gigaoctet > le téraoctet
= ti-stockage Enregistrer et retrouver
i Enregistre souvent : une coupure de courant efface ce qui n'est pas enregistré.
i Garde une copie ailleurs (clé USB, disque externe) : c'est une sauvegarde.
O Tu veux copier ton exposé sur une clé USB. | Remets les gestes dans l'ordre.
enregistrer l'exposé > brancher la clé > sélectionner le fichier > choisir « Copier » > ouvrir la clé > choisir « Coller » > éjecter la clé avant de la retirer
T À l'intérieur ou à l'extérieur de l'ordinateur ? | Range chaque mémoire.
Mémoire interne :: le disque dur interne ; la mémoire vive
Mémoire externe :: la clé USB ; la carte mémoire ; le disque dur externe ; le CD
R Les raccourcis font gagner du temps. | Relie chaque raccourci à son effet (Windows).
Ctrl + C => copier
Ctrl + V => coller
Ctrl + X => couper
Ctrl + Z => annuler
Ctrl + S => enregistrer
Ctrl + P => imprimer
T Bonne ou mauvaise habitude ? | Range chaque habitude.
Bonne habitude :: donner un nom clair au fichier ; garder une copie ; enregistrer toutes les dix minutes ; éjecter la clé
Mauvaise habitude :: tout laisser sur le bureau ; arracher la clé pendant la copie ; nommer un fichier « aaa »
# produire
@ t03 Le traitement de texte
= ti-texte Mettre un texte en forme
i La barre de menus donne toutes les commandes ; la barre d'outils montre des boutons.
i Pour changer un mot : on le sélectionne d'abord, puis on clique sur le bouton.
R Chaque bouton a un effet. | Relie chaque bouton à son effet.
G => mettre en gras
I => mettre en italique
S => souligner
le menu de police => changer la forme des lettres
le bouton centrer => placer le titre au milieu
O Tu veux mettre un titre en gras et au milieu. | Remets les gestes dans l'ordre.
ouvrir le document > écrire le titre > sélectionner le titre > cliquer sur Gras > cliquer sur Centrer > enregistrer
R Les touches du clavier. | Relie chaque touche à son rôle.
Entrée => aller à la ligne
Espace => séparer deux mots
Retour arrière => effacer la lettre à gauche
Verr. maj. => écrire en majuscules
Suppr => effacer la lettre à droite
T Ce changement touche-t-il le contenu ou l'apparence ? | Range chaque action.
Contenu :: corriger une faute ; ajouter une phrase ; effacer un mot
Apparence :: changer la couleur ; agrandir les lettres ; centrer le titre
= ti-inserer Insérer une image, un tableau, imprimer
i Tableaux et images se trouvent dans le menu « Insertion ». Place d'abord le curseur au bon endroit.
i Avant d'imprimer, regarde l'aperçu : tu évites de gaspiller le papier.
O Tu veux ajouter une photo à ton exposé. | Remets les gestes dans l'ordre.
placer le curseur > ouvrir le menu Insertion > choisir Image > chercher la photo > cliquer sur Insérer > régler la taille
O Tu veux imprimer deux copies. | Remets les gestes dans l'ordre.
enregistrer > allumer l'imprimante > regarder l'aperçu > choisir l'imprimante > demander deux copies > cliquer sur Imprimer
R Un tableau a des parties. | Relie chaque mot à son sens.
une ligne => des cases côte à côte
une colonne => des cases l'une sous l'autre
une cellule => une seule case
une bordure => le trait autour des cases
T Texte, image ou tableau ? | Range chaque information selon la meilleure façon de la présenter.
Tableau :: les notes de dix élèves ; l'emploi du temps ; les prix du marché
Image :: le portrait du roi Njoya ; le plan de la classe ; une photo du mont Cameroun
Texte :: le récit d'un voyage ; une lettre au maire ; un conte
@ t04 Présenter et calculer
= ti-presentation Les diapositives
i Une diapositive est une page à projeter. Un diaporama est une suite de diapositives.
i Peu de texte, de grosses lettres, une idée par diapositive.
T Conseil ou erreur ? | Range chaque phrase.
Bonne diapositive :: un titre clair ; une seule idée ; une image utile ; de grosses lettres
Mauvaise diapositive :: vingt lignes serrées ; du jaune sur du blanc ; des sons partout ; une image sans rapport
O Tu prépares un exposé. | Remets les étapes dans l'ordre.
choisir le sujet > chercher des informations > écrire un plan > créer les diapositives > ajouter les images > relire > lancer le diaporama
R Des mots à connaître. | Relie chaque mot à son sens.
une diapositive => une page de la présentation
un diaporama => toutes les diapositives projetées
une transition => l'effet entre deux pages
une animation => le mouvement d'un texte ou d'une image
O Un exposé sur la Sanaga. | Remets les diapositives dans l'ordre.
le titre et mon nom > le plan > où coule la Sanaga > à quoi elle sert > comment la protéger > merci et questions
= ti-tableur Calculer avec un tableur
i Une cellule porte le nom de sa colonne et de sa ligne : B3 est dans la colonne B, à la ligne 3.
i Une formule commence par = : + pour additionner, - pour soustraire, * pour multiplier, / pour diviser.
R A1 contient 12 et B1 contient 4. | Relie chaque formule à son résultat.
=A1+B1 => 16
=A1-B1 => 8
=A1*B1 => 48
=A1/B1 => 3
=B1+B1+B1+1 => 13
R Quel calcul pour quelle question ? | Relie chaque question à la formule.
le total de A1 et A2 => =A1+A2
le reste de A1 après avoir payé A2 => =A1-A2
le prix de A1 cahiers à A2 francs => =A1*A2
la part de chacun : A1 francs pour A2 enfants => =A1/A2
T Le tableur comprend-il ? | Range chaque écriture.
Formule correcte :: =A1+B2 ; =C3*2 ; =SOMME(A1:A5)
Formule incorrecte :: A1+B2 ~ Il manque le signe =. ; =A1x2 ~ On multiplie avec *. ; =3A ~ La lettre vient avant le chiffre.
T Où est la cellule ? | Range chaque cellule selon sa colonne.
Colonne A :: A2 ; A15 ; A7
Colonne B :: B2 ; B9 ; B30
Colonne C :: C1 ; C12 ; C5
# communiquer et programmer
@ t05 Internet
= ti-internet Chercher sur Internet
i Internet relie les ordinateurs du monde entier. Un navigateur affiche les sites ; un moteur de recherche les trouve.
i Tape deux ou trois mots précis, puis compare plusieurs sites avant de croire une information.
R Des mots d'Internet. | Relie chaque mot à son sens.
un navigateur => le logiciel qui affiche les sites
un moteur de recherche => un site qui trouve d'autres sites
un lien => un texte ou une image où l'on clique
télécharger => copier un fichier d'Internet vers sa machine
une adresse web => ce qui mène à un site
R Quels mots taper ? | Relie chaque question aux meilleurs mots clés.
Quelle est la hauteur du mont Cameroun ? => mont Cameroun altitude
Qui a inventé le téléphone ? => inventeur téléphone
Comment planter du maïs ? => culture maïs étapes
Quel temps fera-t-il à Garoua ? => météo Garoua
T Peut-on croire ce site ? | Range chaque indice.
On peut lui faire confiance :: l'auteur donne son nom ; la date est récente ; d'autres sites disent pareil ; c'est le site d'une université
Il faut se méfier :: personne ne signe ; il promet de l'argent facile ; il y a beaucoup de fautes ; il demande ton mot de passe
O Fais une recherche. | Remets les étapes dans l'ordre.
ouvrir le navigateur > aller sur un moteur de recherche > taper des mots clés > lire les résultats > ouvrir deux ou trois sites > comparer > noter l'information et sa source
= ti-courriel Le courrier électronique
i Une adresse électronique a trois parties : le nom, le signe @ (arobase), puis le fournisseur.
i Un message a un destinataire, un objet, un texte et parfois une pièce jointe.
T Adresse possible ou impossible ? | Range chaque adresse inventée.
Bien écrite :: ecole@exemple.cm ; awa.biya12@exemple.com ; classe-cm2@exemple.org
Mal écrite :: ecole.exemple.cm ~ Il manque le signe @. ; awa@ ~ Il manque le fournisseur. ; ma classe@exemple.cm ~ Pas d'espace dans une adresse. ; @exemple.com ~ Il manque le nom.
O Tu écris un message avec une photo. | Remets les gestes dans l'ordre.
ouvrir sa messagerie > cliquer sur Nouveau message > écrire l'adresse > écrire l'objet > rédiger le texte > joindre la photo > relire et envoyer
R Chaque partie a son rôle. | Relie chaque mot à son sens.
le destinataire => celui qui reçoit
l'objet => le sujet du message en quelques mots
la pièce jointe => un fichier envoyé avec le message
répondre => écrire à celui qui a envoyé
transférer => envoyer le message à une autre personne
T Lettre papier ou courriel ? | Range chaque phrase.
Lettre papier :: il faut un timbre ; elle voyage plusieurs jours ; le facteur l'apporte
Courriel :: il arrive en quelques secondes ; il faut une connexion ; on peut l'envoyer à cent personnes d'un clic
@ t06 Se protéger et respecter les autres en ligne
= ti-securite Sécurité et santé
i Un mot de passe est secret : on ne le donne à personne. Un bon mot de passe est long et mélange lettres, chiffres et signes.
i Ne donne jamais ton adresse, ton école ou ta photo à un inconnu. Si un message te gêne, parles-en à un adulte.
T Solide ou facile à deviner ? | Range chaque mot de passe.
Solide :: Mangue!Bleue47 ; 3Lions_dansent ; Pluie#sur9toits
Facile à deviner :: 123456 ; motdepasse ; ton prénom ; azerty
T Que peut-on dire à un inconnu en ligne ? | Range chaque information.
Je garde pour moi :: mon adresse ; mon école ; mon mot de passe ; ma photo
Je peux le dire :: mon jeu préféré ; mon plat préféré ; un livre que j'aime
R Un danger, un réflexe. | Relie chaque situation à la bonne réaction.
« Tu as gagné un million, clique ! » => Je ne clique pas et je préviens un adulte.
Un inconnu veut me rencontrer. => Je refuse et j'en parle.
On se moque d'un ami en ligne. => Je le soutiens et j'alerte un adulte.
Un fichier inconnu arrive. => Je ne l'ouvre pas : il peut contenir un virus.
T Prends soin de toi et de la machine. | Range chaque habitude.
Bonne habitude :: se tenir droit ; faire une pause ; éclairer la pièce ; garder les boissons loin du clavier
Mauvaise habitude :: coller son visage à l'écran ; jouer toute la nuit ; manger au-dessus du clavier
= ti-ethique Politesse, vérité et droits d'auteur
i Derrière chaque écran, il y a une personne : écris comme tu parlerais en face.
i Un texte, une chanson, une photo ont un auteur : demande la permission et cite son nom.
T Correct ou non ? | Range chaque action.
Correct :: citer le nom de l'auteur ; demander avant de publier une photo ; vérifier avant de partager
Pas correct :: copier un devoir et signer dessus ; publier la photo d'un ami sans son accord ; vendre des films copiés ; insulter sous un faux nom
T Vraie nouvelle ou rumeur ? | Range chaque indice.
Signe d'une fausse nouvelle :: « Partage vite avant qu'on l'efface ! » ; aucune date ni lieu ; une photo d'un autre pays
Signe d'une nouvelle sérieuse :: le nom du journaliste ; plusieurs journaux en parlent ; on cite un document
O Un message étonnant arrive dans le groupe. | Remets les réflexes dans l'ordre.
lire le message en entier > se demander qui l'a écrit > chercher la même nouvelle ailleurs > demander à un adulte > décider de partager ou non
R Des mots pour se défendre. | Relie chaque mot à son sens.
le cyberharcèlement => des insultes répétées en ligne
un virus => un programme qui abîme la machine
le plagiat => copier un auteur sans le dire
une arnaque => un piège pour prendre ton argent
un pseudonyme => un nom choisi pour cacher le sien
@ t07 Programmer
= ti-algorithme Les algorithmes
i Un algorithme est une suite d'instructions dans un ordre précis, comme une recette.
i « Si… alors… sinon » choisit ; « répéter 4 fois » recommence.
O Un algorithme pour faire du thé. | Remets les instructions dans l'ordre.
verser de l'eau dans la casserole > allumer le feu > attendre que l'eau bouille > éteindre le feu > mettre le thé dans l'eau > attendre trois minutes > servir
R « Répéter » évite d'écrire plusieurs fois. | Relie chaque programme à son résultat.
répéter 3 fois : avancer de 2 => avancer de 6
répéter 4 fois : avancer de 5 => avancer de 20
répéter 2 fois : avancer de 3, reculer de 1 => avancer de 4
répéter 5 fois : avancer de 2 => avancer de 10
répéter 3 fois : avancer de 4, reculer de 4 => rester sur place
T « Si la note est au moins 10, alors écrire ADMIS, sinon écrire À REVOIR. » | Range chaque note selon le mot affiché.
ADMIS :: 10 ; 14 ; 18 ; 11
À REVOIR :: 9 ; 4 ; 7 ; 0
T Condition ou répétition ? | Range chaque phrase.
Condition :: S'il pleut, prends un parapluie. ; Si la porte est fermée, frappe. ; Si tu as fini, lève la main.
Répétition :: Saute dix fois. ; Remue pendant trois minutes. ; Copie cinq fois ce mot. ; Frappe jusqu'à ce qu'on ouvre.
= ti-scratch Donner des ordres à un robot
i Dans Scratch, on emboîte des blocs de couleur. Le premier bloc est souvent « quand le drapeau vert est cliqué ».
i Un quart de tour vaut 90 degrés. Quatre quarts de tour font un tour complet.
R Quelle figure dessine le robot ? | Relie chaque programme à la figure.
répéter 4 fois : avancer de 100, tourner de 90° => un carré
répéter 3 fois : avancer de 100, tourner de 120° => un triangle
répéter 6 fois : avancer de 50, tourner de 60° => un hexagone
avancer de 100 => un trait
O Le robot doit prendre une balle et revenir. | Remets les ordres dans l'ordre.
quand le drapeau vert est cliqué > avancer jusqu'à la balle > fermer la pince > faire demi-tour > avancer jusqu'au départ > ouvrir la pince
R Les blocs de Scratch ont des familles. | Relie chaque bloc à sa famille.
avancer de 10 => Mouvement
dire « Bonjour ! » => Apparence
jouer un son => Son
répéter 10 fois => Contrôle
quand le drapeau vert est cliqué => Événements
R Le robot regarde vers le nord. | Relie chaque ordre à la direction où il regarde ensuite.
tourner à droite d'un quart de tour => est
tourner à gauche d'un quart de tour => ouest
faire demi-tour => sud
faire un tour complet => nord
`);
