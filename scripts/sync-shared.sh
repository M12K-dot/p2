#!/usr/bin/env bash
# Copie le dépôt (avec .git, sans dépendances ni builds) vers le dossier partagé persistant.
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-/mnt/project-files/p2}"
mkdir -p "$DEST"
tar -C "$SRC" --exclude=node_modules --exclude=.next --exclude=.local-pg --exclude=generated \
    --exclude=dist --exclude=coverage --exclude=test-results --exclude=playwright-report -cf - . | tar -C "$DEST" -xf -
echo "Synchronisé vers $DEST"
