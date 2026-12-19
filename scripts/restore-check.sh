#!/usr/bin/env bash
# Test de restauration : restaure une sauvegarde dans une base JETABLE et vérifie son contenu.
# Une sauvegarde jamais restaurée n'est pas une sauvegarde : à lancer au moins une fois par mois.
#   RESTORE_ADMIN_URL=postgresql://postgres@127.0.0.1:54329 bash scripts/restore-check.sh sauvegardes/p2-….dump
set -euo pipefail
FILE=${1:?chemin de la sauvegarde}
ADMIN=${RESTORE_ADMIN_URL:?RESTORE_ADMIN_URL requis (serveur de test, jamais la production)}
DB=p2_restore_check
sha256sum --check --status "$FILE.sha256" || { echo "Empreinte invalide : archive altérée" >&2; exit 1; }
psql "$ADMIN/postgres" -qc "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
# Les rôles utilisés par la sécurité ligne à ligne doivent exister sur le serveur cible.
psql "$ADMIN/postgres" -qc "DO \$\$BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN NOINHERIT; END IF; IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN NOINHERIT; END IF; END\$\$"
pg_restore --no-owner --exit-on-error --dbname="$ADMIN/$DB" "$FILE"
psql "$ADMIN/$DB" -At <<'SQL'
SELECT 'migrations appliquées : ' || count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL;
SELECT 'tables sous RLS : ' || count(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity;
SELECT 'utilisateurs : ' || count(*) FROM users;
SELECT 'élèves : ' || count(*) FROM students;
SELECT 'paiements réussis : ' || count(*) FROM payments WHERE status = 'SUCCEEDED';
SELECT 'abonnements actifs : ' || count(*) FROM subscriptions WHERE status = 'ACTIVE';
SQL
psql "$ADMIN/postgres" -qc "DROP DATABASE $DB"
echo "Restauration vérifiée puis base de test supprimée."
