# Univers de jeu

## Ce qui existe

- **Catalogue** : 14 univers, 210 modes, leur nom, leur règle et leur moteur (`packages/pedagogy/src/univers`). Le chargement
  (`seedUnivers`) les écrit en base ; il ne touche pas aux réglages déjà modifiés par l'administration.
- **Univers ouvert** : La Classe Furtive, six modes sur quinze : La Cible, Les Défenses, Classe contre classe, Les Deux Camps,
  La Mission Secrète, Infiltration. Les autres modes sont marqués « En construction » : visibles de l'administration seulement.

## Une partie

1. `createMatch` (élève) ou `createClassMatch` (enseignant) ouvre une partie : seul, avec le niveau, avec un code, pour une classe.
2. `startMatch` complète les places libres avec des guerriers de l'arène et fixe l'état de départ.
3. À chaque manche, l'élève choisit (`choose`), reçoit une question, répond (`answer`). Quand tous ont joué ou que le temps est
   passé, le moteur du mode joue la manche (`engine.resolve`) et le journal des événements est gardé.
4. Le navigateur relit `/api/parties/[id]`, raconte les événements avec Phaser, puis montre la suite.

Tout est arbitré par le serveur. La vue envoyée au navigateur ne contient ni bonne réponse, ni place d'un guerrier, ni nom réel.
Une partie se reprend après une coupure : l'état est en base, chaque lecture fait avancer les manches dont le temps est passé.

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
4. Ajouter ses textes français et anglais dans `apps/web/src/i18n/univers.ts`, ses choix et son récit dans les composants de l'univers.
5. Relancer les essais du serveur (`apps/web/tests/univers.test.ts`) et le parcours `e2e/16-univers.mjs`.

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

## Mise en ligne

Migrations `20261227000019_arena` puis `20261227000020_univers`, chargement `seedUnivers`, puis `publishUnivers("classe-furtive")`.
Sauvegarder la base avant.
