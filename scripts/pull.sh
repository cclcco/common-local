#!/usr/bin/env bash
# Get the latest main and bring your local setup up to date with it.
# Usage: bash scripts/pull.sh            (keeps your local data)
#        bash scripts/pull.sh --reset    (wipes local data, reloads seed)
set -euo pipefail

if [ -n "$(git status --porcelain)" ]; then
  echo "You have uncommitted changes. Commit or stash them first: git stash"
  exit 1
fi

git checkout main
git pull --ff-only origin main
npm install

if [ "${1:-}" = "--reset" ]; then
  npx supabase db reset
else
  npx supabase migration up
fi

npm run db:types
echo "Up to date with main."
