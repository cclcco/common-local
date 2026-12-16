#!/usr/bin/env bash
# Common Local setup check. Prints versions, git, project files and services.
# Never prints secret values: only whether each variable is set.
# Usage (from the project root): bash scripts/doctor.sh
# Then paste the whole output back to Claude.

ok()   { echo "  [ok]   $1"; }
warn() { echo "  [warn] $1"; }
fail() { echo "  [fail] $1"; }
has()  { command -v "$1" >/dev/null 2>&1; }

echo "== Tools =="
if has node; then
  v=$(node -v); major=${v#v}; major=${major%%.*}
  [ "$major" -ge 24 ] && ok "node $v" || fail "node $v (need 24 or newer)"
else fail "node not installed"; fi
has npm    && ok "npm $(npm -v)"                       || fail "npm not installed"
has git    && ok "$(git --version)"                    || fail "git not installed"
if has docker; then
  docker info >/dev/null 2>&1 && ok "docker running ($(docker --version | cut -d, -f1))" || warn "docker installed but not running"
else fail "docker not installed"; fi
has gh     && ok "gh $(gh --version | head -1 | awk '{print $3}')" || warn "GitHub CLI (gh) not installed"
has gh     && { gh auth status >/dev/null 2>&1 && ok "gh logged in" || warn "gh not logged in (gh auth login)"; }
has vercel && ok "vercel CLI $(vercel --version 2>/dev/null | tail -1)" || warn "Vercel CLI not installed (optional: npm i -g vercel)"
has code   && ok "VS Code CLI found"                   || warn "'code' command not on PATH (optional)"

echo
echo "== Git =="
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  remote=$(git remote get-url origin 2>/dev/null) && ok "remote: $remote" || fail "no origin remote (not connected to GitHub)"
  ok "current branch: $(git branch --show-current)"
  echo "  local branches: $(git branch --format='%(refname:short)' | tr '\n' ' ')"
  git fetch -q origin 2>/dev/null
  echo "  remote branches: $(git branch -r --format='%(refname:short)' | tr '\n' ' ')"
  for b in main dev; do
    if git show-ref -q "refs/remotes/origin/$b"; then
      behind=$(git rev-list --count "$b..origin/$b" 2>/dev/null || echo "?")
      ahead=$(git rev-list --count "origin/$b..$b" 2>/dev/null || echo "?")
      echo "  $b: $ahead ahead, $behind behind origin"
    else warn "no origin/$b"; fi
  done
  dirty=$(git status --porcelain | wc -l | tr -d ' ')
  [ "$dirty" = "0" ] && ok "working tree clean" || warn "$dirty uncommitted change(s)"
  git ls-files --error-unmatch .env.local >/dev/null 2>&1 && fail ".env.local is COMMITTED to git" || ok ".env.local not tracked"
  git check-ignore -q .env.local && ok ".env.local is gitignored" || warn ".env.local not in .gitignore"
else fail "not a git repo (run from the project root)"; fi

echo
echo "== Project =="
[ -f package.json ] || { fail "no package.json here"; exit 1; }
node -e '
const p=require("./package.json"); const d={...p.dependencies,...p.devDependencies};
for (const k of ["next","react","react-dom","@supabase/supabase-js","@supabase/ssr","supabase","tailwindcss","typescript","zod","react-hook-form","resend","next-plausible"])
  console.log("  " + (d[k] ? "[ok]   " : "[warn] ") + k + " " + (d[k] || "missing"));
console.log("  scripts: " + Object.keys(p.scripts||{}).join(", "));
'
if [ -d node_modules/next ]; then ok "installed next $(node -p 'require("next/package.json").version')"; else warn "node_modules missing (npm install)"; fi
[ -f middleware.ts ] && warn "middleware.ts found: rename to proxy.ts for Next.js 16"
[ -f proxy.ts ] && ok "proxy.ts present" || warn "no proxy.ts"
if [ -f supabase/config.jsonc ]; then ok "supabase/config.jsonc"
elif [ -f supabase/config.toml ]; then ok "supabase/config.toml"
else warn "missing supabase config (run npx supabase init)"; fi
for f in .env.example supabase/seed.sql lib/database.types.ts; do
  [ -f "$f" ] && ok "$f" || warn "missing $f"
done
[ -d supabase/migrations ] && ok "migrations: $(ls supabase/migrations 2>/dev/null | wc -l | tr -d ' ') file(s)" || warn "no supabase/migrations folder"
[ -d scripts ] && ok "scripts/: $(ls scripts | tr '\n' ' ')" || warn "no scripts/ folder"
[ -f .vercel/project.json ] && ok "linked to a Vercel project" || warn "not linked to Vercel locally (optional: vercel link)"

echo
echo "== .env.local (names only, values hidden) =="
if [ -f .env.local ]; then
  for k in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY SUPABASE_SECRET_KEY NEXT_PUBLIC_SITE_URL CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_STREAM_TOKEN RESEND_API_KEY ABN_LOOKUP_GUID; do
    line=$(grep -E "^$k=" .env.local | head -1); val=${line#*=}
    if [ -z "$val" ]; then warn "$k not set"; continue; fi
    case "$k" in
      NEXT_PUBLIC_SUPABASE_URL)
        if [[ "$val" =~ ^http://(127\.0\.0\.1|localhost):54321/?$ ]]; then ok "$k = $val (local)"
        elif [[ "$val" =~ ^https://[a-z0-9]+\.supabase\.co/?$ ]]; then ok "$k = $val (cloud)"
        else fail "$k = $val (not an API URL: use http://127.0.0.1:54321 or https://<ref>.supabase.co)"; fi ;;
      NEXT_PUBLIC_SITE_URL) ok "$k = $val" ;;
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) [[ "$val" == sb_publishable_* ]] && ok "$k set (new format)" || warn "$k set but not sb_publishable_ (legacy key?)" ;;
      SUPABASE_SECRET_KEY) [[ "$val" == sb_secret_* ]] && ok "$k set (new format)" || warn "$k set but not sb_secret_ (legacy key?)" ;;
      *) ok "$k set" ;;
    esac
  done
  grep -qE '^NEXT_PUBLIC_.*(SECRET|SERVICE_ROLE)' .env.local && fail "a secret has a NEXT_PUBLIC_ prefix"
  grep -qE '^NEXT_PUBLIC_SUPABASE_ANON_KEY=' .env.local && warn "old NEXT_PUBLIC_SUPABASE_ANON_KEY still present"
else warn "no .env.local"; fi

echo
echo "== Local Supabase =="
if npx --no-install supabase --version >/dev/null 2>&1; then
  ok "supabase CLI $(npx --no-install supabase --version)"
  npx --no-install supabase status >/dev/null 2>&1 && ok "local stack running" || warn "local stack not running (npm run db:start)"
else warn "supabase CLI not installed in project (npm install -D supabase)"; fi

echo
echo "== Build check =="
npx --no-install tsc --noEmit >/dev/null 2>&1 && ok "typecheck passes" || warn "typecheck has errors (npx tsc --noEmit)"
echo
echo "Done. Paste everything above back to Claude."
