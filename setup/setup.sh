#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

step() {
  printf "\n==> %s\n" "$1"
}

ok() {
  printf "    [OK] %s\n" "$1"
}

warn() {
  printf "    [WARN] %s\n" "$1"
}

port_open() {
  local host="$1"
  local port="$2"
  node -e "
    const net = require('net');
    const s = net.connect({ host: '$host', port: $port, timeout: 1000 });
    s.on('connect', () => { s.destroy(); process.exit(0); });
    s.on('error', () => process.exit(1));
    s.on('timeout', () => { s.destroy(); process.exit(1); });
  " >/dev/null 2>&1
}

step "1/6 Checking Node.js and pnpm"
if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 20+ (22+ recommended) is required." >&2
  exit 1
fi
NODE_VER="$(node -v)"
NODE_MAJOR="$(printf '%s' "$NODE_VER" | sed -E 's/^v([0-9]+).*/\1/')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Error: Node.js 20+ is required. Found: $NODE_VER" >&2
  exit 1
fi
ok "Node.js $NODE_VER"

if ! command -v pnpm >/dev/null 2>&1; then
  if command -v corepack >/dev/null 2>&1; then
    warn "pnpm not found; enabling via corepack..."
    corepack enable
  else
    echo "Error: pnpm is not installed. Run: npm install -g pnpm" >&2
    exit 1
  fi
fi
ok "pnpm $(pnpm -v)"

step "2/6 Configuring environment (.env)"
if [ ! -f ".env" ]; then
  if [ ! -f ".env.example" ]; then
    echo "Error: .env.example not found in $REPO_ROOT" >&2
    exit 1
  fi
  SECRET_HEX="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
  node -e "
    const fs = require('fs');
    const src = fs.readFileSync('.env.example', 'utf8');
    fs.writeFileSync('.env', src.replace('change-me-in-production', process.env.SECRET_HEX), 'utf8');
  " SECRET_HEX="$SECRET_HEX"
  ok "Created .env from .env.example with a generated SESSION_SECRET."
else
  ok "Existing .env preserved."
fi

step "3/6 Installing workspace dependencies (pnpm install)"
pnpm install
ok "Dependencies installed."

step "4/6 Checking PostgreSQL (:5432) and Mailpit (:1025/:8025)"
if ! port_open "127.0.0.1" 5432 || ! port_open "127.0.0.1" 1025; then
  if command -v docker >/dev/null 2>&1; then
    warn "Starting docker compose services (postgres + mailpit)..."
    docker compose up -d || warn "docker compose returned non-zero; checking local services."
    sleep 3
  fi
fi

if ! port_open "127.0.0.1" 5432; then
  echo "Error: PostgreSQL is not reachable on 127.0.0.1:5432. Start Docker or PostgreSQL 18 and re-run." >&2
  exit 1
fi
ok "PostgreSQL reachable on 127.0.0.1:5432"

if port_open "127.0.0.1" 1025; then
  ok "Mailpit SMTP reachable on 127.0.0.1:1025 (UI: http://127.0.0.1:8025)"
else
  warn "Mailpit (:1025) is not running. Safe-Send DB queue still works, or run: docker compose up -d mailpit"
fi

step "5/6 Pushing Prisma schema & seeding India startup dataset"
pnpm exec prisma generate
pnpm run db:setup
ok "Schema synced and seed data loaded."

step "6/6 Running typecheck & edge audit"
pnpm run typecheck
if [ -f "scripts/edge-audit.ts" ]; then
  pnpm exec tsx scripts/edge-audit.ts
fi
ok "All checks passed."

printf "\nSetup complete! Start SignalDesk locally with:\n"
printf "  pnpm run dev        # Next.js web app (:3000) + background worker\n"
printf "  pnpm run build      # Production build\n"
printf "  pnpm run preview    # Production start (:3000) + background worker\n\n"
