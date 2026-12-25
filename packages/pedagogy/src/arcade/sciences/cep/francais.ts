/** CEP, CM2 : français. Suit le curriculum officiel du niveau 3 (grammaire, conjugaison, vocabulaire, orthographe, écrit). Phrases et textes écrits pour P2. */
import { fiches } from "./fiches";

export const FRANCAIS = fiches("LANGUE_FRANCAISE", String.raw`
# grammaire : les mots et les groupes
@ f01 Le groupe nominal
= fr-gn-mots De quoi est fait un groupe nominal
i Un groupe nominal contient toujours un nom, le plus souvent avec un déterminant. On peut l'enrichir avec un adjectif ou un complément du nom.
i Pour trouver le nom noyau, enlève tout ce qui peut s'enlever : il reste le nom et son déterminant.
T Dans « les petites pirogues du fleuve », chaque mot a un rôle. | Range chaque mot selon sa nature.
Déterminant :: les ; une ; ce ; notre ; plusieurs ; chaque
Nom :: pirogue ; fleuve ; pêcheur ; village ; marché
Adjectif qualificatif :: petite ; rapide ; vieux ; lourd ; joyeux
T Un groupe nominal peut s'enrichir de deux façons. | Range chaque groupe selon ce qui complète le nom.
Un adjectif :: une robe rouge ; un long voyage ; des mangues mûres ; un chien fidèle ; une vieille case
Un complément du nom :: la maison de Paul ; un sac de riz ; la route du marché ; un pot en terre ; un pagne à fleurs
R Chaque groupe nominal a un seul nom noyau. | Relie chaque groupe à son nom noyau.
le grand marché de Mokolo => marché
les jeunes élèves de ma classe => élèves
un beau pagne bleu => pagne
la première pluie de mars => pluie
notre vieux camion rouge => camion
deux sacs de cacao => sacs
P Les morceaux de ce groupe nominal sont mélangés. | Remets-les dans l'ordre.
les > grandes > cases > du > village
un > vieux > pêcheur > de > Kribi
une > longue > route > de > terre > rouge
la > petite > fille > du chef > du quartier
notre > nouveau > maître > d'école
= fr-gn-fonctions Les fonctions du groupe nominal
i Le sujet fait l'action : pose la question « Qui est-ce qui… ? ». Le COD répond à « quoi ? » ou « qui ? » après le verbe.
i Le complément circonstanciel dit où, quand ou comment. On peut souvent le déplacer ou le supprimer.
T Le groupe entre guillemets peut être sujet, COD ou complément circonstanciel. | Range chaque phrase selon la fonction du groupe entre guillemets.
Sujet :: « Le planteur » récolte le cacao. ; Ce matin, « les élèves » chantent. ; « Ma tante » vend du poisson. ; Au loin gronde « le tonnerre ».
COD :: Awa lave « la vaisselle ». ; Le vent casse « les branches ». ; Nous aimons « ce conte ». ; Paul répare « son vélo ».
Complément circonstanciel :: Il pleut « ce soir ». ; Les poules dorment « dans la cour ». ; Il parle « avec douceur ». ; On joue « après la classe ».
R Un groupe nominal peut occuper plusieurs places dans la phrase. | Relie le groupe entre guillemets à sa fonction.
« Le chasseur » avance sans bruit. => sujet
Le chasseur suit « la piste ». => complément d'objet direct
Il obéit « à son père ». => complément d'objet indirect
Il rentre « à la nuit tombée ». => complément circonstanciel de temps
Il s'arrête « près du puits ». => complément circonstanciel de lieu
Il marche « avec prudence ». => complément circonstanciel de manière
T Pose la bonne question pour trouver la fonction. | Range chaque question.
Elle trouve le sujet :: Qui est-ce qui parle ? ; Qui est-ce qui est tombé ? ; Qu'est-ce qui brille ?
Elle trouve le COD :: Il mange quoi ? ; Elle appelle qui ? ; Tu construis quoi ?
Elle trouve un complément circonstanciel :: Il part quand ? ; Elle travaille où ? ; Ils avancent comment ?
P Les groupes de la phrase sont mélangés. | Remets-les dans l'ordre : sujet, verbe, COD, puis complément circonstanciel.
Le menuisier > fabrique > une table > dans son atelier.
Ma grand-mère > raconte > une légende > chaque soir.
Les pêcheurs > réparent > leurs filets > sur la plage.
Notre équipe > a gagné > le match > hier.
@ f02 Les phrases : types et formes
= fr-phrase-types Les quatre types de phrases
i La phrase déclarative raconte, l'interrogative demande, l'exclamative exprime un sentiment, l'impérative (ou injonctive) donne un ordre ou un conseil.
i Regarde le point final et ce que veut celui qui parle.
T Une phrase peut raconter, demander, s'étonner ou ordonner. | Range chaque phrase selon son type.
Déclarative :: Le car part à six heures. ; Il fait chaud à Garoua. ; Nous habitons près du lac.
Interrogative :: Où vas-tu ? ; As-tu fini ton travail ? ; Combien coûte ce régime ?
Exclamative :: Comme cette chute est belle ! ; Quel but magnifique ! ; Que tu as grandi !
Impérative :: Ferme la porte. ; Lavez-vous les mains. ; Ne traversez pas ici.
R Quatre personnes parlent au marché. | Relie chaque intention à la phrase qui convient.
demander un prix => Combien coûte cet ananas ?
donner un ordre => Pose ce panier ici.
dire son admiration => Comme ces pagnes sont beaux !
donner une information => Les tomates viennent de Foumbot.
donner un conseil => Choisis plutôt celui-là.
T Le signe final dépend du type de la phrase. | Range chaque phrase sous le signe qui manque à la fin.
Point :: Le facteur est passé ; La nuit tombe vite ici ; Mon frère apprend à nager
Point d'interrogation :: Quel âge as-tu ; Est-ce que tu viens ; Pourquoi pleure-t-il
Point d'exclamation :: Quelle belle victoire ; Comme il court vite ; Que c'est haut
P Une question est en morceaux. | Remets les mots dans l'ordre.
Où > habitent > tes > grands-parents ?
Est-ce que > tu > viens > au marché ?
Pourquoi > les > oiseaux > migrent-ils ?
Quand > commence > la > saison > des pluies ?
= fr-phrase-formes Affirmative, négative, interro-négative
i La forme négative encadre le verbe : ne… pas, ne… plus, ne… jamais, ne… rien, ne… personne.
i À la forme interro-négative, on pose une question avec une négation : « N'as-tu pas faim ? »
T Une phrase peut dire oui, dire non, ou demander avec une négation. | Range chaque phrase selon sa forme.
Affirmative :: Il mange du taro. ; Elle voyage souvent. ; Tu as raison. ; Nous sommes prêts.
Négative :: Il ne mange rien. ; Elle ne voyage jamais. ; Tu n'as plus peur. ; Personne ne répond.
Interro-négative :: N'as-tu pas froid ? ; Ne vient-il pas ? ; N'est-ce pas ton cahier ? ; Ne mangez-vous jamais ?
R La phrase négative contredit la phrase affirmative. | Relie chaque phrase à son contraire.
Il a tout vu. => Il n'a rien vu.
Tout le monde chante. => Personne ne chante.
Il pleut toujours ici. => Il ne pleut jamais ici.
Elle est encore malade. => Elle n'est plus malade.
Tu as faim. => Tu n'as pas faim.
Il a déjà mangé. => Il n'a pas encore mangé.
T Dans une phrase négative écrite, il faut les deux parties de la négation. | Range chaque phrase.
Négation bien écrite :: Je ne sais pas. ; Il n'écoute jamais. ; On n'entend rien. ; Nous ne partons plus.
Il manque « ne » ou « n' » :: Je sais pas. ; Il écoute jamais. ; On entend rien. ; Nous partons plus.
P La phrase négative est en morceaux. | Remets les mots dans l'ordre.
Je > ne > bois > jamais > d'eau sale.
Il > n' > y a > plus > de riz.
Les > enfants > ne > jouent > pas > sur > la route.
Nous > n' > avons > vu > personne > au marché.
@ f03 Voix active et voix passive
= fr-voix Reconnaître la voix active et la voix passive
i À la voix active, le sujet fait l'action. À la voix passive, le sujet la subit ; celui qui agit devient complément d'agent, introduit par « par » ou « de ».
i Au passif, le verbe se conjugue avec être et un participe passé. Attention : « il est parti » est à la voix active.
T Demande-toi si le sujet fait l'action ou s'il la subit. | Range chaque phrase selon sa voix.
Voix active :: Le chat attrape la souris. ; Le maçon bâtit le mur. ; Ils sont partis tôt. ~ « Partir » se conjugue avec être, mais le sujet fait l'action. ; La pluie arrose les champs. ; Elle est venue seule. ~ « Venir » se conjugue avec être, mais le sujet fait l'action.
Voix passive :: La souris est attrapée par le chat. ; Le mur est bâti par le maçon. ; Le champ est arrosé par la pluie. ; Les notes sont lues par le directeur. ; Il est aimé de tous.
R Le complément d'agent est celui qui fait vraiment l'action. | Relie chaque phrase au complément d'agent.
La case est construite par les voisins. => par les voisins
Le but est marqué par le capitaine. => par le capitaine
La lettre est écrite par ma sœur. => par ma sœur
Le maître est respecté de ses élèves. => de ses élèves
Le manioc est râpé par la machine. => par la machine
T Tous ces verbes utilisent « être ». Un seul groupe est au passif. | Range chaque phrase.
Passif :: Le pont est détruit par la crue. ; La viande est coupée par le boucher. ; Les élèves sont félicités par le maire. ; La route est goudronnée par les ouvriers.
Actif, passé composé avec être :: Le car est arrivé. ; Les filles sont sorties. ; Il est tombé du manguier. ; Nous sommes revenus à pied.
P La phrase passive est en morceaux. | Remets-les dans l'ordre.
Le repas > est préparé > par > mon père.
Les arbres > sont plantés > par > les élèves > du village.
La finale > est regardée > par > tout > le quartier.
Le blessé > est soigné > par > une infirmière.
= fr-voix-changer Passer d'une voix à l'autre
i Pour passer au passif : le COD devient sujet, le verbe se met avec être au même temps, le sujet devient complément d'agent.
i Garde le temps : « mange » donne « est mangé », « mangeait » donne « était mangé », « mangera » donne « sera mangé ».
R Le sens reste le même, la voix change. | Relie chaque phrase active à sa phrase passive.
Le chien mord le voleur. => Le voleur est mordu par le chien.
Le voleur mord le chien. => Le chien est mordu par le voleur.
La crue emporta le pont. => Le pont fut emporté par la crue.
La crue emportera le pont. => Le pont sera emporté par la crue.
La crue emportait le pont. => Le pont était emporté par la crue.
La crue a emporté le pont. => Le pont a été emporté par la crue.
R Le verbe change de voix, mais garde son temps. | Relie chaque verbe actif au verbe passif du même temps.
il lave (présent) => il est lavé
il lavait (imparfait) => il était lavé
il lavera (futur) => il sera lavé
il a lavé (passé composé) => il a été lavé
il lava (passé simple) => il fut lavé
T Regarde l'auxiliaire être : il donne le temps du verbe passif. | Range chaque verbe passif selon son temps.
Présent :: est vendu ; sont cueillis ; est réparée
Imparfait :: était vendu ; étaient cueillis ; était réparée
Futur :: sera vendu ; seront cueillis ; sera réparée
O Pour mettre une phrase active au passif, on suit toujours le même chemin. | Remets les étapes dans l'ordre.
trouver le verbe et son temps > trouver le COD > mettre ce COD à la place du sujet > conjuguer être au temps du verbe > ajouter le participe passé et l'accorder > écrire « par » et l'ancien sujet
@ f04 Le groupe verbal et ses compléments
= fr-gv Le groupe verbal
i Le groupe verbal contient le verbe et ce qui le complète. Il dit ce que fait le sujet ou comment il est.
i Avec un verbe d'état (être, paraître, sembler, devenir, rester), le mot qui suit est attribut du sujet et s'accorde avec lui.
T Coupe chaque phrase en deux : de qui parle-t-on ? qu'est-ce qu'on en dit ? | Range chaque groupe.
Groupe nominal sujet :: Le vieux forgeron ; Mes deux cousines ; Le train de Ngaoundéré ; Cette mangue ; Les arbres du parc
Groupe verbal :: frappe le fer chaud ; est très mûre ; dorment sous la véranda ; perdent leurs feuilles ; roule toute la nuit
R Le sujet et le groupe verbal doivent s'accorder et avoir du sens. | Relie chaque sujet au bon groupe verbal.
Les abeilles => butinent les fleurs.
Le boulanger => pétrit la pâte.
Tu => révises ta leçon.
Nous => traversons la rivière.
La lune => éclaire le chemin.
Je => range mes cahiers.
T Après un verbe d'action, on trouve un COD ; après un verbe d'état, un attribut. | Range chaque phrase selon les mots entre guillemets.
COD :: Il porte « un seau ». ; Elle cueille « des oranges ». ; Le juge écoute « le témoin ». ; Nous lisons « un conte ».
Attribut du sujet :: Il est « courageux ». ; Elle devient « médecin ». ; Le ciel semble « menaçant ». ; Nous restons « calmes ».
P Le groupe verbal est en morceaux. | Remets la phrase dans l'ordre.
Le potier > façonne > une jarre > avec ses mains.
Ma sœur > est devenue > une grande > athlète.
Les singes > sautent > de > branche > en branche.
Ce fruit > semble > encore > trop vert.
= fr-cod-coi COD ou COI ?
i Le COD est relié directement au verbe. Le COI est relié par une préposition, « à » ou « de » : obéir à, parler de, se souvenir de.
i Pose la question : « il voit quoi ? » donne un COD, « il pense à quoi ? » donne un COI.
T Regarde s'il y a une préposition entre le verbe et son complément. | Range les groupes entre guillemets.
COD :: Il aide « son voisin ». ; Tu as perdu « ta gomme ». ; Le vent pousse « la pirogue ». ; J'attends « le car ».
COI :: Il obéit « à sa mère ». ; Je me souviens « de ce jour ». ; Elle téléphone « à son oncle ». ; Nous parlons « de la récolte ».
R Le pronom remplace un complément pour éviter de le répéter. | Relie chaque phrase à la même phrase avec un pronom.
Je vois Paul. => Je le vois.
Je parle à Paul. => Je lui parle.
Je vois mes amis. => Je les vois.
Je parle à mes amis. => Je leur parle.
Je parle de mon voyage. => J'en parle.
Je pense à mon voyage. => J'y pense.
T Certains verbes demandent « à », d'autres « de », d'autres rien du tout. | Range chaque verbe.
Sans préposition :: manger ; construire ; attraper ; écouter
Avec « à » :: obéir ; ressembler ; nuire ; succéder
Avec « de » :: se moquer ; dépendre ; se souvenir ; avoir besoin
P Les morceaux sont mélangés. | Remets la phrase dans l'ordre.
Le caissier > rend > la monnaie > au client.
Elle > offre > un pagne > à sa grand-mère.
Nous > écrivons > une lettre > à notre > correspondant.
Le guide > montre > le chemin > aux voyageurs.
# grammaire : relier les idées
@ f05 Les pronoms
= fr-pronoms-indefinis Les pronoms indéfinis
i Un pronom indéfini désigne quelqu'un ou quelque chose sans dire exactement qui ou quoi : on, quelqu'un, personne, tout, rien, chacun, plusieurs, certains.
i « Chacun », « personne », « rien » et « on » demandent un verbe au singulier.
T « Plusieurs » suivi d'un nom est un déterminant ; seul, c'est un pronom. | Range chaque phrase selon le mot entre guillemets.
Pronom indéfini :: « Plusieurs » sont absents. ; « Quelqu'un » frappe. ; « Chacun » porte son sac. ; « Tout » est prêt. ; « Certains » rient.
Déterminant indéfini :: « Plusieurs » élèves sont absents. ; « Chaque » élève porte son sac. ; « Certains » enfants rient. ; « Quelques » mangues restent. ; « Aucun » car ne passe.
R Choisis le pronom qui donne un sens à la phrase. | Relie chaque phrase au pronom qui manque.
La salle est vide : … n'est venu. => personne
On sonne : … attend dehors. => quelqu'un
Le panier est vide : il ne reste … => rien
Les dix élèves ont reçu … un cahier. => chacun
Rien n'est perdu, … va bien. => tout
T Le verbe s'accorde avec le pronom indéfini sujet. | Range chaque pronom.
Verbe au singulier :: chacun ; personne ; rien ; on ; quelqu'un
Verbe au pluriel :: plusieurs ; certains ; quelques-uns ; la plupart ; beaucoup
P La phrase est en morceaux. | Remets les mots dans l'ordre.
Chacun > doit > ranger > sa place.
Quelqu'un > a oublié > son > parapluie > ici.
Certains > aiment > la pluie, > d'autres > le soleil.
Personne > ne connaît > la réponse > à cette énigme.
= fr-pronoms-relatifs Les pronoms relatifs
i Le pronom relatif relie deux phrases et remplace un nom : qui (sujet), que (COD), où (lieu ou temps), dont (avec « de »).
i Remplace le pronom par son antécédent pour trouver sa fonction : « le garçon qui court » : le garçon court.
R Le pronom relatif dépend de sa fonction dans la phrase. | Relie chaque phrase au pronom qui manque.
Le car … part à midi est plein. => qui
Le gâteau … tu manges est bon. => que
La ville … je suis né est Buea. => où
L'ami … je parle habite Édéa. => dont
La chaise sur … il s'assoit est cassée. => laquelle
T « Qui » est sujet du verbe qui suit ; « que » est COD. | Range chaque phrase sous le pronom qui manque.
qui :: Le chien … aboie est à Issa. ; Voici le tailleur … coud vite. ; J'aime les fruits … sont mûrs. ; La dame … chante est ma mère.
que :: Le chien … j'entends est loin. ; Voici le pagne … tu voulais. ; J'aime le conte … tu racontes. ; La dame … je salue est ma tante.
R L'antécédent est le nom remplacé par le pronom relatif. | Relie chaque phrase à l'antécédent du pronom.
Le lac qui dort au nord est immense. => le lac
J'ai lu le livre que Rose m'a prêté. => le livre
La rue où il habite est calme. => la rue
L'outil dont il se sert est neuf. => l'outil
Les pilotes qui gagnent sont fêtés. => les pilotes
P Deux idées sont réunies par un pronom relatif. | Remets la phrase dans l'ordre.
La maison > que > je dessine > a un toit rouge.
Le joueur > qui > a marqué > est fatigué.
Le village > où > vit mon oncle > est loin.
L'arbre > dont > les feuilles tombent > est un fromager.
@ f06 Les conjonctions
= fr-coordination Les conjonctions de coordination
i Mais, ou, et, donc, or, ni, car : ces sept mots relient deux mots ou deux propositions de même rôle.
i « Et » ajoute, « mais » oppose, « ou » propose un choix, « car » donne la cause, « donc » donne la conséquence, « ni » ajoute une négation.
R Chaque conjonction donne un sens différent. | Relie chaque conjonction à ce qu'elle exprime.
et => une addition
mais => une opposition
ou => un choix
car => une cause
donc => une conséquence
ni => une addition dans une phrase négative
R Trouve le lien entre les deux idées. | Relie chaque phrase à la conjonction qui manque.
Il est petit … il court très vite. => mais
Il pleut, … je prends mon parapluie. => donc
Je reste au lit … je suis malade. => car
Veux-tu du riz … du plantain ? => ou
Il n'aime … le thé ni le café. => ni
Un … un font deux. => et
T « Car » annonce la cause, « donc » annonce la conséquence. | Range chaque phrase sous le mot qui manque.
car :: Il est puni, … il a menti. ; La lampe s'éteint, … il n'y a plus de pétrole. ; Je cours, … je suis en retard. ; Elle sourit, … elle a réussi.
donc :: Il a menti, … il est puni. ; Il n'y a plus de pétrole, … la lampe s'éteint. ; Je suis en retard, … je cours. ; Elle a réussi, … elle sourit.
T Homophones : « ou » propose un choix, « où » indique le lieu ; « et » relie, « est » est un verbe. | Range chaque phrase.
La conjonction convient :: du thé ou du lait ; Paul et Awa ; lundi ou mardi ; un crayon et une gomme
Il faut un autre mot (où, est) :: la ville … je vais ; il … malade ; d'… viens-tu ? ; le ciel … gris
= fr-subordination Les conjonctions de subordination
i Quand, lorsque, puisque, parce que, si, comme, que, afin que, bien que : ces mots introduisent une proposition subordonnée.
i Demande-toi ce que la conjonction exprime : le temps, la cause, le but, la condition ou l'opposition.
T Les sept conjonctions de coordination tiennent dans « Mais où est donc Ornicar ? ». Les autres subordonnent. | Range chaque conjonction.
Coordination :: mais ; ou ; et ; donc ; or ; ni ; car
Subordination :: quand ; lorsque ; puisque ; parce que ; afin que ; si ; bien que
R Chaque conjonction de subordination exprime un lien. | Relie chaque conjonction à son sens.
lorsque => le temps
parce que => la cause
afin que => le but
si => la condition
bien que => l'opposition
si bien que => la conséquence
R Complète la phrase selon le sens. | Relie chaque début à la suite qui convient.
Nous rentrerons => dès que la pluie cessera.
Il ne vient pas => parce qu'il a la fièvre.
Je parle fort => afin que tous m'entendent.
Tu réussiras => si tu travailles.
Il continue => bien qu'il soit fatigué.
T Cherche si la subordonnée dit quand ou pourquoi. | Range chaque phrase.
Le temps :: Il chante quand il travaille. ; Pendant qu'elle cuisine, je lis. ; Lorsque la cloche sonne, on sort. ; Dès que le jour se lève, il part.
La cause :: Il rit parce qu'il est heureux. ; Puisque tu insistes, je viens. ; Comme il pleuvait, on est restés. ; Il dort parce qu'il a couru.
@ f07 Les adverbes
= fr-adverbes Reconnaître les adverbes
i Un adverbe est invariable. Il change le sens d'un verbe, d'un adjectif ou d'un autre adverbe.
i Il répond à une question : comment ? (manière), où ? (lieu), quand ? (temps), combien ? (quantité).
T L'adverbe précise comment, où, quand ou combien. | Range chaque adverbe.
Manière :: doucement ; vite ; bien ; prudemment
Lieu :: ici ; là-bas ; dehors ; loin
Temps :: hier ; bientôt ; toujours ; demain
Quantité :: beaucoup ; peu ; trop ; assez
T Un adverbe ne prend jamais la marque du pluriel ni du féminin. | Range chaque mot.
Adverbe, invariable :: souvent ; très ; lentement ; ailleurs ; jamais
Adjectif, il s'accorde :: lent ; joyeux ; lointain ; fréquent ; prudent
R L'adverbe répond à une question. | Relie chaque phrase à la question à laquelle répond l'adverbe.
Il marche lentement. => Il marche comment ?
Il dort dehors. => Il dort où ?
Il viendra demain. => Il viendra quand ?
Il mange beaucoup. => Il mange combien ?
P La phrase est en morceaux. | Remets les mots dans l'ordre.
Hier, > il > a > beaucoup > plu.
Les > enfants > jouent > joyeusement > dehors.
Nous > arriverons > bientôt > là-bas.
Elle > parle > toujours > très > doucement.
= fr-adverbes-sens Le bon adverbe au bon endroit
i Remplace un groupe de mots par un adverbe de même sens : « avec courage » devient « courageusement ».
i Les adverbes de négation (ne… pas, jamais, plus) changent toute la phrase.
R Un seul adverbe peut remplacer tout un groupe. | Relie chaque groupe à l'adverbe de même sens.
avec courage => courageusement
sans bruit => silencieusement
avec patience => patiemment
en ce moment => maintenant
de temps en temps => parfois
en très grand nombre => énormément
R Deux adverbes peuvent avoir un sens contraire. | Relie chaque adverbe à son contraire.
vite => lentement
dedans => dehors
toujours => jamais
beaucoup => peu
hier => demain
près => loin
T L'adverbe de négation nie, l'adverbe d'affirmation confirme, l'adverbe de doute hésite. | Range chaque adverbe.
Affirmation :: oui ; certainement ; bien sûr ; assurément
Négation :: non ; ne… jamais ; ne… plus ; ne… guère
Doute :: peut-être ; probablement ; sans doute ; éventuellement
O Ces adverbes disent combien de fois une chose arrive. | Range-les du moins souvent au plus souvent.
jamais > rarement > parfois > souvent > toujours
@ f08 Les propositions
= fr-proposition Compter les propositions
i Une proposition se construit autour d'un verbe conjugué. Compte les verbes conjugués : tu as le nombre de propositions.
i La proposition indépendante se suffit à elle-même : elle ne dépend d'aucune autre.
T Une phrase simple a un seul verbe conjugué, une phrase complexe en a plusieurs. | Range chaque phrase.
Phrase simple :: Le soleil se lève tôt. ; Mon père répare la moto. ; Les élèves veulent jouer. ~ « Jouer » est à l'infinitif : il ne compte pas. ; Au marché, on trouve de tout.
Phrase complexe :: Le soleil se lève et le coq chante. ; Je crois qu'il pleut. ; Il rit quand il joue. ; Prends le sac que j'ai laissé.
T Compte seulement les verbes conjugués. | Range chaque phrase selon son nombre de propositions.
Une proposition :: Awa veut acheter du pain. ; Le vent souffle fort ce soir. ; Nous allons partir.
Deux propositions :: Il tombe et se relève. ; Je sais que tu viens. ; Il part car il est tard.
Trois propositions :: Il entre, salue et s'assoit. ; Je pense qu'il dort car il ronfle. ; Quand il pleut, je lis et je dors.
R Des propositions indépendantes peuvent être juxtaposées ou coordonnées. | Relie chaque phrase à la bonne explication.
Il pleut, la rue est vide. => deux indépendantes séparées par une virgule
Il pleut et la rue est vide. => deux indépendantes reliées par une conjonction
Il pleut. => une seule indépendante
Je sors quand il pleut. => une principale et une subordonnée
P Deux propositions coordonnées sont mélangées. | Remets la phrase dans l'ordre.
La cloche > sonne > et > les élèves > sortent.
Il est tard, > mais > le marché > est > encore ouvert.
Le maçon > monte > le mur, > puis > il pose > le toit.
= fr-principale Principale et subordonnée
i La principale commande ; la subordonnée dépend d'elle et commence par un mot de liaison : que, qui, quand, si, parce que…
i Essaie de lire la proposition toute seule. Si elle n'a pas de sens complet, elle est subordonnée.
T Dans une phrase complexe, une proposition commande l'autre. | Range chaque proposition.
Principale :: Je resterai ici ; Nous étions heureux ; Le maître explique ; Tu verras la mer ; Il a rangé ses outils
Subordonnée :: quand tu viendras ; parce qu'il pleut ; si tu montes là-haut ; que tu m'as donné ; lorsque la nuit tombe
R Chaque principale attend sa subordonnée. | Relie chaque principale à la subordonnée qui la complète.
Le malade guérira => s'il prend ses médicaments.
La mère s'inquiète => quand son fils tarde.
Le livre est celui => que je cherchais.
Le chef a annoncé => que la fête aurait lieu.
Voici la source => où nous puisons l'eau.
R Le mot subordonnant ouvre la subordonnée. | Relie chaque phrase à son mot subordonnant.
Je crois que tu dis vrai. => que
Il viendra si on l'invite. => si
Elle chante pendant qu'elle coud. => pendant que
On dort parce qu'on est las. => parce que
La vache qui broute est à lui. => qui
P La phrase complexe est en morceaux. | Remets-la dans l'ordre : principale puis subordonnée.
Nous > planterons > quand > les pluies > reviendront.
Le médecin > dit > que > tu > dois > te reposer.
Il > a gagné > parce qu' > il > s'entraîne.
@ f09 Analyser une phrase complexe
= fr-relative Subordonnée relative ou conjonctive
i La relative complète un nom et commence par qui, que, dont, où. La conjonctive complète un verbe et commence par une conjonction : que, quand, parce que, si…
i « Que » piège : après un nom, il est pronom relatif ; après un verbe, il est conjonction.
T Regarde ce qui se trouve juste avant : un nom ou un verbe ? | Range chaque phrase selon la subordonnée.
Relative (elle complète un nom) :: Le bus qui arrive est vide. ; Le chant que j'écoute est gai. ; La cour où je joue est grande. ; Voici l'ami dont je parle.
Conjonctive (elle complète un verbe) :: Je crois qu'il arrive. ; Il sait que tu chantes. ; Elle dort quand il pleut. ; Je viendrai si je peux.
T « Que » peut être pronom relatif ou conjonction. | Range chaque phrase selon « que ».
Pronom relatif :: le fruit que tu manges ; la route que nous suivons ; le jeu que je préfère ; les notes que j'ai eues
Conjonction :: je pense que tu as raison ; il faut que tu dormes ; elle dit que tout va bien ; on sait que la Terre tourne
R La relative apporte la même précision qu'un adjectif. | Relie chaque relative à l'adjectif de même sens.
un enfant qui obéit => obéissant
une eau qu'on peut boire => potable
un travail qui fatigue => fatigant
un homme qui ne parle pas => muet
une plante qui se mange => comestible
une écriture qu'on peut lire => lisible
P La phrase contient une subordonnée relative. | Remets-la dans l'ordre.
Le paysan > qui > possède > ce champ > cultive > du mil.
Les poissons > que > nous > pêchons > sont > petits.
La forêt > où > vivent > les gorilles > est > protégée.
= fr-analyse Les fonctions des subordonnées
i La relative est complément de l'antécédent. La conjonctive avec « que » est souvent COD. Les autres conjonctives sont compléments circonstanciels.
i Pour analyser : trouve les verbes conjugués, sépare les propositions, nomme chacune, puis donne sa fonction.
R La subordonnée a une fonction, comme un groupe nominal. | Relie chaque subordonnée entre guillemets à sa fonction.
Je veux « que tu réussisses ». => COD du verbe
Le chien « qui aboie » a faim. => complément de l'antécédent
« Quand il fait nuit », on allume. => complément circonstanciel de temps
Il pleure « parce qu'il est seul ». => complément circonstanciel de cause
Je note « afin que tu te souviennes ». => complément circonstanciel de but
« Si tu cours », tu l'auras. => complément circonstanciel de condition
O L'analyse logique suit toujours le même chemin. | Remets les étapes dans l'ordre.
lire toute la phrase > souligner les verbes conjugués > entourer les mots de liaison > séparer les propositions > donner la nature de chaque proposition > donner la fonction de chaque subordonnée
T Range les propositions selon leur nature. | Range chaque proposition de la phrase « Le vent se lève, mais le pêcheur qui connaît la mer sait qu'il rentrera. » et des autres exemples.
Indépendante ou principale :: Le vent se lève ; mais le pêcheur sait ; La fête commence ; Tout le monde danse
Subordonnée relative :: qui connaît la mer ; dont il est fier ; où nous vivons ; que tu as cueillie
Subordonnée conjonctive :: qu'il rentrera ; parce qu'il fait beau ; lorsque le jour baisse ; si le temps le permet
T Demande-toi à quelle question répond la subordonnée. | Range chaque phrase.
Quand ? :: Il arrive quand on dîne. ; Dès qu'il sonne, j'ouvre. ; Je lis avant que tu dormes.
Pourquoi ? :: Il tousse parce qu'il fume. ; Puisqu'il est tard, partons. ; Comme il a soif, il boit.
À quelle condition ? :: Si tu veux, viens. ; Tu gagneras si tu t'entraînes. ; Je sors à condition que tu m'accompagnes.
# conjugaison
@ f10 Le verbe
= fr-verbe-groupes Les trois groupes de verbes
i Premier groupe : infinitif en -er, sauf aller. Deuxième groupe : infinitif en -ir avec « -issons » (nous finissons). Troisième groupe : tous les autres.
i Pour un verbe en -ir, conjugue avec « nous » : si tu entends « -issons », il est du deuxième groupe.
T Le groupe se trouve grâce à l'infinitif et à « nous ». | Range chaque verbe dans son groupe.
1er groupe :: chanter ; manger ; appeler ; jeter
2e groupe :: finir ; grandir ; choisir ; obéir
3e groupe :: partir ; aller ~ Aller finit par -er, mais il est irrégulier. ; prendre ; voir ; courir
R L'infinitif est le nom du verbe. | Relie chaque verbe conjugué à son infinitif.
nous allons => aller
ils sont => être
elle a => avoir
tu fais => faire
je veux => vouloir
vous venez => venir
il sait => savoir
T Ces verbes finissent tous en -ir. | Range chaque verbe selon ce qu'on entend avec « nous ».
Avec « -issons » (2e groupe) :: rougir ; punir ; bâtir ; réfléchir ; remplir
Sans « -issons » (3e groupe) :: dormir ; sortir ; mentir ; servir ; mourir
T Un verbe conjugué se coupe en radical et terminaison. | Range chaque forme selon sa terminaison.
Terminaison -ons :: nous parlons ; nous rions ; nous vendons
Terminaison -ez :: vous parlez ; vous riez ; vous vendez
Terminaison -ent :: ils parlent ; ils rient ; elles crient
= fr-verbe-etat Verbes d'action et verbes d'état
i Le verbe d'action dit ce que fait le sujet. Le verbe d'état dit comment il est : être, paraître, sembler, devenir, demeurer, rester, avoir l'air.
i Remplace le verbe par « être » : si la phrase garde son sens, c'est un verbe d'état.
T Le sujet agit-il, ou dit-on comment il est ? | Range chaque phrase.
Verbe d'action :: Le forgeron frappe. ; Elle grimpe à l'arbre. ; Tu lances la balle. ; Il arrose le jardin.
Verbe d'état :: Le forgeron est fort. ; Elle paraît fatiguée. ; Tu deviens grand. ; Il semble content.
T « Rester » et « demeurer » peuvent changer de sens. | Range chaque phrase.
Le verbe dit comment est le sujet :: Il reste calme. ; La mer demeure agitée. ; Elle a l'air triste. ; Le lait est devenu aigre.
Le verbe dit où est ou ce que fait le sujet :: Il reste à la maison. ; Il demeure à Maroua. ; Elle regarde le match. ; Le lait déborde.
R Le verbe change selon sa forme. | Relie chaque forme à ce qu'elle est.
chanter => infinitif
chantant => participe présent
chanté => participe passé
nous chantons => forme conjuguée au présent
nous chanterons => forme conjuguée au futur
T Certains verbes ont besoin d'un COD, d'autres non. | Range chaque verbe.
Il peut avoir un COD :: casser ; lire ; porter ; vendre
Il n'a jamais de COD :: naître ; tomber ~ On dit « faire tomber quelque chose ». ; arriver ; mourir
@ f11 Les temps simples de l'indicatif
= fr-present-futur Présent et futur
i Au futur, on ajoute -ai, -as, -a, -ons, -ez, -ont à l'infinitif : je parlerai, tu finiras.
i Au présent, un verbe du 1er groupe prend -e, -es, -e, -ons, -ez, -ent.
R Conjugue le verbe au futur. | Relie chaque phrase à la bonne forme.
Demain, je (finir) mon devoir. => finirai
Demain, tu (aller) au champ. => iras
Demain, elle (être) guérie. => sera
Demain, nous (avoir) congé. => aurons
Demain, vous (venir) chez moi. => viendrez
Demain, ils (faire) la fête. => feront
R Conjugue le verbe au présent. | Relie chaque phrase à la bonne forme.
Maintenant, je (prendre) le car. => prends
Maintenant, tu (jeter) la balle. => jettes
Maintenant, il (vouloir) dormir. => veut
Maintenant, nous (manger). => mangeons
Maintenant, vous (dire) la vérité. => dites
Maintenant, ils (aller) à l'école. => vont
T Le temps se voit à la terminaison. | Range chaque forme.
Présent :: je crois ; tu balaies ; nous plaçons ; ils tiennent ; vous faites
Futur :: je croirai ; tu balaieras ; nous placerons ; ils tiendront ; vous ferez
T Fautes fréquentes au présent. | Range chaque forme.
Bien écrit :: tu chantes ; il finit ; nous rangeons ; vous dites ; ils veulent ; je peux
Mal écrit :: tu chante ~ Avec « tu », on écrit -es : tu chantes. ; il finie ~ On écrit : il finit. ; nous rangons ~ Il faut un e devant -ons : nous rangeons. ; vous disez ~ On écrit : vous dites. ; ils veules ~ On écrit : ils veulent. ; je peut ~ On écrit : je peux.
= fr-imparfait-ps Imparfait et passé simple
i L'imparfait décrit ou dit une habitude : -ais, -ais, -ait, -ions, -iez, -aient. Le passé simple raconte une action soudaine et terminée.
i Au passé simple : il chanta, il finit, il prit, il courut, il vint ; ils chantèrent, ils finirent, ils prirent, ils coururent, ils vinrent.
T L'imparfait plante le décor, le passé simple fait avancer l'histoire. | Range chaque forme.
Imparfait :: il marchait ; nous allions ; tu finissais ; ils voyaient ; j'avais
Passé simple :: il marcha ; nous allâmes ; tu finis soudain ; ils virent ; j'eus
R Conjugue le verbe au passé simple. | Relie chaque phrase à la bonne forme.
Soudain, le lion (rugir). => rugit
Soudain, l'enfant (tomber). => tomba
Soudain, il (courir) vers la case. => courut
Soudain, elle (venir) m'aider. => vint
Soudain, ils (prendre) la fuite. => prirent
Soudain, les singes (crier). => crièrent
R Conjugue le verbe à l'imparfait. | Relie chaque phrase à la bonne forme.
Autrefois, je (manger) des goyaves. => mangeais
Autrefois, tu (être) petit. => étais
Autrefois, il (commencer) tôt. => commençait
Autrefois, nous (jouer) aux billes. => jouions
Autrefois, vous (faire) du feu. => faisiez
Autrefois, elles (piler) le mil. => pilaient
T Description et habitude, ou action soudaine ? | Range chaque phrase selon le temps qui convient au verbe entre parenthèses.
Imparfait :: Chaque matin, il (puiser) l'eau. ; La forêt (être) sombre. ; Tous les ans, on (fêter) la récolte. ; Il (faire) chaud ce jour-là.
Passé simple :: Tout à coup, un éclair (déchirer) le ciel. ; Alors, il (se lever) d'un bond. ; Soudain, la branche (casser). ; À cet instant, elle (crier).
@ f12 Les temps composés de l'indicatif
= fr-passe-compose Passé composé et plus-que-parfait
i Un temps composé a deux parties : l'auxiliaire avoir ou être, et le participe passé.
i Passé composé : auxiliaire au présent (j'ai mangé). Plus-que-parfait : auxiliaire à l'imparfait (j'avais mangé).
T Regarde le temps de l'auxiliaire. | Range chaque forme.
Passé composé :: j'ai vu ; tu es parti ; il a plu ; nous avons ri ; elles sont nées
Plus-que-parfait :: j'avais vu ; tu étais parti ; il avait plu ; nous avions ri ; elles étaient nées
T Les verbes de mouvement comme aller, venir, partir se conjuguent avec être. | Range chaque verbe selon son auxiliaire au passé composé.
Avoir :: manger ; courir ; dormir ; finir ; marcher
Être :: aller ; venir ; naître ; arriver ; se laver
R Conjugue au passé composé. | Relie chaque phrase à la bonne forme.
Hier, je (prendre) le train. => ai pris
Hier, tu (aller) à Limbé. => es allé
Hier, il (pleuvoir). => a plu
Hier, nous (faire) un gâteau. => avons fait
Hier, vous (écrire) une lettre. => avez écrit
Hier, ils (venir) nous voir. => sont venus
R Chaque infinitif a son participe passé. | Relie chaque verbe à son participe passé.
mettre => mis
ouvrir => ouvert
boire => bu
lire => lu
peindre => peint
vivre => vécu
devoir => dû
= fr-futur-anterieur Futur antérieur et passé antérieur
i Futur antérieur : auxiliaire au futur (j'aurai fini). Il dit ce qui sera terminé avant une autre action future.
i Passé antérieur : auxiliaire au passé simple (il eut fini, il fut parti). Il dit ce qui s'est terminé juste avant une action au passé simple.
T Le temps de l'auxiliaire donne le nom du temps composé. | Range chaque forme.
Passé composé :: il a fini ; elle est sortie ; ils ont bu
Plus-que-parfait :: il avait fini ; elle était sortie ; ils avaient bu
Passé antérieur :: il eut fini ; elle fut sortie ; ils eurent bu
Futur antérieur :: il aura fini ; elle sera sortie ; ils auront bu
R Chaque temps composé correspond à un temps simple. | Relie chaque temps simple au temps composé formé avec lui.
présent de l'auxiliaire => passé composé
imparfait de l'auxiliaire => plus-que-parfait
passé simple de l'auxiliaire => passé antérieur
futur simple de l'auxiliaire => futur antérieur
R Deux actions futures : l'une se termine avant l'autre. | Relie chaque phrase à la forme qui manque.
Quand tu (finir), tu sortiras. => auras fini
Dès qu'il (manger), il partira. => aura mangé
Lorsque nous (arriver), il dormira. => serons arrivés
Quand elles (partir), je pleurerai. => seront parties
Dès que j' (lire) la lettre, je répondrai. => aurai lu
T Temps simple ou temps composé ? | Range chaque forme.
Temps simple (un seul mot) :: il viendra ; nous étions ; elles prirent ; je pars
Temps composé (deux mots) :: il sera venu ; nous avions été ; elles eurent pris ; je suis parti
@ f13 L'impératif et le conditionnel
= fr-imperatif L'impératif
i L'impératif donne un ordre, un conseil ou une interdiction. Il n'a que trois personnes et pas de sujet : chante, chantons, chantez.
i À la 2e personne du singulier, les verbes en -er ne prennent pas de s : « range ta chambre », sauf devant « en » et « y » : « vas-y », « manges-en ».
R Donne l'ordre à la personne indiquée. | Relie chaque verbe à sa forme à l'impératif.
être (tu) => sois
avoir (tu) => aie
aller (tu) => va
finir (vous) => finissez
faire (vous) => faites
savoir (vous) => sachez
prendre (nous) => prenons
T Pas de sujet : c'est l'impératif. | Range chaque phrase.
Impératif :: Range tes cahiers. ; Soyez prudents. ; Allons au marché. ; Ne bouge pas.
Indicatif :: Tu ranges tes cahiers. ; Vous êtes prudents. ; Nous allons au marché. ; Tu ne bouges pas.
T Le s final se place seulement là où il faut. | Range chaque ordre.
Bien écrit :: Mange ta soupe. ; Finis ton devoir. ; Écoute-moi. ; Vas-y vite. ; Prends ton sac.
Mal écrit :: Manges ta soupe. ~ Verbe en -er à l'impératif : pas de s. ; Fini ton devoir. ~ On écrit : finis. ; Écoutes-moi. ~ Verbe en -er : pas de s. ; Va-y vite. ~ Devant « y », on ajoute un s : vas-y. ; Prend ton sac. ~ On écrit : prends.
R L'impératif passé dit ce qui doit être terminé. | Relie chaque forme de l'impératif présent à l'impératif passé.
finis => aie fini
finissons => ayons fini
finissez => ayez fini
pars => sois parti
partez => soyez partis
= fr-conditionnel Le conditionnel
i Le conditionnel dit ce qui arriverait à une condition : « Si j'avais des ailes, je volerais. » Terminaisons : -rais, -rais, -rait, -rions, -riez, -raient.
i Conditionnel passé, 1re forme : auxiliaire au conditionnel (j'aurais aimé). 2e forme : j'eusse aimé.
T Futur en -rai, conditionnel en -rais : écoute et regarde le s. | Range chaque forme.
Futur :: je partirai ; tu seras ; il aura ; nous verrons ; ils iront
Conditionnel présent :: je partirais ; tu serais ; il aurait ; nous verrions ; ils iraient
R Avec « si » et l'imparfait, l'autre verbe se met au conditionnel présent. | Relie chaque début à la suite correcte.
Si j'étais riche, => je bâtirais une école.
Si tu courais plus vite, => tu gagnerais.
S'il pleuvait, => les plantes pousseraient.
Si nous avions un ballon, => nous jouerions.
Si vous vouliez, => vous réussiriez.
T Conditionnel présent ou passé ? | Range chaque forme.
Présent :: j'aimerais ; il viendrait ; nous dirions ; elles seraient
Passé 1re forme :: j'aurais aimé ; il serait venu ; nous aurions dit ; elles auraient été
Passé 2e forme :: j'eusse aimé ; il fût venu ; nous eussions dit ; elles eussent été
T Le conditionnel sert aussi à demander poliment ou à dire une chose pas sûre. | Range chaque phrase.
Demande polie :: Je voudrais un kilo de riz. ; Pourriez-vous m'aider ? ; Auriez-vous l'heure ?
Condition :: S'il dormait, il irait mieux. ; Je viendrais si j'avais le temps. ; Si tu lisais, tu saurais.
Nouvelle pas sûre :: Le match serait annulé. ; Il y aurait deux blessés. ; Le pont serait coupé.
@ f14 Le subjonctif et le participe
= fr-subjonctif Le subjonctif
i Le subjonctif suit souvent « il faut que », « je veux que », « pour que », « avant que ». Terminaisons : -e, -es, -e, -ions, -iez, -ent.
i Formes à retenir : que je sois, que j'aie, que j'aille, que je fasse, que je puisse, que je sache.
R Conjugue au subjonctif présent. | Relie chaque phrase à la bonne forme.
Il faut que tu (être) à l'heure. => sois
Il faut que j' (aller) au puits. => aille
Il faut que nous (finir). => finissions
Il faut qu'ils (faire) la paix. => fassent
Il faut que vous (avoir) du courage. => ayez
Il faut qu'elle (savoir) nager. => sache
T Certains verbes demandent l'indicatif, d'autres le subjonctif. | Range chaque début de phrase.
Suivi de l'indicatif :: Je sais que ; Il dit que ; Je vois que ; Elle pense que
Suivi du subjonctif :: Il faut que ; Je veux que ; Pour que ; Avant que ; Bien que
T Regarde ce qui est certain et ce qui est voulu ou craint. | Range chaque phrase selon le mode du dernier verbe.
Indicatif :: Je crois qu'il vient. ; On voit que tu grandis. ; Il sait que je pars.
Subjonctif :: Je veux qu'il vienne. ; J'ai peur que tu tombes. ; Il attend que je parte.
R Le passé du subjonctif se forme avec l'auxiliaire au subjonctif. | Relie chaque forme du présent à celle du passé.
que je finisse => que j'aie fini
que tu partes => que tu sois parti
qu'il voie => qu'il ait vu
que nous venions => que nous soyons venus
qu'ils mangent => qu'ils aient mangé
= fr-participe Participe présent et participe passé
i Le participe présent finit par -ant et ne s'accorde pas : « en marchant ». Le participe passé finit par -é, -i, -u, -s ou -t.
i Pour trouver la lettre finale d'un participe passé, mets-le au féminin : prise → pris, ouverte → ouvert.
T Un verbe a deux participes. | Range chaque forme.
Participe présent :: marchant ; finissant ; voyant ; prenant ; sachant
Participe passé :: marché ; fini ; vu ; pris ; su
T Mets le participe au féminin pour entendre la dernière lettre. | Range chaque verbe selon la fin de son participe passé masculin.
-é :: planter ; naître ; manger
-i :: finir ; dormir ; grandir
-u :: vendre ; courir ; boire
-is :: mettre ; prendre ; asseoir
-t :: écrire ; ouvrir ; faire
R « En » suivi du participe présent dit comment ou pendant quoi on agit. | Relie chaque phrase à la suite qui convient.
Il s'est blessé => en tombant du toit.
On apprend => en écoutant.
Elle gagne sa vie => en vendant des beignets.
Il s'endort => en lisant.
On éteint un feu => en le privant d'air.
T « -er » ou « -é » ? Remplace par « vendre » ou « vendu ». | Range chaque phrase selon la fin du mot à compléter.
-er (vendre) :: Il va chant… ; Pour jou…, il court. ; Elle veut parl… ; Commence à compt…
-é (vendu) :: Il a chant… ; Le match est termin… ; Elle a parl… ; Le prix est pay…
@ f15 La concordance des temps
= fr-concordance Mettre les verbes au bon temps
i Principale au présent : la subordonnée au présent, au futur ou au passé composé selon le moment. Principale au passé : imparfait, plus-que-parfait ou conditionnel présent.
i « Il dit qu'il viendra » devient « Il disait qu'il viendrait ».
R Quand la principale passe au passé, la subordonnée change aussi. | Relie chaque phrase à la même phrase au passé.
Je crois qu'il dort. => Je croyais qu'il dormait.
Je crois qu'il a dormi. => Je croyais qu'il avait dormi.
Je crois qu'il dormira. => Je croyais qu'il dormirait.
Il dit que tu viens. => Il disait que tu venais.
Il dit que tu viendras. => Il disait que tu viendrais.
Il dit que tu es venu. => Il disait que tu étais venu.
T Avec « si », on ne met jamais le conditionnel juste après. | Range chaque phrase.
Correcte :: Si tu viens, je serai content. ; Si tu venais, je serais content. ; Si j'avais su, je serais resté. ; S'il pleut, on rentrera.
Incorrecte :: Si tu viendrais, je serais content. ; Si j'aurais su, je serais resté. ; S'il pleuvra, on rentrera. ; Si tu auras faim, mange.
T L'action de la subordonnée se passe avant, pendant ou après la principale. | Range chaque phrase.
Avant :: Il sait que j'ai gagné. ; Il savait que j'avais gagné. ; Je pense qu'il est parti.
Pendant :: Il sait que je joue. ; Il savait que je jouais. ; Je pense qu'il part maintenant.
Après :: Il sait que je gagnerai. ; Il savait que je gagnerais. ; Je pense qu'il partira.
R Trois mots suffisent parfois pour savoir le temps. | Relie chaque mot de temps à la phrase qui convient.
Demain, => il plantera du maïs.
Hier, => il a planté du maïs.
En ce moment, => il plante du maïs.
Autrefois, => il plantait du maïs chaque année.
= fr-discours Discours direct et discours indirect
i Au discours direct, on cite les paroles entre guillemets. Au discours indirect, on les raconte avec « que », « si » ou « de ».
i En passant au discours indirect, les personnes changent : « J'ai faim », dit-il → Il dit qu'il a faim.
T Les paroles sont-elles citées ou racontées ? | Range chaque phrase.
Discours direct :: Il dit : « Je pars. » ; « Où es-tu ? » demande-t-elle. ; Le maître crie : « Silence ! » ; « Merci », répond Issa.
Discours indirect :: Il dit qu'il part. ; Elle demande où je suis. ; Le maître demande le silence. ; Issa dit qu'il me remercie.
R Les mêmes paroles peuvent être racontées. | Relie chaque parole à sa forme indirecte.
Il dit : « J'ai soif. » => Il dit qu'il a soif.
Il dit : « Tu as soif. » => Il dit que j'ai soif.
Il demande : « As-tu soif ? » => Il demande si j'ai soif.
Il ordonne : « Bois ! » => Il ordonne de boire.
Il demande : « Que bois-tu ? » => Il demande ce que je bois.
T Un verbe de parole précise comment on parle. | Range chaque verbe.
Pour demander :: interroger ; questionner ; s'informer
Pour répondre ou dire :: répliquer ; affirmer ; expliquer
Pour parler fort ou bas :: hurler ; chuchoter ; murmurer
P La réplique est en morceaux. | Remets la phrase dans l'ordre.
Le maître > demande : > « Qui > a effacé > le tableau ? »
Ma mère > dit > qu' > elle > rentrera > tard.
« Attention ! » > crie > le chauffeur > aux enfants.
# vocabulaire
@ f16 Le dictionnaire et les champs lexicaux
= fr-dictionnaire Chercher dans le dictionnaire
i Les mots sont rangés par ordre alphabétique. Si les premières lettres sont pareilles, on regarde la suivante.
i Un nom se cherche au singulier, un adjectif au masculin singulier, un verbe à l'infinitif.
O Ces mots sont dans la même page du dictionnaire. | Range-les dans l'ordre alphabétique.
cabane > cabri > cacao > calao > calebasse > camion > canari
R Les abréviations donnent la nature du mot. | Relie chaque abréviation à son sens.
n. m. => nom masculin
n. f. => nom féminin
adj. => adjectif
v. => verbe
adv. => adverbe
syn. => synonyme
R Sous quel mot faut-il chercher ? | Relie chaque mot à l'entrée du dictionnaire.
chevaux => cheval
belles => beau
irons => aller
yeux => œil
vendues => vendre
principales => principal
T Un mot repère est écrit en haut de chaque page. La page va de « mangue » à « marché ». | Range chaque mot.
Dans cette page :: manioc ; mante ; maquis ; marais
Avant cette page :: maïs ; lune ; main ; magie
Après cette page :: marmite ; mil ; mouton ; mars
= fr-champ-lexical Le champ lexical
i Un champ lexical est l'ensemble des mots qui parlent du même thème, quelle que soit leur nature : noms, verbes, adjectifs.
i Cherche l'idée commune, puis repère l'intrus.
T Trois thèmes sont mêlés. | Range chaque mot dans son champ lexical.
La santé :: vaccin ; infirmier ; soigner ; fiévreux ; ordonnance
Le voyage :: bagage ; gare ; embarquer ; passager ; escale
L'école :: cahier ; récitation ; corriger ; élève ; bulletin
T Trois autres thèmes sont mêlés. | Range chaque mot dans son champ lexical.
La nature :: savane ; feuillage ; rivière ; sauvage ; pousser
La ville :: trottoir ; immeuble ; embouteillage ; carrefour ; avenue
Le sport :: arbitre ; stade ; s'entraîner ; maillot ; victoire
R Le métier donne son nom à celui qui le fait. | Relie chaque personne à ce qu'elle fait.
le tisserand => fabrique des étoffes
le forgeron => travaille le fer
le cordonnier => répare les chaussures
la sage-femme => aide les bébés à naître
le vannier => tresse des paniers
le potier => façonne l'argile
T Le champ lexical de l'espace et celui de la mer. | Range chaque mot.
L'espace :: planète ; fusée ; satellite ; astronaute ; orbite
La mer :: vague ; marée ; filet ; matelot ; voile
@ f17 Le sens des mots
= fr-sens-figure Sens propre et sens figuré
i Au sens propre, le mot désigne la chose réelle. Au sens figuré, il crée une image.
i « Il a un cœur de pierre » ne parle pas d'une vraie pierre : c'est le sens figuré.
T L'expression est-elle réelle ou imagée ? | Range chaque phrase.
Sens propre :: Le feu brûle le bois. ; Il pose une pierre. ; Le chien mord l'os. ; La source coule. ; Il casse un œuf.
Sens figuré :: Il brûle d'impatience. ; Il a un cœur de pierre. ; Il mord la vie à pleines dents. ; L'argent coule à flots. ; Il me casse les oreilles.
R Les expressions imagées ont un sens caché. | Relie chaque expression à ce qu'elle veut dire.
avoir la main verte => bien réussir avec les plantes
donner sa langue au chat => renoncer à deviner
avoir un appétit d'oiseau => manger très peu
tomber dans les pommes => s'évanouir
être dans la lune => être distrait
jeter l'argent par les fenêtres => dépenser sans compter
R Les animaux servent souvent à décrire les gens. | Relie chaque comparaison à la qualité ou au défaut.
rusé comme => un renard
têtu comme => une mule
fort comme => un lion
lent comme => une tortue
bavard comme => une pie
doux comme => un agneau
T « Tête », « bras » et « pied » au sens propre ou figuré. | Range chaque groupe.
Partie du corps :: le bras cassé d'un joueur ; se laver les pieds ; un mal de tête ; ouvrir la bouche
Image :: le bras du fleuve ; le pied de la montagne ; la tête du classement ; la bouche du volcan
= fr-synonymes Synonymes et contraires
i Deux synonymes ont presque le même sens. Deux antonymes ont un sens contraire.
i Choisis le synonyme selon la phrase : « grave » veut dire « sérieux » pour une maladie, mais « bas » pour une voix.
R Ces mots ont presque le même sens. | Relie chaque mot à son synonyme.
content => heureux
bâtir => construire
peur => crainte
finir => achever
rapide => véloce
repas du soir => dîner
maison => habitation
R Ces mots s'opposent. | Relie chaque mot à son contraire.
généreux => avare
humide => sec
monter => descendre
victoire => défaite
ancien => récent
permettre => interdire
paresseux => travailleur
T Synonymes ou antonymes ? | Range chaque couple.
Même sens :: triste et chagriné ; cacher et dissimuler ; joli et beau ; erreur et faute
Sens contraire :: triste et gai ; cacher et montrer ; joli et laid ; erreur et vérité
O Ces adjectifs disent la chaleur. | Range-les du plus froid au plus chaud.
glacé > frais > tiède > chaud > brûlant
@ f18 Les mots qui se ressemblent
= fr-homonymes Les homonymes
i Les homonymes se prononcent pareil mais n'ont pas le même sens : mère, mer, maire.
i Le reste de la phrase te dit quel mot écrire.
R Ces mots se prononcent tous de la même façon. | Relie chaque phrase au mot qui manque.
Le … dirige la commune. => maire
Ma … prépare le ndolé. => mère
Les bateaux vont sur la … => mer
R Attention à l'orthographe ! | Relie chaque phrase au mot qui manque.
Il a … ans depuis hier. => dix
Elle mange du … et des œufs. => pain
On scie une planche de … => pin
Il parle d'une … douce. => voix
Le train roule sur la … => voie
Il boit un … d'eau. => verre
Le caméléon devient … => vert
T « Compte », « conte » ou « comte » ? | Range chaque phrase sous le mot qui manque.
conte :: Le griot dit un … ; Ce … parle d'une tortue. ; J'aime ce … de fées.
compte :: Il ouvre un … à la banque. ; Le … est bon. ; Elle fait le … des œufs.
T « Sans », « sang », « cent » ou « s'en » ? | Range chaque phrase sous le mot qui manque.
sans :: Il sort … bruit. ; un café … sucre ; … toi, je m'ennuie.
sang :: Il a perdu du … ; un don de … ; une goutte de …
cent :: Il a … francs. ; … mètres de course ; … ans, c'est un siècle.
= fr-paronymes Paronymes et homographes
i Les paronymes se ressemblent sans être pareils : éruption (volcan) et irruption (entrée soudaine).
i Les homographes s'écrivent pareil mais changent de sens ou de son : « les poules du couvent couvent ».
R Ces mots se ressemblent : ne les confonds pas. | Relie chaque mot à son sens.
éruption => un volcan qui crache de la lave
irruption => une entrée brusque
éminent => très important, remarquable
imminent => qui va arriver tout de suite
allocation => une somme d'argent versée
allocution => un petit discours
R Choisis le bon paronyme. | Relie chaque phrase au mot qui manque.
Le voleur a fait … dans la salle. => irruption
Le mont Cameroun est entré en … => éruption
L'orage est … : rentrons vite. => imminent
Le ministre a prononcé une … => allocution
Le savant … a reçu un prix. => éminent
T Le même mot écrit peut avoir deux sens. | Range chaque phrase selon le sens du mot entre guillemets.
Un objet ou un être :: un « livre » de contes ; la « mousse » du savon ; un « avocat » bien mûr
Un autre sens :: il « livre » des colis ; un jeune « mousse » sur le bateau ; un « avocat » au tribunal
R Un même mot peut avoir plusieurs sens. | Relie chaque phrase au sens du mot « pièce ».
Il ouvre la porte de la pièce. => une salle de la maison
Il paie avec une pièce. => de la monnaie
Les élèves jouent une pièce. => du théâtre
Il manque une pièce au moteur. => un élément de machine
Sa mère coud une pièce au genou. => un morceau de tissu
@ f19 Fabriquer des mots
= fr-prefixes Les préfixes et les suffixes
i Le préfixe se place avant le radical, le suffixe après : « in-croy-able ».
i re- veut dire « de nouveau », in- et dé- le contraire, pré- « avant », -ette « petit », -eur « celui qui fait ».
R Chaque préfixe a un sens. | Relie chaque préfixe à son sens.
re- => de nouveau
in-, im- => le contraire
pré- => avant
sur- => au-dessus, trop
para- => qui protège de
mi- => à moitié
T Le préfixe forme un contraire ou une répétition. | Range chaque mot.
Contraire :: impossible ; malheureux ; décoller ; illisible ; désobéir
Répétition :: relire ; refaire ; recoudre ; replanter ; revenir
T Le suffixe change le sens du mot. | Range chaque mot selon son suffixe.
Petit :: maisonnette ; fillette ; ourson ; ruelle
Personne qui fait :: danseur ; boucher ; pianiste ; vendeuse
Action :: réparation ; lavage ; changement ; décoration
R Forme le contraire avec le bon préfixe. | Relie chaque mot à son contraire.
patient => impatient
légal => illégal
content => mécontent
poli => impoli
faire => défaire
régulier => irrégulier
visible => invisible
= fr-familles Les familles de mots
i Les mots d'une même famille ont le même radical et un sens commun : terre, terrain, enterrer, terrestre.
i Méfie-toi : « terrible » contient « terr- », mais ne vient pas de « terre ».
T Trois familles sont mélangées. | Range chaque mot dans sa famille.
terre :: terrain ; enterrer ; terrasse ; terrestre ; atterrir
dent :: dentiste ; dentifrice ; édenté ; dentier ; dentition
fleur :: fleuriste ; fleurir ; floraison ; floral ; refleurir
T Un intrus peut se cacher dans une famille. | Range chaque mot.
Famille de « lait » :: laitier ; laitage ; allaiter ; laiterie
Autre famille :: laine ; laid ; laiton ; laisser
R Du nom, on passe au verbe. | Relie chaque nom au verbe de la même famille.
chant => chanter
vente => vendre
départ => partir
récolte => récolter
naissance => naître
lecture => lire
arrivée => arriver
R De l'adjectif, on passe au nom. | Relie chaque adjectif au nom de la même famille.
beau => beauté
grand => grandeur
courageux => courage
blanc => blancheur
sage => sagesse
haut => hauteur
@ f20 Bien choisir ses mots
= fr-niveaux Les niveaux de langue
i Familier : entre amis. Courant : avec tout le monde. Soutenu : dans un livre ou un discours.
i Dans une rédaction ou une lettre au directeur, on évite le langage familier.
T Le même objet a plusieurs noms selon le niveau de langue. | Range chaque mot.
Familier :: bouffer ; bagnole ; boulot ; fric ; bouquin
Courant :: manger ; voiture ; travail ; argent ; livre
Soutenu :: se restaurer ; automobile ; labeur ; fortune ; ouvrage
R Passe au langage courant. | Relie chaque mot familier au mot courant.
un gosse => un enfant
la trouille => la peur
un copain => un ami
rigoler => rire
moche => laid
piger => comprendre
T À qui parles-tu ? | Range chaque phrase selon la situation.
À un ami :: Salut, ça va ? ; T'as vu le match ? ; File-moi ton stylo.
Au directeur de l'école :: Bonjour, Monsieur le directeur. ; Pourriez-vous m'aider ? ; Je vous prie de m'excuser.
O La même idée, du plus familier au plus soutenu. | Range les phrases du niveau le plus familier au plus soutenu.
J'ai la dalle. > J'ai faim. > Je suis affamé. > La faim me tenaille.
= fr-proverbes Proverbes et maximes
i Un proverbe donne une leçon en peu de mots. Cherche ce qu'il conseille, pas ce qu'il montre.
i « Qui sème le vent récolte la tempête » : celui qui provoque des ennuis finit par les subir.
R La sagesse se dit en images. | Relie chaque proverbe à sa leçon.
Petit à petit, l'oiseau fait son nid. => La patience mène au but.
L'union fait la force. => Ensemble, on est plus fort.
Mieux vaut tard que jamais. => Il est encore temps d'agir.
Qui vole un œuf vole un bœuf. => Un petit vol en prépare un grand.
Après la pluie, le beau temps. => Les malheurs finissent par passer.
Tel est pris qui croyait prendre. => Le trompeur est parfois trompé.
R Retrouve la fin du proverbe. | Relie chaque début à sa fin.
Tout ce qui brille => n'est pas or.
Rien ne sert de courir, => il faut partir à point.
Chat échaudé => craint l'eau froide.
Loin des yeux, => loin du cœur.
Quand on veut, => on peut.
La nuit, tous les chats => sont gris.
T Quel proverbe pour quelle situation ? | Range chaque situation.
L'union fait la force. :: Dix voisins réparent le pont. ; La classe nettoie la cour ensemble. ; Deux équipes unissent leurs filets.
Rien ne sert de courir, il faut partir à point. :: Il révise la veille de l'examen. ; Il se dépêche mais rate le car. ; Il commence son champ après les pluies.
Tout ce qui brille n'est pas or. :: Une belle montre qui casse aussitôt. ; Un ami gentil qui ment. ; Un fruit superbe mais pourri dedans.
P Le proverbe est en morceaux. | Remets-le dans l'ordre.
Qui va > lentement > va > sûrement.
C'est > en forgeant > qu'on > devient > forgeron.
Il ne faut pas > vendre > la peau > de l'ours > avant de > l'avoir tué.
# orthographe
@ f21 Les petits mots qui se confondent
= fr-homophones-1 a/à, on/ont, et/est, son/sont, ce/se
i Remplace pour trouver : a → avait ; ont → avaient ; est → était ; sont → étaient. Si ça marche, c'est un verbe.
i « Se » va devant un verbe (il se lave), « ce » devant un nom (ce panier).
T Remplace par « avait ». | Range chaque phrase sous le mot qui manque.
a :: Il … faim. ; Elle … chanté. ; Mon oncle … un vélo. ; Il y … du bruit.
à :: Il va … Bertoua. ; une machine … coudre ; Elle pense … toi. ; … midi, on mange.
T Remplace par « avaient » ou par « il ». | Range chaque phrase sous le mot qui manque.
on :: … entend la mer. ; Hier, … a dansé. ; … va partir. ; Ici, … parle ewondo.
ont :: Ils … gagné. ; Les poules … pondu. ; Mes amis … un chien. ; Elles … froid.
T Remplace par « était » ou « étaient ». | Range chaque phrase sous le mot qui manque.
est :: Le ciel … bleu. ; Il … parti.
et :: du sel … de l'huile ; Il rit … il chante.
sont :: Ils … rentrés. ; Les rues … vides.
son :: Il prend … bain. ; … père arrive.
T « Ce » montre, « se » accompagne un verbe. | Range chaque phrase sous le mot qui manque.
ce :: … matin, il pleut. ; Je veux … livre. ; … village est calme. ; … n'est rien.
se :: Il … lève. ; Ils … battent. ; Elle … cache. ; Le soleil … couche.
= fr-homophones-2 la/l'a/là, mes/mais/m'est, peu/peut, ni/n'y
i « L'a » se remplace par « l'avait », « là » par « ici ». « Peut » se remplace par « pouvait ».
i « Mais » s'oppose, « mes » montre que c'est à moi, « m'est » se remplace par « m'était ». « N'y » se remplace par « ne… là ».
T Remplace par « l'avait » ou par « ici ». | Range chaque phrase sous le mot qui manque.
la :: Il prend … route. ; … lune brille. ; Il … regarde.
l'a :: Il … vu hier. ; Elle … mangé. ; On … perdu.
là :: Reste … ; Il habite …-bas. ; Ce jour-…, il plut.
T Trois mots, le même son. | Range chaque phrase sous le mot qui manque.
mes :: … parents ; J'ai perdu … clés. ; … sœurs jouent.
mais :: petit … costaud ; Il court, … il perd. ; Non, … merci.
m'est :: Il … arrivé un malheur. ; Ce lieu … connu. ; Cela … égal.
T Remplace par « pouvait ». | Range chaque phrase sous le mot qui manque.
peu :: Il mange … ; un … de sel ; Il dort trop … ; … de gens viennent.
peut :: Il … partir. ; On … entrer. ; Elle ne … pas lire. ; Cela … attendre.
T « Ni » relie deux négations, « n'y » contient « y ». | Range chaque phrase sous le mot qui manque.
ni :: sans eau … pain ; Il n'est … grand, … petit. ; … toi, … moi
n'y :: Je … vais plus. ; Il … a personne. ; On … voit rien.
@ f22 La fin des mots
= fr-finales-ail Les mots en -ail, -aille, -eil, -eille, -euil, -euille
i Au masculin : -ail, -eil, -euil (le travail, le soleil, le fauteuil). Au féminin : -aille, -eille, -euille (la paille, l'abeille, la feuille).
i Après c ou g, « euil » s'écrit « ueil » : accueil, orgueil, recueil.
T Masculin ou féminin ? | Range chaque mot selon sa fin.
-ail :: le trav… ; un dét… ; le port… ; un évent…
-aille :: la p… ; une méd… ; une ten… ; la vol…
-eil :: le sol… ; un cons… ; le rév…
-eille :: une ab… ; la bout… ; l'or…
T Fin en « euil » ou « ueil » ? | Range chaque mot.
-euil :: faut… ; écur… ; s… ; chevr…
-ueil :: acc… ; org… ; rec… ; cerc…
-euille :: une f… ; un portef… ; un millef…
T Ces mots sont-ils bien écrits ? | Range chaque mot.
Bien écrit :: une bouteille ; le bétail ; la volaille ; un orteil
Mal écrit :: une bouteil ~ Nom féminin : une bouteille. ; le bétaille ~ Nom masculin : le bétail. ; la volail ~ Nom féminin : la volaille. ; un orteille ~ Nom masculin : un orteil.
R Le verbe et le nom ne s'écrivent pas pareil. | Relie chaque phrase au mot qui manque.
Son … est bien fait. => travail
Il … au champ chaque jour. => travaille
Son … est profond. => sommeil
Il … dans le car. => sommeille
Le … sonne à six heures. => réveil
Je me … tôt. => réveille
= fr-finales-oir Les mots en -oir, -oire, -oi, -onne, -ant, -ent, -ence
i Les noms masculins finissent souvent par -oir (le couloir), les féminins par -oire (une histoire). Exceptions : le laboratoire, le territoire, l'ivoire.
i Pense à un mot de la famille : « dentiste » aide à écrire « dent », « géante » aide à écrire « géant ».
T -oir ou -oire ? | Range chaque mot.
-oir :: un mir… ; le s… ; un tir… ; l'esp…
-oire :: une hist… ; la vict… ; un laborat… ~ Laboratoire est masculin, mais finit par -oire. ; la mém…
T -ant ou -ent ? | Range chaque mot.
-ant :: un éléph… ; un enf… ; un gé… ; import…
-ent :: le v… ; l'arg… ; prud… ; un accid…
T -ance ou -ence ? | Range chaque mot.
-ance :: la ch… ; la dist… ; l'enf… ; la confi…
-ence :: l'abs… ; la pati… ; la sci… ; le sil…
T Les noms en -onne et les autres. | Range chaque mot selon sa fin.
-onne :: une pers… ; la li… et ses petits ; une cour… de fleurs ; une col… de fourmis
-one :: une z… ; un cycl… ; le téléph… ; un tromb…
@ f23 Pluriels et accord du verbe
= fr-pluriels Le pluriel des noms
i Les noms en -al font -aux, sauf bal, carnaval, chacal, festival, régal, récital (s). Les noms en -ail prennent un s, sauf travail, corail, émail, vitrail, bail (-aux).
i Les noms en -ou prennent un s, sauf bijou, caillou, chou, genou, hibou, joujou, pou (x). Les noms en -eu prennent un x, sauf bleu et pneu (s).
T Le pluriel des noms en -al. | Range chaque nom.
-aux :: cheval ; journal ; animal ; hôpital ; canal
-als :: bal ; carnaval ; chacal ; festival ; récital
T Le pluriel des noms en -ail. | Range chaque nom.
-ails :: détail ; portail ; rail ; éventail
-aux :: travail ; corail ; vitrail ; émail
T Le pluriel des noms en -ou. | Range chaque nom.
-ous :: clou ; trou ; sou ; verrou ; kangourou
-oux :: bijou ; caillou ; chou ; genou ; hibou ; pou
R Écris le pluriel. | Relie chaque nom à son pluriel.
un pneu => des pneus
un jeu => des jeux
un œil => des yeux
un nez => des nez
un gâteau => des gâteaux
un général => des généraux
un cheveu => des cheveux
= fr-accord-verbe L'accord du verbe avec son sujet
i Cherche le sujet avec « Qui est-ce qui… ? ». Deux sujets au singulier donnent un verbe au pluriel.
i « Toi et moi » vaut « nous », « toi et lui » vaut « vous », « lui et elle » vaut « ils ».
T Le sujet peut être loin du verbe ou placé après lui. | Range chaque phrase selon la fin du verbe.
Verbe au singulier :: Le chien des voisins aboi… ; Dans l'arbre chant… un oiseau. ; Le bruit des voitures me gên… ; Tout le monde ri…
Verbe au pluriel :: Les chiens du voisin aboi… ; Dans l'arbre chant… des oiseaux. ; Paul et Awa parl… ; Les bruits de la rue me gên…
R Remplace les sujets par un seul pronom. | Relie chaque sujet au pronom qui commande l'accord.
Toi et moi => nous
Toi et ta sœur => vous
Awa et Rose => elles
Paul et Awa => ils
Mon frère => il
R Accorde avec tous les sujets. | Relie chaque sujet à la suite correcte.
Toi et moi => mangeons du couscous.
Toi et lui => mangez du couscous.
Les enfants => mangent du couscous.
Le maçon => mange du couscous.
Tu => manges du couscous.
T L'accord est-il juste ? | Range chaque phrase.
Juste :: Les élèves lisent. ; Paul et moi courons. ; C'est moi qui ai gagné. ; Voici venir les amis qui dansent.
Faux :: Les élèves lit. ~ Sujet pluriel : lisent. ; Paul et moi courent. ~ Paul et moi, c'est nous : courons. ; C'est moi qui a gagné. ~ Qui remplace moi : ai gagné. ; Voici les amis qui danse. ~ « Qui » remplace les amis : dansent.
@ f24 L'accord du participe passé et de l'adjectif
= fr-participe-accord Le participe passé avec être et avoir
i Avec être, le participe passé s'accorde avec le sujet : « Elles sont parties. »
i Avec avoir, il s'accorde avec le COD seulement si le COD est placé avant : « les mangues que j'ai cueillies ».
R Avec être, regarde le sujet. | Relie chaque sujet à la suite correcte.
Mon frère => est parti.
Ma sœur => est partie.
Mes frères => sont partis.
Mes sœurs => sont parties.
T Avec avoir, cherche le COD et sa place. | Range chaque phrase.
Le participe s'accorde :: la lettre qu'il a écrite ; les fruits que j'ai cueillis ; Ces chansons, je les ai apprises. ; Quelle route as-tu prise ?
Le participe ne s'accorde pas :: Il a écrit une lettre. ; J'ai cueilli des fruits. ; Elles ont appris ces chansons. ; Nous avons pris la route.
T Complète le participe « vendu ». | Range chaque phrase selon la fin du participe.
vendu :: Elle a … ses poules. ; Le champ est …
vendue :: La maison est … ; la vache qu'il a …
vendus :: Les bœufs sont … ; les sacs qu'il a …
vendues :: Les terres sont … ; les robes qu'elle a …
T L'accord est-il juste ? | Range chaque phrase.
Juste :: Elles sont tombées. ; J'ai mangé deux beignets. ; La clé que j'ai perdue. ; Ils sont nés à Dschang.
Faux :: Elles sont tombés. ~ Sujet féminin pluriel : tombées. ; J'ai mangés deux beignets. ~ COD après le verbe : mangé. ; La clé que j'ai perdu. ~ COD féminin avant le verbe : perdue. ; Ils sont né à Dschang. ~ Sujet pluriel : nés.
= fr-pronominaux Verbes pronominaux, nu, demi
i Verbe pronominal : le participe s'accorde avec le sujet si « se » est COD (elle s'est lavée), mais pas si le COD est placé après (elle s'est lavé les mains).
i Nu et demi placés avant le nom ne changent pas : nu-pieds, une demi-heure. Placés après, ils s'accordent : pieds nus, une heure et demie.
T « Elle s'est lavée » mais « Elle s'est lavé les mains ». | Range chaque phrase selon l'accord du participe.
Il s'accorde :: Elle s'est blessé… ; Ils se sont levé… tôt. ; Elles se sont caché… ; Les filles se sont assis…
Il ne s'accorde pas :: Elle s'est coupé… le doigt. ; Ils se sont lavé… les mains. ; Elles se sont parlé… ~ On parle à quelqu'un : « se » est COI. ; Ils se sont écrit… ~ On écrit à quelqu'un : « se » est COI.
T Avant le nom, « demi » et « nu » ne changent pas. | Range chaque groupe.
Bien écrit :: une demi-heure ; deux heures et demie ; nu-tête ; les pieds nus ; un kilo et demi
Mal écrit :: une demie-heure ~ Avant le nom : demi. ; deux heures et demies ~ On accorde seulement en genre : demie. ; nue-tête ~ Avant le nom : nu. ; les pieds nu ~ Après le nom, on accorde : nus.
R Écris correctement. | Relie chaque mesure à son écriture.
2 h 30 => deux heures et demie
30 minutes => une demi-heure
1 kg 500 => un kilo et demi
1 an et 6 mois => un an et demi
une moitié de pain => un demi-pain
P La phrase est en morceaux. | Remets-la dans l'ordre.
Les enfants > se sont > baignés > dans > la rivière.
Ma sœur > s'est > brossé > les dents.
Il > marche > pieds > nus > depuis > une demi-heure.
@ f25 Accents, h et adverbes en -ment
= fr-adverbes-ment Les adverbes en -ment
i On ajoute -ment au féminin de l'adjectif : douce → doucement. Si le masculin finit par une voyelle, on part du masculin : poli → poliment.
i -ant donne -amment (bruyant → bruyamment), -ent donne -emment (prudent → prudemment). On entend « amant » dans les deux cas.
R De l'adjectif à l'adverbe. | Relie chaque adjectif à son adverbe.
doux => doucement
vrai => vraiment
courant => couramment
évident => évidemment
léger => légèrement
gentil => gentiment
poli => poliment
T Regarde la fin de l'adjectif. | Range chaque adjectif selon la fin de son adverbe.
-amment :: puissant ; brillant ; méchant ; élégant
-emment :: patient ; récent ; violent ; fréquent
-ement :: lent ; rapide ; franc ; heureux
T L'adverbe est-il bien écrit ? | Range chaque adverbe.
Bien écrit :: prudemment ; bruyamment ; joliment ; absolument ; lentement
Mal écrit :: prudament ~ De prudent : prudemment. ; bruyament ~ Il faut deux m : bruyamment. ; joliement ~ De joli : joliment. ; absoluement ~ De absolu : absolument. ; lentemment ~ De lente : lentement.
R Remplace « avec… » par un adverbe. | Relie chaque groupe à l'adverbe.
avec politesse => poliment
avec élégance => élégamment
avec intelligence => intelligemment
avec force => fortement
avec tendresse => tendrement
= fr-accents Accents, tréma et h
i Pas d'accent devant une double consonne ni devant x : terre, belle, examen. Le tréma sépare deux voyelles : maïs, Noël.
i Devant un h aspiré, pas de liaison ni d'apostrophe : le haricot, la hache. Devant un h muet : l'homme, l'hôpital.
T « L' » ou « le/la » ? | Range chaque mot.
h muet (on dit l') :: homme ; hôpital ; herbe ; huile ; histoire
h aspiré (on dit le ou la) :: haricot ; hache ; héros ; hibou ; honte
T Le tréma change le son. | Range chaque mot.
Avec un tréma :: maïs ; naïf ; égoïste ; Noël ; Moïse
Sans tréma :: maison ; laine ; poire ; neige ; moineau
T Un accent, ou pas ? | Range chaque mot selon la lettre « e » manquante.
é :: l'_cole ; la libert_ ; la sant_ ; une _toile
è :: la m_re ; une r_gle ; une ch_vre ; un si_cle
e sans accent :: une l_ttre ; la t_rre ; un _xamen ; une p_rsonne
ê :: la t_te ; une f_te ; la p_che ; une for_t
R L'accent change le sens. | Relie chaque mot à son sens.
mur => une paroi de maison
mûr => prêt à être mangé
sur => posé dessus
sûr => certain
du => de le
dû => participe passé de devoir
# lire, écrire et réussir
@ f26 Lire et comprendre un texte
= fr-comprendre Comprendre un texte
i Lis le texte deux fois. Souligne qui, où, quand, quoi. La réponse est souvent écrite, avec d'autres mots.
i Si la réponse n'est pas écrite, cherche les indices : un parapluie ouvert veut dire qu'il pleut.
R « À l'aube, Bouba prit ses filets. Sa pirogue glissa sur le Logone. À midi, il rentra, les mains vides mais le sourire aux lèvres : il avait sauvé un enfant de la noyade. » | Relie chaque question à la réponse.
Quel est le métier de Bouba ? => pêcheur
Quand part-il ? => très tôt le matin
Où est-il ? => sur un fleuve
Combien de poissons rapporte-t-il ? => aucun
Pourquoi sourit-il ? => il a sauvé un enfant
T « Mengue a neuf ans. Elle traverse la forêt pour aller à l'école, car le pont est cassé. Hier, ses chaussures étaient pleines de boue. » | Range chaque affirmation.
Le texte le dit :: Mengue a neuf ans. ; Le pont est cassé. ; Elle va à l'école.
On peut le deviner :: Il a plu. ; Le chemin est difficile. ; Mengue aime apprendre.
C'est faux :: Elle prend le car. ; Elle a douze ans. ; Le pont est neuf.
O « Le lièvre vit un puits. Il se pencha, tomba dans le seau et descendit. La hyène passa. Il lui parla d'un fromage au fond. Elle sauta dans l'autre seau, et il remonta. » | Remets les événements dans l'ordre.
le lièvre voit le puits > il tombe dans le seau > il descend au fond > la hyène passe > il lui parle d'un fromage > la hyène saute dans l'autre seau > le lièvre remonte
R Les indices parlent. | Relie chaque phrase à ce qu'on devine.
Il s'essuie le front et cherche l'ombre. => Il fait très chaud.
Tous portent un cahier et un cartable. => Ils vont à l'école.
Il ferme les volets et allume la lampe. => La nuit tombe.
Elle tousse et reste couchée. => Elle est malade.
On entend chanter le coq. => Le jour se lève.
= fr-textes Reconnaître les textes
i Regarde la forme avant de lire : une adresse et une date pour une lettre, des vers pour un poème, une liste et des étapes pour une recette.
i Un récit raconte, une description montre, une notice explique comment faire, un article informe.
R Chaque texte a un but. | Relie chaque texte à son but.
un conte => raconter une histoire
une recette => expliquer comment préparer un plat
une affiche => attirer l'attention
un article de journal => informer
une ordonnance => dire quels médicaments prendre
un poème => faire sentir et rêver
T De quel texte vient chaque phrase ? | Range chaque phrase.
Conte :: Il était une fois un roi avare. ; Alors la tortue répondit. ; Ils vécurent heureux.
Recette :: Faites bouillir l'eau. ; Ajoutez deux cuillères d'huile. ; Laissez cuire vingt minutes.
Lettre :: Cher oncle, ; Je t'embrasse. ; Bafoussam, le 3 mai
O Un conte suit souvent le même chemin. | Remets les parties du conte dans l'ordre.
la situation de départ > un problème arrive > le héros part ou agit > il rencontre des obstacles > il trouve la solution > la situation finale > la leçon de l'histoire
T Un personnage peut aider ou gêner le héros. | Range chaque personnage du conte.
Il aide le héros :: une vieille femme donne un conseil ; un ami partage son repas ; un oiseau montre le chemin
Il gêne le héros :: un ogre barre la route ; un voleur prend son sac ; un sorcier l'endort
@ f27 Écrire un texte
= fr-rediger Organiser une rédaction
i Une rédaction a une introduction, un développement et une conclusion. On va à la ligne à chaque nouvelle idée.
i Les mots de liaison guident le lecteur : d'abord, ensuite, puis, enfin ; cependant, par conséquent.
O Bien écrire demande de la méthode. | Remets les étapes dans l'ordre.
lire le sujet > souligner les mots importants > noter ses idées > faire un plan > écrire au brouillon > relire et corriger > recopier au propre
O Voici un récit en désordre. | Remets les phrases dans l'ordre.
Un matin, papa m'a réveillé tôt. > D'abord, nous avons préparé les cannes. > Ensuite, nous avons marché jusqu'au fleuve. > Puis nous avons attendu en silence. > Soudain, ma ligne a bougé ! > Enfin, j'ai tiré un beau silure. > Le soir, toute la famille l'a mangé.
T Chaque mot de liaison a un rôle. | Range chaque mot.
L'ordre des actions :: d'abord ; ensuite ; puis ; enfin
L'opposition :: mais ; cependant ; pourtant ; au contraire
La conséquence :: donc ; alors ; c'est pourquoi ; par conséquent
T « Décris ton village » : garde ce qui répond au sujet. | Range chaque idée.
Dans le sujet :: les cases et les rues ; le bruit du marché ; la rivière toute proche ; les habitants et leurs métiers
Hors sujet :: le résultat du match ; la recette du ndolé ; mon film préféré ; la vie des baleines
= fr-lettre Écrire une lettre
i Une lettre porte le lieu et la date, une formule d'appel, le corps, une formule de politesse et la signature.
i On dit « tu » et « je t'embrasse » à un proche ; « vous » et « veuillez agréer » à une personne qu'on connaît peu.
O Les parties d'une lettre sont mélangées. | Remets-les dans l'ordre, de haut en bas.
le lieu et la date > la formule d'appel > pourquoi j'écris > les détails > la formule de politesse > la signature
T Lettre à un ami ou lettre officielle ? | Range chaque formule.
Lettre à un proche :: Cher cousin, ; Je t'embrasse. ; À bientôt ! ; Ton ami Ali
Lettre officielle :: Madame la directrice, ; J'ai l'honneur de vous demander ; Veuillez agréer mes salutations. ; Objet : demande de congé
R Sur une enveloppe, chaque chose a sa place. | Relie chaque élément à son rôle.
le timbre => payer l'envoi
le destinataire => la personne qui reçoit
l'expéditeur => la personne qui envoie
la boîte postale => l'endroit où arrive le courrier
le cachet de la poste => montrer la date d'envoi
R Le ton change avec le destinataire. | Relie chaque destinataire à la bonne phrase.
à ta grand-mère => Tu me manques beaucoup, mémé.
au maire => Je vous prie de bien vouloir réparer la borne-fontaine.
à un ami de classe => Tu viens jouer samedi ?
au maître => Je vous prie d'excuser mon absence.
@ f28 Ponctuer et relire
= fr-ponctuation La ponctuation
i Le point termine la phrase, la virgule marque une petite pause, les deux-points annoncent, les guillemets encadrent les paroles.
i Dans un dialogue, un tiret montre qu'une autre personne parle.
R Chaque signe a son rôle. | Relie chaque signe à son rôle.
la virgule => séparer les mots d'une liste
les deux-points => annoncer une liste ou des paroles
les guillemets => encadrer des paroles
le tiret => changer de personne qui parle
les points de suspension => montrer que la phrase n'est pas finie
les parenthèses => ajouter une précision
T Quel signe manque à l'endroit marqué par une étoile ? | Range chaque phrase.
Virgule :: du sel* du riz et de l'huile ; Le soir* il lit. ; Paul* viens ici.
Deux-points :: Il cria* « Au feu ! » ; J'ai trois fruits* une orange, un kiwi, une papaye.
Point d'interrogation :: Qui est là* ; Où vas-tu*
T La majuscule se place au début d'une phrase et aux noms propres. | Range chaque mot.
Toujours une majuscule :: Cameroun ; Douala ; Fatou ; Sanaga ; Noël
Pas de majuscule :: fleuve ; ville ; lundi ; mars ; élève
P Ce dialogue est mélangé. | Remets-le dans l'ordre.
« Bonjour, madame. > - Bonjour, mon enfant. > - Combien coûte ce fruit ? > - Cent francs. > - J'en prends deux. »
« Allô, qui parle ? > - C'est Issa. > - Tu vas bien ? > - Oui, merci. »
Awa demande : > « Veux-tu jouer ? > - D'accord ! répond Paul. > - Alors, courons ! »
= fr-reussir Réussir l'épreuve de français
i Lis toute l'épreuve avant d'écrire. Commence par ce que tu sais faire. Garde dix minutes pour relire.
i Pour relire une dictée : les verbes et leur sujet, les pluriels, les homophones, puis les accents.
O Le jour de l'étude de texte, avance avec méthode. | Remets les étapes dans l'ordre.
lire le texte une première fois > lire les questions > relire le texte > chercher la réponse dans le texte > répondre par une phrase complète > relire sa copie
O Pour une dictée, on écoute et on relit. | Remets les étapes dans l'ordre.
écouter la dictée en entier > écrire groupe par groupe > laisser une place si un mot manque > suivre la relecture du maître > vérifier l'accord des verbes > vérifier les pluriels et les homophones
T Répondre à une question, ce n'est pas écrire un seul mot. | Range chaque réponse à « Où va Bouba ? ».
Bonne réponse :: Bouba va au fleuve. ; Il va pêcher au fleuve. ; Bouba se rend au bord du Logone.
À améliorer :: Au fleuve. ; Il y va. ; Parce que le fleuve. ; bouba va fleuve
R Trouve la vérification à faire. | Relie chaque faute à la question qui aide à la corriger.
Les enfant jouent => Y en a-t-il plusieurs ?
Ils mange => Quel est le sujet ?
Il a manger => Puis-je dire « vendu » ?
Elle et partie => Puis-je dire « était » ?
paul arrive => Est-ce un nom propre ?
`);
