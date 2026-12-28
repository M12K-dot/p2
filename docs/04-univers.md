# Univers de jeu

## Ce qui existe

- **Catalogue** : 15 univers, 225 modes, leur nom, leur règle et leur moteur (`packages/pedagogy/src/univers`). Le chargement
  (`seedUnivers`) les écrit en base ; il ne touche pas aux réglages déjà modifiés par l'administration.
- **Univers ouvert** : La Classe Furtive, six modes sur quinze : La Cible, Les Défenses, Classe contre classe, Les Deux Camps,
  La Mission Secrète, Infiltration. Les autres modes sont marqués « En construction » : visibles de l'administration seulement.

- **Le Lycée Sang-Froid** (`ecole-des-jeux`) : quinze modes de bluff, d'enchères, de contrats et d'alliances. Voir plus bas.

## Une partie

1. `createMatch` (élève) ou `createClassMatch` (enseignant) ouvre une partie : seul, avec le niveau, avec un code, pour une classe.
2. `startMatch` complète les places libres avec des guerriers de l'arène et fixe l'état de départ.
3. À chaque manche, l'élève choisit (`choose`), reçoit une question, répond (`answer`). Quand tous ont joué ou que le temps est
   passé, le moteur du mode joue la manche (`engine.resolve`) et le journal des événements est gardé.
4. Le navigateur relit `/api/parties/[id]`, raconte les événements avec Phaser, puis montre la suite.

Tout est arbitré par le serveur. La vue envoyée au navigateur ne contient ni bonne réponse, ni place d'un guerrier, ni nom réel.
Une partie se reprend après une coupure : l'état est en base, chaque lecture fait avancer les manches dont le temps est passé.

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

## Mise en ligne

Migrations `20261227000019_arena` puis `20261227000020_univers`, chargement `seedUnivers`, puis `publishUnivers("classe-furtive")`.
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
