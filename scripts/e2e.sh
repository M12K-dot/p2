#!/usr/bin/env bash
# Tests de bout en bout : build de production + base PostgreSQL jetable + faux SasPay local.
# Rien ne sort de la machine : aucun appel à SasPay, aucun débit, aucune base distante.
#   bash scripts/e2e.sh                # build puis scénarios
#   E2E_SKIP_BUILD=1 bash scripts/e2e.sh
#   E2E_ONLY=11 bash scripts/e2e.sh    # un seul scénario
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
PG=${E2E_PG:-postgresql://postgres@127.0.0.1:54329}
case "$PG" in *@127.0.0.1:*|*@localhost:*) ;; *) echo "Refus : E2E_PG doit viser une base locale (elle est effacée)." >&2; exit 2 ;; esac
DB_URL="$PG/p2_e2e"
PORT=${E2E_PORT:-3107}; STUB_PORT=${E2E_STUB_PORT:-3199}
WORK=$(mktemp -d /tmp/p2-e2e.XXXXXX)
rand() { node -e "console.log(require('crypto').randomBytes($1).toString('base64url'))"; }
PIDS=()
cleanup() { for p in "${PIDS[@]:-}"; do [ -n "$p" ] && { pkill -P "$p" 2>/dev/null; kill "$p" 2>/dev/null; } || true; done; }
trap cleanup EXIT

export E2E_DATABASE_URL="$DB_URL" E2E_STATE="$WORK/state.json" E2E_STUB_LOG="$WORK/saspay-log.json" E2E_STUB_PORT="$STUB_PORT" E2E_BASE_URL="http://127.0.0.1:$PORT"
CRON=$(rand 24); HOOK="whsec_$(rand 18)"; KEY="cle_e2e_$(rand 12)"
echo "{\"cronSecret\":\"$CRON\",\"webhookSecret\":\"$HOOK\",\"saspayKey\":\"$KEY\",\"stubUrl\":\"http://127.0.0.1:$STUB_PORT\"}" > "$E2E_STATE"

if [ "${E2E_SKIP_BUILD:-0}" != "1" ]; then
  echo "▸ build de production"
  (cd "$ROOT/apps/web" && TOTP_ENCRYPTION_KEY=$(rand 32) IP_HASH_SALT=$(rand 24) npx next build > "$WORK/build.log" 2>&1) || { tail -40 "$WORK/build.log"; exit 1; }
fi

echo "▸ base jetable p2_e2e"
psql "$PG/postgres" -qc "DROP DATABASE IF EXISTS p2_e2e" -c "CREATE DATABASE p2_e2e"
(cd "$ROOT/packages/db" && DIRECT_URL="$DB_URL" npx prisma migrate deploy > "$WORK/migrate.log" 2>&1 && DATABASE_URL="$DB_URL" DIRECT_URL="$DB_URL" npm run -s seed > "$WORK/seed.log" 2>&1)
(cd "$ROOT/apps/web" && npx tsx e2e/setup-users.mts)

echo "▸ serveur et faux SasPay"
if curl -s -o /dev/null "http://127.0.0.1:$PORT/" || curl -s -o /dev/null "http://127.0.0.1:$STUB_PORT/"; then
  echo "Port $PORT ou $STUB_PORT déjà occupé : arrêtez l'ancien serveur avant de relancer." >&2; exit 1
fi
NEXT_BIN="$ROOT/node_modules/next/dist/bin/next"
node "$ROOT/apps/web/e2e/saspay-stub.mjs" > "$WORK/stub.log" 2>&1 & PIDS+=($!)
(cd "$ROOT/apps/web" && exec env DATABASE_URL="$DB_URL" TOTP_ENCRYPTION_KEY=$(rand 32) IP_HASH_SALT=$(rand 24) APP_URL="$E2E_BASE_URL" \
  SASPAY_API_KEY="$KEY" SASPAY_WEBHOOK_SECRET="$HOOK" SASPAY_API_URL="http://127.0.0.1:$STUB_PORT" CRON_SECRET="$CRON" \
  node "$NEXT_BIN" start -p "$PORT" > "$WORK/server.log" 2>&1) & PIDS+=($!)
for _ in $(seq 1 60); do curl -sf "$E2E_BASE_URL/api/health" > /dev/null && break; sleep 1; done
curl -sf "$E2E_BASE_URL/api/health" > /dev/null || { echo "Le serveur ne répond pas"; tail -30 "$WORK/server.log"; exit 1; }

FAILED=()
N=0
run() { N=$((N + 1)); case "$1" in "${E2E_ONLY:-}"*) ;; *) return 0 ;; esac; echo; echo "▸ $1"; (cd "$ROOT/apps/web" && E2E_CLIENT_IP="10.99.0.$N" node "e2e/$1") || FAILED+=("$1"); }
run 01-contenu.mjs
(cd "$ROOT/apps/web" && npx tsx e2e/setup-publish.mts)
for s in 02-langues.mjs 03-programmes.mjs 04-comptes.mjs 05-paiements.mjs 06-securite-pwa.mjs; do run "$s"; done
(cd "$ROOT/apps/web" && npx tsx e2e/setup-jeux.mts)
run 07-jeux.mjs
run 08-manipulation.mjs
run 09-rangement.mjs
run 10-sciences.mjs
run 11-mot-de-passe.mjs
run 12-abonnements.mjs
run 13-face-id.mjs
(cd "$ROOT/apps/web" && npx tsx e2e/setup-ouverture.mts)
run 14-ouverture.mjs
run 15-tournoi.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-univers.mts)
run 16-univers.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-trois-epreuves.mts)
run 17-trois-epreuves.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-bureau.mts)
run 17-bureau-des-ombres.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-selection.mts)
run 17-selection.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-etincelle.mts)
run 22-etincelle.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-academie.mts)
run 17-academie.mjs
run 18-barrieres.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-cites.mts)
run 18-cites-libres.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-royaume.mts)
run 24-royaume-des-regles.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-comptoir.mts)
run 18-grand-comptoir.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-plateau.mts)
run 18-grand-plateau.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-cent-cartes.mts)
run 18-cent-cartes.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-domaine.mts)
run 17-domaine.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-six.mts)
run 19-six-sur-le-terrain.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-atelier.mts)
run 17-atelier-d-or.mjs
(cd "$ROOT/apps/web" && DATABASE_URL="$DB_URL" APP_URL="$E2E_BASE_URL" TOTP_ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))") IP_HASH_SALT=$(rand 24) NODE_OPTIONS=--conditions=react-server npx tsx e2e/setup-ecole.mts)
run 23-ecole.mjs

echo
if [ ${#FAILED[@]} -eq 0 ]; then echo "Tous les scénarios sont passés. Journaux : $WORK"; else echo "Scénarios en échec : ${FAILED[*]} (journaux : $WORK)"; exit 1; fi
