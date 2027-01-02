#!/usr/bin/env bash
# Sauvegarde PostgreSQL de P2 (format custom de pg_dump, compressé) avec empreinte et rotation.
#   BACKUP_DATABASE_URL=postgresql://… BACKUP_DIR=/var/backups/p2 bash scripts/backup.sh
# Utiliser la connexion DIRECTE (pas le pooler). Garder les sauvegardes hors du serveur
# de l'application et chiffrées au repos : elles contiennent des données d'élèves.
set -euo pipefail
: "${BACKUP_DATABASE_URL:?BACKUP_DATABASE_URL requis (connexion directe)}"
DIR=${BACKUP_DIR:-./sauvegardes}
KEEP_DAYS=${BACKUP_KEEP_DAYS:-30}
mkdir -p "$DIR"; chmod 700 "$DIR"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
FILE="$DIR/p2-$STAMP.dump"
umask 077
pg_dump --format=custom --compress=9 --no-owner --no-privileges --dbname="$BACKUP_DATABASE_URL" --file="$FILE.tmp"
mv "$FILE.tmp" "$FILE"
sha256sum "$FILE" > "$FILE.sha256"
# Contrôle immédiat : l'archive est lisible et contient les tables attendues.
TABLES=$(pg_restore --list "$FILE" | grep -c " TABLE DATA public " || true)
[ "$TABLES" -ge 50 ] || { echo "Sauvegarde suspecte : $TABLES tables de données" >&2; exit 1; }
find "$DIR" -name 'p2-*.dump*' -type f -mtime "+$KEEP_DAYS" -delete
echo "Sauvegarde : $FILE ($(du -h "$FILE" | cut -f1), $TABLES tables)"
