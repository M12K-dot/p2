# P2.maths

Plateforme de mathématiques interactives et gamifiées pour les élèves camerounais, du CM2 à la
Terminale, sous-systèmes francophone et anglophone.

État : **tous les lots du plan sont livrés en local** (rien n'est déployé) : fondations, pédagogie,
jeux, référentiel et programmes, comptes parents/enseignants/établissements, offres et paiements,
finalisation (PWA, hors ligne, durcissement, tests de bout en bout). Plan : [`docs/00-audit-et-plan.md`](docs/00-audit-et-plan.md) ;
couverture : [`docs/01-couverture-cameroun.md`](docs/01-couverture-cameroun.md) ;
mise en production et sauvegardes : [`docs/02-deploiement.md`](docs/02-deploiement.md).

Contenu à ce jour : un chapitre complet (Seconde, « Équations du second degré ») et les 156 programmes
repris de Prépa CM (général, technique, BTS, concours), validés et publiés avec `programmes:publish`.

## Structure

| Dossier | Rôle |
|---|---|
| `packages/db` | Schéma Prisma (57 tables), migrations SQL, RLS, seed, client `asUser()` / `system()` |
| `packages/pedagogy` | Moteur mathématique exact (fractions, racines), correction avec diagnostic d'erreurs, générateurs d'exercices, moteur adaptatif, contenu du chapitre (sans dépendance à la base ni à une IA) |
| `packages/game` | Plateau Phaser 3 (5 décors dessinés en formes vectorielles, chargé à la demande) et son banc d'essai Vite |
| `apps/web` | Application Next.js 15 (App Router, TypeScript strict, Tailwind 4) |
| `scripts/` | Base PostgreSQL locale, copie vers le dossier partagé |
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

À la première connexion, l'administrateur doit activer la double authentification (TOTP).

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

## Jeux et récompenses (lot 3)

- `/eleve/chapitre/equations-second-degre/jeux` : 4 mini-jeux (Les paires de solutions, Chasse à l'erreur, La forge à formules, Les cinq portes) et le Boss « Le Gardien du discriminant », chacun ouvert par les leçons qu'il utilise.
- La partie vit en base (`game_sessions.state`). Le navigateur ne reçoit que l'énoncé de la manche ; le serveur verrouille la partie, refuse une manche déjà jouée (409), corrige avec le même correcteur que les leçons, puis fait avancer vies, points de vie du boss et manches de rattrapage.
- XP : par réponse juste ou partiellement juste, réduite par les indices (avec un plancher), adoucie après 15 réponses justes par jour sur la même compétence. Aucune règle ne lit la durée. Chaque gain a une clé d'idempotence : rejouer une requête ne rapporte rien.
- Niveaux, séries (jours à l'heure de Douala), 13 badges et trophées, 3 missions du jour et 3 défis de la semaine tirés de façon stable, classements hebdomadaires et totaux.
- Classements : opt-in de l'élève, pseudonyme seulement, classement de classe masqué si l'enseignant le met en privé ; recalcul côté serveur puis relecture sous RLS.
- Règles modifiables sans code : `app_settings["gamification.rules"]`, et chaque jeu (`games.rules`, validé par Zod avant usage).
- Banc d'essai des décors sans base ni Next : `npm run dev -w @p2/game` (http://127.0.0.1:5173).

## Comptes, offres et paiements (lots 5 et 6)

- Parent : liaison par un code à usage unique créé par l'élève (accord parental enregistré), suivi de la progression.
- Enseignant : classes par code, devoirs, fiche de chaque élève ; responsable d'établissement : enseignants, classes, abonnement.
- Offre gratuite : un nombre d'activités par jour (réglable). Accès complet : abonnement parent (places par enfant)
  ou établissement (élèves de ses classes).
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
