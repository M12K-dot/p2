# Déploiement, exploitation et sauvegardes

Ce document décrit la mise en production de P2. Rien n'a encore été déployé : tout ce qui suit a été
vérifié sur PostgreSQL 16 local et sur le build de production de Next, pas sur Supabase, Vercel ni SasPay.
Les points marqués **à vérifier** n'ont pas pu l'être sans ces comptes.

## 1. Ce qu'il faut

| Élément | Rôle | Remarque |
|---|---|---|
| PostgreSQL 15 ou 16 | Données, sécurité ligne à ligne (RLS) | Supabase, Neon ou serveur dédié. Région proche des utilisateurs (Afrique de l'Ouest/Europe). |
| Hébergement Node 20.18+ | Application Next.js | Vercel, ou un serveur avec `node` derrière nginx/Caddy (HTTPS obligatoire). |
| Planificateur | Rapprochement des paiements toutes les 10 à 15 min | Cron Vercel, cron système ou service équivalent. |
| Compte SasPay | Mobile Money (Orange, MTN) | Facultatif au lancement : sans clés, seul le paiement hors ligne est proposé. |
| Stockage de sauvegardes | Copies hors du serveur, chiffrées au repos | Bucket privé ou serveur distinct. |

## 2. Variables d'environnement

Modèle complet : [`.env.example`](../.env.example). Ne jamais les committer ; les garder dans le coffre de l'hébergeur.

| Variable | Obligatoire | Contenu |
|---|---|---|
| `DATABASE_URL` | oui | Connexion de l'application (poolée si disponible). |
| `DIRECT_URL` | oui (migrations) | Connexion directe, pour `prisma migrate deploy` et les sauvegardes. |
| `APP_URL` | oui | URL publique en `https://` : contrôle d'origine des formulaires, retour de paiement, clés d'accès (section 10). |
| `TOTP_ENCRYPTION_KEY` | oui | 32 octets en base64. Chiffre les secrets TOTP **et** signe les jetons d'exercice. La perdre désactive toutes les doubles authentifications. |
| `IP_HASH_SALT` | oui | 16 caractères au moins. Pseudonymise les adresses IP du journal. |
| `SESSION_TTL_DAYS` | non | Durée de session (défaut 30, max 90). |
| `TRUSTED_PROXY_HOPS` | non | Nombre de proxys de confiance devant l'application (défaut 1). Sert à lire l'adresse du client sans que celui-ci puisse la falsifier (limites anti-abus). Vercel : 1. Cloudflare devant nginx : 2. |
| `SASPAY_API_KEY`, `SASPAY_WEBHOOK_SECRET` | non | Ouvrent le paiement Mobile Money. Les deux sont nécessaires. |
| `SASPAY_API_URL` | non | Défaut `https://api.saspay.me/api/v1` (repris de Prépa CM). |
| `BREVO_API_KEY`, `EMAIL_FROM` | non | Ouvrent le « mot de passe oublié » par e-mail (section 9). Les deux sont nécessaires. |
| `CRON_SECRET` | oui si paiements | 24 caractères au moins, protège `/api/cron/reconcile`. |

Générer les secrets :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"     # TOTP_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"  # IP_HASH_SALT, CRON_SECRET
```

## 3. Première mise en production

```bash
npm ci
npm run db:generate
DIRECT_URL=… npm run db:migrate        # 17 migrations : schéma, RLS, gardes de publication, paiements, liens de mot de passe, abonnements offerts, clés d'accès
DATABASE_URL=… DIRECT_URL=… npm run db:seed   # rôles, référentiel Cameroun, 156 programmes en relecture, formules, chapitre de démonstration
ADMIN_PASSWORD='…' DATABASE_URL=… npm -w @p2/web run admin:create -- --email vous@exemple.com --name "Votre nom"
DATABASE_URL=… npm -w @p2/db run programmes:publish -- --email relecteur@exemple.com   # publie les 156 programmes validés (compte REVIEWER requis)
DATABASE_URL=… npm -w @p2/db run jeux:publish -- --email relecteur@exemple.com         # publie les jeux de toutes les classes ; --classes CM2,SECONDE pour en choisir
npm run build && npm -w @p2/web run start
```

- Jeux de classe : aucune migration. Déployer d'abord l'application, puis `db:seed`, puis `jeux:publish` (l'ancienne
  version de l'application ne sait pas lire ces jeux).
- Le seed est idempotent et n'écrase jamais un prix modifié depuis l'administration.
- Les migrations créent les rôles `anon` et `authenticated` s'ils n'existent pas (Supabase les a déjà).
  L'application exécute ses requêtes élève/parent/enseignant avec `SET LOCAL ROLE authenticated` dans une
  transaction : l'utilisateur de `DATABASE_URL` doit pouvoir prendre ce rôle. **À vérifier sur Supabase**
  en lançant `npm -w @p2/db test` contre une base de test du projet (jamais la production : les tests la vident).
- À la première connexion, l'administrateur doit activer un second facteur : Face ID (clé d'accès) ou codes TOTP (section 10).
- Contenu : le chapitre de démonstration et les 156 programmes arrivent **en relecture**. Un compte relecteur
  (rôle donné depuis l'administration) doit les approuver avant que les élèves les voient. Les programmes, déjà
  validés par le responsable du contenu, se publient d'un coup avec `programmes:publish` (avis du relecteur enregistré).

### Vercel

- Racine du projet : le dépôt ; commande de build `npm run build` ; dossier de sortie géré par Next (`apps/web`).
- Variables : section 2, en Production et Preview (une base distincte pour Preview).
- Cron : ajouter dans `vercel.json` une tâche vers `/api/cron/reconcile`. **À vérifier** : la façon dont le cron
  Vercel transmet l'en-tête `Authorization: Bearer $CRON_SECRET` sur le plan choisi ; sinon un planificateur
  externe (`curl -X POST -H "Authorization: Bearer …" $APP_URL/api/cron/reconcile`) convient.

### Serveur dédié

- `npm -w @p2/web run start` sous un gestionnaire de processus (systemd), derrière nginx ou Caddy en HTTPS.
- Le proxy doit **ajouter** l'adresse du client à `X-Forwarded-For` (`proxy_add_x_forwarded_for`) et
  transmettre `X-Forwarded-Proto` : la politique de sécurité du contenu ajoute alors `upgrade-insecure-requests`.

## 4. Paiements Mobile Money (SasPay)

L'adaptateur reprend le client SasPay de Prépa CM (dépôt M12K-dot/prepa-cm, commit ddac740) sans rien y
ajouter. Avant d'ouvrir les paiements :

1. Confirmer dans le tableau de bord SasPay les codes réseau `orange_cm` et `mtn_cm` (marqués « supposés » dans Prépa CM).
2. SasPay n'a pas de bac à sable : une clé de test débite réellement. Faire un premier paiement réel de
   faible montant (formule à prix réduit créée dans **Commercial**, ou code promotionnel), puis le vérifier.
3. Déclarer le webhook `POST $APP_URL/api/webhooks/saspay` chez SasPay et renseigner `SASPAY_WEBHOOK_SECRET`.
4. Activer le planificateur de rapprochement (section 3).

Garanties côté P2 (couvertes par les tests) : le payeur valide toujours sur son téléphone ; une commande
renvoyée deux fois ne crée qu'un paiement ; webhook signé (HMAC, 5 min) et dédoublonné ; le statut est
toujours relu chez SasPay ; une seule période activée par paiement ; un montant reçu inférieur au prix
n'active rien ; le numéro de téléphone n'est jamais stocké en clair.

Paiement hors ligne : saisir les instructions (numéro de dépôt, nom) dans **Admin → Commercial**. Le payeur
reçoit une référence `P2-…` ; l'administration valide à réception avec le montant reçu et la preuve.

## 5. Sauvegardes

- `scripts/backup.sh` : `pg_dump` compressé, empreinte SHA-256, contrôle du nombre de tables, rotation (30 jours par défaut).
  Toutes les nuits au minimum, sur la connexion **directe** :
  `BACKUP_DATABASE_URL=… BACKUP_DIR=/var/backups/p2 bash scripts/backup.sh`
- Copier ensuite le fichier **hors du serveur** (bucket privé chiffré). Les sauvegardes contiennent des données
  d'élèves mineurs : accès restreint, chiffrement au repos.
- `scripts/restore-check.sh` : restaure une sauvegarde dans une base jetable, vérifie l'empreinte, les migrations,
  la RLS et quelques totaux, puis supprime la base. À lancer au moins une fois par mois.
- Supabase propose ses propres sauvegardes quotidiennes selon le plan ; elles ne remplacent pas une copie gardée ailleurs.
- `TOTP_ENCRYPTION_KEY` est à sauvegarder séparément (coffre) : une base restaurée sans elle perd toutes les doubles authentifications.

## 6. Avant chaque mise en production

```bash
npm run typecheck && npm test         # pédagogie, jeu, base (RLS) et web : base p2_test locale
bash scripts/e2e.sh                   # build de production + base jetable + faux SasPay : 6 scénarios
```

`scripts/e2e.sh` refuse toute base qui n'est pas locale. Il ne contacte jamais SasPay.

## 7. Surveillance et incidents

- Sonde : `GET /api/health` (200 si la base répond, 503 sinon).
- **Admin → Journal** : connexions, changements de rôles, paiements, publications.
- **Admin → Commercial** : paiements en attente (un paiement Mobile Money bloqué plus de 48 h passe en « expiré »).
- Paiement contesté : chercher la référence `P2-<id>` dans Commercial ; chaque échange avec SasPay est enregistré
  dans `payment_transactions` (sans numéro de téléphone).

## 8. Sécurité en place

- Sécurité ligne à ligne sur toutes les tables, contrôles anti-IDOR côté serveur (403/404), double authentification TOTP maison.
- Politique de sécurité du contenu à nonce par requête (`strict-dynamic`, aucun `unsafe-eval` en production),
  `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP.
- Limites anti-abus : inscription (10/h par adresse), connexion, codes d'invitation, commandes (5/h par compte), codes OTP.
- Service worker : ne met jamais en cache une page personnelle ni une requête POST (téléphones partagés).
- Dépendances : `npm audit --omit=dev` signale (décembre 2026) PostCSS embarqué par Next 15 et `effect` dans la CLI
  Prisma ; ce sont des outils de build, non exposés aux requêtes. npm ne propose de correctif qu'avec un changement de version majeure
  (Next 16 ; pour Prisma, un retour à la 6.12) : à planifier, pas à forcer.

## 9. Mots de passe et comptes

**Lien à usage unique.** Un nouveau mot de passe se choisit toujours sur `/nouveau-mot-de-passe#<jeton>`. Le jeton
(32 octets aléatoires, base64url, 43 caractères) est après le « # » : il n'atteint ni les journaux du serveur ni
l'en-tête Referer. La table `password_reset_tokens` ne garde que `sha256(jeton)` en hexadécimal minuscule ; RLS
active, aucune policy, aucun droit pour `anon` et `authenticated`. Durée : 1 h par e-mail, 24 h depuis la fiche d'un
compte, 7 jours pour le premier mot de passe d'un compte créé par l'administration (maximum imposé par la base).
L'utiliser ferme toutes les sessions du compte, lève le verrou de connexion et écrit au journal. La double
authentification reste active et demandée à la connexion.

**Sans service d'e-mail** (état actuel) : la page « Mot de passe oublié » affiche le contact réglé dans
**Admin → Utilisateurs**. L'administrateur crée ensuite le lien depuis la fiche du compte.

**Ouvrir l'envoi par e-mail** : créer un compte Brevo, y vérifier l'adresse d'expédition, puis renseigner
`BREVO_API_KEY` et `EMAIL_FROM` en Production et redéployer. Le formulaire apparaît alors tout seul. Authentifier un
nom de domaine à soi (SPF, DKIM, DMARC) : sans cela, Brevo remplace l'adresse d'expédition par une des siennes et
les messages risquent davantage d'arriver en indésirables. Vérifier aussi que `APP_URL` est l'adresse publique : elle
sert à écrire le lien. À essayer en vrai avec un compte de test avant de l'annoncer. Les élèves sans adresse e-mail
passent toujours par l'administration.

**Créer un compte** (Admin → Utilisateurs) : tous les rôles, administrateur compris. L'administrateur ne saisit et
ne voit jamais de mot de passe ; il remet le lien au titulaire.

**Supprimer un compte** : effacement réel des données personnelles et d'apprentissage (nom, adresse, identifiant, mot
de passe, sessions, réponses, parties, XP, liens famille et classes). Il reste une ligne vide et anonyme
(`supprime-<uuid>`, statut `DELETED`) : la supprimer aussi est impossible sans casser les paiements, les avis de
relecture et le journal d'audit, qui est en ajout seul. Les classes d'un enseignant sont archivées, pas supprimées.
Un abonnement payé reste valable jusqu'à son terme. On ne peut supprimer ni son propre compte ni le dernier
administrateur. Les sauvegardes antérieures contiennent encore ces données jusqu'à leur rotation.

## 10. Confirmer la connexion avec Face ID (clés d'accès)

Administrateurs et relecteurs entrent leur mot de passe, puis confirment avec Face ID, Touch ID ou Windows Hello
(WebAuthn, écrit maison : `server/auth/webauthn.ts` et `passkeys.ts`, aucune dépendance). C'est un second facteur à
côté des codes TOTP, pas un remplacement du mot de passe : l'un des deux reste obligatoire pour ces rôles.

- **Migration d'abord** : `20261225000017_passkeys` crée `passkeys` et `webauthn_challenges`. Le nouveau code lit ces tables à
  chaque page connectée : l'appliquer **avant** de déployer, sinon toutes les sessions tombent en erreur.
- **Adresse du site** : une clé ne marche que pour le domaine de `APP_URL`. Changer de domaine rend toutes les clés
  inutiles : chacun se connecte alors avec un code (application ou secours), puis réactive Face ID. Vérifier avant un
  changement que chaque administrateur a ses codes.
- **Ajouter ou retirer un appareil** demande une connexion de moins de quinze minutes. Le dernier second facteur d'un
  administrateur ou d'un relecteur ne se retire pas.
- **Premier accès sur un seul téléphone** : lien d'invitation, mot de passe, « Activer Face ID ». Dix codes de secours
  s'affichent alors une seule fois si le compte n'avait pas de TOTP.
- La base ne garde que la clé publique. La clé privée reste dans l'appareil ou le trousseau iCloud du titulaire ; ni
  image du visage ni empreinte n'est envoyée.
- Journal : `auth.passkey_added`, `auth.passkey_used`, `auth.passkey_removed`, `auth.passkey_failed` (avec la cause).
