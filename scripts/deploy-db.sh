#!/usr/bin/env bash
# Push database migrations to a cloud Supabase project.
# Needs SUPABASE_STAGING_REF and SUPABASE_PROD_REF set (project refs, not keys).
# Usage: bash scripts/deploy-db.sh staging
#        bash scripts/deploy-db.sh production
set -euo pipefail

TARGET="${1:?Say staging or production}"
case "$TARGET" in
  staging)    REF="${SUPABASE_STAGING_REF:?Set SUPABASE_STAGING_REF}" ;;
  production) REF="${SUPABASE_PROD_REF:?Set SUPABASE_PROD_REF}" ;;
  *) echo "Say staging or production"; exit 1 ;;
esac

npx supabase link --project-ref "$REF"
echo "Migrations that will be applied to $TARGET:"
npx supabase db push --dry-run

read -r -p "Push these to $TARGET? Type yes: " OK
[ "$OK" = "yes" ] || { echo "Cancelled."; exit 1; }

npx supabase db push
echo "Database on $TARGET is up to date."
