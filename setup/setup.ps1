<#
.SYNOPSIS
  One-command local setup for SignalDesk (Windows PowerShell 5.1+ compatible).
.DESCRIPTION
  Verifies prerequisites, provisions .env with a secure SESSION_SECRET, installs dependencies,
  starts Docker services (PostgreSQL 18 + Mailpit) if available, pushes Prisma schema,
  seeds the 50 Indian startups / 64 founders dataset, and runs verification checks.
#>

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = Resolve-Path (Join-Path $ScriptDir "..")
Set-Location $RepoRoot

function Write-Step($Title) {
    Write-Host ""
    Write-Host "==> $Title" -ForegroundColor Cyan
}

function Write-Ok($Msg) {
    Write-Host "    [OK] $Msg" -ForegroundColor Green
}

function Write-Warn($Msg) {
    Write-Host "    [WARN] $Msg" -ForegroundColor Yellow
}

function Test-TcpPort($HostName, $Port) {
    $client = $null
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $iar = $client.BeginConnect($HostName, $Port, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne(1000, $false)
        if ($connected -and $client.Connected) {
            $client.EndConnect($iar)
            return $true
        }
        return $false
    }
    catch {
        return $false
    }
    finally {
        if ($null -ne $client) {
            $client.Close()
        }
    }
}

Write-Step "1/6 Checking Node.js and pnpm"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js is not installed. Install Node.js 22+ from https://nodejs.org/ and re-run."
    exit 1
}
$NodeVersion = (& node -v).Trim()
$MajorVersion = [int](($NodeVersion -replace '^v', '').Split('.')[0])
if ($MajorVersion -lt 20) {
    Write-Error "Node.js 20+ (22+ recommended) is required. Found: $NodeVersion"
    exit 1
}
Write-Ok "Node.js $NodeVersion"

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    if (Get-Command corepack -ErrorAction SilentlyContinue) {
        Write-Warn "pnpm not found; enabling via corepack..."
        & corepack enable
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Failed to enable corepack. Install pnpm globally: npm install -g pnpm"
            exit 1
        }
    }
    else {
        Write-Error "pnpm is not installed. Run: npm install -g pnpm"
        exit 1
    }
}
$PnpmVersion = (& pnpm -v).Trim()
Write-Ok "pnpm $PnpmVersion"

Write-Step "2/6 Configuring environment (.env)"
$EnvPath = Join-Path $RepoRoot ".env"
$EnvExamplePath = Join-Path $RepoRoot ".env.example"
if (-not (Test-Path $EnvPath)) {
    if (-not (Test-Path $EnvExamplePath)) {
        Write-Error ".env.example is missing in $RepoRoot"
        exit 1
    }
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $SecretHex = ([System.BitConverter]::ToString($bytes) -replace '-', '').ToLowerInvariant()

    $Content = Get-Content -Path $EnvExamplePath -Raw
    $Content = $Content -replace 'change-me-in-production', $SecretHex
    Set-Content -Path $EnvPath -Value $Content -Encoding UTF8
    Write-Ok "Created .env from .env.example with a generated SESSION_SECRET."
    Write-Warn "Review DATABASE_URL in .env if your local PostgreSQL credentials differ."
}
else {
    Write-Ok "Existing .env preserved."
}

Write-Step "3/6 Installing workspace dependencies (pnpm install)"
& pnpm install
if ($LASTEXITCODE -ne 0) {
    Write-Error "pnpm install failed with exit code $LASTEXITCODE"
    exit 1
}
Write-Ok "Dependencies installed."

Write-Step "4/6 Checking PostgreSQL (:5432) and Mailpit (:1025/:8025)"
$PgReady = Test-TcpPort "127.0.0.1" 5432
$MailpitReady = Test-TcpPort "127.0.0.1" 1025

if ((-not $PgReady -or -not $MailpitReady) -and (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Warn "Starting docker-compose services (postgres + mailpit)..."
    & docker compose up -d
    if ($LASTEXITCODE -eq 0) {
        Start-Sleep -Seconds 3
        $PgReady = Test-TcpPort "127.0.0.1" 5432
        $MailpitReady = Test-TcpPort "127.0.0.1" 1025
    }
    else {
        Write-Warn "docker compose up -d returned non-zero; checking native local services."
    }
}

if ($PgReady) {
    Write-Ok "PostgreSQL reachable on 127.0.0.1:5432"
}
else {
    Write-Error "PostgreSQL is not reachable on 127.0.0.1:5432. Start Docker Desktop or native PostgreSQL 18, verify DATABASE_URL in .env, and re-run."
    exit 1
}

if ($MailpitReady) {
    Write-Ok "Mailpit SMTP reachable on 127.0.0.1:1025 (UI: http://127.0.0.1:8025)"
}
else {
    Write-Warn "Mailpit SMTP (:1025) is not running. Safe-Send DB queue still works, or run docker compose up -d mailpit."
}

Write-Step "5/6 Pushing Prisma schema & seeding India startup dataset"
& pnpm exec prisma generate
if ($LASTEXITCODE -ne 0) {
    Write-Error "prisma generate failed with exit code $LASTEXITCODE"
    exit 1
}

& pnpm run db:setup
if ($LASTEXITCODE -ne 0) {
    Write-Error "db:setup failed. Verify PostgreSQL credentials in .env and ensure the database exists."
    exit 1
}
Write-Ok "Schema synced and seed data loaded."

Write-Step "6/6 Running typecheck & edge audit"
& pnpm run typecheck
if ($LASTEXITCODE -ne 0) {
    Write-Error "TypeScript check failed."
    exit 1
}

if (Test-Path (Join-Path $RepoRoot "scripts\edge-audit.ts")) {
    & pnpm exec tsx scripts/edge-audit.ts
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Edge audit script failed."
        exit 1
    }
}
Write-Ok "All checks passed."

Write-Host ""
Write-Host "Setup complete! Start SignalDesk locally with:" -ForegroundColor Green
Write-Host "  pnpm run dev        # Next.js web app (:3000) + background worker"
Write-Host "  pnpm run build      # Production build"
Write-Host "  pnpm run preview    # Production start (:3000) + background worker"
Write-Host ""
