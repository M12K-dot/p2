# P2.maths

Plateforme de mathématiques interactives et gamifiées pour les élèves camerounais, du CM2 à la
Terminale, sous-systèmes francophone et anglophone.

État : **tous les lots du plan sont livrés en local** (rien n'est déployé) : fondations, pédagogie,
jeux, référentiel et programmes, comptes parents/enseignants/établissements, offres et paiements,
finalisation (PWA, hors ligne, durcissement, tests de bout en bout). Plan : [`docs/00-audit-et-plan.md`](docs/00-audit-et-plan.md) ;
couverture : [`docs/01-couverture-cameroun.md`](docs/01-couverture-cameroun.md) ;
mise en production et sauvegardes : [`docs/02-deploiement.md`](docs/02-deploiement.md) ;
physique, chimie et PCT : [`docs/03-physique-chimie.md`](docs/03-physique-chimie.md).

Contenu à ce jour : 462 jeux de maths pour 20 classes (CM2 → Terminale, Class 6 → Upper Sixth, technique), dont 387 dans les
16 classes ouvertes à l'inscription, des cartes et techniques de mémorisation pour 104 compétences (page « Carnet mémo »),
le chapitre complet « Équations du second degré » (Seconde) et les 156 programmes repris de Prépa CM. Les jeux
se publient avec `jeux:publish`, les programmes avec `programmes:publish`. BTS et concours n'ont pas de jeux.

## Structure

| Dossier | Rôle |
|---|---|
| `packages/db` | Schéma Prisma (88 tables), migrations SQL, RLS, seed, client `asUser()` / `system()` |
| `packages/pedagogy` | Moteur mathématique exact (fractions, racines), correction avec diagnostic d'erreurs, générateurs d'exercices, moteur adaptatif, contenu du chapitre (sans dépendance à la base ni à une IA) |
| `packages/game` | Tableau de partie en Phaser 3 (droite graduée des manches, vie du boss en bâtons, chargé à la demande) et son banc d'essai Vite |
| `apps/web` | Application Next.js 15 (App Router, TypeScript strict, Tailwind 4) |
| `scripts/` | Base PostgreSQL locale, copie vers le dossier partagé |
| `apps/web/e2e` | Parcours de bout en bout, sur un vrai serveur et une base jetable (`bash scripts/e2e.sh`) |
| `docs/` | Audit, décisions d'architecture (ADR), plan des lots |

## Démarrage local

Prérequis : Node 22, PostgreSQL 16 (binaires `initdb`/`pg_ctl` dans le PATH).

```bash
npm install
bash scripts/local-db.sh            # PostgreSQL local sur le port 54329 (p2_dev, p2_test)
cp .env.example .env                # puis remplir TOTP_ENCRYPTION_KEY et IP_HASH_SALT
cp .env apps/web/.env.local
npm run db:migrate                  # applique les migrations (schéma + RLS)
npm run db:seed                     # rôles, curriculum, niveaux, formules, chapitre « Équations du second degré » (idempotent)
ADMIN_PASSWORD='…' npm -w @p2/web run admin:create -- --email vous@exemple.com --name "Votre nom"
npm run dev                         # http://localhost:3000
```

À la première connexion, l'administrateur doit activer un second facteur : Face ID (clé d'accès) ou codes TOTP.

## Tests

```bash
npm -w @p2/pedagogy test   # moteur de correction, générateurs (250 graines × 3 niveaux × 7), moteur adaptatif, contenu
npm -w @p2/game test   # modèle d'affichage du plateau (sans navigateur)
npm -w @p2/db test     # RLS et isolation des données (base p2_test)
npm -w @p2/web test    # auth, TOTP, anti-IDOR, parcours élève, jeux, Boss, XP, missions, classements (base p2_test)
npm -w @p2/web run typecheck
npm -w @p2/web run build
bash scripts/e2e.sh        # bout en bout : build de production, base jetable p2_e2e, faux SasPay local
```

Les tests vident la base `p2_test` : ne jamais faire pointer `TEST_DATABASE_URL` vers une vraie base.

## Parcours élève (lot 2)

- `/eleve/chapitre/equations-second-degre` : diagnostic, 7 étapes, maîtrise par compétence, recommandation expliquée.
- Le serveur choisit chaque exercice et sa graine, les signe pour l'élève (jeton HMAC, 24 h) et ne corrige que ce qu'il a émis. Un jeton ne sert qu'une fois (409 ensuite) et jamais pour un autre élève (403).
- Une saisie illisible n'est jamais comptée ; la correction donne la réponse lue, la réponse attendue, l'erreur probable, la méthode et les étapes.
- Le temps de réponse n'entre jamais dans la note ni dans la maîtrise.
- Le lecteur d'exercices nécessite JavaScript.

## Jeux de toutes les classes

- `/eleve/jeux` : l'arène de la classe. Un élève n'y voit que les jeux de sa classe et de sa série ; un code de jeu d'une autre classe répond 404.
- Trois niveaux par jeu, une étoile par niveau gagné. Le serveur refuse un niveau pas encore ouvert (403) ; un niveau s'ouvre en gagnant le précédent ou par la maîtrise déjà acquise. Regagner un niveau ne redonne ni étoile ni XP d'étoile.
- Le boss de classe s'ouvre quand la moitié des jeux de la classe est gagnée (`config.unlockShare`, modifiable par jeu).
- Les jeux sont définis en données dans `packages/pedagogy/src/arcade/classes.ts` ; les 102 types de questions, bilingues et exacts, dans `gen-*.ts`. Chaque type est comparé à un calcul indépendant (`tests/arcade-oracle.ts`, `ARCADE_SEEDS=1200` pour un passage long).
- `ARCADE_FULL=1 npx vitest run tests/arcade.test.ts` (dans `apps/web`) gagne chaque jeu à chaque niveau, de bout en bout.
- Classes sans programme officiel dans `contenu/programmes` : Sixième, Cinquième, Class 6, Form 1, Form 2 (`sansProgramme`). Leur contenu demande une relecture attentive par un enseignant.
- Le navigateur n'importe que `@p2/pedagogy/client` : générateurs et réponses attendues restent sur le serveur.

## Jeux de manipulation du lycée (décor « atelier »)

- 25 jeux pour Seconde, Première, Terminale, Lower et Upper Sixth : l'élève construit sa réponse au lieu de la taper. Quatre plateaux, corrigés côté serveur en calcul exact (`packages/pedagogy/src/boards.ts`) :
  - **courbe** (`CURVE`) : deux poignées à coordonnées entières façonnent une droite ou une parabole (sommet + ouverture), ou font pivoter une tangente autour d'un point fixe ;
  - **droite graduée** (`INTERVAL`) : bornes glissées, crochets ouverts ou fermés, infini, réunion de deux morceaux, ∅ ; deux écritures du même ensemble sont acceptées ;
  - **cercle trigonométrique** (`ANGLES`) : un point à placer, ou toutes les solutions d'une équation sur un tour ;
  - **barres** (`BARS`) : termes d'une suite, ligne du triangle de Pascal.
- 16 manipulations (`arcade/gen-manip.ts`), chacune rattachée à une compétence déjà au programme (`MANIP_BASE`) : la maîtrise gagnée compte pour le chapitre. Erreurs fréquentes reconnues (parabole retournée, décalage du mauvais côté, pente inversée, crochets, ensemble contraire, angle symétrique…).
- Le navigateur reçoit `board` (de quoi dessiner : grille, poignées de départ, points repères), jamais la position attendue. Plateaux au doigt, à la souris et au clavier (`components/learning/boards.tsx`).
- Tests : `tests/manip.test.ts` recalcule chaque réponse depuis l'énoncé anglais (évaluation numérique, dérivée approchée, Simpson, balayage du cercle), vérifie que chaque partie se gagne sur la grille et que le départ n'est jamais déjà la réponse ; `apps/web/tests/arcade.test.ts` joue chaque jeu de l'atelier aux trois niveaux ; `e2e/08-manipulation.mjs` ouvre chaque partie en production locale.
- Mise en ligne : `npm run db:seed` ajoute les nouveaux jeux et exercices en relecture (sans toucher à l'existant), puis `npm run jeux:publish -w @p2/db` les publie.

## Récompenses et jeux du second degré (lot 3)

- `/eleve/chapitre/equations-second-degre/jeux` : 4 mini-jeux (Les paires de solutions, Chasse à l'erreur, La forge à formules, Les cinq portes) et le Boss « Le Gardien du discriminant », chacun ouvert par les leçons qu'il utilise.
- La partie vit en base (`game_sessions.state`). Le navigateur ne reçoit que l'énoncé de la manche ; le serveur verrouille la partie, refuse une manche déjà jouée (409), corrige avec le même correcteur que les leçons, puis fait avancer vies, points de vie du boss et manches de rattrapage.
- XP : par réponse juste ou partiellement juste, réduite par les indices (avec un plancher), adoucie après 15 réponses justes par jour sur la même compétence. Aucune règle ne lit la durée. Chaque gain a une clé d'idempotence : rejouer une requête ne rapporte rien.
- Niveaux, séries (jours à l'heure de Douala), 21 badges et trophées, 3 missions du jour et 5 défis de la semaine tirés de façon stable, classements hebdomadaires et totaux, par niveau scolaire.
- Classements : opt-in de l'élève, pseudonyme seulement, classement de classe masqué si l'enseignant le met en privé ; recalcul côté serveur puis relecture sous RLS.
- Règles modifiables sans code : `app_settings["gamification.rules"]`, et chaque jeu (`games.rules`, validé par Zod avant usage).
- Banc d'essai des décors sans base ni Next : `npm run dev -w @p2/game` (http://127.0.0.1:5173).

## Univers de jeu

Quatorze univers et 210 modes, décrits dans `packages/pedagogy/src/univers/catalogue`. Un mode n'est visible des élèves que
s'il est construit et ouvert. Le premier univers, La Classe Furtive, a six modes. Fonctionnement, ajout d'un mode et réglage
des règles : [docs/04-univers.md](docs/04-univers.md).

## Comptes, offres et paiements (lots 5 et 6)

- Parent : liaison par un code à usage unique créé par l'élève (accord parental enregistré), suivi de la progression.
- Enseignant : classes par code, devoirs, fiche de chaque élève ; responsable d'établissement : enseignants, classes, abonnement.
- Offre gratuite : un nombre d'activités par jour (réglable). Accès complet : abonnement parent (places par enfant)
  ou établissement (élèves de ses classes).
- Avantages : liste unique dans `apps/web/src/server/billing/benefits.ts`, chacun contrôlé côté serveur. L'administration
  règle ceux de l'offre gratuite et de chaque formule (Admin > Commercial). La formule Premium a toujours tout, y compris
  les avantages ajoutés plus tard. Un client garde ce qu'il a payé jusqu'à la fin de sa période.
- Abonnements offerts : table `access_grants`, à part des paiements et des recettes. Se donnent, se prolongent et se
  retirent depuis la fiche d'un compte (Admin > Utilisateurs).
- Paiement : Mobile Money par SasPay (le payeur valide sur son téléphone, jamais de prélèvement automatique) ou
  hors ligne validé par l'administration. Webhook `/api/webhooks/saspay`, rapprochement `/api/cron/reconcile`.

## Appli installable et hors ligne (lot 7)

- Manifeste, icônes, service worker : fichiers statiques en cache ; pages personnelles jamais en cache.
- Sans réseau, la réponse à l'exercice en cours est gardée sur le téléphone (par compte) et envoyée,
  puis corrigée par le serveur, au retour de la connexion. Les nouveaux exercices demandent le réseau.

## Sécurité, en bref

- Mots de passe Argon2id, sessions opaques (seul le hachage est stocké), cookie HttpOnly.
- TOTP maison (RFC 6238), secret chiffré AES-256-GCM, 10 codes de secours, verrouillage après 5 essais.
- RLS activée sur toutes les tables ; l'application exécute les requêtes utilisateur sous le rôle
  `authenticated` avec `auth.uid()` = l'utilisateur connecté.
- Contrôles anti-IDOR côté serveur (`apps/web/src/server/authz.ts`) + tests.
- Aucun secret dans le code : voir `.env.example`.
