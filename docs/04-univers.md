# Univers de jeu

## Ce qui existe

- **Catalogue** : 14 univers, 210 modes, leur nom, leur règle et leur moteur (`packages/pedagogy/src/univers`). Le chargement
  (`seedUnivers`) les écrit en base ; il ne touche pas aux réglages déjà modifiés par l'administration.
- **Univers ouverts** : La Classe Furtive, ses quinze modes. Six depuis le 27 décembre 2026 : La Cible, Les Défenses, Classe contre
  classe, Les Deux Camps, La Mission Secrète, Infiltration. Neuf depuis le 1er janvier 2027 : La Traque, Protection du Professeur,
  Opération Île, Examen Impossible, Élève Traître, Dernier Survivant, Conseil des Élites, Vol des Notes, Bataille Générale. Les moteurs
  de ces neuf sont dans `univers/furtif/`. Dans Élève Traître, le bilan dit à l'élève « c'était toi », liste ses sabotages et les votes.
  Les Trois Épreuves, ses douze modes, et Le Bureau des Ombres, ses quinze modes, voir plus bas. Les autres modes sont marqués « En construction » : visibles de l'administration seulement.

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
- **Ouverture** : `packages/db/prisma/atelier-d-or-au-deploiement.ts`, sans migration.

## Mise en ligne

Migrations `20261227000019_arena` puis `20261227000020_univers`, chargement `seedUnivers`, puis `publishUnivers("classe-furtive")`.
Sauvegarder la base avant. Un univers de plus sans migration : `trois-epreuves-au-deploiement.ts` sert de modèle, à brancher au build
le temps d'un envoi, puis à retirer.

Envoyer le code n'ouvre aucun mode : un mode nouvellement construit attend `seedUnivers`, qui lui donne sa première version de
règles, puis son ouverture dans l'administration ou `publishUnivers`.
