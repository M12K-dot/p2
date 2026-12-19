# Equivalent Windows de scripts/backup.sh : pg_dump (format custom, compresse), empreinte SHA-256,
# controle du nombre de tables, rotation. Utiliser la connexion DIRECTE (pas le pooler).
#   powershell -ExecutionPolicy Bypass -File scripts\backup.ps1 -EnvFile .env.production.local -BackupDir C:\Sauvegardes\p2
# Sans -EnvFile, lit BACKUP_DATABASE_URL. pg_dump doit etre de version >= celle du serveur (PG_BIN).
# Les sauvegardes contiennent des donnees d'eleves mineurs : dossier reserve a l'utilisateur courant.
# Restaurer : vers Neon, pg_restore direct. Vers un PostgreSQL standard (roles anon/authenticated/service_role
# crees avant), retirer les options propres a Neon, sinon « unrecognized parameter "pg_attver" » :
#   pg_restore --no-owner --no-privileges -f - FICHIER.dump | Where-Object { $_ -notmatch 'SET \(pg_attver=\d+\);$' } > restore.sql
#   psql -v ON_ERROR_STOP=1 -d BASE -f restore.sql
# Verifie le 2026-12-19 sur PostgreSQL 18.4 : 14 migrations, 96 programmes, RLS sur toutes les tables.
param(
  [string]$EnvFile,
  [string]$BackupDir = (Join-Path $env:USERPROFILE 'Sauvegardes\p2'),
  [int]$KeepDays = 30,
  [int]$MinTables = 50
)
$ErrorActionPreference = 'Stop'
$bin = if ($env:PG_BIN) { $env:PG_BIN } else { Join-Path $env:USERPROFILE 'tools\pg18\pgsql\bin' }
$url = $env:BACKUP_DATABASE_URL
if ($EnvFile) {
  $line = Get-Content $EnvFile | Where-Object { $_ -match '^\s*DIRECT_URL=' } | Select-Object -First 1
  if ($line) { $url = ($line -replace '^\s*DIRECT_URL="?', '') -replace '"\s*$', '' }
}
if (-not $url) { throw 'BACKUP_DATABASE_URL ou DIRECT_URL (via -EnvFile) requis' }
# libpq de Windows ne gere pas toujours channel_binding : sslmode=require suffit.
$url = $url -replace 'channel_binding=require&?', ''

if (-not (Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Force $BackupDir | Out-Null
  # Acces reserve a l'utilisateur courant (equivalent de chmod 700).
  icacls $BackupDir /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" | Out-Null
}
$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
$file = Join-Path $BackupDir "p2-$stamp.dump"
$log = Join-Path $BackupDir 'backup.log'

& "$bin\pg_dump.exe" --format=custom --compress=9 --no-owner --no-privileges --dbname=$url --file="$file.tmp"
if ($LASTEXITCODE -ne 0) { Remove-Item "$file.tmp" -ErrorAction SilentlyContinue; "$stamp ECHEC pg_dump ($LASTEXITCODE)" | Add-Content $log; throw 'pg_dump a echoue' }
Move-Item "$file.tmp" $file
$hash = (Get-FileHash $file -Algorithm SHA256).Hash.ToLower()
"$hash  $(Split-Path $file -Leaf)" | Set-Content "$file.sha256" -Encoding ascii

# Controle immediat : l'archive est lisible et contient les tables attendues.
$tables = (& "$bin\pg_restore.exe" --list $file | Select-String ' TABLE DATA public ').Count
if ($tables -lt $MinTables) { "$stamp SUSPECTE $tables tables" | Add-Content $log; throw "Sauvegarde suspecte : $tables tables de donnees" }

Get-ChildItem $BackupDir -Filter 'p2-*.dump*' | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } | Remove-Item
$size = '{0:N1} Mo' -f ((Get-Item $file).Length / 1MB)
"$stamp OK $size, $tables tables" | Add-Content $log
Write-Output "Sauvegarde : $file ($size, $tables tables)"
