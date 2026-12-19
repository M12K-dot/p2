# P2 — Audit initial et plan d'exécution

_Date : 2026-12-18_

## 1. Audit du dépôt

| Point | Constat |
|---|---|
| Dépôt existant | Aucun. Le seul dépôt GitHub du compte `Fmaek` est `bookautomator` (sans rapport). Aucun fichier P2 dans les dossiers du projet. |
| Décision | Initialisation propre d'un nouveau dépôt git (`main`), monorepo npm workspaces. Aucun push distant sans accord. |
| Environnement de build | Node 22, npm 10, PostgreSQL 16 local (pour tests réels de migrations et de RLS), pas de Docker. |
| Projet Supabase / Vercel | Aucun créé (accord requis). Tout est prêt à brancher via variables d'environnement. |

### Compatibilité des technologies (vérifiée sur le registre npm le 2026-12-18)

| Techno | Dernière version | Choix | Raison |
|---|---|---|---|
| Next.js | 16.5 | **15.5.x** | Le cahier des charges demande Next 15 ; la branche 15.5 reçoit encore des correctifs (`backport`). Migration 16 possible plus tard. |
| React | 19.3 | 19.x | Requis par Next 15. |
| Phaser | **4.3** | **3.90** | Le cahier des charges exige Phaser 3. Phaser 4 change l'API de rendu. |
| Prisma | 8.0 **RC** (tag `latest`) | **7.10.1** | On évite une RC en production. Prisma 7 = driver adapter `pg` + `prisma.config.ts`. |
| TypeScript | 7.1 (compilateur natif) | **5.9** | Écosystème Next/ESLint/Prisma encore aligné sur TS 5. |
| Tailwind CSS | 4.3 | 4.x | Tokens via `@theme` (CSS-first). |
| Zod | 4.6 | 4.x | Validation de toutes les entrées serveur. |
| Vite / Vitest | 8 / 5 | Vite 7 / Vitest 3.2 | Couple stable et compatible. |

## 2. Décisions d'architecture (ADR courtes)

**ADR-1 — Monorepo à frontières nettes.**
`packages/pedagogy` (moteur maths + moteur adaptatif, TS pur, sans dépendance web) · `packages/game` (Phaser 3 + Vite) · `packages/db` (Prisma, migrations SQL, RLS, seed) · `apps/web` (Next.js : UI, API, auth, admin). Les paiements sont un module à interface (`PaymentProvider`) dans `apps/web/src/server/payments`.

**ADR-2 — Authentification maison, sessions serveur.**
Supabase Auth exige un e-mail ou un téléphone. Or beaucoup de lycéens camerounais n'en ont pas, et pour des mineurs on minimise les données : un élève peut être créé par un parent ou un enseignant avec un **identifiant + mot de passe**, sans e-mail. On implémente donc : hachage Argon2id, sessions opaques en base (cookie `HttpOnly`, `Secure`, `SameSite=Lax`, jeton haché en base), limitation des tentatives, **TOTP maison** (secret généré serveur, QR code, vérification serveur, secret chiffré AES-256-GCM, essais limités, codes de secours). Pas de SMS, pas de service tiers.
_Conséquence :_ la réinitialisation par e-mail nécessite un fournisseur d'envoi (Resend/SMTP) — interface prévue, identifiants requis.

**ADR-3 — RLS réellement appliquée, y compris côté serveur.**
Toutes les tables ont RLS activée, policies `SELECT/INSERT/UPDATE/DELETE` basées sur `auth.uid()`. Le serveur exécute les requêtes des utilisateurs dans une transaction qui fixe `request.jwt.claims` puis `SET LOCAL ROLE authenticated` : la base refuse d'elle-même une lecture hors périmètre, en plus du contrôle applicatif anti-IDOR (403). Les opérations système (webhooks, jobs, admin après contrôle) passent par un client « système » explicite et journalisé. Fonctionne sur Supabase (fonction `auth.uid()` native) comme sur Neon/Postgres local (shim `auth.uid()` créé seulement s'il n'existe pas).

**ADR-4 — Validation mathématique déterministe.**
Moteur maison (rationnels exacts, comparaison d'ensembles de racines, équivalence algébrique par évaluation multi-points + forme canonique des polynômes, tolérance contrôlée pour les décimaux). Aucune IA générative dans la boucle de correction.

**ADR-5 — Moteur adaptatif à règles explicables.**
Maîtrise par compétence (moyenne pondérée récente, pénalités par type d'erreur, temps pris en compte sans récompenser la vitesse seule), règles configurables en base. Interface prête pour un modèle d'IA ultérieur, non requise.

**ADR-6 — Hors ligne.**
PWA ; réponses hors ligne enregistrées localement avec un identifiant client, **re-validées par le serveur** à la synchronisation (idempotence). XP, badges, paiements jamais confirmés hors ligne.

**ADR-7 — Paiements.**
Interface `PaymentProvider` (init, statut, webhook signé, idempotence). SasPay : aucun appel inventé ; l'adaptateur reste désactivé tant que la documentation officielle et les identifiants ne sont pas fournis. Mobile Money : toujours validation manuelle du PIN par le payeur, jamais de prélèvement automatique → renouvellement = nouvelle demande de paiement.

## 3. Plan d'exécution

| Lot | Contenu | Critère « terminé » |
|---|---|---|
| **1 Fondations** | Monorepo, schéma BD complet + migrations + RLS + index, auth (inscription, connexion, sessions, rôles, TOTP), navigation par rôle avec gardes serveur, design system. | Migrations appliquées sur Postgres réel ; tests RLS/anti-IDOR, auth, TOTP exécutés et verts ; build Next OK. |
| **2 Pédagogie** | Moteur de validation maths, contenus du chapitre « Équations du second degré » (7 étapes), diagnostic 10 questions, progression, corrections détaillées, exercice similaire. | Tests mathématiques (Δ>0, Δ=0, Δ<0, fractions, équivalences, signes) verts ; parcours bout en bout. |
| **3 Jeu** | Phaser 3 : mini-jeux à mécaniques distinctes, Boss Battle multi-phases, XP/niveaux/badges/séries/missions, classements. | Scènes testées, scores validés serveur. |
| **4 Comptes** | Espaces élève, parent (liaison sécurisée), enseignant (classes, invitations, missions), admin (utilisateurs, établissements, contenus). Tableaux de bord. | Tests de permissions par rôle. |
| **5 Commercial** | Offres en base (50 000 FCFA/an établissement, 3 000 FCFA/mois parent comme valeurs de seed), abonnements, quotas, droits serveur, paiements (interface + webhooks + idempotence), stats commerciales. | Tests en environnement de test du fournisseur dès que disponible. |
| **6 Finalisation** | PWA, hors ligne + sync, durcissement sécurité, perf, tests E2E, doc déploiement/sauvegarde. | Suite complète exécutée. |

## 4. Dépendances externes à fournir

- Projet **Supabase** (ou Neon) : `DATABASE_URL`, `DIRECT_URL`.
- **SasPay** : documentation officielle + identifiants sandbox.
- Fournisseur **e-mail** (Resend ou SMTP) pour vérification / réinitialisation.
- Compte **Vercel** pour le déploiement.
- Le skill `graphify` n'est pas disponible dans cet environnement.
