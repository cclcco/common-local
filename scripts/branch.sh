#!/usr/bin/env bash
# Start a new branch from the latest main.
# Usage: bash scripts/branch.sh feature/claim-flow
set -euo pipefail

NAME="${1:?Give a branch name, e.g. feature/claim-flow or fix/search-postcode}"

bash scripts/pull.sh
git checkout -b "$NAME"
echo "On new branch $NAME."
