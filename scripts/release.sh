#!/usr/bin/env bash
# Ship a pull request to production: migrations first, then merge.
# Vercel deploys main automatically after the merge.
# Usage: bash scripts/release.sh 42        (42 = pull request number)
set -euo pipefail

PR="${1:?Give the pull request number}"
command -v gh >/dev/null || { echo "Install the GitHub CLI (gh) first."; exit 1; }

gh pr checks "$PR" || { echo "Checks aren't passing on PR $PR."; exit 1; }

bash scripts/deploy-db.sh production
gh pr merge "$PR" --squash --delete-branch

git checkout main
git pull --ff-only origin main
echo "Merged. Vercel is deploying main to production."
