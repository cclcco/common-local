#!/usr/bin/env bash
# Check, commit and push your feature branch, then open a pull request into dev.
# Usage: bash scripts/push.sh "Add claim status to admin queue"
set -euo pipefail

MSG="${1:?Give a commit message, e.g. \"Add claim status to admin queue\"}"
BRANCH=$(git branch --show-current)

if [ "$BRANCH" = "main" ] || [ "$BRANCH" = "dev" ]; then
  echo "You're on $BRANCH. Start a branch first: bash scripts/branch.sh feature/<name>"
  exit 1
fi

npm run check
npm run db:types

git add -A
git commit -m "$MSG" || echo "Nothing new to commit."
git push -u origin "$BRANCH"

if command -v gh >/dev/null; then
  gh pr view >/dev/null 2>&1 || gh pr create --fill --base dev
  gh pr view --web
else
  echo "Pushed. Open a pull request on GitHub for $BRANCH."
fi
