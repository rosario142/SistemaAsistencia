<#
.SYNOPSIS
  Arranca (o detiene) el PostgreSQL local persistente de SICAE en Windows.

.DESCRIPTION
  Usa los binarios y el directorio de datos ubicados en %LOCALAPPDATA%\SICAE.
  El puerto y las credenciales coinciden con apps/api/.env.

.EXAMPLE
  .\infrastructure\scripts\start-local-postgres.ps1
  .\infrastructure\scripts\start-local-postgres.ps1 -Stop
#>
param(
  [string]$PgHome = 'C:\Users\Valery\AppData\Local\SICAE\postgres',
  [string]$DataDir = 'C:\Users\Valery\AppData\Local\SICAE\postgres-data',
  [int]$Port = 5432,
  [switch]$Stop
)

$ErrorActionPreference = 'Stop'

$postgres = Join-Path $PgHome 'bin\postgres.exe'
$pgCtl = Join-Path $PgHome 'bin\pg_ctl.exe'

if (-not (Test-Path $postgres)) {
  throw "No se encontraron los binarios de PostgreSQL en: $PgHome"
}

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1

if ($Stop) {
  if (-not $listener) {
    Write-Host "PostgreSQL no estaba activo en :$Port."
    return
  }
  if (Test-Path $pgCtl) {
    & $pgCtl -D $DataDir -m fast stop
  } else {
    Stop-Process -Id $listener.OwningProcess -Force
  }
  Write-Host 'PostgreSQL detenido.'
  return
}

if ($listener) {
  Write-Host "PostgreSQL ya está activo en :$Port (PID $($listener.OwningProcess))."
  return
}

$logDir = Split-Path $DataDir -Parent
$process = Start-Process -FilePath $postgres `
  -ArgumentList @('-D', $DataDir, '-p', "$Port") `
  -WindowStyle Hidden -PassThru `
  -RedirectStandardOutput (Join-Path $logDir 'postgres.out.log') `
  -RedirectStandardError (Join-Path $logDir 'postgres.err.log')

$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  $check = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if ($check) {
    $ready = $true
    Write-Host "PostgreSQL listo en :$Port (PID $($process.Id))."
    break
  }
  Start-Sleep -Seconds 1
}

if (-not $ready) {
  throw "PostgreSQL no respondió en :$Port. Revisa $(Join-Path $logDir 'postgres.err.log')"
}

Write-Host "DATABASE_URL=postgresql://sicae:sicae_secret@localhost:$Port/sicae?schema=public"
