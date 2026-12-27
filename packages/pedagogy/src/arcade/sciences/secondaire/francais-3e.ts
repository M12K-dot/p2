import { fiches } from "../cep/fiches";

export const FRANCAIS_3E = fiches("LANGUE_FRANCAISE", String.raw`
# Grammaire de la phrase et du texte
@ f01 Analyser une phrase
= f3-analyse Nature et fonction des mots
i La nature d'un mot est sa classe (nom, adverbe, préposition…) ; elle se trouve dans le dictionnaire. La fonction est son rôle dans la phrase (sujet, COD, attribut…).
i L'apposition, séparée par une virgule, précise un nom. L'attribut du COD dit ce que devient ou ce que semble le COD : on l'a élu chef.
T Quatre fonctions que l'on confond souvent au BEPC. | Range chaque groupe entre guillemets selon sa fonction.
Apposition :: Moussa, « le gardien », ferme la grille. ; « Fatigué », le berger s'assit. ; Yaoundé, « capitale du pays », s'éveille.
Complément du nom :: la clé « de la réserve » ; une natte « en raphia » ; un remède « contre la toux »
Complément de l'adjectif :: fier « de son fils » ; facile « à lire » ; plein « de courage »
Attribut du COD :: On a élu Ada « présidente ». ; Je trouve ce film « ennuyeux ». ; Ce succès a rendu Kamga « célèbre ».
V L'analyse grammaticale emploie des termes précis. | Complète chaque analyse.
Dans « un vieux pont de bois », « vieux » est [épithète] du nom « pont ».
Dans « un vieux pont de bois », « de bois » est [complément] du nom « pont ».
Dans « le pont semble vieux », « vieux » est [attribut] du sujet.
Dans « il obéit à son père », « à son père » est [COI] du verbe.
Dans « il suit son père », « son père » est [COD] du verbe.
Dans « Vieux, le pont céda », « vieux » est mis en [apposition] au nom « pont ».
Dans « il est pris par la crue », « par la crue » est complément d'[agent].
+ sujet ~ Le sujet commande l'accord du verbe. ; adverbe ~ « Adverbe » est une nature, pas une fonction. ; pronom ~ « Pronom » est une nature, pas une fonction.
R Le petit mot « que » n'a pas toujours la même nature. | Relie chaque phrase à la nature de « que ».
Le livre « que » je lis est à toi. => pronom relatif, COD du verbe qui suit
Je crois « que » tu dors. => conjonction de subordination
« Que » veux-tu ? => pronom interrogatif
« Que » c'est beau ! => adverbe exclamatif
Il ne boit « que » de l'eau. => partie de la restriction, au sens de « seulement »
Il est plus grand « que » moi. => mot qui introduit le complément du comparatif
S La préposition est un mot invariable qui introduit un complément. | Touche les prépositions.
Le car roule [vers] Foumbot [sous] la pluie.
Il travaille [sans] relâche [depuis] lundi.
[Malgré] la fatigue, elle chante [avec] ses sœurs.
Ce sac [en] cuir est tombé [derrière] le banc.
[Dès] l'aube, les pêcheurs rament [contre] le courant.
Il partage son pain [entre] ses amis.
Passe [par] le pont, puis tourne aussitôt.
= f3-phrase-complexe Analyser la phrase complexe
i Il y a autant de propositions que de verbes conjugués. S'y ajoutent deux subordonnées sans verbe conjugué : la participiale (« La nuit venue, … ») et l'infinitive (« J'entends les enfants rire »).
i Pour trouver la principale, retire les subordonnées : ce qui reste contient le verbe principal.
G Repère les verbes conjugués avant de compter. | Règle le compteur sur le nombre de propositions de chaque phrase.
Il pleut, mais nous partons. => 2 propositions | 0 8 1
Dès que la cloche sonne, les élèves sortent et la cour s'anime. => 3 propositions | 0 8 1
Au bout du chemin, derrière l'église, vit un vieux forgeron. => 1 proposition | 0 8 1
Je sais que tu penses qu'il a tort. => 3 propositions | 0 8 1
Il prit son sac, salua tout le monde, sortit et disparut. => 4 propositions | 0 8 1
L'enfant qui a trouvé la clé que tu cherchais est mon fils. => 3 propositions | 0 8 1
Elle veut partir au champ avant le lever du soleil. => 1 proposition | 0 8 1
S La principale peut être coupée en deux par une subordonnée. | Touche le verbe de la proposition principale.
Quand le griot parlait, les enfants [écoutaient] ce qu'il disait.
Le pont que l'on a bâti l'an dernier [résiste] aux crues.
Je [voudrais] que tu me dises qui t'a frappé.
Bien qu'il fût malade, Essomba [refusa] le repos qu'on lui offrait.
La nuit étant tombée, nous [campâmes] où nous étions.
Ceux qui savent se taire [apprennent] plus vite.
T La proposition participiale et la proposition infinitive ont leur propre sujet. | Range chaque phrase selon sa subordonnée.
Participiale :: La pluie ayant cessé, ils repartirent. ; Le soleil couché, les hyènes sortent. ; Son travail fini, elle s'endormit.
Infinitive :: J'entends les enfants rire. ; Elle regarde la pluie tomber. ; Il sentit son cœur battre.
Conjonctive :: Je sais que tu viendras. ; Elle part dès que le coq chante. ; On craint que le lac ne déborde.
Relative :: Voici l'homme dont je t'ai parlé. ; Il a perdu la clé que tu cherches. ; Elle vit dans un lieu où nul ne va.
P Une phrase complexe emboîte plusieurs propositions. | Remets les groupes dans l'ordre.
Le vieux pont > que > l'on croyait > solide > s'est écroulé > hier.
Ceux > qui > ont soif > savent > où > trouver l'eau.
Il > partit > sans que > personne > s'en > aperçût.
La pluie > ayant > cessé, > les marchands > rouvrirent > leurs étals.
J'ignore > si > la lettre > que > j'ai écrite > est arrivée.
Plus > il > vieillit, > plus > son regard > s'adoucit.
@ f02 Relier et transformer
= f3-logique Concession, opposition, condition
i La concession nie une conséquence attendue : il pleut, et pourtant il sort (bien que, malgré, quoique, avoir beau). L'opposition met face à face deux faits différents (alors que, tandis que).
i Condition : si, pourvu que, à condition que, à moins que, en cas de.
i Bien que, quoique, pourvu que, à condition que, à moins que demandent le subjonctif ; même si et alors que, l'indicatif ; au cas où, le conditionnel.
T Pour reconnaître la concession, demande-toi si l'on attendait le résultat contraire. | Range chaque phrase selon le rapport exprimé.
Concession :: Bien qu'il pleuve, il sort. ; Malgré sa blessure, elle a gagné. ; Il a beau crier, nul ne l'entend. ; Quoiqu'il soit riche, il vit simplement.
Opposition :: Son frère est bavard, alors que lui se tait. ; L'un sème, tandis que l'autre dort. ; Au lieu de pleurer, agis.
Condition :: Pourvu qu'on m'aide, je réussirai. ; À moins qu'il ne pleuve, nous partirons. ; En cas d'absence, laissez un mot. ; Tu peux sortir, à condition de rentrer tôt.
V La conjonction choisit le mode du verbe. | Complète avec le verbe au mode et au temps qui conviennent.
Même si tu [cries], personne ne t'entendra. (crier)
Quoiqu'elle [ait] peur, elle avance. (avoir)
Au cas où tu [te perdrais], appelle-moi. (se perdre)
À condition que vous [soyez] sages, vous viendrez. (être)
Il s'enfuit alors que nous [dormions]. (dormir)
À moins qu'il ne [vienne] bientôt, nous partirons sans lui. (venir)
+ a ~ « Quoique » est suivi du subjonctif. ; êtes ~ « À condition que » est suivi du subjonctif. ; vient ~ « À moins que » est suivi du subjonctif. ; te perds ~ « Au cas où » est suivi du conditionnel.
R On varie l'expression sans changer l'idée. | Relie chaque phrase à celle qui a le même sens.
Bien que tu refuses, je viendrai. => Malgré ton refus, je viendrai.
Si tu refuses, je viendrai. => En cas de refus, je viendrai.
Si tu ne m'avais pas aidé, j'aurais échoué. => Sans ton aide, j'aurais échoué.
Comme tu m'as aidé, j'ai réussi. => Grâce à ton aide, j'ai réussi.
Il est vieux, pourtant il court vite. => Malgré son âge, il court vite.
Il est trop vieux pour courir vite. => Son âge l'empêche de courir vite.
S L'outil peut être une conjonction, une préposition ou un verbe. | Touche l'outil qui exprime la concession ou la condition.
[Bien que] la route soit longue, ils marchent {en chantant}.
[Malgré] l'orage, le marché reste ouvert.
Tu réussiras [à condition de] travailler.
Il [a beau] courir, le car s'éloigne.
[Quoique] pauvre, il partage son repas.
Elle viendra, [à moins que] le pont ne soit coupé.
[Même si] tu perds, garde la tête haute.
= f3-transformations Transformer une phrase
i Nominaliser, c'est changer un verbe ou un adjectif en nom : « il est franc » donne « sa franchise ».
i La phrase emphatique met un élément en relief : « C'est toi qui… », « Ce livre, je l'ai lu ». La phrase impersonnelle a pour sujet un « il » qui ne désigne personne.
V La nominalisation aide à enchaîner deux phrases. | Complète avec le nom tiré du verbe ou de l'adjectif.
Le prix du mil augmente : cette [augmentation] inquiète les familles.
Le lac est profond : sa [profondeur] surprend.
Le témoin est franc : sa [franchise] plaît au juge.
Le fleuve a débordé : ce [débordement] a noyé les champs.
Le vieux est sage : sa [sagesse] est connue.
Les criquets ont détruit la récolte : cette [destruction] est un drame.
Le roi est revenu : son [retour] est fêté.
+ augmentement ~ Ce mot n'existe pas. ; détruisement ~ Ce mot n'existe pas. ; franchesse ~ On dit : la franchise. ; profondité ~ On dit : la profondeur.
T Une même information peut prendre plusieurs formes. | Range chaque phrase selon sa construction.
Passive :: La branche a été cassée par le vent. ; Le voleur fut arrêté par la foule. ; Les prix seront remis par le maire.
Emphatique :: C'est le vent qui a cassé la branche. ; Cette branche, le vent l'a cassée. ; Moi, je reste ici.
Impersonnelle :: Il manque deux chaises. ; Il est arrivé un malheur. ; Il pleut depuis l'aube.
Nominale :: Arrestation du voleur par la foule. ; Violent orage hier à Edéa. ; Interdiction de fumer.
S La phrase emphatique attire l'attention sur un seul élément. | Touche l'élément mis en relief.
C'est [le gardien] qui a donné l'alerte.
[Ce masque], mon père le garde {depuis vingt ans}.
C'est [à Mora] que nous avons dormi.
[Eux], ils ne renoncent jamais.
Ce que j'aime, c'est [le silence de la forêt].
C'est [demain] que tout commence.
P Passive, emphatique ou impersonnelle : la forme change, l'ordre aussi. | Remets les groupes dans l'ordre.
C'est > ma sœur > qui > a réparé > le vélo.
Ce livre, > je > l'ai > déjà > lu.
Ce que > je > préfère, > c'est > le silence.
Il > est tombé > une pluie > très > froide.
C'est > à toi > que > je > parle.
Le pont > a été > détruit > par > la crue.
@ f03 Qui parle, et comment ?
= f3-enonciation La situation d'énonciation
i La situation d'énonciation répond à quatre questions : qui parle ? à qui ? où ? quand ?
i Énoncé ancré : je, tu, ici, hier, demain, présent, passé composé, futur ; il faut connaître la situation pour comprendre. Énoncé coupé : il, là, la veille, ce jour-là, passé simple.
R « Mbouda, le 3 avril. Chère tante, hier, la grêle a tout cassé ici : nos tomates, le toit du poulailler, et même la fenêtre de ta chambre ! Papa ne dit rien, mais je vois bien qu'il s'inquiète. Demain, les voisins viendront nous aider à réparer. Et toi, quand reviens-tu de Garoua ? Tu nous manques. Ta nièce, Solange. » | Relie chaque élément de la situation d'énonciation à ce qu'il désigne.
celle qui parle (« je ») => Solange
celle à qui l'on parle (« toi ») => la tante
le lieu où l'on écrit (« ici ») => Mbouda
le jour où l'on écrit => le 3 avril
le jour désigné par « hier » => le 2 avril
le jour désigné par « demain » => le 4 avril
S Certains mots n'ont de sens que si l'on sait qui parle, où et quand. | Touche ces mots.
[Hier], le car est passé sans s'arrêter.
[Je] [te] rejoins près du marché.
Le puits creusé [ici] ne tarit jamais.
[Nous] partirons {de Kribi} [demain].
Le maire viendra [la semaine prochaine] {à Obala}.
[Aujourd'hui], le marché ferme tôt.
[Tu] trouveras la clé sous la pierre.
T Un récit historique ne se lit pas comme une lettre. | Range chaque phrase.
Énoncé ancré dans la situation :: Je t'attends ici depuis ce matin. ; Demain, nous irons voir ton frère. ; Hier, tu m'as menti. ; Regarde ce nuage qui arrive ! ; Sortez maintenant, je vous prie.
Énoncé coupé de la situation :: Le lendemain, il quitta la ville. ; Ce jour-là, la reine reçut trois étrangers. ; En 1884, un traité fut signé à Douala. ; La veille, les guerriers avaient franchi le fleuve. ; Le roi régna dix ans, puis disparut.
X On lit dans le journal de Samba : « 5 juin. Je suis épuisé. Ici, personne ne me parle. Hier, j'ai marché jusqu'au fleuve. Demain, je partirai. » Un romancier transforme ce passage en récit. | Complète le récit.
Ce 5 juin, [il] était épuisé. Dans ce village, personne ne [lui] parlait.
[La veille], Samba [avait marché] jusqu'au fleuve.
[Le lendemain], c'était décidé, il [partirait]. Il ferma [son] cahier.
+ Hier ~ Dans un récit coupé, « hier » devient « la veille ». ; Demain ~ Dans un récit coupé, « demain » devient « le lendemain ». ; a marché ; mon
= f3-modalisation La présence de celui qui parle
i Celui qui parle montre s'il est sûr de lui (certainement, peut-être, le conditionnel) et ce qu'il ressent ou juge (hélas, une honte, magnifique).
i Ces marques s'appellent des modalisateurs. Sans elles, l'énoncé est neutre, objectif.
T Une seule nouvelle, plusieurs attitudes. | Range chaque phrase selon l'attitude de celui qui parle.
Il est certain :: Il est évident que la digue cédera. ; La digue cédera, aucun doute. ; La digue cédera, j'en suis sûr. ; La digue cédera forcément.
Il doute ou reste prudent :: La digue céderait, paraît-il. ; La digue pourrait céder. ; Peut-être la digue cédera-t-elle. ; Il semble que la digue cède.
Il exprime un sentiment, un jugement :: Hélas, la digue a cédé ! ; Cette digue est une honte. ; Heureusement, la digue a tenu. ; Quelle belle digue !
S Un seul mot suffit parfois à nuancer toute une phrase. | Touche le modalisateur.
[Selon toute apparence], la piste est abandonnée.
Ce [prétendu] guérisseur vend de l'eau sucrée.
Le ministre viendra [probablement] {en mars}.
[Je doute] que cette réponse suffise.
Le pont [devrait] tenir encore dix ans.
Il a, [sans aucun doute], pris le chemin du lac.
Deux hommes [seraient] retenus au poste de police.
R Verbe, adverbe, mode ou ponctuation : tout peut trahir celui qui parle. | Relie chaque procédé à son exemple.
conditionnel de la nouvelle incertaine => Le voleur serait un voisin.
adverbe de doute => Le voleur est peut-être un voisin.
verbe d'opinion => Je crois que le voleur est un voisin.
verbe « devoir » au sens de « sans doute » => Le voleur doit être un voisin.
guillemets d'ironie => Ce « grand » voleur a pris une cuillère.
vocabulaire péjoratif => Ce misérable a volé sa propre mère.
phrase exclamative => Un voleur, chez nous !
P Modaliser, c'est choisir un degré sur une échelle. | Range les formules de la plus négative à la plus positive.
C'est impossible. > C'est peu probable. > C'est probable. > C'est certain.
Je suis sûr qu'il ne viendra pas. > Je doute qu'il vienne. > Je crois qu'il viendra. > Je suis sûr qu'il viendra.
Personne ne le croit. > Quelques-uns le croient. > Beaucoup le croient. > Tous le croient.
C'est un échec total. > C'est assez décevant. > C'est satisfaisant. > C'est un triomphe.
Je refuse absolument. > J'ai de fortes réserves. > J'accepte sous conditions. > J'accepte avec joie.
Cela n'arrive jamais. > Cela arrive rarement. > Cela arrive souvent. > Cela arrive toujours.
# Conjugaison et orthographe
@ f04 Les temps et les modes
= f3-valeurs-temps Les valeurs des temps
i Le présent peut dire l'instant où l'on parle, une habitude, une vérité générale, ou rendre vivant un récit au passé (présent de narration).
i Le futur peut exprimer un ordre, une politesse, une supposition ; le conditionnel, un futur vu du passé ou une nouvelle non confirmée.
T Au BEPC, on demande souvent la valeur d'un présent. | Range chaque phrase selon la valeur du présent.
Moment où l'on parle :: Je t'entends mal, parle plus fort. ; En ce moment, le médecin examine ton père. ; Attention, la marmite déborde !
Habitude :: Tous les jeudis, elle vend au marché. ; Chaque soir, il relit ses leçons. ; D'ordinaire, nous mangeons à midi.
Vérité générale :: La Lune tourne autour de la Terre. ; Qui vole un œuf vole un bœuf. ; Le fer est un métal.
Récit au passé rendu vivant :: Le 20 mai 1972, les Camerounais votent. ; Ce soir-là, un cri éclate : tous accourent. ; Hier, je traverse le pont, et le voilà qui craque !
R Les autres temps ont aussi des emplois particuliers. | Relie chaque phrase à la valeur du temps employé.
Tu ne voleras point. => futur qui donne un ordre
Le car partira à six heures. => futur qui annonce un fait à venir
Je vous demanderai un peu de silence. => futur de politesse
On sonne : ce sera le facteur. => futur de supposition
Il pensait qu'elle viendrait. => conditionnel, futur vu du passé
Un avion se serait posé à Batouri. => conditionnel de la nouvelle non confirmée
Si j'avais encore vingt ans ! => imparfait du regret
S Le présent de narration surgit au milieu d'un récit au passé. | Touche les verbes au présent de narration.
Nous avancions sans bruit ; soudain, un tronc [s'abat] devant nous.
La foule attendait ; enfin, le rideau [s'ouvre].
Il faisait nuit. Un homme [apparaît] au coin de la rue.
Le gardien dormait ; l'enfant [prend] la clé et [court] vers la grille.
Nous étions à table quand la terre [se met] à trembler.
Le match finissait ; Ondoa [tire], et le filet [tremble].
V La valeur à exprimer est donnée entre parenthèses. | Complète avec le verbe au temps qui convient.
Demain matin, tu me [rendras] ce livre, sans faute. (rendre, ordre)
Bonjour, je [voulais] vous demander un service. (vouloir, politesse)
Une minute de plus, et le train [partait] sans nous. (partir, fait évité de peu)
Selon nos informations, le service du train [reprendrait] lundi. (reprendre, nouvelle non confirmée)
Ils [avançaient] à tâtons depuis une heure. (avancer, action qui dure)
En 1960, la foule [danse] dans les rues. (danser, présent de narration)
+ avancèrent ~ Le passé simple ne montre pas une action en train de durer. ; rendait ; reprit ~ Cette forme présente le fait comme sûr. ; partira
= f3-concordance Modes et concordance des temps
i Le subjonctif passé exprime un fait achevé : je regrette que tu sois parti. Le conditionnel passé exprime un fait qui n'a pas eu lieu : je serais venu.
i Le passé antérieur (il eut fini) précède un passé simple, après « dès que » ou « quand ». Dans les textes littéraires, on trouve le subjonctif imparfait : qu'il fût, qu'il vînt.
T L'accent circonflexe et le mot « que » sont de bons indices. | Range chaque forme selon son temps et son mode.
Subjonctif passé :: qu'il ait vu ; que tu sois venu ; qu'ils aient couru
Subjonctif imparfait :: qu'il vît ; qu'elle vînt ; qu'il fût
Conditionnel passé :: il aurait vu ; tu serais venu ; ils auraient couru
Passé antérieur :: il eut vu ; tu fus venu ; ils eurent couru
V Cherche si le fait est achevé, à venir ou irréel. | Complète avec le verbe au temps et au mode qui conviennent.
Paul, je regrette que tu [sois parti] sans me saluer hier. (partir)
Je doute qu'il [ait compris] la leçon d'hier. (comprendre)
Il faut que nous [partions] avant midi. (partir)
S'il avait su, il [serait venu] ce jour-là. (venir)
On m'avait dit que tu [avais déménagé] l'année précédente. (déménager)
Il espérait que nous [réussirions] l'an prochain. (réussir)
Dès qu'elle [eut fini], elle sortit. (finir)
+ est parti ; a compris ~ « Douter que » demande le subjonctif. ; aurait su ~ Pas de conditionnel après « si ». ; réussirons ~ Après « il espérait », le futur devient conditionnel.
S Un verbe ne respecte pas la concordance ou le mode. | Touche le verbe à corriger.
Elle voulait que je [viendrai] avec elle.
S'il [aurait] plu, le mil serait sauvé.
Nous partirons avant qu'il [fait] nuit.
Je regrette qu'elle [est] absente.
On exige que chacun [dit] la vérité.
Quoiqu'il [était] fatigué, il nous suivit.
Si tu [serais] venu, tu aurais vu la danse.
P Le premier verbe annonce souvent le temps du second. | Remets les groupes dans l'ordre.
Il aurait fallu > que > tu > viennes > plus tôt.
Si > j'avais su, > nous > aurions > attendu.
Dès qu'il > eut > aperçu > la fumée, > le gardien > donna l'alerte.
Quoiqu'il > fût > malade, > le vieux > maître > fit > sa leçon.
Elle > regrettait > que > ses amis > fussent > absents.
J'attendrai > ici > jusqu'à ce que > tu > aies > fini.
@ f05 Réussir la dictée
= f3-participes Participes passés et adjectifs difficiles
i Verbe pronominal : le participe s'accorde, sauf si le pronom « se » veut dire « à soi, l'un à l'autre » : elles se sont parlé. Si un COD suit, pas d'accord : elle s'est lavé les mains.
i Suivi d'un infinitif, il s'accorde si le COD placé avant fait l'action de l'infinitif : les enfants que j'ai vus courir. Avec un verbe impersonnel, il est invariable : les efforts qu'il a fallu.
i Le participe présent est invariable (fatiguant, convainquant) ; l'adjectif verbal s'accorde et peut s'écrire autrement (fatigant, convaincant).
T Dans « elles se sont parlé », « se » veut dire « l'une à l'autre ». | Range chaque phrase : le participe s'accorde-t-il ?
Il s'accorde :: Elles se sont levé… tôt. ; Ils se sont aperçu… de l'erreur. ; Les filles se sont baigné… dans le lac. ; Nous nous sommes trompé… de route. ; Ces pagnes se sont bien vendu… hier.
Il reste invariable :: Elles se sont lavé… les mains. ; Ils se sont parlé… longtemps. ; Les reines se sont succédé… ici. ; Elles se sont écrit… tous les mois. ; Ils se sont souri… sans un mot.
V Le participe présent exprime une action ; l'adjectif verbal, une qualité. | Complète avec la bonne orthographe.
Ce long voyage est [fatigant].
Le bruit [fatiguant] les malades, on ferma la porte.
Son argument est très [convaincant].
En [convainquant] le juge, il sauva son ami.
Cet élève [négligent] perd tous ses cahiers.
Luc, [négligeant] ses leçons, échoua.
Ils ont des goûts [différents].
Les avis [différant] sur ce point, on vota.
+ différends ~ Un différend est un désaccord entre deux personnes. ; fatigants ~ Le nom est au singulier. ; convaincu
S Chaque phrase d'un devoir contient une faute d'accord. | Touche le participe à corriger.
Les enfants que j'ai [vu] courir riaient.
Elles se sont [lavées] les mains.
Ils se sont [parlés] au téléphone.
Les efforts qu'il a [fallus] furent immenses.
Elle s'est [cassée] le bras en tombant.
Elles se sont [aperçu] de leur erreur.
Les deux rois se sont [succédés] sans se connaître.
R Avant d'accorder, on cherche la règle qui s'applique. | Relie chaque règle à son exemple.
avec « être », accord avec le sujet => Les pluies sont revenues.
avec « avoir », COD placé avant => Les pluies que nous avons reçues furent fortes.
avec « avoir », COD placé après => Nous avons reçu de fortes pluies.
avec « en », pas d'accord => Des pluies, nous en avons reçu.
suivi d'un infinitif, le COD fait l'action => Les pluies que j'ai vues tomber étaient fines.
verbe impersonnel, pas d'accord => Les pluies qu'il a fallu pour emplir ce puits !
= f3-dictee Les pièges de la dictée
i Quoique = bien que ; quoi que = quelle que soit la chose que. Davantage = plus ; d'avantages = de bénéfices. Quant à = pour ce qui est de. Plutôt = de préférence ; plus tôt = moins tard.
i Relis ta dictée trois fois : une fois pour le sens, une fois pour les accords (verbes, adjectifs, participes), une fois pour les homophones et les accents.
V Remplace pour vérifier. | Complète avec la bonne orthographe.
Il sortit, [quoique] malade.
Je te croirai, [quoi que] tu dises.
Tu es pâle : repose-toi [davantage].
Ce poste offre beaucoup [d'avantages].
Ne prends pas la piste, prends [plutôt] la route.
Ce matin, il s'est levé [plus tôt] que le coq.
Elle chante ; [quant] à moi, j'écoute.
Il ne reviendra [qu'en] juillet.
+ quand ~ « Quand » exprime le temps : lorsque. ; bien tôt ; d'avantage ~ Au sens de « plus », il s'écrit en un seul mot.
S Voici la dictée d'un candidat : une faute se cache dans chaque phrase. | Touche le mot mal écrit.
Le soleil se levait à peine, et déjà les [marchande] s'installaient.
Leurs paniers, [rempli] de tomates, brillaient de rosée.
Une vieille femme comptait [c'est] pièces une à une.
Des enfants couraient sans [ce] soucier de rien.
Le vent apportait l'odeur du poisson qu'on avait [fumer] la veille.
Bientôt, les premiers clients [arrivère], encore endormis.
On discutait les prix, on riait, puis on [partais] content.
R Des mots se prononcent de la même façon, mais seul le contexte dit lequel écrire. | Relie chaque mot à son sens.
ancre => pièce lourde qui retient un bateau
encre => liquide pour écrire
sceau => cachet officiel
seau => récipient pour l'eau
saut => bond
censé => supposé
sensé => plein de bon sens
dessein => projet, intention
P Lis la phrase entière dans ta tête, comme pendant une dictée. | Remets les groupes dans l'ordre.
Quelles que > soient > vos raisons, > dites-les > sans crainte.
Tout > ce qu'ils > disent > n'est pas > vrai.
C'est > en forgeant > qu'on > devient > forgeron.
Nulle > trace > de pas > ne > les > trahissait.
Les routes > qu'ils > ont > suivies > se perdent > au loin.
Elle > s'en > est > voulu > longtemps.
# Vocabulaire et style
@ f06 Le style et les mots
= f3-figures Les figures de style et leur effet
i Oxymore : deux mots contraires réunis (un silence bruyant). Litote : dire moins pour faire entendre plus (« Ce n'est pas mauvais »). Métonymie : nommer une chose par une autre qui lui est liée (boire un verre). Allégorie : donner un corps à une idée.
i Au BEPC, nommer la figure ne suffit pas : cite les mots, puis dis l'effet produit.
T Quatre figures à ne pas confondre. | Range chaque expression selon la figure employée.
Oxymore :: un silence assourdissant ; une douce violence ; une joie triste
Litote :: Ce chanteur n'est pas sans talent. ; Il n'est pas bête, ton frère. ; Je ne te déteste point.
Métonymie :: Toute la classe a ri. ; Le stade s'est levé d'un bond. ; Il a lu tout Mongo Beti.
Allégorie :: La Mort, une faux à la main, frappa chez lui. ; La Justice, yeux bandés, tient sa balance. ; La Faim, vieille femme maigre, parcourait la plaine.
R Une figure produit un effet sur le lecteur. | Relie chaque phrase à l'effet recherché.
« La terre boit, la terre rit, la terre danse. » => insister en répétant
« Il a mille ans de fatigue dans les os. » => exagérer pour frapper l'esprit
« Il s'est éteint au petit matin. » => adoucir l'idée de la mort
« Le vent, vieux voleur, emporta nos toits. » => prêter au vent une conduite humaine
« Quel génie ! » (à celui qui se trompe de porte) => se moquer en disant le contraire
« Un soleil noir se leva sur la ville. » => surprendre par une contradiction
S La métaphore dit qu'une chose en est une autre, sans outil de comparaison. | Touche la métaphore.
La savane est [une mer d'herbe] où passent les bœufs.
Le fleuve, [ruban d'argent], se perd dans la forêt.
Les phares du car étaient [deux yeux jaunes] {au bout de la piste}.
Ses paroles, [miel et poivre], me poursuivaient.
Le marché est [une ruche] {dès l'aube}.
La lune, [lampe des pauvres], éclairait le sentier.
V Une bonne réponse nomme la figure avec exactitude. | Complète chaque phrase avec le nom de la figure.
« La pluie pleure sur les tôles » est une [personnification].
« Fort comme un buffle » est une [comparaison].
« Cet élève est un buffle » est une [métaphore].
« Je te l'ai dit un million de fois » est une [hyperbole].
« Il n'est plus de ce monde » est un [euphémisme].
« Une obscure clarté » est un [oxymore].
+ rime ; strophe ; didascalie
= f3-mot-contexte Expliquer un mot dans son contexte
i Pour expliquer un mot, donne le sens qu'il a dans le texte, pas tous ceux du dictionnaire, puis vérifie en remplaçant le mot dans la phrase.
i Aide-toi du contexte et de la formation du mot : « insatiable » = in (pas) + satiable (que l'on peut rassasier).
R « Le vieux Nkolo n'était pas homme à plier. Quand l'administrateur voulut confisquer ses terres, il s'assit devant sa case et refusa de bouger. Trois jours, il essuya les injures sans broncher. Le quatrième, les villageois, gagnés par son calme, vinrent s'asseoir à ses côtés. L'administrateur, confondu, remonta dans sa voiture. On dit qu'il en perdit le sommeil. » | Relie chaque mot du texte à son sens dans ce passage.
plier => céder, se soumettre
confisquer => prendre par la force ou par l'autorité
essuya => subit, supporta
sans broncher => sans la moindre réaction
gagnés => touchés, entraînés peu à peu
confondu => déconcerté, réduit au silence
T Repérer les champs lexicaux révèle le sujet profond d'un texte. | Range chaque mot dans son champ lexical.
L'oppression :: chaînes ; fouet ; joug ; corvée ; tyran
La liberté :: s'affranchir ; indépendance ; s'évader ; émanciper
La misère :: haillons ; famine ; mendier ; dénuement
V Dans un adjectif en -ible ou en -able, le préfixe in- (ou il-, im-, ir-) donne souvent le sens « que l'on ne peut pas ». | Complète chaque explication avec le bon infinitif.
« Invincible » : que l'on ne peut pas [vaincre].
« Insatiable » : que l'on ne peut pas [rassasier].
« Inaudible » : que l'on ne peut pas [entendre].
« Indicible » : que l'on ne peut pas [dire].
« Inéluctable » : que l'on ne peut pas [éviter].
« Illisible » : que l'on ne peut pas [lire].
« Intarissable » : que l'on ne peut pas [épuiser].
+ boire ; écrire ; dormir
P Un proverbe s'explique lui aussi par son contexte. | Remets les morceaux de chaque proverbe dans l'ordre.
Bien mal > acquis > ne profite > jamais.
Pierre > qui > roule > n'amasse pas > mousse.
Tel > est pris > qui > croyait > prendre.
Qui > veut > voyager > loin > ménage > sa monture.
C'est > au pied > du mur > qu'on voit > le maçon.
Les petits > ruisseaux > font > les grandes > rivières.
@ f07 Genres, types et tonalités
= f3-genres Les genres littéraires et les types de textes
i Genres : roman, nouvelle, conte, poésie, théâtre, autobiographie, essai. Types de textes : narratif, descriptif, explicatif, argumentatif, injonctif.
i Un même genre peut mêler plusieurs types : dans un roman, on raconte, on décrit et on argumente.
i Repères : Oyono, Une vie de boy ; Mongo Beti, Mission terminée ; Oyônô Mbia, Trois prétendants… un mari ; Bebey, Le Fils d'Agatha Moudio ; Laye, L'Enfant noir ; Diop, Les Contes d'Amadou Koumba ; Césaire, Cahier d'un retour au pays natal.
T Pose-toi la question : que fait ce passage ? | Range chaque extrait selon son type.
Narratif (il raconte) :: Elle ouvrit la lettre, pâlit, puis courut vers la gare. ; Au troisième jour, les rameurs aperçurent enfin la côte. ; Le chef se leva et renvoya les messagers.
Descriptif (il montre) :: Devant la case s'étendait une cour ombragée de manguiers. ; Son visage maigre ressemblait à une vieille carte. ; Au sud, la forêt formait un mur sombre.
Explicatif (il fait comprendre) :: La marée est due surtout à l'attraction de la Lune. ; On appelle « jachère » une terre que l'on laisse reposer. ; Le fer rouille parce qu'il réagit avec l'air et l'eau.
Argumentatif (il défend une idée) :: Protégeons la forêt, car elle garde nos sources. ; Certes, la ville attire, mais elle déçoit souvent. ; Interdire n'est pas éduquer : mieux vaut convaincre.
R Quelques grands livres d'Afrique et des Antilles se rencontrent au collège et au lycée. | Relie chaque auteur à l'une de ses œuvres.
Ferdinand Oyono => Une vie de boy (roman)
Mongo Beti => Mission terminée (roman)
Guillaume Oyônô Mbia => Trois prétendants… un mari (théâtre)
Francis Bebey => Le Fils d'Agatha Moudio (roman)
Camara Laye => L'Enfant noir (récit d'enfance)
Birago Diop => Les Contes d'Amadou Koumba (contes)
Aimé Césaire => Cahier d'un retour au pays natal (poésie)
S Le texte injonctif dit ce qu'il faut faire ou ne pas faire, et pas seulement à l'impératif. | Touche le mot ou le groupe qui exprime l'ordre ou l'interdiction.
[Ouvrez] le capot avant tout contrôle.
[Ne jamais laisser] un enfant seul près du puits.
Vous [devez] signaler toute absence.
[Défense de] stationner devant l'entrée.
[Il est interdit de] pêcher ici.
Tu [fermeras] la porte en sortant.
V Chaque genre a sa définition. | Complète avec le nom du genre.
Le récit que l'auteur fait de sa propre vie est une [autobiographie].
Un long récit de fiction en prose est un [roman].
Un récit bref à l'intrigue serrée est une [nouvelle].
Une pièce qui fait rire et finit bien est une [comédie].
Le long récit des exploits d'un héros est une [épopée].
Un livre où l'auteur développe ses idées est un [essai].
Un article écrit après une enquête sur place est un [reportage].
+ sonnet ~ Un sonnet est un poème de quatorze vers. ; tragédie ~ La tragédie n'est pas faite pour amuser. ; proverbe
= f3-tonalites Les tonalités d'un texte
i La tonalité (ou registre littéraire) est l'impression que le texte produit : rire, pitié, admiration, inquiétude…
i Lyrique : sentiments personnels. Épique : exploits grandis. Pathétique : pitié. Tragique : destin sans issue. Fantastique : hésitation entre le réel et le surnaturel. Satirique : critique par la moquerie.
T Quelle impression te laisse chaque passage ? | Range chaque extrait selon sa tonalité.
Lyrique :: Ô mon village, ton absence me serre le cœur ! ; Je t'ai perdue, et le soir n'a plus de couleur. ; Comme je vous aimais, collines de mon enfance !
Épique :: Seul contre mille, il fendit l'armée comme la foudre. ; La terre trembla sous le pas de dix mille guerriers. ; Son cri renversa les murailles et fit fuir les lions.
Fantastique :: Le portrait avait changé : à présent, l'homme me souriait. ; Je m'approchai du miroir : mon reflet ne bougea pas. ; La porte était fermée à clé, et pourtant quelqu'un respirait près de moi.
Pathétique :: L'orphelin, pieds nus, tendait sa main vide aux passants. ; La vieille attendait chaque soir un fils qui ne reviendrait plus. ; Grelottant, l'enfant partagea son dernier pain avec son chien.
R L'auteur choisit une tonalité pour agir sur son lecteur. | Relie chaque tonalité à son effet.
comique => faire rire
tragique => montrer un héros qui ne peut échapper à son destin
lyrique => faire partager des sentiments personnels
épique => faire admirer des exploits extraordinaires
pathétique => faire naître la pitié
fantastique => faire hésiter entre réel et surnaturel
satirique => se moquer pour critiquer
didactique => instruire
S Le poète lyrique laisse parler son cœur. | Touche le mot ou le groupe qui exprime ou appelle l'émotion.
[Ô] fleuve, emporte loin la pirogue !
[Hélas], la saison des mangues est finie.
[Je pleure] encore devant la case fermée.
[Que je regrette] le chant des pilons !
Le car passe, et [mon cœur se serre] au tournant.
Au matin, [quelle joie] de revoir la colline !
O Dans un récit fantastique, l'étrange n'apparaît parfois qu'à la dernière ligne. | Remets les phrases dans l'ordre.
Ce soir-là, je rentrais seul par la vieille piste. > Au bord du chemin, un vieillard me demanda du feu. > Je lui tendis ma boîte d'allumettes, qu'il garda dans sa main. > Je repris ma route sans oser la réclamer. > Arrivé au village, je racontai cette rencontre à mon oncle. > Il pâlit et me fit décrire l'homme. > « C'est le vieux Zoa, murmura-t-il ; il est mort depuis dix ans. » > J'éclatai de rire, mais ma boîte n'était plus dans ma poche.
# Réussir le BEPC
@ f08 L'étude de texte
= f3-comprendre Idée générale et idées principales
i L'idée générale répond, en une phrase, à la question : de quoi parle le texte, et que dit-il sur ce sujet ? Les idées principales correspondent aux parties du texte.
i Ne confonds pas ce que le texte dit, ce qu'il laisse deviner et ce que tu imagines.
T « Dans notre quartier, le puits était le vrai marché des nouvelles. On y venait pour l'eau, on y restait pour les paroles. Les femmes y réglaient les disputes mieux que le chef lui-même. Quand la mairie installa une borne-fontaine devant chaque maison, tout le monde applaudit. Puis, peu à peu, la place se vida. Les voisines ne se croisaient plus. On avait gagné du temps, mais on avait perdu la conversation. Un soir, ma grand-mère prit sa vieille calebasse et retourna au puits. Elle n'avait pas besoin d'eau. » | Range chaque affirmation selon ce que dit le texte.
Le texte le dit :: On échangeait des nouvelles au puits. ; La mairie a installé des bornes-fontaines. ; Les voisines se voient moins qu'avant. ; La grand-mère est retournée au puits.
Le texte dit le contraire :: Les habitants ont mal accueilli les bornes-fontaines. ; La grand-mère manquait d'eau. ; Le chef réglait mieux les disputes que les femmes.
On ne peut pas le savoir :: Le puits a été creusé en 1950. ; Le narrateur a deux frères. ; L'eau de la borne-fontaine est payante.
R Dans un récit, les bornes-fontaines remplacent le vieux puits où tout un quartier se retrouvait. | Relie chaque passage à l'idée qu'il exprime.
« On y venait pour l'eau, on y restait pour les paroles. » => Le puits créait des liens entre les habitants.
« Tout le monde applaudit. » => Le progrès est d'abord bien accueilli.
« Peu à peu, la place se vida. » => La vie commune disparaît.
« On avait gagné du temps. » => Le narrateur reconnaît un avantage au progrès.
« Mieux que le chef lui-même » => Les femmes avaient une vraie autorité.
De retour au puits, « elle n'avait pas besoin d'eau ». => Elle cherche de la compagnie.
S Un paragraphe bien construit développe une seule idée principale ; le reste l'illustre. | Touche la phrase qui donne l'idée principale.
[Le sport éduque.] {On y apprend à perdre sans tricher.} {On y apprend à jouer pour les autres.}
{Il donne de l'ombre.} {Il retient le sol.} [Bref, l'arbre nous protège.]
{À Maroua, on tanne le cuir.} {À Foumban, on sculpte.} [Chaque ville a son artisanat.]
[Lire ouvre l'esprit.] {Le roman fait voyager.} {L'essai fait réfléchir.}
{Le bruit fatigue.} {La fumée fait tousser.} [La ville use ses habitants.]
[Le mensonge isole.] {Le menteur perd ses amis.} {On doute même de ses vérités.}
{Elle cousait la nuit.} {Elle vendait le jour.} [Ma mère travaillait sans repos.]
X « La sécheresse durait depuis deux ans. Les anciens interrogeaient le ciel, les jeunes regardaient la route. Un à un, ils partirent pour la ville, leurs chaussures à la main pour ne pas les user. Moussa, lui, resta. Il creusa, seul, un bassin derrière la colline. On riait de lui. Quand la pluie revint, le bassin se remplit, et ceux qui riaient vinrent y boire. Moussa ne dit rien : il leur tendit une calebasse. » | Complète le résumé de ce texte.
Ce récit montre comment Moussa sauve son village de la [sécheresse].
Alors que les jeunes partent pour la [ville], il choisit de [rester] et creuse un [bassin].
Les autres se [moquent] d'abord de lui. À la fin, il leur donne à boire sans [rancune].
L'auteur fait ainsi l'éloge de la persévérance et de la [générosité].
+ partir ~ Relis : « Moussa, lui, resta. » ; vengeance ~ Moussa ne se venge pas : il tend une calebasse. ; inondation
= f3-repondre Répondre et justifier
i Une bonne réponse est une phrase complète. Elle affirme, puis prouve avec une citation courte entre guillemets, puis explique cette citation.
i Lis bien le verbe de la question : relever, c'est recopier ; justifier, c'est prouver ; expliquer, c'est faire comprendre.
P Une réponse complète suit un ordre : j'affirme, j'annonce la citation, je cite, j'explique. | Remets chaque réponse dans l'ordre.
Le personnage est avare. > On le voit quand l'auteur écrit : > « Il comptait les grains de riz. » > Ce geste montre qu'il ne veut rien perdre.
Le narrateur regrette son enfance. > En effet, il s'écrie : > « Rendez-moi mes matins de mangues ! » > Cette exclamation traduit sa nostalgie.
L'enfant a très peur. > Le texte précise en effet : > « Il n'osait plus respirer. » > Cette image insiste sur son angoisse.
Ce passage est une description. > On y relève, par exemple, cette phrase : > « La plaine s'étendait à perte de vue. » > Cet imparfait peint le décor.
L'auteur critique l'argent facile. > Il écrit, à propos de la fortune : > « Elle brille, puis ne laisse que cendres. » > Cette image du feu annonce la ruine.
La mère est courageuse. > Le narrateur rapporte ce détail : > « Elle repartit au champ sous l'orage. » > Cette phrase prouve que rien ne l'arrête.
R Beaucoup de points se perdent parce que la question est mal lue. | Relie chaque question à ce qu'il faut faire.
Relevez deux adjectifs. => Recopier deux mots exacts du texte.
Justifiez votre réponse. => Donner une preuve tirée du texte.
Donnez un titre au texte. => Résumer l'idée générale en quelques mots.
Expliquez le mot « essuyer ». => Dire le sens du mot dans ce passage.
Dégagez le plan du texte. => Séparer les parties et les nommer.
De quel type de texte s'agit-il ? => Dire s'il raconte, décrit, explique ou argumente.
Qui raconte l'histoire ? => Identifier le narrateur.
S Question posée : « Relevez les indices de la pauvreté du personnage. » | Touche l'indice à relever.
Kana entra, vêtu d'[une chemise cent fois reprisée].
Il salua la foule et posa [sa seule couverture].
Dans sa main brillait [sa dernière pièce].
Il mangeait [un jour sur deux], mais souriait toujours.
Ses sandales, [taillées dans un vieux pneu], claquaient sur le sol.
[Il devait trois mois de loyer], mais il chantait {du matin au soir}.
T Le correcteur attend une affirmation et une preuve. | Range chaque réponse d'élève.
Réponse complète :: Il est généreux, car il « donne son unique manteau ». ; Elle a peur : ses mains « tremblaient », dit le texte. ; Le lieu est désert, puisqu'« aucun pas » n'y résonne. ; Le père est sévère : un seul « regard » fait taire l'enfant.
Affirmation sans preuve :: Il est généreux, c'est évident. ; Elle a peur, je crois. ; Le lieu est désert, comme on le voit.
Citation sans réponse :: « donne son unique manteau » ; « tremblaient » ; « aucun pas »
@ f09 Argumenter
= f3-argumentation Convaincre et persuader
i Convaincre, c'est s'adresser à la raison : preuves, chiffres, logique. Persuader, c'est toucher les sentiments : images, questions oratoires, exclamations.
i Un argument peut s'appuyer sur la logique, l'expérience, une valeur morale ou l'autorité d'un spécialiste.
T D'où cet argument tire-t-il sa force ? | Range chaque argument selon son type.
Autorité d'un spécialiste :: Les médecins recommandent de dormir assez. ; Les spécialistes des sols déconseillent les feux de brousse. ; Selon l'Organisation mondiale de la santé, le tabac tue.
Expérience vécue :: J'ai moi-même appris à nager en un mois. ; Dans mon village, le forage a changé nos vies. ; Ma voisine vend mieux depuis qu'elle sait compter.
Raisonnement logique :: Si l'eau est sale, les maladies se répandent. ; Sans route, les récoltes pourrissent sur place. ; Moins on coupe d'arbres, moins le sol s'use.
Valeur morale :: Il serait injuste de priver les filles d'école. ; Respecter les anciens est un devoir. ; Partager, c'est rester humain.
V Le verbe dit ce que fait celui qui argumente. | Complète avec le verbe qui convient.
J'[approuve] votre idée : tous les faits la confirment.
L'exemple du jardin [illustre] bien mon argument.
On m'[objecte] que le projet est cher ; je réponds qu'il rapportera.
L'accusé [nie] les faits : il dit n'avoir rien vu.
Après ce long débat, je [conclus] que l'école doit ouvrir.
Je vous [concède] ce point, mais l'essentiel reste vrai.
Ces chiffres [prouvent] que la pêche recule.
+ décris ; ignorent ; raconte
S Pour persuader, l'orateur interpelle et émeut son public. | Touche le mot ou le groupe qui cherche à toucher le lecteur.
[Voulons-nous vraiment] des rivières mortes ?
[Chers amis], le moment est venu d'agir.
[Imaginez] un marché sans fruits.
Nos enfants, [nos pauvres enfants], boiront cette eau.
Se taire aujourd'hui serait [une honte].
[Jamais, jamais] nous ne vendrons cette forêt.
R Une thèse a besoin d'un argument fait pour elle. | Relie chaque thèse à l'argument qui la soutient.
Il faut apprendre une langue du pays. => Elle relie les jeunes à leurs grands-parents.
Il faut trier les déchets. => Le verre et le plastique peuvent resservir.
Il faut lire chaque jour. => Le vocabulaire s'enrichit page après page.
Il faut porter un casque à moto. => Il protège la tête en cas de chute.
Il faut apprendre à nager. => Les fleuves et les lacs sont nombreux chez nous.
Il faut voyager. => On découvre d'autres façons de vivre.
= f3-plan Construire le devoir argumentatif
i Introduction : amener le sujet, poser la question, annoncer le plan. Développement : un paragraphe par argument, avec un exemple. Conclusion : bilan, réponse, ouverture.
i Des connecteurs guident le lecteur : tout d'abord, en outre, toutefois, en définitive.
O Sujet : « Vit-on mieux en ville qu'au village ? » | Remets les phrases de ce devoir dans l'ordre.
De plus en plus de jeunes quittent leur village pour la ville. > Mais y vit-on vraiment mieux ? > Nous verrons d'abord les avantages de la ville, puis ses limites. > Certes, la ville offre des écoles, des hôpitaux et des emplois. > Cependant, la vie y est chère et souvent solitaire. > De plus, le bruit et la fumée y abîment la santé. > En somme, la ville aide à réussir, mais ne rend pas toujours heureux. > Ne faudrait-il pas plutôt apporter au village ce qui lui manque ?
T Chaque partie du devoir a ses tâches. | Range chaque tâche dans la bonne partie.
Introduction :: amener le sujet ; poser la question à traiter ; annoncer le plan
Développement :: donner un argument par paragraphe ; illustrer par un exemple ; répondre à une objection ; citer un fait précis
Conclusion :: dresser le bilan ; donner sa réponse finale ; ouvrir sur une autre question
X Une candidate répond au sujet : « Le sport est-il utile à la jeunesse ? » | Complète son texte avec le mot de liaison qui convient.
[Tout d'abord], le sport entretient la santé, [parce qu']il fortifie le cœur.
[Par exemple], mon oncle, qui marche chaque matin, ne s'essouffle plus.
[En outre], il a une deuxième vertu : il rapproche les gens, qui oublient leurs querelles.
[Toutefois], tout excès est dangereux : il faut s'arrêter à temps, [sous peine de] se blesser.
[En définitive], faisons du sport, mais avec mesure.
+ bien que ~ « Bien que » est suivi du subjonctif. ; malgré ~ « Malgré » est suivi d'un nom. ; tandis que
S Sujet : « Faut-il protéger la forêt ? » Une phrase n'a rien à faire dans chaque série. | Touche la phrase hors sujet.
{La forêt abrite des milliers d'espèces.} [Mon cousin chante bien.] {Elle nous donne des remèdes.}
{Couper un arbre prend une heure.} {Le voir grandir prend cent ans.} [Le car est en retard.]
[J'aime le riz sauté.] {Le bois est une richesse.} {Mais il faut le couper avec mesure.}
{Les racines retiennent le sol.} [Mon école a douze salles.] {Sans elles, la pluie l'emporte.}
{On peut replanter.} {Des villages le font déjà.} [Le football passionne les foules.]
{La forêt attire des visiteurs.} [Ma montre avance.] {Ils font vivre des guides.}
@ f10 La rédaction
= f3-recit-examen Écrire un récit à l'examen
i Lis le sujet trois fois : qui raconte ? où ? quand ? quelles consignes (dialogue, description, sentiments) ? Choisis un temps de base et garde-le.
i Un récit réussi pose un cadre, fait naître un problème, montre des sentiments et finit par une leçon ou une surprise.
O Sujet : « Raconte un événement qui t'a fait changer d'avis sur quelqu'un. » | Remets les phrases du récit dans l'ordre.
Ce samedi-là, ma mère m'envoya au marché, seule pour la première fois. > Elle me confia deux mille francs, que je serrai dans mon poing. > Devant l'étal de poisson, j'ouvris la main : l'argent avait disparu. > Je refis tout le chemin, les yeux au sol. > Près du pont, le petit cireur que tout le monde évitait m'arrêta. > Il me tendit mes deux billets, tout froissés. > Je voulus lui en donner un, mais il refusa en riant. > Depuis ce jour, je ne passe plus devant lui sans le saluer.
S Un candidat a mêlé les temps : son récit est au passé, mais des verbes au présent se sont glissés. | Touche le verbe à corriger.
Le vent soufflait et les arbres [tremblent].
Je courus vers la porte et je [crie] de toutes mes forces.
Mon père prit la lampe, puis il [sort].
Nous marchions depuis une heure quand la pluie [commence].
Elle me regardait et ses yeux [brillent].
Soudain, un homme apparut et [barre] la route.
V Remplace « être », « avoir » et « il y a » par un verbe qui fait voir ou entendre. | Complète avec le verbe le plus précis.
Une odeur de fumée [flottait] dans l'air.
Un chemin étroit [serpentait] entre les rochers.
À la fin du match, la foule [envahit] le stade.
Le tonnerre [gronda] au loin.
Une lueur pâle [éclairait] la salle.
Ses jambes [fléchirent] sous le poids du sac.
Des larmes [coulaient] sur ses joues.
+ était ~ Cherche un verbe plus précis. ; avait ~ Cherche un verbe plus précis. ; faisait ~ Cherche un verbe plus précis.
T Au brouillon, on note ses idées avant de les ordonner. | Range chaque note.
Le cadre :: la rue encore humide, à l'aube ; mon cousin et moi, en vacances à Kumbo ; une gare routière, un jour de fête
L'action :: le chauffeur freina brusquement ; nous poussâmes la voiture ; je rattrapai le voleur
Les sentiments, les sensations :: mes mains tremblaient ; une joie folle m'envahit ; ma gorge était sèche
La leçon :: j'ai compris qu'il faut oser demander de l'aide ; depuis, je ne juge plus personne à son habit ; la colère est mauvaise conseillère
= f3-ecrits Les écrits de la vie courante
i Chaque écrit a un but, un destinataire et des règles : lettre de demande, compte rendu, avis, résumé, curriculum vitae.
i Le résumé garde les idées essentielles, dans l'ordre du texte, avec tes propres mots, sans exemple inutile ni avis personnel.
R Avant d'écrire, demande-toi : pour qui, et pour quoi faire ? | Relie chaque situation à l'écrit qui convient.
Rapporter à sa classe une visite d'usine => un compte rendu
Solliciter une bourse auprès du maire => une lettre de demande
Informer tout le collège d'un changement d'horaire => un avis affiché
Présenter ses études et son expérience => un curriculum vitae
Dire l'essentiel d'un article en peu de mots => un résumé
Donner son opinion sur un roman => une critique
X Habiba, élève de troisième à Meiganga, écrit à la directrice d'une pharmacie. | Complète sa lettre.
Madame la Directrice, j'ai l'honneur de [solliciter] un stage de deux semaines dans votre pharmacie.
[Passionnée] par les sciences, je souhaite [découvrir] votre métier. Mon professeur peut [témoigner] de mon sérieux.
Vous trouverez [ci-joint] mon dernier bulletin.
Dans l'[espoir] d'une réponse favorable, je vous prie d'agréer, Madame la Directrice, mes salutations [respectueuses].
+ exiger ~ On sollicite un stage, on ne l'exige pas. ; respectueux ~ « Salutations » est au féminin pluriel. ; Passionné ~ C'est Habiba qui écrit : accorde au féminin.
S Pour résumer cet article, il faut retirer un détail par phrase. | Touche le détail inutile.
La crue a détruit le pont, [qui était peint en vert].
Le maire, [un homme à lunettes], promet des travaux rapides.
Les élèves traversent en pirogue, [en chantant souvent].
Deux familles, [qui aiment la danse], ont perdu leurs champs.
Les secours, [vêtus de gilets orange], ont distribué des vivres.
La route sera rouverte en mai, [le mois des mangues].
T Chaque écrit a ses formules. | Range chaque phrase dans l'écrit d'où elle vient.
Avis :: Il est porté à la connaissance des élèves que le portail fermera à 7 h 30. ; À tous les candidats : réunion vendredi à 10 h. ; Perdu : un cartable bleu, près de la cantine.
Compte rendu de réunion :: La séance, ouverte à 9 h, a réuni vingt délégués. ; Le premier point a porté sur la propreté de la cour. ; La séance a été levée à 11 h.
Lettre de demande :: J'ai l'honneur de solliciter une bourse d'études. ; Veuillez trouver ci-joint mon bulletin. ; Je vous prie d'agréer mes salutations distinguées. ; Je reste à votre disposition pour un entretien.
`, { classe: { curriculum: "CM-FR", level: "TROISIEME" } });
