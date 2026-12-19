# Equivalent Windows de scripts/local-db.sh : demarre un PostgreSQL 16 local (sans Docker,
# sans service Windows) qui imite les roles Supabase (anon, authenticated, service_role).
# Binaires : dossier PG_BIN, sinon C:\Users\<vous>\tools\pg16\pgsql\bin (archive portable EnterpriseDB).
# Usage : powershell -ExecutionPolicy Bypass -File scripts\local-db.ps1   (arret : ... -Stop)
param([switch]$Stop)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pg = Join-Path $root '.local-pg'
$port = if ($env:P2_PG_PORT) { $env:P2_PG_PORT } else { '54329' }
$bin = if ($env:PG_BIN) { $env:PG_BIN } else { Join-Path $env:USERPROFILE 'tools\pg16\pgsql\bin' }
if (-not (Test-Path "$bin\pg_ctl.exe")) { throw "pg_ctl.exe introuvable dans $bin (definir PG_BIN)" }

if ($Stop) { & "$bin\pg_ctl.exe" -D "$pg\data" stop; exit $LASTEXITCODE }

if (-not (Test-Path "$pg\data")) {
  New-Item -ItemType Directory -Force $pg | Out-Null
  & "$bin\initdb.exe" -D "$pg\data" -U postgres --auth=trust -E UTF8 --locale=C | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'initdb a echoue' }
}
& "$bin\pg_ctl.exe" -D "$pg\data" status *> $null
if ($LASTEXITCODE -ne 0) {
  & "$bin\pg_ctl.exe" -D "$pg\data" -l "$pg\pg.log" -o "-p $port -c listen_addresses=127.0.0.1" -w start | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "pg_ctl start a echoue (voir $pg\pg.log)" }
}
$psql = @("-h", "127.0.0.1", "-p", $port, "-U", "postgres")
foreach ($db in 'p2_dev', 'p2_test') {
  $exists = & "$bin\psql.exe" @psql -tAc "select 1 from pg_database where datname='$db'"
  if ($exists -ne '1') { & "$bin\psql.exe" @psql -qc "create database $db" }
}
@'
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin noinherit bypassrls; end if;
end $$;
'@ | & "$bin\psql.exe" @psql -q
Write-Output "Postgres local pret : postgresql://postgres@127.0.0.1:$port/p2_dev (et p2_test)"
