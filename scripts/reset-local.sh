#!/usr/bin/env bash
# Wipe and rebuild your local database from migrations + seed.sql.
# Usage: bash scripts/reset-local.sh
set -euo pipefail

read -r -p "This deletes all local data. Type yes: " OK
[ "$OK" = "yes" ] || { echo "Cancelled."; exit 1; }

npx supabase db reset
npm run db:types
echo "Local database rebuilt."
