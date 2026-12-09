#!/usr/bin/env bash
# Get the latest dev and bring your local setup up to date with it.
# Usage: bash scripts/pull.sh            (keeps your local data)
#        bash scripts/pull.sh --reset    (wipes local data, reloads seed)
set -euo pipefail

if [ -n "$(git status --porcelain)" ]; then
  echo "You have uncommitted changes. Commit or stash them first: git stash"
  exit 1
fi

git checkout dev
git pull --ff-only origin dev
npm install

if [ "${1:-}" = "--reset" ]; then
  npx supabase db reset
else
  npx supabase migration up
fi

npm run db:types
echo "Up to date with dev."
