#!/usr/bin/env bash
# Push database migrations to a cloud Supabase project.
# Needs SUPABASE_STAGING_REF and SUPABASE_PROD_REF (project IDs, not keys) in ~/.zshrc,
# and a one-time `npx supabase login`.
# Usage: bash scripts/deploy-db.sh staging
#        bash scripts/deploy-db.sh production
set -euo pipefail

TARGET="${1:?Say staging or production}"
case "$TARGET" in
  staging)    REF="${SUPABASE_STAGING_REF:?Set SUPABASE_STAGING_REF in ~/.zshrc}" ;;
  production) REF="${SUPABASE_PROD_REF:?Set SUPABASE_PROD_REF in ~/.zshrc}" ;;
  *) echo "Say staging or production"; exit 1 ;;
esac

# --remote is required: without it the Supabase CLI targets your LOCAL database.
echo "Checking $TARGET (project $REF)..."
npx supabase db push --remote="$REF" --dry-run

read -r -p "Push these to $TARGET ($REF)? Type yes: " OK
[ "$OK" = "yes" ] || { echo "Cancelled. Nothing changed."; exit 1; }

npx supabase db push --remote="$REF"
echo "Database on $TARGET is up to date."
