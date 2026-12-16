#!/usr/bin/env bash
# Start a new branch from the latest dev.
# Usage: bash scripts/branch.sh feature/claim-flow
set -euo pipefail

NAME="${1:?Give a branch name, e.g. feature/claim-flow or fix/search-postcode}"

case "$NAME" in
  feature/*|fix/*|chore/*) ;;
  *) echo "Branch names start with feature/, fix/ or chore/. Example: feature/claim-flow"; exit 1 ;;
esac

# Already made by an earlier attempt? Just go to it.
if git show-ref --verify --quiet "refs/heads/$NAME"; then
  git switch "$NAME"
  echo "Branch $NAME already existed. You're on it now."
  exit 0
fi

bash scripts/pull.sh
git switch -c "$NAME"
echo "On new branch $NAME."
