import { fiches } from "../cep/fiches";

export const FRANCAIS_4E = fiches("LANGUE_FRANCAISE", String.raw`
# Grammaire de la phrase et du texte
@ f01 Les propositions subordonnées
= f4-subordonnees Reconnaître les subordonnées
i La relative complète un nom, son antécédent. La complétive, ouverte par « que », joue le rôle d'un nom : COD le plus souvent, parfois sujet ou attribut. L'interrogative indirecte dépend d'un verbe comme demander, ignorer, savoir.
i La circonstancielle dit quand, pourquoi, dans quel but, avec quel résultat. Elle s'ouvre par une conjonction : quand, parce que, pour que, si bien que…
T Le mot qui ouvre la subordonnée ne suffit pas : cherche aussi ce qu'elle complète. | Range chaque phrase selon sa subordonnée.
Relative :: Le car qui vient de Tibati est en retard. ; Voici la raison pour laquelle je t'écris. ; Il évite les gens dont il se méfie.
Complétive :: Je crains que la pluie ne gâte la récolte. ; On raconte que ce lac est sacré. ; Il est évident que tu progresses.
Interrogative indirecte :: Dis-moi qui a gagné la course. ; J'ignore pourquoi il pleure. ; Elle demande si tu viens. ~ Ce « si » pose une question, il n'exprime pas une condition.
Circonstancielle :: Dès qu'il fait jour, elle part au champ. ; Il se tait parce qu'il a honte. ; Il court si vite qu'on ne le voit plus.
S Supprime la subordonnée en pensée : la principale reste debout. | Touche la proposition subordonnée.
[Quand l'harmattan souffle], les lèvres gercent.
La maison [que mon oncle bâtit] aura deux étages.
Je doute [qu'il dise la vérité].
Le berger, [dont le troupeau s'égare], appelle à l'aide.
[Bien qu'il pleuve], le match continue.
Demande-lui [où il a trouvé ce masque].
R Une subordonnée remplit une fonction, comme un simple groupe nominal. | Relie chaque phrase à la fonction de la subordonnée.
J'attends « que tu reviennes ». => COD du verbe principal
« Qu'il mente » me surprend. => sujet du verbe principal
Mon souhait est « que tu guérisses ». => attribut du sujet
Il revoit le jour « où elle partit ». => complément de l'antécédent
Il se tait « parce qu'il a tort ». => complément circonstanciel de cause
Il chante « dès qu'il se lève ». => complément circonstanciel de temps
V Le mot subordonnant dépend du verbe, de l'antécédent et de la préposition. | Complète avec le mot subordonnant qui convient.
L'arbre à l'ombre [duquel] nous mangions est tombé.
La branche sur [laquelle] il s'assit craqua.
Je me demande [si] oui ou non il viendra.
C'est un homme [dont] la parole compte.
Il craint [que] la piste ne soit coupée.
Les amis avec [lesquels] je joue habitent ici.
Explique-moi [comment] on tresse ce panier.
+ lequel ; lesquelles ~ « Lesquelles » reprend un nom féminin pluriel. ; quoique ~ « Quoique » veut dire « bien que ».
= f4-circonstancielles Temps, cause, conséquence, but
i Cause : parce que, puisque, comme. Conséquence : si bien que, si… que, tellement… que. Le fait est réel, on emploie l'indicatif.
i But : pour que, afin que, de peur que. Le résultat est seulement voulu ou redouté : on emploie le subjonctif.
R Chaque conjonction apporte une nuance précise. | Relie chaque conjonction à ce qu'elle exprime.
puisque => une cause que l'autre connaît déjà
sous prétexte que => une cause à laquelle celui qui parle ne croit pas
si bien que => une conséquence
afin que => un but à atteindre
de peur que => un résultat que l'on veut éviter
dès que => un fait suivi aussitôt d'un autre
pendant que => un fait qui se déroule en même temps qu'un autre
T La cause vient avant le fait ; la conséquence et le but viennent après. | Range chaque phrase selon la circonstance exprimée.
Temps :: À peine fut-il couché qu'il s'endormit. ; Depuis que le puits est tari, on va à la source. ; Elle attendit jusqu'à ce que la pluie cesse.
Cause :: Comme il n'avait pas de pirogue, il fit le tour du lac. ; On l'aime parce qu'il est juste. ; Puisque tu connais la route, guide-nous.
Conséquence :: Il a tant crié qu'il n'a plus de voix. ; La route est bloquée, si bien que nous dormirons ici. ; Le vent fut si fort que le toit s'envola.
But :: Parle fort pour que tous t'entendent. ; Il cacha la lettre de peur qu'on ne la lise. ; Il note tout afin que rien ne se perde.
S Une conjonction tient parfois en un seul mot ; quand elle en compte plusieurs, on parle de locution conjonctive. | Touche la conjonction qui ouvre la subordonnée.
[Comme] le car tardait, nous partîmes à pied.
Le vent souffla [si bien que] les toits s'envolèrent.
Elle répète [pour que] chacun comprenne.
[Depuis que] Sali travaille, sa mère se repose.
Nous chanterons [jusqu'à ce que] le jour se lève.
[Puisque] personne ne répond, entrons.
Il marche vite [afin que] la nuit ne le surprenne pas.
P La place de la subordonnée change l'effet, pas le sens. | Remets les groupes dans l'ordre.
Il > parlait > si > bas > qu'on > ne l'entendait pas.
Avant que > la nuit > tombe, > rentrons > les chèvres.
Pour que > le feu > prenne, > souffle > doucement.
Puisque > le pont > est coupé, > prenons > la pirogue.
Dès que > l'arbitre > siffla, > la foule > envahit > le terrain.
Il > s'est tant > dépêché > qu'il > a oublié > son sac.
@ f02 Les paroles rapportées
= f4-paroles Direct, indirect, indirect libre
i Discours direct : les paroles sont citées, entre guillemets. Discours indirect : elles dépendent d'un verbe (il dit que…, il demande si…).
i Discours indirect libre : les paroles ou les pensées se glissent dans le récit, sans guillemets ni « que », mais avec la 3e personne et les temps du récit.
T Une même pensée peut être rapportée de trois façons. | Range chaque passage selon le type de discours.
Discours direct :: « Je reviendrai », promit-il. ; Elle cria : « Au feu ! » ; « Où est ma clé ? » demanda Abega. ; Il me dit : « Assieds-toi. »
Discours indirect :: Il promit qu'il reviendrait. ; Elle cria qu'il y avait le feu. ; Abega demanda où était sa clé. ; Il me dit de m'asseoir.
Discours indirect libre :: Il serra la main de sa mère. Oui, il reviendrait ! ; Elle vit la fumée. Mon Dieu, toute la case allait brûler ! ; Abega fouilla ses poches. Où donc était cette clé ? ; Il s'assit. Ah, que ses jambes étaient lourdes !
S Dans chaque série, une phrase laisse entendre la pensée du personnage : c'est du discours indirect libre. | Touche cette phrase.
{Awa posa sa bassine.} [Jamais elle n'y arriverait.] {Elle s'assit.}
{Le vieux regarda le ciel.} [Ah, s'il pouvait enfin pleuvoir…] {Il rentra ses nattes.}
{Ali lut la lettre.} [Oui, la chance lui souriait enfin.] {Il courut chez lui.}
{Elle compta ses pièces.} [Hélas, il en manquait encore deux.] {Le vendeur attendait.}
{Le gardien entendit un pas.} [Non, personne ne venait jamais si tard…] {Il se leva.}
{Nina cueillit le fruit.} [Bah, personne ne le saurait.] {Un oiseau s'envola.}
R Le verbe introducteur nous dit déjà ce que le narrateur pense des paroles. | Relie chaque verbe à son sens.
avouer => reconnaître une faute
affirmer => dire avec certitude
prétendre => dire une chose dont le narrateur doute
insinuer => faire comprendre sans dire clairement
objecter => opposer une raison à ce qui vient d'être dit
balbutier => parler avec peine, sous le coup de l'émotion
ordonner => dire ce que l'autre doit faire
P Au discours indirect, une question perd son point d'interrogation et un ordre passe à l'infinitif. | Remets les groupes dans l'ordre.
Elle > répondit > qu'elle > n'avait > rien > vu.
Le guide > nous > conseilla > de partir > tôt.
Mon frère > voulait savoir > si > le car > était > passé.
Le médecin > demanda > où > j'avais > mal.
Il > ordonna > à ses hommes > de poser > leurs armes.
Tu > m'as > dit > que > tu viendrais > le lendemain.
= f4-indirect Passer du direct à l'indirect
i Après un verbe au passé : présent donne imparfait ; passé composé donne plus-que-parfait ; futur donne conditionnel présent.
i Les personnes changent, et les repères aussi : hier devient la veille ; demain, le lendemain ; ici, là ; aujourd'hui, ce jour-là.
i Une question totale s'introduit par « si » ; un ordre, par « de » et l'infinitif ; « qu'est-ce que » devient « ce que ».
R Dans un récit au passé, les repères de temps et de lieu ne sont plus ceux de celui qui parlait. | Relie chaque mot du discours direct à son équivalent.
aujourd'hui => ce jour-là
hier => la veille
demain => le lendemain
avant-hier => l'avant-veille
après-demain => le surlendemain
ici => là
la semaine prochaine => la semaine suivante
la semaine dernière => la semaine précédente
V Chaque ligne donne les paroles, puis le discours indirect. | Complète la phrase au discours indirect.
« Je pars. » Il dit alors qu'il [partait].
« J'ai fini. » Il répondit qu'il [avait fini].
« Je reviendrai. » Il jura qu'il [reviendrait].
« Viens ! » Il m'ordonna [de venir].
« Qui es-tu ? » Il me demanda qui [j'étais].
« As-tu faim ? » Il me demanda [si] j'avais faim.
« Qu'as-tu vu ? » Il me demanda [ce que] j'avais vu.
+ est-ce que ~ « Est-ce que » disparaît au discours indirect. ; reviendra ~ Après un verbe au passé, le futur devient conditionnel. ; a fini ~ Après un verbe au passé, le passé composé devient plus-que-parfait. ; que je vienne
S Un élève a oublié un changement dans chaque phrase. | Touche le mot ou le groupe à corriger.
Il m'annonça alors qu'il partirait [demain].
Elle répondit qu'elle [viendra] le lendemain.
Le guide nous demanda [est-ce que] nous avions soif.
Mon père me dit ce soir-là que le train était passé [hier].
Elle voulut savoir [qu'est-ce que] je lisais.
Il affirma devant tous qu'il [est] innocent.
T Au discours indirect, le mot de liaison dépend du type de phrase. | Range chaque parole selon le mot qui l'introduira.
que :: « Le car arrive. » ; « Nous avons gagné ! » ; « Je suis prêt. »
si :: « Est-ce que tu viens ? » ; « Avez-vous soif ? » ; « Le maître est-il là ? »
de + infinitif :: « Ferme la porte. » ; « Attendez-moi ! » ; « Ne cours pas. »
ce que, ce qui :: « Que lis-tu ? » ; « Qu'est-ce qui brille ? » ; « Qu'est-ce que tu veux ? »
@ f03 La cohérence du texte
= f4-connecteurs Les connecteurs logiques
i Les connecteurs marquent les liens entre les idées : addition (de plus), opposition (cependant), cause (car), conséquence (donc), exemple (notamment).
i « Certes… mais… » accorde d'abord un point à l'adversaire, puis répond : c'est une concession.
T Le connecteur annonce ce que la phrase suivante va faire. | Range chaque connecteur selon le lien qu'il marque.
Addition :: de plus ; en outre ; également
Opposition :: cependant ; en revanche ; néanmoins ; pourtant
Conséquence :: par conséquent ; c'est pourquoi ; donc
Exemple :: par exemple ; notamment ; c'est le cas de
S Un connecteur est souvent placé en tête de proposition, mais pas toujours. | Touche le connecteur logique.
Le puits est profond ; [pourtant], il se vide en mars.
Les pistes sont mauvaises, [notamment] en saison des pluies.
[En effet], sans arbres, la pluie emporte le sol.
Le karité nourrit ; [de plus], il protège la peau.
Il a triché ; [par conséquent], sa copie est annulée.
Le nord est sec, [tandis que] le sud est humide.
P Chaque phrase met deux idées en relation. | Remets les groupes dans l'ordre.
Le sac plastique > est pratique ; > cependant, > il > pollue > très longtemps.
La pêche recule > dans ce lac, > car > les filets > ont > des mailles > trop fines.
Le mil > résiste > à la sécheresse ; > c'est pourquoi > on > le sème > au nord.
Non seulement > le vélo > coûte peu, > mais > il > garde en forme.
D'une part, > la moto > est rapide ; > d'autre part, > elle > est > dangereuse.
Certes, > la route > est longue, > mais > elle > est > sûre.
X Un élève défend un projet devant sa classe. | Complète son texte avec le connecteur qui convient.
Plantons des arbres dans la cour ! [D'abord], ils nous donneront de l'ombre.
[Ensuite], leurs racines retiendront le sol. [Enfin], ils attireront les oiseaux.
[Certes], l'arrosage demande un effort, [mais] cet effort est court.
Le projet ne coûtera rien, [puisque] la pépinière du village offre les plants.
+ malgré ~ « Malgré » est suivi d'un nom, pas d'une proposition. ; afin ~ « Afin » est toujours suivi de « de » ou de « que ». ; sinon
= f4-reprises Les reprises
i Pour parler plusieurs fois du même être sans le répéter, on emploie un pronom (il, celui-ci, ce dernier) ou un autre groupe nominal.
i La reprise nominale peut être un synonyme, un mot plus général (le fauve) ou une périphrase (le roi de la savane).
S Pour suivre un texte, il faut savoir de qui l'on parle à chaque ligne. | Touche le mot ou le groupe qui reprend le premier nom de la ligne.
Le chasseur entra. [Il] posa un arc sur la natte.
La panthère guettait ; [le fauve] ne bougeait plus.
Une lettre arriva. [Celle-ci] venait de Mbouda.
Le griot parlait, et la foule [l']écoutait.
Le baobab tomba. [Ce géant] avait trois cents ans.
Une moto disparut. [L'engin] fut retrouvé au port.
Rosa s'assit ; [la jeune mère] souriait enfin.
R Le mot général et la périphrase évitent les répétitions. | Relie chaque nom à la reprise qui lui convient.
la Sanaga => ce fleuve
Yaoundé => la capitale
le mont Cameroun => ce volcan
le balafon => cet instrument de musique
la rougeole => cette maladie contagieuse
le lion => le roi de la savane
le lièvre => le petit animal rusé des contes
le chirurgien => ce médecin
T On peut classer les reprises. | Range chaque reprise entre guillemets.
Pronom :: Un enfant pleure : « il » a faim. ; Voici ma tante, tu « la » connais. ; Rosa salue sa sœur, et « celle-ci » sourit.
Synonyme :: La maison est vieille : « la demeure » craque. ; Sa peur grandit, « la crainte » le paralyse. ; L'instituteur entre, « le maître » salue.
Mot plus général :: Le merle chante : « l'oiseau » salue le jour. ; La goyave tombe et « le fruit » éclate. ; Le mil lève : « la céréale » aime le soleil.
Périphrase :: Le soleil monte, « l'astre du jour » nous brûle. ; Le chien dort : « le meilleur ami de l'homme » rêve. ; Le feu prend, « l'ennemi de la forêt » avance.
V Certains pronoms reprennent un mot, d'autres toute une idée. | Complète avec la reprise qui convient.
J'ai lu deux contes ; le premier est triste, le [second] est drôle.
Ali a croisé Paul, mais [ce dernier] ne l'a pas vu.
Il ment souvent ; [cela] lui nuira.
J'ai perdu ma montre ; [la tienne] marche-t-elle ?
Les élèves sortent ; [certains] courent, d'autres marchent.
Mes oncles sont pêcheurs ; [tous] deux vivent à Kribi.
La crue a tout emporté ; [cette] catastrophe a marqué la ville.
+ ces derniers ~ Il faut reprendre un seul nom, « Paul ». ; lequel ; sa ; le tien ~ « Montre » est un nom féminin.
# Conjugaison
@ f04 Le subjonctif
= f4-subjonctif Former le subjonctif
i Subjonctif présent : radical de « ils » au présent (pour nous et vous, celui de l'imparfait) et -e, -es, -e, -ions, -iez, -ent : que je vienne, que nous venions.
i À retenir : que je sois, que j'aie, que j'aille, que je fasse, que je puisse, que je sache, que je veuille.
i Subjonctif passé : « avoir » ou « être » au subjonctif présent et le participe passé : que tu aies fini, que tu sois venu.
V Après « il faut que », « je veux que », « je doute que », le verbe est au subjonctif. | Complète avec le verbe au subjonctif.
Il faut que tu [fasses] attention. (faire)
Je veux que vous [soyez] à l'heure. (être)
Il faut que j'[aille] au puits. (aller)
Elle souhaite que nous [prenions] le car. (prendre)
Je doute qu'il [puisse] venir. (pouvoir)
Il faut que tu [saches] nager. (savoir)
Je suis content que tu [sois venu] hier, Paul. (venir, passé)
Il faut qu'ils [aient] du courage. (avoir)
+ soyiez ~ On écrit « soyez », sans i après le y. ; prenons ~ C'est l'indicatif présent. ; peut ~ C'est l'indicatif présent. ; ont ~ C'est l'indicatif présent.
S Le subjonctif côtoie souvent d'autres modes dans la phrase. | Touche le verbe au subjonctif.
Il faut que la pluie [vienne] {avant mai}.
Je sais qu'il pleut, mais je veux que tu [sortes].
Bien qu'il [soit] tard, elle travaille encore.
Je crains que le feu ne [s'éteigne] pendant que tu dors.
Elle cherche un guide qui [connaisse] cette forêt.
Pourvu que le car [arrive] à l'heure, nous serons sauvés.
Dis-lui que je pars avant qu'il [revienne].
R Quelques verbes très courants sont irréguliers au subjonctif. | Relie chaque infinitif à son subjonctif.
faire => qu'il fasse
pouvoir => qu'il puisse
savoir => qu'il sache
aller => qu'il aille
vouloir => qu'il veuille
valoir => qu'il vaille
être => qu'il soit
avoir => qu'il ait
P Le subjonctif exprime aussi un vœu ou un regret. | Remets les groupes dans l'ordre.
Que > la paix > soit > avec > vous !
Pourvu > que > le puits > ne soit pas > à sec !
Je > voudrais > que > vous > m'écoutiez > un instant.
Quoi que > tu > fasses, > fais-le > bien.
Il est dommage > que > ton frère > ait > manqué > la fête.
Nous > partirons > avant > qu'il > ne pleuve.
= f4-modes Indicatif ou subjonctif ?
i Indicatif : ce que l'on affirme, ce que l'on sait, ce que l'on pense (je sais que, il est certain que, j'espère que).
i Subjonctif : ce que l'on veut, craint, regrette, met en doute (je veux que, il est possible que, je crains que).
i « Avant que, pour que, bien que, jusqu'à ce que » demandent le subjonctif ; « après que, dès que, parce que », l'indicatif.
T Le mode dépend de l'expression qui précède. | Range chaque expression selon le mode du verbe qui la suit.
Indicatif :: je sais que ; il est certain que ; après que ~ Le fait est accompli : « après qu'il a mangé ». ; dès que ; j'espère que ~ « Espérer que » est suivi de l'indicatif, souvent au futur. ; parce que
Subjonctif :: je veux que ; il est possible que ; avant que ; bien que ; je crains que ; pour que ; il faut que
V Les phrases vont par deux, mais le mode change. | Complète avec le verbe à l'indicatif ou au subjonctif présent.
Il dit qu'il [est] malade. (être)
Je ne veux pas qu'il [soit] malade. (être)
Je vois que tu [fais] des progrès. (faire)
Je souhaite que tu [fasses] des progrès. (faire)
Bien qu'il [sache] nager, il a peur. (savoir)
Il nous guide parce qu'il [sait] le chemin. (savoir)
Je crains que nous n'[ayons] froid. (avoir)
Je sens que nous [avons] froid. (avoir)
+ es ; fait ~ Le sujet est « tu ». ; sais ~ Le sujet est « il ». ; ait
S Le mode du verbe est mal choisi dans chaque phrase. | Touche le verbe à corriger.
Je veux que tu [viens] avec moi.
Bien qu'il [pleut], on joue encore.
J'espère que tu [puisses] nous rejoindre.
Il faut que je [vais] au marché.
Avant que tu [pars], ferme la porte.
Je pense que vous [ayez] raison.
Elle est triste que son chien [est] mort.
R Derrière chaque subjonctif, ou chaque indicatif, il y a une attitude. | Relie chaque attitude à la phrase qui l'exprime.
volonté => J'exige que tu te taises.
doute => Je ne suis pas sûr qu'il vienne.
sentiment => Je suis heureux que tu guérisses.
nécessité => Il faut que la route soit réparée.
but => Crie pour qu'on t'entende.
certitude => Je sais que la Terre tourne.
concession => Il joue, bien qu'il soit blessé.
@ f05 L'hypothèse et la concordance
= f4-hypothese Le conditionnel et l'hypothèse
i Si + présent, futur : la chose est possible. Si + imparfait, conditionnel présent : elle est imaginée. Si + plus-que-parfait, conditionnel passé : elle n'a pas eu lieu.
i Conditionnel passé : « avoir » ou « être » au conditionnel présent et le participe passé : j'aurais gagné, je serais venu.
i Après le « si » de condition, jamais de conditionnel ni de futur.
T Regarde le temps du verbe après « si ». | Range chaque phrase selon l'hypothèse qu'elle exprime.
Possible :: Si tu pars tôt, tu arriveras avant midi. ; S'il pleut, le match sera reporté. ; Si vous cherchez, vous trouverez. ; Si j'ai assez d'argent, j'achèterai ce vélo.
Imaginée, dans le présent :: Si j'étais maire, je construirais des ponts. ; Si les poissons parlaient, ils se plaindraient. ; Si nous vivions au pôle, nous aurions froid.
Regrettée ou imaginée, dans le passé :: Si tu m'avais écouté, tu ne serais pas tombé. ; S'il avait plu, le mil aurait poussé. ; Si j'avais su, je serais venu. ; Si le gardien avait veillé, on n'aurait rien volé.
V Le temps d'un verbe commande celui de l'autre. | Complète avec le verbe au temps qui convient.
Si tu [avais] du temps, tu m'aiderais. (avoir)
S'il avait couru, il [aurait gagné] ce matin-là. (gagner)
Si nous [avions su], nous serions restés. (savoir)
Si elle vient, je lui [dirai] tout. (dire)
Si j'étais riche, je [bâtirais] une école. (bâtir)
Si le vent [tombe], la pirogue partira. (tomber)
Si vous étiez partis plus tôt, mes amis, vous [seriez arrivés] à temps. (arriver)
+ aurais ~ Jamais de conditionnel après « si ». ; aurions su ~ Jamais de conditionnel après « si ». ; bâtirai ~ Après « si » et l'imparfait, il faut le conditionnel. ; dirais ~ Après « si » et le présent, il faut le futur.
S On dit : « Les si n'aiment pas les -rais. » | Touche le verbe à corriger.
Si j'[aurais] su, je serais resté.
S'il [pleuvrait], les semis pousseraient.
Si tu [viendras] demain, nous pêcherons.
Si nous [aurions] une moto, nous irions plus vite.
Si vous [seriez] polis, on vous écouterait.
S'ils [auraient] compris, ils n'auraient rien dit.
R La condition et sa suite doivent s'accorder par le sens et par le temps. | Relie les deux moitiés de chaque phrase.
Si tu arroses ce plant, => il donnera des fruits en mars.
Si tu avais arrosé ce plant, => il n'aurait pas séché.
Si j'avais des ailes, => je survolerais le mont Cameroun.
Si la cloche avait sonné, => nous serions déjà sortis.
Si la cloche sonne, => nous sortirons.
Si les murs parlaient, => ils raconteraient nos secrets.
= f4-concordance La concordance des temps
i Verbe principal au présent : la subordonnée garde le temps du sens (je crois qu'il pleut, qu'il a plu, qu'il pleuvra).
i Verbe principal au passé : imparfait pour le même moment, plus-que-parfait pour un fait plus ancien, conditionnel présent pour un fait à venir.
F En 1990, le vieux Sadou racontait sa vie à ses petits-fils. Il avait quitté Maroua en 1932, à l'âge de dix ans : son père était mort l'année précédente. Deux ans après son départ, il avait trouvé du travail au port de Douala. Il ne devait revoir sa mère que douze ans après avoir quitté Maroua. L'année qui suivit ce retour, il se maria ; son premier fils naîtrait en 1950. | Le récit ne suit pas l'ordre des faits : place chacun à sa date.
1922 @ Sadou vient au monde
1931 @ Mort de son père
1932 @ Départ de Maroua
1934 @ Premier travail au port de Douala
1944 @ Retour chez sa mère
1945 @ Mariage de Sadou
1950 @ Naissance de son premier fils
1990 @ Il raconte sa vie à ses petits-fils
V Situe le fait par rapport au verbe principal : avant, en même temps ou après ? | Complète avec le verbe au temps qui convient.
Hier encore, il croyait que nous [étions] voisins. (être)
Il m'apprit que le train [était parti] une heure plus tôt. (partir)
Elle jura qu'elle [reviendrait] un jour. (revenir)
Je pense qu'il [viendra] demain. (venir)
Il affirme qu'il [a vu] un lion hier. (voir)
Nous ne savions pas que tu [parlais] si bien l'anglais. (parler)
+ reviendra ~ « Jura » est au passé : le futur devient conditionnel. ; est parti ~ « Apprit » est au passé : le passé composé devient plus-que-parfait. ; sommes ; parles
P Le temps de chaque verbe te dit dans quel ordre les faits se passent. | Remets les groupes dans l'ordre.
Je > savais > que > tu > viendrais > me chercher.
Elle > comprit > qu'on > l'avait > trompée.
On > raconte > que > ce roi > vécut > cent ans.
Il > craint > que > l'eau > ne > monte.
Nous > pensions > que > le car > était > déjà passé.
Tu > verras > que > la vie > est > belle.
X Sadou parle de son premier voyage. | Complète le récit avec le verbe au temps qui convient.
Le vieux Sadou [racontait] (raconter) souvent son premier voyage. Il [avait] (avoir) alors dix ans.
Un soir, un marchand lui [proposa] (proposer) de le suivre.
Sadou accepta aussitôt, car il [avait entendu] (entendre) parler de la mer toute son enfance.
Il ne [savait] (savoir) pas qu'il [marcherait] (marcher) vingt jours !
+ proposait ~ « Un soir » annonce une action unique : passé simple. ; marchera ~ Le récit est au passé : le futur devient conditionnel. ; savais ; ont entendu
# Orthographe et vocabulaire
@ f06 Accorder sans se tromper
= f4-participe-avoir Le participe passé avec « avoir »
i Avec « avoir », le participe passé s'accorde avec le COD, mais seulement si ce COD est placé avant le verbe : la lettre que j'ai écrite.
i Le COD placé avant est souvent un pronom : que, la, les, l'. Avec « en », le participe reste invariable : des mangues, j'en ai mangé.
T Cherche le COD, puis regarde s'il est placé avant le verbe. | Range chaque phrase : le participe entre guillemets s'accorde-t-il ?
Il s'accorde avec le COD :: la photo que j'ai « pris… » ; Tes sœurs, je les ai « vu… » hier. ; Quelle route avez-vous « suivi… » ? ; Combien de chèvres as-tu « vendu… » ? ; Cette chanson, nous l'avons « appris… ».
Il reste invariable :: J'ai « pris… » une photo. ; Elles ont « suivi… » la route. ; Des mangues, j'en ai « mangé… » trois. ~ Avec « en », pas d'accord. ; Les filles ont « dormi… » ici. ; Ils nous ont « parlé… » hier. ~ On parle « à nous » : c'est un COI.
V Toutes ces phrases emploient le verbe « écrire ». | Complète avec la bonne forme du participe passé.
La lettre que j'ai [écrite] est partie ce matin.
J'ai [écrit] une lettre à ma marraine.
Les poèmes qu'elle a [écrits] sont beaux.
Ces deux pages, qui les a [écrites] ?
Elles ont [écrit] à leur tante.
Quelle histoire as-tu [écrite] ?
Des lettres, j'en ai [écrit] dix.
+ écrivent ; écrire ; écris
X Une élève envoie des photos à sa cousine. | Complète avec le participe passé du verbe, bien accordé.
Voici les photos que j'ai [prises] (prendre) à la fête.
Mes tantes avaient [préparé] (préparer) un koki ; nous l'avons [mangé] (manger) en dix minutes !
La danse que tu avais tant [aimée] (aimer) l'an dernier a encore eu du succès.
Les musiciens que mon père avait [invités] (inviter) ont [joué] (jouer) toute la nuit.
À l'aube, les chaises étaient encore là : c'est nous qui les avons [rangées] (ranger).
+ pris ; préparées ~ Le COD « un koki » est placé après : pas d'accord. ; joués ~ Il n'y a pas de COD avant le verbe. ; invité ~ Le COD « que », mis pour « les musiciens », est placé avant.
S Un accord manque ou est en trop dans chaque phrase. | Touche le participe à corriger.
Les fleurs que tu as [cueilli] sont fanées.
Elles ont [lavées] le linge au marigot.
Quels livres as-tu [acheté] à Yaoundé ?
La case qu'il a [construit] résiste au vent.
Des oranges, j'en ai [mangées] deux.
Ces hommes, je les ai déjà [vu] au port.
Ma mère a [vendue] ses tomates.
= f4-tout Tout, même, quelque
i « Tout » devant un nom s'accorde : tous les jours. Adverbe (= tout à fait), il est invariable, sauf devant un adjectif féminin qui commence par une consonne ou un h aspiré : toute fière.
i « Même » s'accorde quand il accompagne un nom ou un pronom ; il est invariable quand il veut dire « aussi » ou « jusqu'à ».
i Devant « être » au subjonctif, on écrit « quel que » en deux mots, et « quel » s'accorde avec le sujet : quelle que soit l'heure.
V L'accord dépend de la nature de « tout ». | Complète avec la bonne forme de « tout ».
Elle connaît [tous] les élèves du collège.
J'ai lu [toutes] ces pages hier.
Mon frère revint [tout] mouillé.
Ma sœur est [toute] fière de son prix.
Il a plu [toute] la nuit.
Ils ont marché [tout] le jour.
Ses habits étaient [tout] neufs (tout à fait neufs).
+ toux ~ La toux est un signe du rhume. ; tousse
T Quatre orthographes pour presque un seul son. | Range chaque phrase selon le mot qui manque.
quelque :: Il y a … temps, j'ai vu un hibou. ; J'ai … chose à te dire. ; Cherche … part ailleurs.
quelques :: Prête-moi … cahiers. ; Il reste … mangues. ; Dans … jours, nous partons.
quel que :: … soit ton choix, dis-le. ; … soit le danger, il avance. ; … soit le prix, j'achète.
quelle que :: … soit ta décision, je te suis. ; … soit l'heure, appelle-moi. ; … soit la saison, il pêche.
R « Tout » et « même » changent de nature d'une phrase à l'autre. | Relie chaque phrase à la nature du mot entre guillemets.
« Tous » les jours, il pêche. => déterminant au pluriel, devant un nom
« Tous » sont partis tôt. => pronom, sujet du verbe
Il est « tout » content. => adverbe invariable, au sens de « tout à fait »
Ils ont le « même » âge. => adjectif qui marque la ressemblance
« Même » mon père a ri. => adverbe invariable, au sens de « aussi »
Le « tout » forme un beau village. => nom, précédé d'un article
P Un seul ordre donne une phrase correcte. | Remets les groupes dans l'ordre.
Quelle > que soit > l'heure, > tu peux > frapper.
Quel > que soit > le vainqueur, > la fête > sera belle.
Toute > la famille > a mangé > dans le même > plat.
Quelques > amis > sont venus > malgré > la pluie.
Même > les vieux > dansaient > autour > du feu.
Tous > les chemins > mènent > au même > puits.
@ f07 Origine et couleur des mots
= f4-racines Les racines grecques et latines
i Beaucoup de mots savants sont faits d'éléments grecs ou latins : bio (vie) et logie (science) donnent « biologie ».
i Connaître une racine permet de deviner des mots nouveaux : hydro (eau), chrono (temps), phobie (peur), vore (qui mange).
R Ces éléments servent à fabriquer des centaines de mots. | Relie chaque élément à son sens.
biblio => livre
hydro => eau
chrono => temps
géo => terre
poly => plusieurs
micro => petit
phone => voix, son
graphe => écriture
T Un même élément peut se cacher au début, au milieu ou à la fin du mot. | Range chaque mot selon la racine qu'il contient.
Eau :: hydraulique ; aquatique ; aquarium ; hydravion
Terre :: géographie ; souterrain ; terrier ; géologue
Vie :: biologie ; biographie ; antibiotique ; survivre
V Décompose le mot pour retrouver sa définition. | Complète chaque définition.
L'appareil qui mesure la chaleur est un [thermomètre].
Un animal qui se nourrit d'insectes est [insectivore].
Un animal qui se nourrit de chair est [carnivore].
Le gouvernement par le peuple s'appelle la [démocratie].
Une figure qui a plusieurs angles est un [polygone].
Une personne qui parle plusieurs langues est [polyglotte].
La peur maladive des espaces clos est la [claustrophobie].
+ herbivore ~ Un herbivore se nourrit de plantes. ; chronomètre ~ Le chronomètre mesure le temps. ; monarchie ~ Dans une monarchie, un seul gouverne. ; monologue
S Chaque ligne donne un sens, puis un mot coupé en morceaux. | Touche le morceau qui a ce sens.
{« temps »} : [chrono] mètre
{« son »} : télé [phone]
{« qui mange »} : carni [vore]
{« qui aime »} : [philo] sophe
{« peur »} : xéno [phobie]
{« loin »} : [télé] scope
{« cœur »} : [cardio] logue
{« science »} : bio [logie]
= f4-connotation Dénotation et connotation
i La dénotation est le sens que donne le dictionnaire ; la connotation est ce que le mot évoque en plus : une idée, un sentiment, un jugement.
i Un mot mélioratif donne une image flatteuse ; un mot péjoratif rabaisse. Les suffixes -ard, -âtre, -asse sont souvent péjoratifs.
T Pour parler d'une même chose, on peut la rabaisser, la nommer ou l'embellir. | Range chaque mot.
Péjoratif :: une baraque ; de la paperasse ; un chauffard ; pleurnicher ; verdâtre
Neutre :: une maison ; des papiers ; un conducteur ; pleurer
Mélioratif :: un palais ; un chef-d'œuvre ; un as du volant ; une merveille
S Le narrateur juge sans le dire, par le choix d'un mot. | Touche le mot ou le groupe péjoratif.
Il habite une [bicoque] au bord de la route.
Des [gribouillages] couvraient toute la page.
Ce [beau parleur] vend des montres au marché.
Elle portait une robe [jaunâtre] et un foulard bleu.
Cesse de [rabâcher] cette histoire.
Un [roublard] m'a vendu cette moto.
La [populace] attendait devant la mairie.
P On peut dire la même idée avec plus ou moins de force. | Range les mots du plus faible au plus fort, ou du plus négatif au plus positif.
murmurer > parler > crier > hurler
une brise > un vent > une tempête > un ouragan
minuscule > petit > grand > gigantesque
calme > inquiet > effrayé > terrifié
affreux > laid > beau > magnifique
détester > ne pas aimer > aimer > adorer
X Une publicité n'emploie que des mots mélioratifs. | Complète le texte de cette auberge avec le mot qui convient et qui s'accorde.
Découvrez notre auberge, un [havre] de paix au bord d'une plage [splendide] !
Dans nos chambres [spacieuses], vous passerez des nuits [paisibles].
Notre cuisinier, un véritable [artiste], prépare des plats [raffinés].
+ taudis ~ Un taudis est un logement misérable. ; banale ; minuscules ~ Ce mot ne fait pas rêver le client. ; fades ~ Un plat fade manque de goût.
# Lire et écrire
@ f08 Le récit et la scène
= f4-point-de-vue Le point de vue dans le récit
i Point de vue interne : on suit un personnage, on ne sait que ce qu'il voit et pense. Point de vue externe : on voit la scène comme une caméra, sans connaître les pensées.
i Point de vue omniscient : le narrateur sait tout, les pensées de chacun, le passé et l'avenir.
T Demande-toi ce que le narrateur sait. | Range chaque passage selon le point de vue.
Interne :: Une branche bougea. Était-ce un serpent ? Tsala retint son souffle. ; De sa cachette, elle ne voyait que des pieds : à qui étaient-ils ? ; Le bruit venait sans doute de la cour, pensa-t-il.
Externe :: Un homme descendit du car, regarda sa montre et attendit. ; La porte s'ouvrit. Quelqu'un posa un paquet et repartit sans un mot. ; Deux inconnus parlaient bas au bord du quai.
Omniscient :: Ils ignoraient tous deux qu'ils se retrouveraient vingt ans plus tard. ; Il souriait, mais il la détestait. Elle, de son côté, le plaignait. ; Tous dormaient. Personne ne se doutait que la digue cédait. ; Depuis l'enfance, Ada cachait ce secret, que Paul croyait connaître.
S En point de vue interne, le doute et les impressions du personnage se glissent dans le récit. | Touche le mot ou le groupe qui le montre.
Au loin, une ombre bougea : c'était [sans doute] un chien.
Il lui [sembla] que le mur respirait.
Elle [crut] entendre son nom dans le vent.
Le vieux tapait du pied ; [peut-être] attendait-il depuis longtemps.
[À son avis], la piste n'était pas sûre.
Quelque chose, [pensa-t-elle], n'allait pas.
R Une nouvelle se lit d'une traite et surprend souvent à la fin. | Relie chaque mot à sa définition.
nouvelle => récit court, avec peu de personnages
intrigue => suite des événements qui forment l'histoire
suspense => attente inquiète de ce qui va arriver
chute => fin inattendue qui surprend le lecteur
point de vue => place d'où le narrateur regarde l'histoire
indice => détail qui prépare discrètement la fin
O Voici une nouvelle à chute. | Remets les phrases dans l'ordre.
Depuis trois nuits, quelqu'un volait les œufs de la vieille Ndolo. > La quatrième nuit, elle décida de guetter le voleur. > Elle se cacha donc derrière le grenier avec un bâton. > Vers minuit, un pas léger fit craquer les feuilles. > Aussitôt après, une main se glissa dans le poulailler. > Elle bondit et saisit cette main de toutes ses forces. > À la lueur de sa lampe, elle reconnut alors son petit-fils. > « Il fallait demander, dit-elle : nous les aurions partagés ! »
= f4-scene Le comique et le tragique
i La comédie fait rire par les mots, les gestes, les situations et les caractères ; elle finit bien. La tragédie montre un héros écrasé par son destin.
i Le quiproquo est une méprise : on prend une personne ou une chose pour une autre.
T Le rire vient de sources différentes. | Range chaque moment de comédie selon le type de comique.
Comique de mots :: Un valet répète « Et la marmite ? » après chaque phrase. ; Un pédant déforme tous les mots savants. ; Deux amis se répondent par des jeux de mots.
Comique de gestes :: Un messager trébuche à chaque entrée. ; Un soldat salue si fort qu'il s'assomme. ; Un vieillard court derrière son chapeau.
Comique de situation :: Un mari se cache dans la malle que l'on emporte. ; Un voleur se confie, sans le savoir, à un policier. ; Une lettre d'amour arrive chez le mauvais voisin.
Comique de caractère :: Un avare compte les grains de riz de ses invités. ; Un vaniteux salue son propre reflet. ; Un peureux se vante d'avoir vaincu dix lions.
X Voici le résumé d'une comédie jouée au club théâtre. | Complète avec le mot juste.
Dès les scènes d'[exposition], on apprend que Zambo veut marier sa fille à un riche marchand.
Restée seule, la jeune fille dit sa colère dans un long [monologue].
Le marchand arrive, mais Zambo le prend pour le livreur : ce [quiproquo] fait rire la salle.
Le valet se tourne vers le public et glisse en [aparté] : « Quel nigaud ! »
Au dernier [acte], tout s'arrange : le [dénouement] est heureux.
+ refrain ; chapitre ~ Un roman a des chapitres, une pièce a des actes. ; strophe ; légende
P Le comique naît souvent de la dernière réplique. | Remets les répliques dans l'ordre.
Qui a cassé la cruche ? > Ce n'est pas moi, c'est le vent. > Le vent ? Dans une pièce fermée ? > Alors, c'est peut-être le chat.
Docteur, je tousse. > Depuis quand ? > Depuis que j'attends dans votre salle pleine de poussière. > Alors sortez, vous serez guéri !
As-tu fait tes devoirs ? > Presque. > Qu'entends-tu par « presque » ? > J'ai ouvert le cahier.
Votre nom ? > Devinez. > Je ne suis pas devin, je suis gendarme ! > Dommage, un devin l'aurait su.
Combien vaut cette chèvre ? > Dix mille francs. > Mais elle n'a que trois pattes ! > Justement, elle ne s'enfuira pas.
Dors-tu ? > Oui. > Alors, qui me répond ? > Mon ombre : elle ne dort jamais.
R Le vocabulaire du théâtre aide à commenter une scène. | Relie chaque terme à son sens.
exposition => premières scènes, qui présentent les personnages et l'action
coup de théâtre => événement imprévu qui change tout
quiproquo => on prend une personne ou une chose pour une autre
dénouement => fin de la pièce, où le problème se règle
tragédie => pièce grave où le héros est écrasé par son destin
comédie => pièce qui fait rire et qui finit bien
double énonciation => l'acteur parle à un personnage et au public à la fois
@ f09 La poésie et les figures de style
= f4-vers Compter et faire rimer les vers
i Le e final d'un mot compte pour une syllabe devant une consonne ; il s'efface devant une voyelle ou un h muet, et à la fin du vers.
i Rimes suivies : AABB ; rimes croisées : ABAB ; rimes embrassées : ABBA.
G Compte les syllabes en lisant le vers à voix basse, le doigt levé à chaque son. | Règle le compteur sur le nombre de syllabes de chaque vers.
« Il pleut doucement » => 5 syllabes | 3 14 1
« La lune dort sur le lac » => 7 syllabes | 3 14 1
« Le vent passe et la nuit descend » => 8 syllabes | 3 14 1
« Le fleuve emporte mes chansons » => 8 syllabes | 3 14 1
« Un oiseau chante au bord de la rivière » => 10 syllabes | 3 14 1
« J'ai marché tout le jour sous un soleil de plomb » => 12 syllabes | 3 14 1
« Dans la nuit sans étoile, un tambour a parlé » => 12 syllabes | 3 14 1
T Chaque étiquette donne les derniers mots de quatre vers. | Range chaque quatrain selon la disposition de ses rimes.
Rimes suivies (AABB) :: lac, sac, nuit, bruit ; jour, tour, vent, souvent ; terre, mystère, roi, moi ; pain, main, toit, froid
Rimes croisées (ABAB) :: lac, nuit, sac, bruit ; jour, vent, tour, souvent ; terre, roi, mystère, moi ; pain, toit, main, froid
Rimes embrassées (ABBA) :: lac, nuit, bruit, sac ; jour, vent, souvent, tour ; terre, roi, moi, mystère ; pain, toit, froid, main
R Le poète travaille la longueur, les coupes et les sons. | Relie chaque terme à sa définition.
hémistiche => moitié d'un alexandrin
césure => pause au milieu d'un long vers
enjambement => phrase qui se prolonge sur le vers suivant
allitération => répétition d'un même son de consonne
assonance => répétition d'un même son de voyelle
vers libre => vers sans longueur fixe ni rime obligatoire
sonnet => poème de deux quatrains et deux tercets
S Une allitération en « v » peut faire entendre le vent. | Touche tous les mots où l'on entend le son « v ».
Le [vent] [vole] sur le [vallon].
La [vieille] [voile] claque au large.
Le [fleuve] [lave] les pierres.
[Viens], murmure la [vague] au sable.
Mon [rêve] [voyage] sans bruit.
Un [cheval] [sauvage] galope là-bas.
= f4-figures Les figures de style
i Hyperbole : on exagère. Euphémisme : on adoucit une réalité pénible. Antithèse : on oppose deux idées. Gradation : on range des mots de force croissante ou décroissante.
i Anaphore : on répète un mot en tête de phrase ou de vers. Antiphrase : on dit le contraire de ce que l'on pense, par ironie.
T Une figure de style cherche un effet. | Range chaque phrase selon la figure employée.
Hyperbole (on exagère) :: Je meurs de faim ! ; Ce sac pèse une tonne ! ; J'ai attendu mille ans devant ta porte.
Euphémisme (on adoucit) :: Grand-père nous a quittés. ; Elle n'est plus toute jeune. ; Ils ont des fins de mois difficiles.
Antithèse (on oppose) :: Il pleure le jour et rit la nuit. ; Petit par la taille, grand par le cœur. ; Le riche gaspille, le pauvre économise.
Gradation (on monte) :: Il marche, il court, il vole ! ; C'est un ruisseau, un fleuve, une mer ! ; Un murmure, un cri, un hurlement monta.
S L'hyperbole grossit la réalité pour frapper le lecteur. | Touche le mot ou le groupe qui exagère.
J'ai [un milliard] de choses à faire.
Cette valise pèse [une tonne], mon ami.
Elle était [morte de rire] devant ce singe.
Il a versé [des torrents de larmes] hier.
On t'entend [à l'autre bout du monde].
Je te l'ai répété [cent mille fois] ce matin.
Il a mangé [une montagne de riz] {dimanche}.
R Il faut savoir nommer une figure, mais surtout la reconnaître. | Relie chaque figure à son exemple.
antiphrase => dire « Bravo ! » à celui qui vient de tout casser
anaphore => « Partir sans peur, partir sans pain, partir sans fin »
périphrase => « la ville aux sept collines », pour Yaoundé
métaphore => « Ce lac est un miroir. »
comparaison => « Ce lac brille comme un miroir. »
personnification => « Ce lac chuchote à mon oreille. »
énumération => « Des mangues, des noix, du miel, des ignames ! »
V L'antithèse place face à face deux mots de sens contraire. | Complète chaque antithèse.
On croyait trouver la paix, on a trouvé la [guerre].
Le fruit doux d'aujourd'hui sera [amer] demain.
Il est géant par la taille et [nain] par le courage.
Elle parle peu, mais elle agit [beaucoup].
Celui qui sème la haine ne récolte pas l'[amour].
Il est riche d'argent, mais [pauvre] d'amis.
Son visage riait, mais son cœur [pleurait].
+ hier ; bonheur ; neuf
@ f10 Convaincre par écrit
= f4-argumenter Thèse, argument, exemple
i La thèse est l'opinion défendue ; l'argument est la raison qui la soutient ; l'exemple est un cas précis qui illustre l'argument.
i Un bon texte argumentatif ordonne ses arguments, les relie par des connecteurs et répond aux objections.
T Une opinion sans raison ne convainc personne. | Range chaque phrase selon son rôle.
Thèse :: Le sport doit être obligatoire au collège. ; Il faut limiter le temps passé devant les écrans. ; Chaque quartier devrait avoir une bibliothèque.
Argument :: En effet, l'effort physique entretient la santé. ; Car la lumière des écrans gêne le sommeil. ; Parce que la lecture enrichit le vocabulaire. ; Jouer en équipe apprend à respecter les autres.
Exemple :: Mon cousin s'endort à minuit depuis qu'il a un téléphone. ; Zeinab a lu trois romans et parle mieux qu'avant. ; Notre équipe de handball ne se dispute plus.
O Un élève défend l'idée d'un jardin au collège. | Remets les phrases de son texte dans l'ordre.
Notre collège devrait avoir son jardin. > Tout d'abord, ce jardin nous apprendrait la patience. > En effet, une tomate ne mûrit pas en un jour. > De plus, les légumes récoltés amélioreraient les repas de la cantine. > Certes, l'entretien prend du temps. > Mais une demi-heure par semaine suffit. > Voilà pourquoi je propose de commencer dès la rentrée.
S Celui qui argumente s'engage : on l'entend dans ses mots. | Touche le mot ou le groupe qui marque l'opinion.
[Selon moi], la lecture est un voyage.
[Je suis convaincu] que le sport unit les jeunes.
Gaspiller l'eau est [inadmissible] en saison sèche.
Les élèves [devraient] arriver à l'heure.
Ce chemin est, [à mes yeux], le plus court.
[Heureusement], le projet a été adopté lundi.
R Convaincre, c'est aussi savoir répondre à l'autre. | Relie chaque objection à la réponse qui lui convient.
Le téléphone distrait les élèves. => Il permet aussi de chercher une information utile.
Les devoirs fatiguent. => Ils aident à retenir la leçon.
L'uniforme coûte cher. => Il évite les jalousies liées aux vêtements.
Le car est lent. => Il pollue moins que cinquante motos.
Les jeux vidéo isolent. => On peut y jouer à plusieurs.
Voter ne change rien. => Chaque voix compte au moment du calcul.
= f4-lettre-officielle La lettre officielle
i En haut à gauche, l'expéditeur ; à droite, le lieu et la date, puis le destinataire. Viennent l'objet, la formule d'appel, le corps, la formule de politesse, la signature.
i On vouvoie, on reste poli et précis : qui suis-je ? quelle est ma demande ? pourquoi ? La formule finale reprend la formule d'appel.
L Une lettre officielle se reconnaît à sa mise en page. | Place chaque partie de la lettre à son endroit.
lettre-officielle
+ refrain ; didascalie ; illustration
X Un élève de quatrième demande une autorisation d'absence. | Complète sa lettre.
Monsieur le Proviseur, j'ai l'[honneur] de venir auprès de votre haute [bienveillance] demander une autorisation d'absence.
Je suis en effet [convoqué] à un examen médical le 12 mai. Je m'[engage] à rattraper les cours manqués.
Dans l'[attente] d'une réponse favorable, je vous prie d'[agréer], Monsieur le Proviseur, l'expression de mes sentiments [respectueux].
+ agréable ~ Après « prier de », il faut un infinitif : agréer. ; bisous ; chance ; engagé
R L'objet dit en quelques mots le but de la lettre. | Relie chaque situation à l'objet de la lettre.
Tu as manqué trois jours de classe. => Objet : justification d'absence
Tu veux apprendre le métier dans un garage. => Objet : demande de stage
La borne-fontaine coule jour et nuit. => Objet : signalement d'une fuite
Ton club veut s'entraîner au stade. => Objet : demande d'accès au terrain
Le livre que tu as commandé est déchiré. => Objet : réclamation
La mairie a offert des ballons à ton club. => Objet : remerciements
S Un mot suffit à gâcher une lettre officielle. | Touche le mot ou le groupe qui ne convient pas.
[Salut], Monsieur le Maire, je vous écris au sujet de la fontaine.
Elle est complètement [nase] depuis un mois.
Les femmes marchent [super] loin pour puiser de l'eau.
Nous vous prions de la réparer [fissa], avant les vacances.
Nous [comptons sur toi], Monsieur le Maire.
Veuillez agréer, Monsieur, mes [bisous] respectueux.
`, { classe: { curriculum: "CM-FR", level: "QUATRIEME" } });
