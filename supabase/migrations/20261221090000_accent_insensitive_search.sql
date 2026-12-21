-- QA PUB-06: "cafe" should find "Café". Search ignores accents and capitals.
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- unaccent() isn't marked immutable, so a generated column can't call it directly.
create or replace function public.immutable_unaccent(value text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, value)
$$;

-- Name and description, lower case, accents removed. Kept up to date by Postgres.
alter table public.businesses
  add column if not exists search_text text
  generated always as (
    lower(public.immutable_unaccent(coalesce(name, '') || ' ' || coalesce(description, '')))
  ) stored;

create index if not exists businesses_search_text_trgm
  on public.businesses using gin (search_text extensions.gin_trgm_ops);
