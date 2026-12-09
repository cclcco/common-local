#!/usr/bin/env bash
# Clone the repo and run first-time setup.
# Usage: bash clone.sh <github-org>        e.g. bash clone.sh carter-co
set -euo pipefail

ORG="${1:?Give the GitHub org or user, e.g. bash clone.sh carter-co}"

if [ -d common-local ]; then
  echo "A common-local folder already exists here. Rename it first: mv common-local common-local-old"
  exit 1
fi

git clone "https://github.com/${ORG}/common-local.git"
cd common-local
bash scripts/setup.sh
