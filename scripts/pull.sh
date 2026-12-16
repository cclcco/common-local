#!/usr/bin/env bash
# Get the latest dev and bring your local setup up to date with it.
# Usage: bash scripts/pull.sh            (keeps your local data)
#        bash scripts/pull.sh --reset    (wipes local data, reloads seed)
set -euo pipefail

if [ -n "$(git status --porcelain)" ]; then
  echo "You have uncommitted changes. See them with: git status --short"
  echo "Keep them for a new branch:  git stash -u, then run this again, then git stash pop"
  echo "Throw away generated files:  git restore lib/database.types.ts"
  exit 1
fi

git switch dev
# fetch + fast-forward instead of git pull: works whatever pull settings git has.
git fetch origin dev
git merge --ff-only origin/dev
npm install

if npx supabase status >/dev/null 2>&1; then
  if [ "${1:-}" = "--reset" ]; then
    npx supabase db reset
    echo "Local database reset. Recreate your admin user (see the guide, Seed data)."
  else
    npx supabase migration up
  fi
  npm run db:types
  # Format the generated file the way it's committed, so dev isn't left with changes.
  npx prettier --write lib/database.types.ts >/dev/null
  if [ -n "$(git status --porcelain lib/database.types.ts)" ]; then
    echo "Note: lib/database.types.ts differs from dev. Commit it on your feature branch."
  fi
else
  echo "Local Supabase isn't running, so migrations and types were skipped."
  echo "Start it with: open -a Docker, then npm run db:start, then run this again."
fi

echo "Up to date with dev."
