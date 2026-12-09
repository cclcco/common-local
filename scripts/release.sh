#!/usr/bin/env bash
# Release dev to production: migrations first, then merge dev into main.
# Vercel deploys main automatically after the merge.
# Usage: bash scripts/release.sh
set -euo pipefail

command -v gh >/dev/null || { echo "Install the GitHub CLI (gh) first."; exit 1; }

PR=$(gh pr list --base main --head dev --json number --jq '.[0].number')
if [ -z "$PR" ]; then
  gh pr create --base main --head dev --title "Release $(date +%Y-%m-%d)" --body "Release dev to production."
  PR=$(gh pr list --base main --head dev --json number --jq '.[0].number')
fi

echo "Release pull request: #$PR (dev into main)"
gh pr checks "$PR" || { echo "Checks aren't passing on #$PR. Fix them on dev first."; exit 1; }

bash scripts/deploy-db.sh production
gh pr merge "$PR" --merge

git checkout dev
git pull --ff-only origin dev
echo "Released. Vercel is deploying main to production."
