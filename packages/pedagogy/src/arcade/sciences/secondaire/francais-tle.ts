import { fiches } from "../cep/fiches";

export const FRANCAIS_TLE = fiches("LANGUE_FRANCAISE", String.raw`
# La dissertation littéraire
@ f01 Comprendre le sujet
= f0-analyse-sujet Analyser le sujet mot à mot
i Isole les mots clés, cherche leurs sens et leurs contraires, puis repère les mots de liaison et les termes absolus. Demande-toi de quoi parle l'auteur, ce qu'il affirme et ce qu'il tient pour évident.
i La consigne dit la démarche : expliquer, discuter, comparer, apprécier. Délimite aussi le corpus : toute la littérature, un genre, une œuvre ?
X Sujet : « Le poète est celui qui rend visible ce que nous ne savions plus voir. » Commentez et discutez cette affirmation. | Complète l'analyse du sujet.
Le sujet porte sur un [genre], la poésie, et sur la [mission] de celui qui l'écrit.
« Rend visible » suppose que le poète est un [révélateur] : il ne crée pas le monde, il le montre.
« Ne savions plus » indique une [perte] : l'habitude a usé notre regard.
Le « nous » désigne le [lecteur] ordinaire, opposé au poète.
La consigne invite à expliquer cette thèse, puis à la [nuancer].
+ inventeur ~ La citation dit : « rend visible ce que… », donc ce qui existe déjà. ; roman ; répéter ; victoire
T Avant de chercher des idées, demande-toi sur quoi porte exactement le sujet. | Range chaque sujet selon la question qu'il pose.
La fonction de la littérature :: Un livre doit-il instruire ou plaire ? ; La poésie peut-elle changer le monde ? ; Écrit-on pour se libérer ou pour agir ? ; À quoi sert de lire des fictions ?
La création et le style :: Le poète est-il un artisan ou un inspiré ? ; Faut-il des règles pour créer ? ; L'écrivain doit-il travailler sa langue ?
La réception et le lecteur :: Peut-on aimer un personnage odieux ? ; Une pièce lue vaut-elle une pièce jouée ? ; Lit-on toujours le même livre à vingt et à soixante ans ? ; Faut-il connaître l'auteur pour comprendre l'œuvre ?
S La clé d'un sujet est parfois un petit mot que l'on oublie de lire. | Touche le mot ou le groupe qui limite ou renforce la thèse.
Le roman n'est [qu'un] miroir de {la société}.
La poésie est [avant tout] un jeu {sur les mots}.
[Seul] le théâtre peut {réunir une cité}.
Une œuvre engagée vieillit [toujours] mal.
La littérature console [davantage] qu'elle n'instruit.
Le héros de roman n'est [plus] un modèle.
Lire, c'est [d'abord] {se fuir soi-même}.
R Un mot du sujet peut avoir plusieurs sens, et chaque sens ouvre une piste. | Relie chaque terme à la question qu'il ouvre.
« miroir » => la littérature reproduit-elle fidèlement le réel ?
« évasion » => la littérature nous fait-elle oublier la vie ?
« arme » => l'écrivain combat-il par ses livres ?
« artisan » => le talent vient-il du travail patient ?
« témoin » => l'écrivain garde-t-il la trace de son époque ?
« universel » => une œuvre parle-t-elle à tous les hommes, partout ?
« morale » => un livre doit-il rendre meilleur ?
= f0-problematique Formuler la problématique
i La problématique est la question, unique et précise, à laquelle tout le devoir répond. Elle naît d'une tension : entre deux mots du sujet, ou entre la thèse et ce qui la contredit.
i Elle ne recopie pas le sujet, ne se répond pas par un simple fait et ne juge pas l'auteur.
R Une bonne problématique dévoile le débat que la citation contenait déjà. | Relie chaque affirmation à la problématique qui convient.
« Un bon roman doit raconter une histoire vraie. » => La valeur d'un récit dépend-elle de sa fidélité aux faits ?
« La poésie ne sert à rien. » => L'inutilité apparente du poème cache-t-elle une nécessité ?
« Le comique est plus efficace que le sérieux. » => Le rire peut-il corriger mieux qu'un discours grave ?
« Les classiques n'ont plus rien à nous dire. » => Une œuvre du passé peut-elle éclairer le présent ?
« L'écrivain n'a pas à se mêler de politique. » => L'art perd-il sa liberté quand il prend parti ?
« On ne comprend une pièce qu'en la voyant jouer. » => Le texte théâtral se suffit-il à lui-même ?
O On ne trouve pas une problématique d'un coup : on y arrive par étapes. | Remets les étapes du travail au brouillon dans l'ordre.
Recopier le sujet au centre de la feuille. > Souligner les mots clés du sujet. > Définir ces mots clés et noter leurs contraires. > Reformuler la thèse de l'auteur en une phrase simple. > Chercher des œuvres qui confirment cette thèse. > Chercher ensuite des œuvres qui résistent à cette thèse. > Formuler la question que cette opposition fait naître. > Bâtir le plan qui répond à cette question.
S Dans une problématique, deux notions se font face. | Touche les deux notions mises en tension.
Le romancier peut-il [inventer] sans cesser d'être [vrai] pour nous ?
Le poème doit-il d'abord [plaire] ou [instruire] {ceux qui le lisent} ?
Comment une œuvre si [personnelle] peut-elle devenir [universelle] un jour ?
Le théâtre est-il un [texte] ou un [spectacle] avant tout ?
La [contrainte] tue-t-elle la [liberté] {du créateur} ?
Faut-il [oublier] le monde pour mieux le [comprendre] ensuite ?
V Tout sujet s'appuie sur des évidences cachées, les présupposés, qu'il faut mettre au jour. | Complète l'analyse de chaque sujet.
« Pourquoi les jeunes ne lisent-ils plus ? » suppose qu'ils lisaient [autrefois].
« Comment la poésie guérit-elle ? » tient pour acquis son pouvoir de [guérison].
« Le roman doit-il redevenir moral ? » suppose qu'il a [cessé] de l'être.
« Quel est le secret des chefs-d'œuvre ? » suppose qu'ils obéissent à une même [recette].
« Même le conte a ses mensonges » suppose que l'on croyait le conte [innocent].
« L'écrivain africain doit-il encore écrire en français ? » suppose qu'il le fait [déjà].
+ bientôt ~ Un présupposé renvoie à ce qui est tenu pour vrai, pas à l'avenir. ; coupable ; jamais ; maladie
@ f02 Les plans
= f0-plan-dialectique Le plan dialectique
i Il convient aux sujets qui se discutent (« Partagez-vous… ? », « Dans quelle mesure… ? »). Thèse : on explique et on soutient l'avis cité. Antithèse : on en montre les limites. Synthèse : on dépasse l'opposition.
i La synthèse n'est ni un résumé ni un « ça dépend » : elle déplace la question ou trouve la condition qui réconcilie les deux points de vue.
T Sujet : « Le théâtre est-il fait pour divertir ? » | Range chaque idée dans la partie qui convient.
Thèse : le théâtre divertit :: Molière a voulu d'abord plaire au public. ; Le comique de gestes déclenche un rire immédiat. ; Costumes et décors offrent un plaisir des yeux.
Antithèse : le théâtre fait réfléchir :: La tragédie montre les ravages de la passion. ; Césaire met en scène les pièges du pouvoir. ; Sartre porte sur scène des débats de conscience. ; Le public sort parfois troublé, non amusé.
Synthèse : le plaisir ouvre la pensée :: Le rire rend acceptable une vérité qui blesse. ; Chez Oyônô Mbia, on rit de la dot, puis on s'interroge. ; Émouvoir et amuser sont deux chemins vers l'idée.
O Sujet : « Le roman nous éloigne-t-il de la vie ? » Un plan dialectique progresse d'une idée à son contraire, puis au-delà. | Remets les éléments du plan dans l'ordre.
Introduction : le roman, accusé depuis toujours de faire rêver. > Le roman emporte d'abord le lecteur dans des mondes imaginaires. > Emma Bovary finit même par confondre livres et réalité. > Transition : cette fuite est-elle pourtant une ignorance du réel ? > Balzac, Zola et Mongo Beti décrivent la société avec précision. > Le roman nous fait aussi connaître des vies que nous ne vivrons pas. > Dépassement : le détour par la fiction aide à mieux revenir à la vie. > Conclusion : le bon roman n'éloigne que pour rapprocher.
S La troisième partie est la plus difficile. | Touche la phrase qui forme une vraie synthèse.
{Le poète rêve.} {Le poète agit.} [Rêver un autre monde, c'est déjà vouloir agir sur celui-ci.]
{La règle bride l'artiste.} [L'artiste invente en jouant avec la règle.] {La règle aide l'artiste.}
[Le lecteur s'oublie pour se retrouver.] {Le lecteur s'oublie.} {Le lecteur se cherche.}
{L'œuvre naît de son temps.} {L'œuvre échappe à son temps.} [Plus une œuvre creuse son époque, plus elle parle à toutes.]
{Le rire détruit.} {Le rire guérit.} [Le rire guérit en détruisant nos illusions.]
{La traduction trahit.} [Trahir avec talent, c'est faire renaître.] {La traduction transmet.}
X Entre la thèse et l'antithèse, un élève rédige sa transition. Sujet : « Le poète est-il un être à part ? » | Complète son texte.
Le poète semble donc vivre à l'[écart] des hommes, comme l'albatros de Baudelaire, [maladroit] sur la terre.
[Cependant], cette solitude n'est pas un [mépris].
Hugo se dit chargé d'une [mission] : guider les peuples.
Césaire veut être la [bouche] de ceux qui n'ont pas la parole.
Il faut donc se demander si le poète ne s'éloigne pas pour mieux [servir].
+ de même ~ La phrase s'oppose à ce qui précède. ; centre ; victoire ; dormir
= f0-plans-thematique-analytique Plans thématique et analytique
i Plan thématique : pour un sujet qui invite à explorer une notion (« Quelles sont les fonctions du poète ? »), une partie par aspect, du plus simple au plus profond.
i Plan analytique : pour un problème ou un constat (« D'où vient que… ? », « Comment expliquer… ? ») : on examine la situation, puis ses causes, puis ses conséquences ou ses solutions.
T Lis la question posée : elle t'indique le plan. | Range chaque sujet selon le plan qui lui convient le mieux.
Dialectique :: L'œuvre d'art doit-elle être utile ? ; Partagez-vous l'idée que tout a été dit ? ; Peut-on rire de tout ?
Thématique :: Quels visages la femme prend-elle dans le roman africain ? ; Quelles sont les fonctions du poète ? ; Étudiez les formes du comique chez Molière. ; Quels rôles joue la nature dans la poésie ?
Analytique :: Pourquoi la lecture recule-t-elle, et que faire ? ; D'où vient le succès du roman policier ? ; Expliquez la rareté du théâtre au lycée et proposez des remèdes.
P Dans un plan, chaque partie prépare la suivante : du fait à la cause, puis aux effets et aux remèdes. | Remets les parties dans l'ordre.
Les librairies ferment dans nos villes. > Le prix du livre et l'absence de lecteurs l'expliquent. > Il en résulte un appauvrissement de la langue. > On peut y remédier par des bibliothèques de quartier.
Le tribalisme se manifeste dans la vie quotidienne. > Il se nourrit de la peur et de l'injustice. > Il finit par menacer la nation. > L'école et une loi égale pour tous peuvent le combattre.
La poésie attire peu de lecteurs. > Ce recul tient à sa réputation de difficulté. > Un trésor de la langue risque alors de se perdre. > Le slam et la chanson peuvent la ramener à tous.
Les jeunes quittent la campagne en masse. > Le manque d'emplois et d'écoles les y pousse. > Les villages vieillissent et les villes étouffent. > Équiper les campagnes freinerait ces départs.
Les fausses nouvelles circulent à grande vitesse. > La naïveté des uns sert le calcul des autres. > La confiance entre citoyens s'effrite. > Apprendre à vérifier ses sources devient urgent.
Les langues maternelles reculent chez les enfants des villes. > Les parents leur préfèrent les langues officielles. > Le lien avec les aïeux se rompt peu à peu. > Les enseigner dès le primaire peut les sauver.
R L'annonce du plan doit répondre exactement à la question. | Relie chaque sujet à l'annonce qui lui convient.
Quelles sont les fonctions du poète ? => Il chante, il témoigne, il guide : trois visages d'un même homme.
Pourquoi le conte survit-il à l'écran ? => Nous décrirons sa vitalité, puis nous en chercherons les causes.
La littérature doit-elle être morale ? => Utile à la vertu, l'œuvre peut pourtant déranger : c'est là sa vraie leçon.
Quel rôle joue la ville dans le roman africain ? => Tour à tour, elle attire, corrompt, puis libère le héros.
Comment expliquer la violence au théâtre ? => Après en avoir relevé les formes, nous verrons ce qui la provoque.
Un auteur peut-il écrire pour lui seul ? => Certes, il se confie ; mais publier, c'est appeler un lecteur.
V Un plan se juge à son équilibre et à sa progression. | Complète chaque conseil de correcteur.
Vos deux parties disent la même chose : évitez les [répétitions].
Votre deuxième partie contredit la première sans explication : soignez la [transition].
Votre synthèse redit la thèse et l'antithèse : cherchez un [dépassement].
Votre plan sépare le fond et la forme : [associez] toujours idées et procédés.
Votre première partie fait trois pages, la seconde six lignes : revoyez l'[équilibre].
Vous racontez l'œuvre au lieu de démontrer : proscrivez le [résumé].
+ opposez ; ouvertures ~ L'ouverture termine la conclusion. ; hasard ; titre
@ f03 Rédiger la dissertation
= f0-intro-conclusion Introduction et conclusion
i Introduction, d'un seul bloc : amorce liée au sujet, citation et explication du sujet, problématique, annonce du plan.
i Conclusion : bilan du parcours, réponse nette à la problématique, ouverture prudente (une autre œuvre, un autre art). Aucune idée nouvelle, aucun exemple détaillé.
P Même courte, une introduction obéit à un ordre. | Remets chacune dans l'ordre : amorce, sujet, problème, plan.
Platon chassait déjà les poètes de sa cité idéale. > On les accuse encore de ne servir à rien. > La poésie est-elle vraiment inutile ? > Après avoir écouté ce reproche, nous défendrons sa nécessité.
Le rire a longtemps passé pour un plaisir vulgaire. > Un critique affirme pourtant qu'il « pense mieux que la colère ». > Le comique peut-il être une arme sérieuse ? > Nous étudierons ses plaisirs, puis ses combats.
Des veillées aux écrans, l'homme aime qu'on lui raconte des histoires. > Un romancier y voit « le plus beau des mensonges ». > Mais ce mensonge peut-il dire le vrai ? > Nous opposerons l'illusion à la vérité, avant de les réconcilier.
En 1857, la justice poursuit Les Fleurs du mal pour immoralité. > L'art, dit-on, « n'a de comptes à rendre qu'à la beauté ». > L'écrivain est-il donc au-dessus de la morale ? > Nous verrons ses droits, puis ses responsabilités.
Le griot fut longtemps la mémoire des royaumes. > Un essayiste écrit que « le romancier a pris sa place ». > L'écrit prolonge-t-il ou trahit-il la parole ? > Nous montrerons l'héritage, puis la rupture.
Chaque époque habille Antigone à sa manière. > On prétend que « les mythes ne vieillissent pas ». > D'où vient cette jeunesse ? > Nous la chercherons dans les personnages, puis dans les questions qu'ils posent.
S Le correcteur se fait une idée du devoir dès la première page. | Touche la phrase maladroite.
[De tout temps, les hommes ont aimé les livres.] {Boileau, lui, y voyait un rude métier.}
{La poésie se chante depuis Orphée.} [Dans ma première partie, je parlerai de poèmes.]
[L'auteur a tort.] {Sa formule mérite pourtant l'examen.}
{Le roman imite-t-il la vie ?} [C'est ce que nous allons essayer de voir.]
{Le théâtre apparaît donc comme une école.} [J'ai oublié de parler de Molière.]
{Le conte instruit donc en amusant.} [Voilà, j'ai fini mon devoir.]
X Sujet : « Un personnage de roman doit-il ressembler au lecteur ? » Une candidate rédige sa conclusion. | Complète son texte.
Au [terme] de cette étude, il apparaît que la [ressemblance] facilite l'attachement au personnage.
[Néanmoins], les héros les plus marquants sont souvent très loin de nous.
Ce qui nous touche n'est donc pas leur vie, mais leur [humanité].
Un bon personnage est à la fois un autre et un [miroir].
Sans doute la même question se poserait-elle devant un [film], où un visage remplace les mots.
+ début ; en effet ~ La phrase s'oppose à la précédente. ; indifférence ~ Rien ici ne dit que le lecteur reste froid. ; obstacle
T Chaque élément a sa place, au début ou à la fin du devoir. | Range chaque phrase.
Introduction :: Dès l'Antiquité, on se demandait si les poètes mentaient. ; Cette affirmation suppose que l'art a un devoir. ; Mais plaire suffit-il à faire une grande œuvre ? ; Nous envisagerons d'abord l'agrément, puis la vérité.
Développement :: Ainsi, dans Germinal, la mine devient un monstre dévorant. ; À cet argument s'ajoute la force de l'émotion. ; On objectera que certaines pièces ne se jouent plus.
Conclusion :: Nous pouvons à présent répondre : l'œuvre plaît parce qu'elle dit vrai. ; En somme, les deux exigences se rejoignent. ; Peut-être la musique pose-t-elle la même question.
= f0-exemple-litteraire L'exemple littéraire
i Un bon exemple nomme l'auteur et l'œuvre, évoque un passage ou un personnage précis, puis l'analyse au service de l'argument. Un titre jeté sans explication ne prouve rien.
i Varie les genres, les siècles et les pays ; évite de raconter toute l'histoire.
R À chaque idée son œuvre témoin. | Relie chaque argument à l'exemple qui l'illustre.
L'écrivain dénonce la misère ouvrière. => Zola décrit la faim des mineurs dans Germinal.
Le théâtre dévoile les pièges du pouvoir. => Césaire montre un roi bâtisseur devenu tyran, Christophe.
La littérature éclaire le choc des cultures. => Samba Diallo se perd entre deux mondes chez Kane.
Le roman donne la parole aux femmes. => Mariama Bâ confie le récit à une veuve, Ramatoulaye.
La comédie corrige les défauts. => Molière livre Harpagon et sa cassette à la risée.
La poésie console d'un deuil. => Hugo parle à sa fille morte dans Les Contemplations.
L'absurde dit l'angoisse moderne. => Beckett fait attendre Godot, qui ne vient jamais.
P Argument, œuvre, détail précis, lien avec l'idée : l'exemple suit un chemin. | Remets chaque paragraphe dans l'ordre.
Le roman sait dénoncer sans discours. > Oyono, par exemple, donne la parole au jeune Toundi. > Ce domestique décrit ses maîtres avec un regard naïf. > Le lecteur conclut seul à l'injustice.
La fable instruit en amusant. > Ainsi, La Fontaine oppose un loup à un agneau. > La victime a pour elle toutes les bonnes raisons. > Elle est pourtant dévorée : la leçon est sans pitié.
La tragédie nous apprend à craindre nos passions. > Racine en donne la preuve avec Phèdre. > La reine voit sa faute et ne peut s'en détourner. > Le spectateur tremble pour lui-même.
Le roman peut être une enquête. > Zola descend au fond d'une mine avant d'écrire. > Ses carnets nourrissent chaque page de Germinal. > La fiction gagne ainsi la force d'un document.
La poésie rend leur dignité aux humiliés. > Senghor célèbre ainsi la « femme noire ». > Il change en beauté ce que le mépris rabaissait. > Le poème devient une réparation.
Le conte forme le jugement. > Qu'on pense aux ruses de Leuk-le-Lièvre. > Le petit y triomphe du fort par l'esprit. > L'enfant y apprend la valeur de l'intelligence.
S Un exemple flou n'a aucune valeur de preuve. | Touche ce qui rend l'exemple trop vague ou inexact.
Dans [un livre que j'ai lu], le héros se révolte.
Mongo Beti [raconte des choses] {sur la colonisation}.
Molière, dans [Phèdre], ridiculise {les faux dévots}.
Hugo a écrit [beaucoup de textes] sur les pauvres.
Kourouma, [célèbre poète camerounais], peint {la chute d'un prince}.
[Un auteur français] dit que lire est voyager.
V L'exemple doit se fondre dans la phrase. | Complète avec la formule qui convient.
La jalousie détruit celui qui l'éprouve, comme en [témoigne] le personnage de Phèdre.
Pour s'en convaincre, il [suffit] de relire la mort de Gavroche.
Césaire [incarne] cette révolte : toute son œuvre la porte.
Cette idée [trouve] un écho chez Mariama Bâ.
Zola va plus loin [encore] : il descend dans la mine.
À l'[inverse], Gautier refuse toute utilité à l'art.
+ raconte ; empêche ; ressemblance
# Le commentaire et la contraction
@ f04 Le commentaire composé approfondi
= f0-axes Construire des axes qui progressent
i Un axe n'est ni un thème nu (« la nature ») ni un procédé (« les métaphores ») : c'est une idée sur le texte (« une nature qui console »).
i Va du visible au profond : ce que le texte montre, comment il le montre, ce qu'il signifie. Chaque sous-partie s'appuie sur deux ou trois citations analysées.
T « La salle du trône sentait le moisi. Le roi portait trois manteaux, car il avait froid, et une couronne qu'il retenait d'une main. Il parlait de conquêtes à deux chèvres entrées par la brèche du mur. Un vieux garde, seul, criait vive le roi toutes les heures, puis se rendormait. Dehors, le vent feuilletait les pages d'un traité que nul n'avait signé. » | Range chaque relevé dans l'axe qu'il sert.
Un royaume en ruine :: « sentait le moisi » ; « la brèche du mur » ; « un traité que nul n'avait signé »
Un roi ridicule, qui se croit encore puissant :: « trois manteaux » ; la couronne « qu'il retenait d'une main » ; le discours adressé à « deux chèvres » ; il parle de « conquêtes » sans quitter la salle
Un dernier serviteur, fidèle et dérisoire :: « seul » ; « se rendormait » ; le cri lancé « toutes les heures »
R Un titre d'axe doit déjà interpréter. | Relie chaque titre trop plat à sa version réussie.
« Les personnages » => Deux êtres que tout sépare et que la peur rapproche
« Le champ lexical de l'eau » => Un fleuve, image du temps qui emporte tout
« L'ironie » => Un éloge qui se retourne contre le tyran
« Le portrait de la mère » => Une femme épuisée, élevée au rang de sainte
« La description du village » => Un paradis perdu, reconstruit par la mémoire
« Les phrases courtes » => Un récit haletant, au rythme de la fuite
X Texte : un vieux roi ruiné parle de conquêtes à deux chèvres, dans une salle en ruine. | Complète le début de la deuxième partie du commentaire.
Au-delà du [décor] délabré, c'est le roi lui-même qui prête à [rire].
Sa couronne, qu'il « retenait d'une main », est un [symbole] : son pouvoir ne tient plus.
Le contraste entre des « conquêtes » et « deux chèvres » relève du [burlesque].
Le lecteur s'amuse [d'abord], puis il devine sous la [caricature] un homme qui refuse la vérité.
+ tragique ~ Un sujet noble traité avec des chèvres fait rire. ; pleurer ~ La phrase annonce un personnage ridicule. ; en conclusion ; exploit
S Au bac, un plan doit monter en puissance. | Touche l'axe le plus profond, celui qui livre le sens du texte.
{Un orage violent.} {Des sons qui imitent le tonnerre.} [La colère du ciel, image de la révolte du peuple.]
[Une leçon sur la vanité du pouvoir.] {Une cour brillante.} {Des hyperboles flatteuses.}
{Une fillette au puits.} [L'enfance sacrifiée au travail.] {Un récit au présent.}
{Des phrases sans verbe.} {Un quai désert.} [L'exil vécu comme une petite mort.]
{Un masque qui danse.} [L'art comme lien entre les vivants et les morts.] {Un rythme de tambour.}
{Une école en ruine.} {Le regard d'un ancien élève.} [L'espoir qui résiste à l'abandon.]
= f0-lecture-fine Rythme, syntaxe, sonorités
i Rythme binaire (deux membres) : équilibre ou opposition. Ternaire (trois membres) : ampleur, élan. Accumulation : abondance, étouffement. Cadence majeure : les groupes s'allongent ; mineure : la phrase finit par un groupe bref.
i Asyndète : pas de mot de liaison ; polysyndète : conjonction répétée. Parataxe : propositions juxtaposées ; hypotaxe : propositions emboîtées.
T Lis chaque phrase à voix haute : le rythme s'entend. | Range chaque phrase selon son rythme.
Rythme binaire :: Il semait dans la joie, il récoltait dans les larmes. ; Ni l'or ni la gloire ne l'ont changé. ; Tantôt il priait, tantôt il maudissait.
Rythme ternaire :: Il vint, il chanta, il disparut. ; Du pain, du feu, un toit : voilà sa prière. ; Une terre belle, généreuse et blessée. ; Par la faim, par la peur, par le fouet, on les plia.
Accumulation :: Sacs, malles, cages, bidons, matelas, tout fut chargé. ; Il cria, supplia, jura, pleura, menaça, promit. ; Oncles, tantes, cousins, voisins, dettes : tout l'attendait.
V Les mots savants ne servent qu'à être exacts. | Complète avec le terme de style qui convient.
« Et il court, et il tombe, et il se relève, et il rit » : le « et » répété est une [polysyndète].
« Il court, tombe, se relève, rit » : l'absence de liaison est une [asyndète].
« Il s'arrêta, contempla longuement la plaine de son enfance, et mourut » : la phrase s'achève en cadence [mineure].
« Le soir tombe, la pluie cesse, un chien hurle » : les propositions juxtaposées relèvent de la [parataxe].
« L'ombre rampe, ronde et profonde » : le retour du son « on » est une [assonance].
« Ils sont beaux, les discours ! » : le détachement du sujet est une [emphase].
+ allitération ~ L'allitération répète une consonne. ; majeure ~ Dans une cadence majeure, le dernier groupe est le plus long. ; hypotaxe ~ L'hypotaxe emboîte des subordonnées. ; diérèse
R Un fait de style ne vaut que par ce qu'il fait sentir. | Relie chaque phrase à l'interprétation de sa syntaxe.
« Il attendit. Longtemps. Trop longtemps. » => la phrase se brise et l'attente devient douloureuse
« Et le mil, et le lait, et le miel, et l'or coulaient. » => la conjonction répétée dit une abondance de légende
« Ce pays, il l'avait aimé, servi, et il le perdait. » => l'objet placé en tête montre un amour blessé
« Tuer ou mourir. » => l'alternative à l'infinitif enferme le héros
« L'homme qui savait que son fils mentait se tut. » => l'emboîtement retarde un silence chargé de sens
« Pluie. Boue. Nuit. » => les noms isolés réduisent le monde à des sensations
S La fin de la phrase est une place forte : l'écrivain y loge le mot qui frappe. | Touche le mot de chute, chargé de surprise.
Il hérita de deux maisons, de trois champs et d'une [haine].
Elle avait des bijoux, des servantes, des palais, et [froid].
Le général passa en revue ses troupes, ses canons et ses [remords].
On lui prit ses terres, ses bœufs, son nom, puis on lui demanda de [chanter].
Le maître connaissait les étoiles, les nombres, les langues, et [rien] de lui-même.
Ils dînèrent, rirent, dansèrent, et à minuit ils étaient [ennemis].
@ f05 Raisonner et discuter
= f0-raisonnements Reconnaître les raisonnements
i Déductif : d'une règle générale à un cas. Inductif : de cas particuliers à une règle. Par analogie : comparer deux situations. Par l'absurde : montrer qu'une idée mène à une conséquence impossible.
i Un raisonnement peut avoir l'air juste et être faux : généralisation hâtive, faux dilemme, attaque contre la personne, cercle vicieux.
T Savoir comment raisonne l'auteur aide à le résumer et à lui répondre. | Range chaque raisonnement.
Déductif :: Toute peine mérite salaire, or il a peiné : payez-le donc. ; La loi vaut pour tous, donc aussi pour le maire. ; Nul homme n'est infaillible : ce juge peut donc se tromper.
Inductif :: Trois villages ont un puits et moins de fièvre : l'eau propre protège. ; Awa lit et réussit, Paul lit et réussit : la lecture aide. ; Chaque année sans jachère, la récolte baisse : la terre se fatigue.
Par analogie :: Un pays sans école est comme un arbre sans racines. ; Gouverner, c'est piloter : sans cap, on échoue. ; L'esprit, tel le corps, s'affaiblit sans exercice.
Par l'absurde :: S'il fallait tout savoir pour parler, le monde serait muet. ; Si l'argent faisait le bonheur, nul riche ne pleurerait. ; Interdire le feu parce qu'il brûle ? Mangeons donc cru !
P Le syllogisme avance en trois temps : règle générale, cas particulier, conclusion ; on peut ensuite en tirer une conséquence. | Remets chaque raisonnement dans l'ordre.
Tout citoyen majeur peut voter. > Or Ndongo est citoyen et majeur. > Il peut donc voter. > Qu'on lui remette alors sa carte.
Aucun texte n'échappe à son époque. > Or ce roman date de 1956. > Il porte donc la marque de son temps. > Lisons-le par conséquent avec l'histoire en main.
Tout savoir se perd s'il n'est pas transmis. > Or les contes ne sont plus dits aux enfants. > Ils sont donc menacés. > Il est dès lors urgent de les recueillir.
Une loi injuste n'oblige pas la conscience. > Or celle-ci sépare les hommes selon leur couleur. > Elle est donc sans autorité morale. > C'est pourquoi des justes lui ont désobéi.
Ce qui est rare devient cher. > Or l'eau douce se raréfie. > Son prix montera donc. > Apprenons en conséquence à l'économiser.
Nul ne peut juger ce qu'il ignore. > Or tu n'as pas lu ce livre. > Ton jugement est donc sans valeur. > Commence ainsi par l'ouvrir.
R Un argument faux se cache souvent sous une forme séduisante. | Relie chaque phrase à l'erreur qu'elle contient.
« Deux voleurs sont bottés : gare à tous les gens bottés ! » => généralisation hâtive
« Ou tu m'obéis, ou tu es un traître. » => faux dilemme : on cache les autres choix
« Il a tort : regardez comme il est mal vêtu ! » => attaque contre la personne
« Ce livre est bon, puisque c'est un bon livre. » => cercle vicieux : on répète au lieu de prouver
« Le coq chante, le jour paraît : le coq crée le jour. » => succession prise pour une cause
« Des millions de gens le croient : c'est donc vrai. » => appel au grand nombre
« Si on permet un retard, demain nul ne viendra. » => pente glissante : on prédit le pire sans preuve
S Dans un raisonnement, la conclusion n'est pas toujours à la fin. | Touche la proposition qui est la conclusion.
[Il faut protéger les griots], car {ils sont notre mémoire}.
{Le sol s'épuise}, donc [laissons-le reposer].
[Ce témoin ment], puisque {son récit a changé trois fois}.
{Aucun parti n'est parfait}, par conséquent [discutons-les tous].
[Le poème est moderne], en effet {il ignore la rime}.
{Une langue meurt quand on cesse de la parler}, aussi [parlons la nôtre].
= f0-discuter Discuter une thèse à l'examen
i Discuter, ce n'est pas dire oui ou non : c'est expliquer la thèse, la soutenir avec des preuves, en montrer les limites, puis prendre position.
i Un argument solide s'appuie sur des faits vérifiables, une valeur partagée, une autorité compétente ou une expérience. Un fait n'est pas un argument tant qu'on n'a pas dit ce qu'il prouve.
X Sujet : « Le progrès technique rend-il l'homme plus libre ? » Extrait d'une discussion. | Complète avec le connecteur ou le verbe qui convient.
Il est [incontestable] que la machine a allégé bien des peines : la pompe [épargne] des heures de marche aux femmes.
[Toutefois], tout outil crée une dépendance : une panne d'électricité [paralyse] une ville entière.
[Faut-il] pour autant renoncer aux machines ? Ce serait [confondre] l'instrument et l'usage.
La liberté ne vient pas de l'outil, [mais] de l'homme qui décide de s'en servir.
+ douteux ~ La suite confirme l'affirmation par un exemple. ; par ailleurs ~ La phrase s'oppose à ce qui précède. ; parce que ; libère
R Répondre à un argument, c'est viser son point faible. | Relie chaque argument à l'objection la plus pertinente.
« La culture générale ne donne pas de métier. » => Elle aide à changer de métier quand le monde change.
« Les réseaux sociaux informent mieux que la presse. » => Une nouvelle partagée mille fois n'est pas une nouvelle vérifiée.
« L'aide étrangère développera l'Afrique. » => Nul peuple ne s'est durablement développé sans ses propres forces.
« La peine de mort empêche le crime. » => Aucune étude n'a établi un tel effet de manière certaine.
« Il faut une seule langue pour unir un pays. » => Certains pays unis en ont plusieurs, comme la Suisse.
« L'art est un luxe de peuple riche. » => Les chefs-d'œuvre de Nok ou d'Ifé montrent le contraire.
T Un fait, un argument et une opinion ne pèsent pas le même poids dans une copie. | Range chaque phrase.
Fait vérifiable :: Le Cameroun a deux langues officielles. ; Une vie de boy a paru en 1956. ; Le lac Tchad borde quatre pays. ; Senghor fut président du Sénégal.
Argument :: Parler deux langues ouvre l'esprit, car on compare deux visions du monde. ; La lecture libère, puisqu'elle apprend à douter. ; Un peuple instruit résiste mieux aux mensonges, car il vérifie.
Simple opinion :: Je trouve ce roman ennuyeux. ; Les films d'autrefois étaient plus beaux. ; À mon goût, la poésie est démodée. ; Pour moi, rien ne vaut le théâtre.
O Sujet : « La diversité culturelle est-elle une chance pour une nation ? » | Remets les moments de cette discussion dans l'ordre.
Rappeler que le Cameroun compte plus de deux cents langues. > Se demander si cette diversité unit ou divise. > Montrer que la diversité enrichit les arts et les savoirs. > Ajouter que la diversité ouvre aussi aux échanges et à la tolérance. > Reconnaître que des ambitieux s'en servent pour diviser. > Établir que le danger vient de l'injustice, non de la différence. > Proposer une école et des lois qui valorisent chaque culture. > Conclure : la diversité est une chance quand l'égalité la protège.
# Langue française au baccalauréat
@ f06 Dire et laisser entendre
= f0-modalisation Modalités et modalisation
i La modalité dit l'attitude de celui qui parle : certitude, doute, possibilité (il se peut) ; devoir, permission (il faut) ; jugement, sentiment (hélas, admirable).
i Marques : adverbes, verbes d'opinion, auxiliaires (devoir, pouvoir), modes (conditionnel), lexique mélioratif ou péjoratif, ponctuation, italique ou guillemets.
T À l'épreuve de langue, on demande de relever les marques du jugement et d'en préciser la valeur. | Range chaque énoncé selon la modalité dominante.
Certitude ou doute :: Il se peut que la piste soit coupée. ; Nul doute qu'il reviendra. ; Le témoin aurait menti, dit-on. ; Il a dû oublier l'heure.
Devoir ou permission :: Il vous faut signer ici. ; Tu peux sortir, je te l'accorde. ; Nul n'est admis sans badge. ; Vous devez respecter le silence.
Jugement ou sentiment :: Quel malheur que ce départ ! ; Son geste fut admirable. ; Par chance, la digue a tenu. ; Il a eu l'audace de rire !
R Le même verbe peut porter plusieurs modalités. | Relie chaque phrase à la valeur du verbe « devoir » ou « pouvoir ».
Tu dois rendre ce livre demain. => obligation
Il doit être malade, il tousse. => forte probabilité
Je devais partir, mais il a plu. => projet non réalisé
Elle peut soulever un sac de mil. => capacité physique
Vous pouvez vous asseoir. => permission
Il peut pleuvoir ce soir. => éventualité
Puisses-tu réussir ! => souhait
S Un mot trahit celui qui prétend rester neutre. | Touche le mot ou le groupe qui révèle son jugement.
Le maire a [enfin] répondu {aux habitants}.
Il a obtenu [à peine] dix voix {de plus}.
Ce [soi-disant] expert n'a rien publié.
On a [malheureusement] vendu la bibliothèque.
Le romancier livre ici une page [magistrale].
Les travaux durent [encore], après {six ans}.
V La nuance se joue parfois sur un seul mot. | Complète avec le mot qui donne la nuance indiquée entre parenthèses.
Il est [indéniable] que le climat change. (certitude)
Ce tableau [serait] un faux, selon un expert. (information non confirmée)
Il est [regrettable] que nul n'ait prévenu les familles. (jugement négatif)
Il est [envisageable] d'ouvrir une seconde classe. (possibilité)
Il est [impératif] de fermer les vannes avant ce soir. (obligation)
Il est [louable] d'aider ses voisins. (jugement positif)
Il est [improbable] que la pluie revienne en janvier. (faible probabilité)
+ est ~ L'indicatif présenterait l'information comme sûre. ; interdit ; indifférent
= f0-implicite Présupposé et sous-entendu
i Le posé est ce que l'énoncé dit. Le présupposé est tenu pour acquis et se lit dans les mots : « Il a cessé de fumer » présuppose qu'il fumait. Il reste vrai si l'on nie la phrase.
i Le sous-entendu dépend de la situation : « Il fait froid ici » peut vouloir dire « Ferme la fenêtre ». Celui qui parle peut toujours le nier.
R Le présupposé se glisse dans un mot : encore, même, cesser, savoir… | Relie chaque énoncé à son présupposé.
Bouba ne ment plus. => Bouba mentait auparavant.
Même Ada a compris. => On ne s'attendait pas à ce qu'Ada comprenne.
Il regrette d'avoir vendu sa terre. => Il a vendu sa terre.
Le train est encore en retard. => Ce n'est pas la première fois.
Qui a cassé la jarre ? => La jarre est cassée.
Elle a enfin trouvé du travail. => Elle en cherchait depuis longtemps.
Ferme la porte. => La porte est ouverte.
T Un énoncé dit une chose, en suppose une autre et en suggère une troisième. | Range chaque information, tirée de la phrase entre parenthèses.
Posé (ce qui est dit) :: Paul est guéri. (« Paul est guéri, il peut donc aider. ») ; Il est minuit. (« Il est minuit ! » dit le père.) ; Léa part demain. (« Léa part demain, elle aussi. »)
Présupposé (contenu dans les mots) :: Paul a été malade. (« Paul est guéri, il peut donc aider. ») ; Quelqu'un d'autre part. (« Léa part demain, elle aussi. ») ; Il a déjà échoué. (« Il a échoué de nouveau. ») ; Elle travaillait. (« Elle a arrêté de travailler. »)
Sous-entendu (selon la situation) :: Va te coucher. (« Il est minuit ! » dit le père.) ; Paul n'a plus d'excuse. (« Paul est guéri, il peut donc aider. ») ; Sers-moi à boire. (« J'ai la gorge sèche », dit l'invité.)
S Un seul mot déclenche le présupposé. | Touche ce mot.
Il a [recommencé] à pleuvoir {sur Buea}.
Le chef, [lui aussi], craint {la sécheresse}.
Elle ne chante [plus] {depuis son deuil}.
Il a [cessé] d'écrire {à sa mère}.
On a [retrouvé] {la clé} du coffre.
[Même] les anciens ont dansé {hier}.
X « Tiens, tu as fait la vaisselle ! » dit la mère à son fils. « Tu vois bien que c'est possible. » Le garçon rougit et demande ce qu'il y a pour le dîner. | Complète l'analyse de l'implicite.
Le mot « tiens » marque la [surprise] : la mère laisse entendre que ce geste est [rare].
La phrase n'est donc pas un simple constat, mais un [reproche] déguisé.
Le garçon a compris le [sous-entendu], puisqu'il [rougit].
En changeant de [sujet], il évite de répondre.
La mère pourrait pourtant nier son intention : rien, dans ses [mots], n'accuse directement.
+ présupposé ~ L'information ne tient pas à un mot précis, mais à la situation. ; fréquent ; compliment ~ La joie de la mère n'est qu'apparente. ; silences
@ f07 L'art de persuader
= f0-rhetorique Ethos, logos, pathos
i Logos : l'orateur s'appuie sur la raison (faits, chiffres, logique). Pathos : il éveille des émotions. Ethos : il donne de lui-même une image digne de confiance.
i Le discours classique suit un ordre : exorde (capter l'attention), narration (exposer les faits), annonce des preuves, confirmation (prouver), réfutation (répondre à l'adversaire), péroraison (conclure avec force).
T Depuis Aristote, on distingue trois moyens de persuader. | Range chaque phrase selon le moyen employé.
Logos (la raison) :: Trois rapports sur quatre concluent au même danger. ; Si l'usine ferme, deux cents familles perdent leur revenu. ; La loi l'interdit, donc le contrat est nul.
Pathos (les émotions) :: Regardez ces mains d'enfants, déjà usées ! ; Songez à la mère qui attend, ce soir encore. ; Laisserez-vous mourir ce fleuve, notre père à tous ?
Ethos (l'image de l'orateur) :: Trente ans j'ai soigné vos parents : croyez-moi. ; Je ne suis pas riche et je n'ai rien à vous vendre. ; Fils de paysan, je connais le prix d'un sac de cacao. ; Je reconnais mes erreurs, et je vous dois la vérité.
O Une avocate défend un gardien accusé de vol. Son discours suit l'ordre de la rhétorique classique. | Remets les moments du plaidoyer dans l'ordre.
Elle salue la cour et demande qu'on écoute un homme sans défense. > Elle raconte la nuit du vol, heure par heure. > Elle annonce qu'elle prouvera l'innocence de Moussa en deux points. > Elle montre d'abord que Moussa se trouvait à l'hôpital. > Elle établit ensuite que la serrure n'a pas été forcée avec sa clé. > Elle répond enfin à l'accusation, qui ne repose que sur une rumeur. > Elle conclut en priant les juges de rendre un père à ses enfants.
S Ici, l'orateur cherche à toucher le cœur de son public. | Touche le mot ou le groupe chargé d'émotion.
Ce village, [martyrisé] par la soif, attend {depuis mars}.
On a chassé {de sa case} [une vieille femme tremblante].
[Je vous en supplie], ouvrez {cette école}.
Ils ont coupé l'arbre [où nos pères reposent].
{Le rapport} parle de vingt morts : [vingt berceaux vides].
[Mes frères], {ce pont} est notre œuvre à tous.
X « Compatriotes ! J'ai planté le coton à dix ans ; je sais ce que vaut une journée de soleil. On nous paie moins que l'an dernier, alors que les cours ont monté de vingt pour cent : voilà les chiffres. Voulez-vous que vos fils héritent de vos dettes ? Unissons-nous ! » | Complète l'analyse de ce discours fictif.
En rappelant son [enfance] au champ, l'orateur construit son [ethos] : il est l'un des leurs.
La comparaison des prix et des cours relève du [logos] : elle s'adresse à la raison.
L'image des fils endettés joue sur le [pathos] et éveille la [crainte].
La question est [rhétorique] : elle n'attend qu'un « non ».
L'impératif final, à la [première personne] du pluriel, soude l'auditoire.
+ mythos ; deuxième personne ~ « Unissons-nous » : qui est compris dans ce « nous » ? ; vieillesse ; joie
= f0-figures-persuasion Les figures de l'orateur
i Prétérition : on dit en prétendant ne pas dire. Paradoxe : idée contraire à l'opinion commune. Prosopopée : on fait parler un absent, un mort, une chose. Zeugme : un même verbe relie deux éléments de nature différente.
i Hypallage : un adjectif est attribué à un autre mot que celui qui convient. Antanaclase : le même mot est repris dans un sens différent.
R Ces figures reviennent souvent à l'épreuve de stylistique. | Relie chaque phrase à la figure employée.
« Je ne dirai rien de ses mensonges. » => prétérition
« Il prit son chapeau et la fuite. » => zeugme
« Écoutez-moi, dit la forêt, je meurs ! » => prosopopée
« Le marchand accoudé sur son comptoir avide. » => hypallage
« Le cœur a ses raisons que la raison ne connaît point. » => antanaclase
« Pour gagner la paix, perdez la guerre. » => paradoxe
« Laisserons-nous faire ? » => question rhétorique
T Répéter, dépasser ou feindre : l'orateur choisit son arme. | Range chaque phrase selon la figure la plus visible.
Paradoxe :: Le plus pauvre est celui qui ne sait pas donner. ; Hâte-toi lentement. ; C'est en se perdant qu'on trouve sa route.
Prétérition :: Je passe sous silence les dettes qu'il a laissées. ; Inutile de rappeler qui a vendu la forêt. ; Je ne parlerai pas de ses trois condamnations.
Prosopopée :: « Je vous ai donné mon ombre », gémit le vieux fromager. ; La Patrie se lève et vous demande : « Qu'avez-vous fait ? » ; « Vivez mieux que nous », disent nos morts.
Zeugme :: Vêtu de probité candide et de lin blanc. ; Elle ouvrit la lettre et son cœur. ; Il perdit sa montre et patience.
S Une figure tient souvent à un mot de trop, ou à un mot déplacé. | Touche l'adjectif qui ne convient pas logiquement au nom qu'il accompagne (hypallage).
Il fumait une cigarette [pensive] {au bord du quai}.
La vieille agitait un mouchoir [triste] {vers le train}.
Un sommeil [heureux] couvrait {la petite maison}.
Le juge tendit une main [injuste] {vers le dossier}.
Le voyageur traînait une valise [fatiguée].
Les pêcheurs rentrent sur {leurs grandes} pirogues [affamées].
V Nommer, puis dire l'effet : voilà ce qu'on attend au bac. | Complète chaque commentaire.
En faisant parler les morts, la prosopopée donne au discours une autorité [sacrée].
Par la prétérition, l'orateur accuse tout en feignant la [discrétion].
Le paradoxe [réveille] l'attention, car il heurte nos habitudes de pensée.
Le zeugme unit le concret et l'[abstrait], ce qui fait sourire.
L'anaphore [martèle] une idée jusqu'à la rendre inoubliable.
La question rhétorique [associe] l'auditeur, qui répond en lui-même.
+ oublie ; colère ; endort ~ Une idée surprenante ne laisse pas indifférent. ; vulgaire
@ f08 Temps et modes
= f0-temps La valeur des temps
i Une forme composée peut marquer l'antériorité ou l'action achevée. L'imparfait montre l'action en cours, sans limites ; le passé simple la montre entière.
i Emplois particuliers : présent de narration, futur historique (« Il mourra en 1916 »), imparfait d'atténuation (« Je voulais vous dire »), futur antérieur de bilan (« Il aura tout vu »).
T Un même temps change de valeur selon la phrase. | Range chaque phrase selon la valeur de l'imparfait.
Description, décor :: La mer brillait au loin. ; Une odeur de pluie montait du sol. ; La case s'ouvrait au levant.
Habitude dans le passé :: Tous les soirs, il comptait ses bêtes. ; Chaque année, nous allions à Nkongsamba. ; Le dimanche, elle chantait à la chorale.
Fait imaginaire après « si » :: Si j'étais roi, je planterais des arbres. ; S'il pleuvait, tout serait sauvé. ; Ah, si tu savais la vérité !
Politesse, atténuation :: Je voulais vous demander un conseil. ; Je venais pour l'annonce. ; Nous souhaitions vous remercier.
R Les emplois rares tombent souvent à l'examen. | Relie chaque phrase à la valeur du temps employé.
Né en 1914, il deviendra préfet, puis mourra oublié. => futur qui raconte le passé
En une vie, il aura tout connu. => futur antérieur de bilan
Un pas de plus, et il tombait dans le puits. => imparfait du fait évité de justesse
Le vieux chef sort à l'instant. => présent pour un passé très proche
L'avare perd tout en voulant tout gagner. => présent de vérité générale
Qui frappe ? Ce sera encore le voisin. => futur de supposition
La nuit est tombée, rentrons. => passé composé du résultat présent
X Seul le contexte permet de choisir entre l'imparfait et le passé simple. | Complète le récit avec les verbes au temps qui convient.
Le vieux pont [tremblait] depuis l'aube sous le poids de l'eau. (trembler)
Vers midi, un câble [céda] avec un bruit de fouet. (céder)
Les enfants, qui [jouaient] sur la rive, [levèrent] la tête. (jouer, lever)
Le passeur [avait prévenu] tout le monde la veille. (prévenir)
Une fois qu'il [eut compté] ses passagers, il [détacha] enfin la barque. (compter, détacher)
+ cédait ~ Le fait est soudain et unique. ; trembla ~ « Depuis l'aube » indique une action en cours. ; prévint ~ Le fait est antérieur aux autres. ; compta ~ « Une fois que » demande une forme composée : le fait est achevé.
S Au milieu d'un récit au passé, un verbe quitte le temps du récit pour énoncer une vérité ou commenter. | Touche ce verbe.
Il hésita, car la peur [rend] prudent.
Le roi rit : un fou [dit] parfois la vérité.
Elle attendit, comme [attendent] {toutes les mères}.
Il partit sans un mot ; l'orgueil n'[avoue] jamais.
Le village se tut, car le malheur [appelle] le silence.
Ils passèrent le col, qui [domine] encore {la plaine}.
= f0-modes La valeur des modes
i Indicatif : le fait est posé. Subjonctif : le fait est pensé, voulu, craint, souhaité. Conditionnel : fait imaginaire, information non confirmée, politesse, futur vu du passé. Impératif : ordre, conseil, prière.
i L'infinitif peut commander (Agiter avant l'emploi), délibérer (Que faire ?), raconter (Et tous de rire). En proposition indépendante, le subjonctif exprime le souhait, l'ordre ou l'indignation.
T Le conditionnel est à la fois un temps et un mode. | Range chaque phrase selon la valeur du conditionnel.
Futur vu du passé :: Il pensait que tu viendrais. ; On m'avait promis qu'il guérirait. ; Je savais bien que tu réussirais.
Information non confirmée :: Le navire aurait coulé au large. ; Trois ministres quitteraient le gouvernement. ; L'incendie serait dû à une bougie.
Fait soumis à une condition :: Sans la pluie, nous partirions. ; Avec une échelle, tu atteindrais le toit. ; À ta place, je me tairais.
Demande polie :: Voudriez-vous m'aider ? ; J'aimerais parler au directeur. ; Pourrais-tu baisser le son ?
R Le subjonctif et l'infinitif savent se passer de verbe principal. | Relie chaque phrase à la valeur de son mode.
Qu'il entre ! => ordre donné à une tierce personne
Vive la paix ! => souhait
Moi, que je lui demande pardon ? => indignation
Que faire, où aller ? => délibération
Bien fermer les vannes le soir. => consigne écrite
Et les enfants de s'enfuir en criant. => action racontée avec vivacité
V Entre l'indicatif et le subjonctif, le sens décide. | Complète avec le verbe à la forme qui convient.
Je cherche un guide qui [connaisse] la forêt ; en existe-t-il un ? (connaître)
J'ai trouvé un guide qui [connaît] chaque arbre. (connaître)
Il est certain que la route [est] ouverte. (être)
Il n'est pas certain que la route [soit] ouverte. (être)
Après que la pluie [eut cessé], ils repartirent. (cesser)
Avant que la pluie [ne cessât], le pont céda. (cesser)
Il n'y a personne ici qui [ait] vu ce masque. (avoir)
+ connaisses ~ Accorde le verbe avec « un guide ». ; a ~ L'existence même de cette personne est niée : subjonctif. ; soient
S L'infinitif joue ici le rôle d'un verbe conjugué. | Touche cet infinitif.
[Ne pas marcher] sur l'herbe fraîche.
La nuit tomba, et les chiens [d'aboyer] {sans fin}.
Pourquoi [mentir] à celui qui sait ?
[Conserver] au frais après {ouverture}.
Moi, [trahir] {mon frère} pour de l'argent !
À quoi bon [courir] quand le bac est parti ?
# Littérature et culture générale
@ f09 À quoi sert la littérature ?
= f0-engagement Engagement et art pour l'art
i L'écrivain engagé met sa plume au service d'une cause (Voltaire, Hugo, Zola, Césaire, Sartre, Mongo Beti). Les partisans de l'art pour l'art (Gautier) refusent que l'œuvre serve à autre chose qu'à la beauté.
i Une œuvre peut dépasser ce débat : la beauté de la forme donne sa force au message.
R Pour discuter la mission de l'écrivain, il faut quelques citations sûres. | Relie chaque citation à son auteur.
« Peuples ! écoutez le poète ! » => Hugo, pour qui le poète guide les hommes
« Je me sers d'animaux pour instruire les hommes. » => La Fontaine, à propos de ses Fables
L'écrivain engagé sait « que la parole est action ». => Sartre, dans Qu'est-ce que la littérature ?
« Tu m'as donné ta boue et j'en ai fait de l'or. » => Baudelaire, dans un projet d'épilogue pour Les Fleurs du mal
Une civilisation « qui ruse avec ses principes » se meurt. => Césaire, dans le Discours sur le colonialisme
Le vraiment beau est « ce qui ne peut servir à rien ». => Gautier, dans une préface de roman
F Du XVIIIe siècle à nos jours, des écrivains ont pris la plume pour une cause. | Place chaque prise de parole à sa date.
1763 @ Voltaire, Traité sur la tolérance
1829 @ Hugo, Le Dernier Jour d'un condamné
1898 @ Zola, « J'accuse… ! », pour la défense de Dreyfus
1950 @ Césaire, Discours sur le colonialisme
1961 @ Fanon, Les Damnés de la terre
1972 @ Mongo Beti, Main basse sur le Cameroun
1986 @ Wole Soyinka reçoit le prix Nobel de littérature
T Tous les écrivains n'attendent pas la même chose de l'art. | Range chaque affirmation selon la conception qu'elle défend.
L'œuvre doit agir sur le monde :: Se taire devant l'injustice, c'est l'approuver. ; Un roman peut réveiller un peuple. ; L'écrivain prête sa voix aux humiliés. ; Le poète doit marcher devant, un flambeau à la main.
L'œuvre n'a pas d'autre but qu'elle-même :: Le vers parfait se passe de message. ; Dès qu'il devient utile, l'art s'enlaidit. ; Le poète cisèle sa phrase comme un joaillier. ; Peu importe le sujet, seule compte la forme.
L'œuvre exprime une vie intérieure :: J'écris pour apprivoiser ma peine. ; Le poème met de l'ordre dans mes songes. ; Écrire, c'est se découvrir soi-même.
X Sujet : « Une œuvre engagée est-elle condamnée à vieillir avec la cause qu'elle défend ? » | Complète ce paragraphe.
On pourrait croire qu'un livre de combat [meurt] une fois la bataille gagnée.
L'affaire Calas est [close] depuis longtemps ; [pourtant], on lit encore le Traité sur la tolérance.
C'est que Voltaire dépasse le [cas] particulier pour viser le [fanatisme] de tous les temps.
L'œuvre survit donc quand son [style] et sa portée [universelle] débordent l'événement.
+ naît ; de même ~ La suite s'oppose à ce qui précède. ; locale ; ouverte
= f0-roman-reel Le roman et le réel
i Même réaliste, un roman choisit, ordonne, grossit : il donne l'illusion du vrai. Il peut aussi dire par la fiction une vérité que l'histoire ne montre pas.
i Le personnage a évolué : héros exemplaire, puis être ordinaire, puis antihéros ou silhouette sans nom.
S Le romancier fabrique du vrai avec des détails. | Touche le détail qui donne l'illusion du réel.
Zineb monta dans [le car de 5 h 10, siège 14].
Il paya [deux cent vingt-cinq francs] {sans un mot}.
{Le héros} dormait [rue Joffre, au-dessus d'une boutique de clous].
Elle posa sur la table [un reçu taché d'huile].
[Le 6 août 1949], à midi, {l'étranger} parut.
Au mur pendait [un calendrier de l'année précédente].
T Une même histoire peut être copiée, arrangée ou rêvée. | Range chaque affirmation selon le rapport au réel qu'elle défend.
Le roman copie le réel :: Le romancier observe et note, comme un savant. ; Le livre se promène sur la route et reflète tout, la boue et l'azur. ; Rien n'est inventé, dit l'auteur : j'ai tout vu.
Le roman recompose le réel :: Raconter tout serait impossible : il faut choisir. ; Faire vrai, c'est donner l'illusion complète du vrai. ; Le romancier relie des faits que la vie disperse. ; Un personnage est fait de dix personnes rencontrées.
Le roman s'évade du réel :: Un masque se met à parler et change le destin du roi. ; On lit pour habiter des pays qui n'existent pas. ; Le héros traverse la mort et en revient.
X Sujet : « Peut-on apprendre l'histoire dans les romans ? » | Complète ce paragraphe de dissertation.
L'historien établit des [faits] ; le romancier, lui, fait éprouver des vies.
Dans Les Bouts de bois de Dieu, [Sembène] raconte la grève des cheminots de 1947.
Les personnages sont en grande partie [inventés], mais la faim, la peur et la dignité sonnent juste.
Le roman ne [remplace] donc pas le manuel : il le [complète].
Il rend un [visage] à ceux que les archives ont oubliés.
+ contredit ; Senghor ~ Senghor est surtout poète. ; vérifiés ~ La phrase oppose la fiction à la justesse des émotions. ; rêves
P Ces formules résument ce que bien des écrivains pensent du roman et de la vérité. | Remets chaque phrase dans l'ordre.
Le roman > est un mensonge > qui dit > la vérité.
Un personnage > n'existe > que par > les mots > qui le composent.
Plus > le détail > est précis, > plus > le lecteur > y croit.
Le romancier > ne décrit pas > le monde, > il l'interprète.
Quand l'archive > se tait, > le romancier > prend > la parole.
Le héros > meurt > à la dernière page, > mais > le lecteur > l'emporte.
@ f10 Culture générale
= f0-notions Les grandes notions
i Culture : tout ce qu'une société apprend et transmet (langue, techniques, croyances, arts). Ethnocentrisme : juger les autres d'après sa propre culture. Relativisme : penser que chaque culture se comprend de l'intérieur.
i Mondialisation : intensification des échanges entre toutes les régions du monde. Elle rapproche, mais peut uniformiser et creuser les inégalités.
V Une notion mal définie fait dévier tout un devoir. | Complète avec la notion qui convient.
Juger ridicules les coutumes des autres parce qu'elles ne sont pas les siennes, c'est de l'[ethnocentrisme].
L'intensification des échanges de biens, d'idées et de personnes à l'échelle du globe est la [mondialisation].
Un peuple au contact d'un autre adopte certains de ses traits : c'est l'[acculturation].
Favoriser les membres de son groupe au mépris du mérite, c'est du [tribalisme].
La séparation de l'État et des religions est la [laïcité].
Les biens, monuments et savoirs hérités du passé forment le [patrimoine].
Répondre aux besoins présents sans compromettre ceux des générations futures, c'est le [développement durable].
+ relativisme ~ Le relativisme refuse justement de juger une culture avec les critères d'une autre. ; autarcie ~ L'autarcie est le refus des échanges. ; folklore
R Les penseurs du monde entier ont réfléchi à la culture et à l'homme. | Relie chaque citation à son auteur.
L'homme est faible, mais c'est « un roseau pensant ». => Pascal
Le barbare est d'abord celui « qui croit à la barbarie ». => Claude Lévi-Strauss
Nos civilisations se savent désormais « mortelles ». => Paul Valéry
« Il faut cultiver notre jardin. » => Voltaire
Un vieillard meurt : « c'est une bibliothèque qui brûle ». => Amadou Hampâté Bâ
Chaque génération doit « découvrir sa mission ». => Frantz Fanon
Il faut apprendre « l'art de vaincre sans avoir raison ». => Cheikh Hamidou Kane
T La mondialisation est un sujet fréquent : prépare les deux côtés du débat. | Range chaque argument.
Elle rapproche les hommes :: Une chercheuse de Dschang travaille en ligne avec Montréal. ; Les musiques africaines s'écoutent sur tous les continents. ; Un vaccin mis au point ailleurs sauve des vies ici. ; L'aide arrive plus vite après une catastrophe.
Elle menace ou divise :: Les mêmes images effacent les langues minoritaires. ; Les produits importés ruinent certains artisans. ; Les crises financières se propagent d'un pays à l'autre. ; Les richesses se concentrent en peu de mains.
On peut l'humaniser :: Protéger les savoirs locaux par des lois. ; Fixer des règles justes au commerce mondial. ; Enseigner plusieurs langues à l'école.
S Un élève confond des notions proches. | Touche le mot mal employé.
Refuser tout ce qui vient d'ailleurs, c'est du [métissage].
Un [monologue] des cultures suppose {que chacun écoute l'autre}.
La tolérance consiste à [haïr] {les idées d'autrui}.
Un citoyen a des droits et des [caprices] {envers son pays}.
Le patrimoine est ce que l'on [oublie] {de génération en génération}.
L'esprit critique consiste à [croire] tout ce qu'on lit.
= f0-citation Commenter une pensée
i Quatre temps : expliquer la pensée (sens des mots, idée défendue), la situer (contre quoi s'élève-t-elle ?), l'approfondir avec des exemples du monde réel et des œuvres, la discuter.
i Relie toujours la citation à des faits : histoire, sciences, arts, actualité vérifiée, vie quotidienne.
O Sujet : « Un peuple qui ne lit pas est un peuple que l'on trompe. » Expliquez et discutez. | Remets les étapes du devoir dans l'ordre.
Partir d'un fait : la rapidité des rumeurs dans le monde actuel. > Citer la pensée et expliquer « lire » et « tromper ». > Demander si la lecture suffit à protéger de la manipulation. > Montrer que lire donne accès aux lois et aux savoirs. > Ajouter que les tyrans se méfient des livres et les brûlent. > Objecter que des lecteurs cultivés ont suivi des chefs criminels. > Dépasser : il ne suffit pas de lire, il faut lire en esprit libre. > Conclure sur le rôle de l'école et des bibliothèques.
R Une pensée se comprend mieux quand on sait à quoi elle s'oppose. | Relie chaque pensée à l'idée qu'elle combat.
« La liberté s'apprend. » => On naîtrait libre une fois pour toutes, sans effort.
« L'erreur est une marche, non une chute. » => Se tromper serait une honte définitive.
« Nul n'est une île. » => Chacun pourrait se suffire à lui-même.
« La paix n'est pas le silence des armes. » => Il suffirait que cessent les combats.
« Le passé n'est pas derrière nous, il est sous nos pieds. » => Les traditions seraient mortes et sans utilité.
« La machine répond, l'homme questionne. » => L'ordinateur pourrait penser à notre place.
S Une pensée tient parfois dans une image qu'il faut traduire. | Touche l'image que le devoir doit expliquer.
L'école est [un phare], dit-on, {pour les jeunes nations}.
La corruption est [une rouille] qui ronge {l'État}.
Le savoir partagé est [une lampe qui en allume mille].
La langue maternelle est [le premier lait] {de l'esprit}.
L'exil est [un arbre aux racines nues].
La jeunesse est [le printemps] d'un peuple.
X Pensée à expliquer : « On n'hérite pas de la terre de ses parents, on l'emprunte à ses enfants. » | Complète l'explication.
Cette formule [oppose] deux verbes : hériter et emprunter.
Un héritier peut user de son [bien] comme il l'entend, alors qu'un emprunteur doit [rendre] ce qu'on lui a confié.
La Terre n'est donc pas une propriété, mais un [dépôt].
Les vrais [créanciers], ce sont les générations [futures].
La pensée nous invite à la [responsabilité] : couper une forêt en un jour, c'est dépenser ce qui ne nous appartient pas.
+ garder ~ Un emprunteur ne garde pas ce qu'on lui prête. ; passées ~ La formule parle des enfants. ; réunit ; débiteurs ~ Le débiteur est celui qui doit : ici, c'est nous.
`, { classe: { curriculum: "CM-FR", level: "TERMINALE" } });
