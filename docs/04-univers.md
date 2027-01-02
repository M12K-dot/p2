# Univers de jeu

## Ce qui existe

- **Catalogue** : 15 univers, 225 modes, leur nom, leur règle et leur moteur (`packages/pedagogy/src/univers`). Le chargement
  (`seedUnivers`) les écrit en base ; il ne touche pas aux réglages déjà modifiés par l'administration.
- **Univers ouverts** : La Classe Furtive, ses quinze modes. Six depuis le 27 décembre 2026 : La Cible, Les Défenses, Classe contre
  classe, Les Deux Camps, La Mission Secrète, Infiltration. Neuf depuis le 1er janvier 2027 : La Traque, Protection du Professeur,
  Opération Île, Examen Impossible, Élève Traître, Dernier Survivant, Conseil des Élites, Vol des Notes, Bataille Générale. Les moteurs
  de ces neuf sont dans `univers/furtif/`. Dans Élève Traître, le bilan dit à l'élève « c'était toi », liste ses sabotages et les votes.
  Les Trois Épreuves, ses douze modes, et Le Bureau des Ombres, ses quinze modes, voir plus bas. Les Cent Cartes, ses quinze modes, voir plus bas. Les autres modes sont marqués « En construction » : visibles de l'administration seulement.

- **L'Âge de l'Étincelle** (quinze modes, ouvert le 1er janvier 2027) : moteurs dans `packages/pedagogy/src/univers/age-de-l-etincelle`, scènes et sons
  dans `packages/game/src/age-de-l-etincelle`, écrans dans `apps/web/src/components/univers/age-de-l-etincelle`, textes dans
  `apps/web/src/i18n/etincelle.ts`. Le banc `packages/game/dev/banc/scenes.mts` photographie ses scènes sans navigateur, à partir de
  vraies parties. Essais : `packages/pedagogy/tests/univers-etincelle.test.ts`, `apps/web/tests/univers-etincelle.test.ts`,
  `apps/web/e2e/22-etincelle.mjs`. Ouverture : migration
  `20261228060000_monde_partage`, `seedUnivers`, puis `publishUnivers("age-de-l-etincelle")`.

- **L'Académie des Sceaux** (quinze modes, ouverte le 1er janvier 2027) : moteurs dans `packages/pedagogy/src/univers/academie-des-sceaux`,
  scènes et sons dans `packages/game/src/academie-des-sceaux`, écrans dans `apps/web/src/components/univers/academie-des-sceaux`, textes
  dans `apps/web/src/i18n/univers-academie.ts`. Son mode « La Loi des Barrières » se joue aussi en campagne de plusieurs jours :
  serveur dans `apps/web/src/server/univers/barrieres`, réglages en base. Essais : `univers-academie`, `univers-barrieres` et
  `univers-academie-textes`, scénarios `17-academie.mjs` et `18-barrieres.mjs`. Ouverture : migrations `20261228040001` à `05`, puis
  `academie-au-deploiement.ts`. Retour de ces migrations : `packages/db/prisma/retours/20261228040000_loi_barrieres.sql`.

- **Le Royaume des Règles** (quinze modes, ouvert le 1er janvier 2027) : moteurs dans `packages/pedagogy/src/univers/royaume-des-regles`,
  scènes et sons dans `packages/game/src/royaume-des-regles`, écrans dans `apps/web/src/components/univers/royaume-des-regles`, textes dans
  `apps/web/src/i18n/royaume*.ts`. Certains modes partent d'affirmations tirées des exercices publiés (`facts` dans `moteur.ts`,
  `server/univers/affirmations.ts`). Le Grand tournoi des jeux ouvre de vrais modes : en ajouter un se fait dans `EPREUVES` (`tournoi.ts`).
  Essais : `royaume`, `royaume-des-regles`, `royaume-ecrans`, scénario `24-royaume-des-regles.mjs`. Ouverture : aucune migration,
  `royaume-au-deploiement.ts`.
- **Le Grand Comptoir** (quinze modes, ouvert le 1er janvier 2027) : moteurs dans `packages/pedagogy/src/univers/grand-comptoir`,
  scènes dans `packages/game/src/grand-comptoir`, refus dans `apps/web/src/server/univers/refus-comptoir.ts`. Le détail est plus bas.

- **Le Lycée Sang-Froid** (`ecole-des-jeux`) : quinze modes de bluff, d'enchères, de contrats et d'alliances. Voir plus bas.

## Une partie

1. `createMatch` (élève) ou `createClassMatch` (enseignant) ouvre une partie : seul, avec le niveau, avec un code, pour une classe.
2. `startMatch` complète les places libres avec des guerriers de l'arène et fixe l'état de départ.
3. À chaque manche, l'élève choisit (`choose`), reçoit une question, répond (`answer`). Quand tous ont joué ou que le temps est
   passé, le moteur du mode joue la manche (`engine.resolve`) et le journal des événements est gardé.
4. Le navigateur relit `/api/parties/[id]`, raconte les événements avec Phaser, puis montre la suite.

Tout est arbitré par le serveur. La vue envoyée au navigateur ne contient ni bonne réponse, ni place d'un guerrier, ni nom réel.
Une partie se reprend après une coupure : l'état est en base, chaque lecture fait avancer les manches dont le temps est passé.

## Un monde partagé

Un moteur peut déclarer `shared` : toutes les parties d'un mode, pour un même niveau et une même saison, bâtissent alors un seul
monde (table `shared_worlds`). La partie le lit au départ et y ajoute ce que les élèves ont bâti quand elle finit, dans la même
transaction que la fin : une seule fois, dans n'importe quel ordre. `La Civilisation ultime` s'en sert, avec des saisons de quatre
semaines. Une nouvelle saison ouvre une ville neuve ; l'ancienne reste en base. Un élève ne lit que le monde de son niveau et n'y
écrit jamais. Une partie qui réunit plusieurs niveaux ne touche aucun monde.

## Une réponse ratée ne fait rien avancer
Règle de tous les univers, demandée après une partie de La Cible où les coéquipiers frappaient malgré l'erreur du joueur.
- `resolve` n'accorde rien à une réponse ratée : ni dégât, ni point, ni pas. La scène ne lance aucun projectile et montre d'abord ce raté, seul.
- `holdBack` (`moteur.ts`), appelé par le serveur avant `resolve` : les guerriers du camp d'un élève n'agissent que si un vrai élève de ce camp a réussi dans la manche. Un élève absent, remplacé, ne compte pas comme une réussite. Un camp sans élève joue normalement ; un choix sans question aussi.
- Un mode dit qui avance ensemble par `camp` : l'équipe par défaut, `null` quand chacun joue pour soi.
- Un guerrier pèse donc moins qu'un élève dans la vie de la cible (`HELP`). Refaire les simulations avec `holdBack` pour tout nouveau mode.

## Matières

Une partie tire ses questions des exercices publiés du niveau de l'élève, dans les matières et chapitres choisis. Les matières
tournent : la moins vue passe d'abord. Une classe qui n'a qu'une matière joue avec une seule.

## Régler un mode sans toucher au code

Administration, « Univers » : ouvrir ou fermer un univers et un mode, changer les nombres des règles et les XP. Chaque
enregistrement crée une version ; les parties commencées gardent la leur, et on peut remettre une ancienne version en service.

## Ajouter un mode

1. Écrire son moteur dans `packages/pedagogy/src/univers` : `setup`, `view`, `check`, `demand`, `resolve`, `bot`, bornes des règles.
2. Le déclarer construit dans le catalogue et ajouter ses essais (`tests/univers.test.ts` : gagner, perdre, reprendre, variantes).
3. Dessiner sa scène dans `packages/game/src/<univers>` et la regarder dans le banc (`npm -w @p2/game run dev`).
   Sans navigateur : `packages/game/dev/banc/furtif.mts` photographie une scène, `furtif-essai.mts` joue des parties entières et
   montre les erreurs que le jeu cacherait.
4. Ajouter ses textes français et anglais dans `apps/web/src/i18n/univers.ts`, ses choix et son récit dans les composants de l'univers.
5. Relancer les essais du serveur (`apps/web/tests/univers.test.ts`) et le parcours `e2e/16-univers.mjs`.

## Les Trois Épreuves

Douze modes, trois épreuves : l'écrit (Examen Écrit, Voile d'Illusion, Test de Stratégie, Équipes de Trois), la forêt (Forêt de la
Mort, Parchemins Sacrés, Champ des Pièges, Mission d'Infiltration, Mission de Livraison), l'arène (Éliminatoires, Tournoi Final, La
Grande Promotion). Huit modes se jouent par équipes de trois, avec l'écharpe pour couleur d'équipe.

- **Règles** : `packages/pedagogy/src/univers/trois-epreuves`, un fichier par mode. `Engine.by` complète les équipes au multiple de
  trois. `Demand.shared` donne la même question à toute l'équipe (synchro, dixième question). `Demand.copy` donne une copie à juger,
  juste ou fausse (`univers/copie.ts`) : le navigateur n'apprend qu'à la correction si elle l'était.
- **Scènes** : `packages/game/src/trois-epreuves`. `encre.ts` tient le trait, les couleurs et les décors, `personnages.ts` les
  visages, `scene.ts` la base commune. Chaque scène peint son paysage à la taille de l'écran.
- **Images fixes** (val, étapes, sentiers) : `npx tsx packages/game/scripts/images-epreuves.mts`, après avoir changé un décor.
- **Réponse ratée** : elle ne lance et ne rapporte rien. `camp` dit à `holdBack` qui avance avec qui : l'équipe de trois, le camp en
  stratégie, personne dans les duels et la promotion. Un guerrier ne souffle ni ne rattrape jamais à la place d'un camarade. Ce qui
  reste en jeu quand on rate est le prix du mode : la jarre, le souffle, la discrétion, les vivres, et la dixième question acceptée.
  Essais : `packages/pedagogy/tests/trois-epreuves-rates.test.ts`, un par mode.
- **Pages et textes** : `apps/web/src/components/univers/trois-epreuves`, `apps/web/src/i18n/trois-epreuves.ts`.
- **Essais** : `apps/web/tests/trois-epreuves.test.ts` (service), `trois-epreuves-ecrans.test.ts` (l'écran joué au doigt),
  `e2e/17-trois-epreuves.mjs`. `EPREUVES=mode1,mode2` n'en joue qu'une partie.

## Le Bureau des Ombres

Quinze enquêtes dans une ville-port, Port-Brume : déduction, rôles cachés et coopération.

- **Règles** : `packages/pedagogy/src/univers/bureau-des-ombres`, un fichier par mode, `affaire.ts` pour ce qu'ils partagent. Le Cas
  impossible change de chapitre chaque semaine et range un sceau au casier (`Engine.trophy`).
- **Scènes** : `packages/game/src/bureau-des-ombres`. **Pages** : `apps/web/src/components/univers/bureau-des-ombres`.
- **Textes** : `apps/web/src/i18n/bureau-des-ombres*.ts`. Les phrases de la conférence de presse et du faux coupable suivent l'ordre
  des moteurs ; un essai le vérifie.
- **Réponse ratée** : elle ne lance rien. Dans les modes à rôle caché, toute la table attend ensemble, sauf si le seul élève est la
  personne cachée. Essais : `packages/pedagogy/tests/bureau-des-ombres-rate.test.ts`.
- **Soupçons** : `soupcon.ts`. Un guerrier ne lit que le tableau : il teste « et si c'était lui ? » sur chacun, et vote pour qui explique
  le mieux les contradictions. Chaque voix dit sa raison. Essais : `packages/pedagogy/tests/bureau-des-ombres-enquete.test.ts`.
- **Noms des réglages** : `ruleLabel(univers, réglage)`, car un même réglage n'a pas toujours le même sens d'un univers à l'autre.
## La Sélection

Un camp de sélection dans un volcan, Le Cratère, tenu par le coach Sirocco. Dix-huit modes, chacun avec sa règle et sa scène.

- **Moteurs** : `packages/pedagogy/src/univers/selection`, un fichier par règle. Champs facultatifs ajoutés à `moteur.ts` : `room`
  (nombre de places précis), `shapes` (la façon de répondre fait partie du jeu), `recall` (les notions ratées récemment, pour
  Revanche) et `Demand.same` (le même exercice pour toute la partie, au Défi du Génie).
- **Scènes** : `packages/game/src/selection`. `plan.ts` décrit l'image, `scenes-1.ts` à `scenes-6.ts` dessinent et racontent,
  `stage.ts` fait vivre le tout dans Phaser. `draw` et `tell` sont purs : les essais les jouent sans navigateur.
- **Réponse ratée** : elle ne lance rien et ne change aucun score. Chacun pour soi dans douze modes ; un camp dans Match 3 contre 3,
  Duel 2 contre 2, Alliance Temporaire (le pot), Ligue des Académies, Match des 5 Meilleurs (le match) et Défi du Génie. Un camp
  qui compte un élève face à des guerriers seuls reçoit un petit avantage, écrit sur la feuille de match.
- **Pages et textes** : `apps/web/src/components/univers/selection`, `apps/web/src/i18n/univers-selection*.ts`.
- **Essais** : `univers-selection.test.ts` (règles et service), `packages/game/tests/selection.test.ts`, `e2e/17-selection.mjs`.

## Jouer en volume

Un mode peut se jouer en deux versions, au choix de l'élève et sur son appareil : « 3D », plein écran (WebGL 2), ou « Classique », la version dessinée. Les deux jouent ensemble, dans la même partie. Les univers ouverts en 3D : `apps/web/src/lib/univers-3d.ts`, une ligne chacun, à retirer pour revenir en arrière. Les règles ne changent pas : le serveur arbitre, la scène raconte les mêmes événements. Un raté ne lance rien. Le premier est La Cible. **Pour en faire un autre : `docs/05-univers-en-volume.md`.**

- **Socle commun** : `packages/game/src/trois-d/` (rendu, matière, lieu, effets, scène de base, personnages, gestes, sons, niveaux d'image), `packages/game/atelier/` (on y fabrique les volumes), `packages/game/banc3d/` (images sans navigateur), `components/univers/volume/` (l'écran de jeu).
- **La Classe Furtive** : scènes dans `packages/game/src/furtive-3d/`, mots et commandes dans `components/univers/furtif/volume/` (`modes.ts`). `useVersion` (`components/univers/volume/version.tsx`) tient le choix.
- **Modèles** : rien n'est téléchargé d'ailleurs, tout est dessiné par du code. `npm run atelier -w @p2/game -- furtive` refait les fichiers de `public/univers-3d/furtive/` ; leur nom porte leur empreinte. Une partie en charge moins de 800 Ko.
- **Trois niveaux d'image**, choisis d'après la puce, puis baissés si le téléphone peine (`qualite.ts`). L'élève peut choisir lui-même dans la fenêtre « Quitter ».
- **Accès** : chaque point à toucher est un vrai bouton (Tab, flèches, Entrée), le récit est écrit pour un lecteur d'écran, et « réduire les animations » coupe les mouvements de caméra.
- **Copies à essayer** sans serveur ni base : `apps/web/apercu/`.

## Les Cités Libres

Un archipel au-dessus des nuages : six cités, des ponts, et un monde qui garde sa mémoire d'une semaine à l'autre. Quinze modes.

- **Règles** : `packages/pedagogy/src/univers/cites-libres`, un fichier par mode. `commun.ts` porte ce qu'ils partagent, `monde.ts` le monde
  qui dure. `monde.ts` est pur : il naît d'une graine, et `avancer` ferme une semaine. La base ne fait que garder son état.
- **Le monde en base** : migration `20261228000014_cites_libres` (`free_worlds`, `free_members`, `free_deeds`, `free_ballots`, toutes sous RLS :
  un élève n'y lit que ses propres lignes, seul l'administrateur écrit, le reste passe par le serveur). Un monde par niveau, d'autres s'ouvrent quand il est plein, et un par
  classe. Aucune tâche planifiée : le monde se met à l'heure à la première visite. Au-delà de six semaines sans visite, il a dormi et rien ne s'est perdu.
- **Une partie et le monde** : `regardPour` donne au mode ce qu'il lit du monde (enseignes, îles, saison) ; `laisserAuMonde` y pose ce que la partie a
  gagné, une seule fois, et seulement si l'élève a réussi. Au plus quatre parties par jour comptent. Une partie avec un code ne touche jamais le monde.
- **Actions d'élève** : `apps/web/src/server/univers/cites/monde.ts`. Aucune ne reçoit d'identifiant : le service retrouve l'élève, son monde et sa cité.
  Les votes sont secrets, même pour l'enseignant. Nom, blason et devise se composent avec les listes du jeu : rien ne se tape.
- **Scènes** : `packages/game/src/cites-libres`. Un `Plan` dit tout ce qui se voit, `scene.ts` ne fait que l'animer, `raconter` est pur.
  Photos sans navigateur, depuis `packages/game` : `npx tsx dev/cites/banc.mts <dossier> tous 390x330 3`, et les vraies scènes Phaser dans Node :
  `BANC_RECIT=1 BANC_RATE=moi npx tsx dev/cites/phaser.mts <dossier> la-guilde`.
- **Pages** : `apps/web/src/app/univers/cites-libres` (accueil, mode, passeport, monde, guilde), `/enseignant/parties/cites`, `/admin/univers/cites-libres`
  (réglages du monde, et la pause des vacances). Le monde et la guilde marchent sans JavaScript.
- **Réponse ratée** : rien ne part, rien ne se perd. Un guerrier allié attend qu'un élève de son camp réussisse. Le Grondeur suit un chemin affiché à
  l'avance, jamais une réponse. Au Monde vivant, si personne ne réussit, le monde attend. Essais : `packages/pedagogy/tests/cites-libres-rate.test.ts`.
- **Équilibre** : `npx tsx tests/cites-equilibre.ts`, depuis `packages/pedagogy`. Le monde sur seize semaines : `tests/cites-monde.test.ts`.
- **Essais** : `apps/web/tests/cites-monde.test.ts` (le monde et les droits), `cites-libres.test.ts` (chaque mode par le service),
  `cites-libres-ecrans.test.ts` (l'écran joué au doigt), `packages/game/tests/cites-libres.test.ts` (textes jamais coupés), `e2e/18-cites-libres.mjs`.

## Le Grand Comptoir

Quinze modes dans une maison de commerce imprimée comme un billet de banque : la place (Capital initial, Marché fluctuant,
Investissement risqué, Grand jeu financier), les guichets (Dette, Banque, Contrat dangereux, Dernier solvable), la salle des ventes
(Vente aux enchères, Double ou rien, Course au million, Marché noir), l'arrière-cour (Jeu des allumettes, Travail forcé, Crise économique).

- **Jetons** : ils ne vivent que le temps d'une partie. Rien ne s'achète, ne se revend ni ne se garde ; aucun tirage ne décide d'un
  gain. La réponse décide, et le hasard ne sert qu'à varier le départ (cours, caisses, clauses), annoncé avant le choix.
- **Règles** : `packages/pedagogy/src/univers/grand-comptoir`, un fichier par mode, tous bâtis par `jeu()` (`commun.ts`).
- **Réponse ratée** : rien ne part, rien n'est pris à personne. Ce qu'elle coûte est à soi, et la fiche du mode le dit : une part de
  sa mise (Capital, Vente, Investissement), ce qui n'était pas à l'abri (Million, Double ou rien), sa facture (Dernier solvable).
  `camp` : la salle entière dans la Crise et en Cordée, personne ailleurs. Quand aucun élève ne réussit, l'écran le dit (`retenue`).
- **Scènes** : `packages/game/src/grand-comptoir`. Une scène est une fonction pure (`planche.ts`), la presse (`presse.ts`) la pose avec
  Phaser. Les regarder sans navigateur : `packages/game/dev/grand-comptoir/scenes.mts`. Images fixes : `vignettes.ts`, dessinées par le code.
- **Pages et textes** : `apps/web/src/components/univers/grand-comptoir`, `apps/web/src/i18n/comptoir*.ts`, refus dans `refus-comptoir.ts`.
- **Essais** : `packages/pedagogy/tests/grand-comptoir.test.ts`, `packages/game/tests/grand-comptoir.test.ts`, dans `apps/web/tests`
  `grand-comptoir.test.ts` (service), `-ecrans` (joué au doigt), `-recit` (textes), et `e2e/18-grand-comptoir.mjs`.
  `COMPTOIR=mode1,mode2` n'en joue qu'une partie.
## Le Grand Plateau

Quinze jeux de territoire sur un jardin de sable : on pose des pierres, le vieux Socle joue en face.

- **Règles** : `packages/pedagogy/src/univers/grand-plateau`, un fichier par mode. `plan.ts` dit quelles cases existent et se touchent :
  le serveur arbitre et la scène dessine avec les mêmes fonctions. Le Grand maître du territoire enchaîne les vrais moteurs des autres modes.
- **Scènes** : `packages/game/src/grand-plateau`. Les images fixes des pages (`vues.ts`) utilisent les mêmes dessins.
  Photos sans navigateur : `npx tsx dev/plateau/scenes.mts <dossier> tous 390x330`, depuis `packages/game`.
- **Pages et textes** : `apps/web/src/components/univers/grand-plateau`, `apps/web/src/i18n/plateau*.ts`. `choix.ts` transforme un
  toucher en coup, `recit.ts` raconte la manche en phrases.
- **Réponse ratée** : rien ne se pose, rien n'est pris, personne ne marque, même un sommet déjà tenu. Ce qui avance quand même est
  le prix du mode : le sable du sablier, la marée, le coup du vieux Socle. Essais : `packages/pedagogy/tests/grand-plateau-rate.test.ts`.
- **Équilibre** : `npx tsx tests/plateau-equilibre.ts [mode] [parties]`, depuis `packages/pedagogy`.
- **Essais** : `apps/web/tests/grand-plateau.test.ts` (service), `grand-plateau-ecrans.test.ts` (l'écran joué au doigt),
  `e2e/18-grand-plateau.mjs`.

## Les Cent Cartes

Quinze modes de mémoire et de réflexes dans une case couverte de perles, avec Tala le touraco qui lit les cartes : la salle des
regards (Carte manquante, Mémoire éclair, Mémo collectif, Tournoi de mémoire), la salle des réflexes (Signal, Duel de réflexes,
Classement éclair, Reconnaissance sonore), l'atelier des fils (Jeu de correspondance, Carte interdite, Série incomplète, Carte
surprise) et la grande natte (Bataille des cartes, Champion contre tous, Grand Karuta).

- **Les cartes** viennent des exercices publiés : `paquet.ts` lit un exercice et n'en garde que des paires sûres (une lecture, sa
  seule carte). Deux cartes qui pourraient se répondre ne se posent jamais ensemble. S'il manque des cartes dans les chapitres
  choisis, on prend dans la matière, puis dans la classe, et l'écran le dit (`large`). Trop peu de cartes : `exigeCartes` refuse
  avant d'ouvrir, avec une phrase. Rien n'est inventé.
- **Le défi** (`defis.ts`) remplace la question : regarder, puis toucher, relier, ranger, cueillir, compléter ou se retenir.
  `montre` décide de ce que le navigateur reçoit : pendant le regard, les cartes sans la question ; ensuite, la question sans les
  cartes. Le serveur compte le temps du regard et refuse une réponse avant la fin. Revoir les cartes : une fois, à moitié points.
- **Partie posée** (`calme`) : plus de temps pour regarder, la vitesse ne compte plus dans aucun mode. Choix de l'élève, ou de
  l'enseignant pour sa classe.
- **Réponse ratée** : rien ne part, rien n'est pris, à personne. Modes où la salle ou un camp avance ensemble (`camp`) : Série,
  Mémo, Bataille, Champion, Grand Karuta ; les guerriers n'y aident que si un élève du camp a réussi dans la manche.
- **Scènes** : `packages/game/src/cent-cartes`. Une scène est une fonction pure (`trame.ts`) ; `table.ts` place les cartes d'un défi
  et calcule la hauteur qu'il faut, `metier.ts` tisse avec Phaser. Tout est en perles dessinées par le code (`perles.ts`). Les
  regarder sans navigateur : `packages/game/dev/cent-cartes/scenes.mts`. Un toucher et la liste écrite passent par `geste.ts`.
- **La voix** : celle de l'appareil (`voix.ts`), aucun service. Pas de voix, ou son coupé : le texte s'affiche.
- **Pages et textes** : `apps/web/src/components/univers/cent-cartes`, `apps/web/src/i18n/cent-cartes*.ts`, serveur dans
  `apps/web/src/server/univers/cent-cartes.ts`.
- **Essais** : `packages/pedagogy/tests/cent-cartes.test.ts` et `cent-cartes-rate.test.ts`, `packages/game/tests/cent-cartes.test.ts`,
  dans `apps/web/tests` `cent-cartes.test.ts` (service), `-ecrans` (joué au doigt), `-recit` (textes), et `e2e/18-cent-cartes.mjs`.
  `CARTES=mode1,mode2` n'en joue qu'une partie.
## Le Domaine

Une grande maison et son parc, la nuit : préparer un plan, observer, partager, sortir ensemble. Quinze modes, chacun avec sa règle et
sa scène. Personne n'est attrapé pour de bon : se faire voir par la lanterne renvoie au départ ou coûte du temps.

- **Règles** : `packages/pedagogy/src/univers/domaine`, un fichier par mode, `commun.ts` pour ce qu'ils partagent. L'Évasion ultime
  change de règle chaque semaine et range un sceau au trousseau (`Engine.trophy`).
- **Secrets** : la taupe, le code de sa propre trappe, la couleur attendue par son propre groupe, la vraie sortie et la case de sortie ne sont
  pas dans la vue envoyée tant que le joueur ne les a pas appris.
- **Scènes** : `packages/game/src/domaine`, une maquette en volume dessinée en code. `vignettes.ts` dessine les images des pages, les
  clés et les sceaux. Banc sans navigateur : `packages/game/dev/domaine/scenes.mts` et `vignettes.mts`.
- **Pages et textes** : `apps/web/src/components/univers/domaine`, `apps/web/src/i18n/domaine*.ts`.
- **Réponse ratée** : elle ne lance rien et n'enlève rien. Être vu, perdre des vivres ou voir descendre une porte vient de la règle du
  mode ou du choix fait, jamais de l'erreur. Essais : `packages/pedagogy/tests/domaine-rate.test.ts`.
- **Essais** : `packages/pedagogy/tests/domaine.test.ts` (règles), `packages/game/tests/domaine.test.ts` (images),
  `apps/web/tests/univers-domaine.test.ts` (service), `domaine-ecrans.test.ts` et `domaine-joue.test.ts` (l'écran joué au doigt),
  `e2e/17-domaine.mjs`. Équilibre : `npx tsx packages/pedagogy/tests/domaine-equilibre.ts`.
- **Mise en ligne** : aucune migration. `packages/db/prisma/domaine-au-deploiement.ts`, le temps d'un envoi.
## Six sur le Terrain

Quinze modes de sport à six, dans Le Hangar 6, une ancienne imprimerie d'affiches devenue gymnase, tenue par Madame Tempo. Quatre murs :
trouver sa place (Six rôles, Match multidisciplinaire, Rotation, Remplacement), jouer pour l'autre (Passe décisive, Passe aveugle, Coach,
Combinaison), tenir le point (Service décisif, Blocage, Réception, Synchronisation), gagner le match (Remontée, Match de rivalité,
Championnat national).

- **Règles** : `packages/pedagogy/src/univers/six-sur-le-terrain`, un fichier par mode, tous bâtis par `jeu()` (`commun.ts`).
- **Réponse ratée** : rien ne part et personne ne perd de point, dans les quinze modes. `camp` : l'équipe, la paire, le trio ou la salle.
  Dans La Réception, un ballon ne menace que s'il vient d'une attaque adverse réussie. Au banc (Le Coach), un élève seul ne répond pas :
  ses guerriers ne suivent que s'il montre le couloir ouvert.
- **Entre élèves** : des signes et des phrases fournis par le jeu, jamais de texte libre. Le Championnat montre des villes, jamais une école.
- **Deux besoins de plus au moteur** (`moteur.ts`), facultatifs pour les autres univers : `enonces`, de vrais énoncés à choix tirés des
  jeux publiés (Le Passe aveugle, `server/univers/enonces.ts`) ; `memoire`, les derniers matchs entre les deux mêmes équipes (Le Match de
  rivalité, `server/univers/rencontres.ts`). Aucune table nouvelle.
- **Scènes** : `packages/game/src/six-sur-le-terrain`. Une scène est une fonction pure (`planche.ts`), l'atelier (`atelier.ts`) la tire avec
  Phaser. Les regarder sans navigateur : `packages/game/dev/six-sur-le-terrain/scenes.mts`, et `affiches.mts` pour les images fixes.
- **Pages et textes** : `apps/web/src/components/univers/six-sur-le-terrain`, `apps/web/src/i18n/six*.ts`, refus dans `refus-six.ts`.
- **Essais** : `packages/pedagogy/tests/six-sur-le-terrain.test.ts`, `packages/game/tests/six-sur-le-terrain.test.ts`, dans `apps/web/tests`
  `six-sur-le-terrain.test.ts` (service), `six-ecrans` (joué au doigt), `six-recit` (textes), et `e2e/19-six-sur-le-terrain.mjs`.
  `SIX=mode1,mode2` n'en joue qu'une partie.
## L'Atelier d'Or

Un atelier d'émail cloisonné où chaque leçon devient une pièce. Trois maîtres jugent : Dame Orfé, Maître Kolo, Petite Nacre.
Quinze modes : on monte une création, on juge celle d'un autre, on l'améliore en la citant, on la met au marché.

- **Règles** : `packages/pedagogy/src/univers/atelier-d-or`, un fichier par mode. `matiere.ts` fabrique les pièces (affirmations,
  méthodes, pièges) à partir des exercices publiés et des fiches, `formes.ts` monte les trois formes de création (exposé, schéma,
  problème), `etabli.ts` porte ce que les modes partagent. Champs facultatifs ajoutés à `moteur.ts` : `stock` (les pièces
  voulues), `saison` et `Setup.saison`, `Setup.vitrine`.
- **Rien à écrire** : l'élève ne tape aucun texte. Une œuvre se compose de pièces du jeu, le vote est sans nom. Le tableau
  de saison montre les dix premiers et soi, jamais la fin.
- **Saison, titre, vitrine** : `apps/web/src/server/univers/atelier.ts`. Aucune table : tout se lit dans les parties finies.
  Une saison dure quatre semaines et garde les douze meilleures parties du Championnat. La Main d'Or va au dernier Grand Duel
  fini avec au moins deux élèves du niveau. Une énigme entre à la vitrine une fois jugée juste par le serveur.
- **Scènes** : `packages/game/src/atelier-d-or`, tout est dessiné en code. `email.ts` pose l'émail et le filet, `gens.ts` les
  personnages, quatre fichiers de scènes, `rates.ts` les ratés. `npx tsx scripts/images-atelier.ts` refait les images du hall ;
  `dev/atelier/scenes.mts` photographie les scènes sans navigateur, à partir de vraies parties.
- **Pages et textes** : `apps/web/src/components/univers/atelier-d-or`, `apps/web/src/i18n/atelier*.ts`. La police « P2 Filigrane »
  est faite maison (`packages/game/scripts/police-filigrane.ts`).
- **Réponse ratée** : elle ne lance rien et n'enlève rien. Au Chef, à La Production sous pression et au Panier, toute la table
  avance ensemble, et les guerriers attendent qu'un vrai élève ait réussi.
- **Essais** : `atelier-d-or.test.ts` (règles, puis service), `atelier-ecrans.test.ts`, `atelier-joue.test.ts` (chaque écran joué au
  doigt contre le vrai service), `e2e/17-atelier-d-or.mjs`. `MODES=le-jury,l-innovation` ne joue que ces modes.
- **Ouverture** : le 2 janvier 2027, sans migration, par `packages/db/prisma/atelier-d-or-au-deploiement.ts` le temps d'un envoi.

## Mise en ligne

Migrations `20261227000019_arena` puis `20261227000020_univers`, chargement `seedUnivers`, puis `publishUnivers("classe-furtive")`.
Sauvegarder la base avant. Un univers de plus sans migration : `trois-epreuves-au-deploiement.ts` sert de modèle, à brancher au build
le temps d'un envoi, puis à retirer.

Envoyer le code n'ouvre aucun mode : un mode nouvellement construit attend `seedUnivers`, qui lui donne sa première version de
règles, puis son ouverture dans l'administration ou `publishUnivers`.
Sauvegarder la base avant.

## Le Lycée Sang-Froid

Une académie de jeux de stratégie, en plus des quatorze autres univers. Les quinze modes ont chacun leur moteur dans
`packages/pedagogy/src/univers/ecole-des-jeux`, sur un cadre commun (`commun.ts`) : jetons de partie, prêts, contrats, bluff,
cartes tirées des vrais exercices (`Fact`), neuf tempéraments d'adversaires. Un adversaire décide depuis sa propre vue : il ne lit
jamais un secret.

- **Le hasard ne décide pas** : les tirages sont les mêmes pour tous ou tournent entre les places ; seule une épreuve réussie fait agir.
- **Une réponse ratée** ne lance rien, ne rapporte rien et n'enlève rien aux autres (`holdBack`). Dans un camp, les guerriers
  attendent l'élève. Un camp sans élève suit sa première place (`meneur`), pour que les deux côtés aient la même règle.
- **Points virtuels seulement** : jetons (dans la partie), points de saison et cauris (`universe_wallets`, `universe_ledger`). Aucun
  achat, retrait ou tirage payant. Les prix de la vitrine sont affichés. Cinq parties classées par jour : jouer plus ne donne pas d'avantage.
- **Saisons** (`saisons.ts`) : une saison se ferme à la première lecture après sa fin. La présidence et le conseil de chaque niveau
  peuvent ouvrir des parties de niveau aux règles changées.
- **Spectateurs** : l'hôte l'autorise ; quarante au plus ; ils ne voient que ce que tout le monde voit.
- **Règles d'hôte** (`tunable`, `Config.tune`) : bornes vérifiées par le serveur ; une partie changée n'est pas classée.
- **Administration** : règles et versions de chaque mode, et la page « Saison, bourse, vitrine, adversaires et événements ».

Un autre univers a ses saisons, sa bourse et sa vitrine dès qu'il a une ligne dans `universe_settings`.

Essais : `packages/pedagogy/tests/univers-ecole.test.ts` (règles), `apps/web/tests/ecole.test.ts` (service, droits, base),
`apps/web/tests/ecole-ecrans.test.ts` (chaque écran, touché comme un élève), `apps/web/e2e/23-ecole.mjs` (site entier).
Mise en ligne : migration `20261228000015_ecole_des_jeux`, `seedUnivers`, puis `publishUnivers("ecole-des-jeux")`.
