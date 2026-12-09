#!/usr/bin/env bash
# First-time setup inside the project folder: checks tools, installs packages,
# creates .env.local, starts local Supabase.
# Usage: bash scripts/setup.sh
set -euo pipefail

echo "Checking tools..."
NODE_MAJOR=$(node -v | sed 's/v\([0-9]*\).*/\1/')
if [ "$NODE_MAJOR" -lt 24 ]; then
  echo "Node $(node -v) is too old. Install Node 24 LTS or newer."
  exit 1
fi
command -v git >/dev/null || { echo "Git is not installed."; exit 1; }
docker info >/dev/null 2>&1 || { echo "Docker isn't running. Start Docker Desktop and try again."; exit 1; }

echo "Installing packages..."
npm install

if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "Created .env.local from .env.example."
fi

echo "Starting local Supabase (the first run takes a few minutes)..."
npx supabase start

echo
echo "Copy these into .env.local:"
echo "  API URL         -> NEXT_PUBLIC_SUPABASE_URL"
echo "  Publishable key -> NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
echo "  Secret key      -> SUPABASE_SECRET_KEY"
echo
npx supabase status
echo
echo "Then run: npm run dev"
