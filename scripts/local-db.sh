#!/usr/bin/env bash
# Démarre un PostgreSQL 16 local (sans Docker) qui imite les rôles Supabase
# (anon, authenticated, service_role) pour tester migrations et RLS réellement.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGDIR="$ROOT/.local-pg"
PORT="${P2_PG_PORT:-54329}"
BIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"
# initdb refuse root : on exécute le serveur sous l'utilisateur système postgres si besoin.
AS=()
if [ "$(id -u)" = "0" ]; then AS=(runuser -u postgres --); fi
if [ ! -d "$PGDIR/data" ]; then
  mkdir -p "$PGDIR"
  if [ "$(id -u)" = "0" ]; then chown postgres "$PGDIR"; chmod 755 "$ROOT"; fi
  "${AS[@]}" "$BIN/initdb" -D "$PGDIR/data" -U postgres --auth=trust -E UTF8 >/dev/null
fi
if ! "${AS[@]}" "$BIN/pg_ctl" -D "$PGDIR/data" status >/dev/null 2>&1; then
  "${AS[@]}" "$BIN/pg_ctl" -D "$PGDIR/data" -l "$PGDIR/pg.log" -o "-p $PORT -k $PGDIR -c listen_addresses=127.0.0.1" start >/dev/null
fi
for db in p2_dev p2_test; do
  psql -h 127.0.0.1 -p "$PORT" -U postgres -tAc "select 1 from pg_database where datname='$db'" | grep -q 1 \
    || psql -h 127.0.0.1 -p "$PORT" -U postgres -qc "create database $db"
done
psql -h 127.0.0.1 -p "$PORT" -U postgres -q <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin noinherit bypassrls; end if;
end $$;
SQL
echo "Postgres local prêt : postgresql://postgres@127.0.0.1:$PORT/p2_dev (et p2_test)"
