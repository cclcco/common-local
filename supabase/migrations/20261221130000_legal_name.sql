-- Trading name and legal name. name stays the trading name people know ("Carter and Co").
-- legal_name is the registered name when it's different ("Carter Consolidated Investments").
alter table public.businesses add column if not exists legal_name text;

alter table public.businesses
  drop constraint if exists businesses_legal_name_length,
  add constraint businesses_legal_name_length check (char_length(legal_name) <= 160);

-- Search finds a business by either name. A generated column can't be changed, so rebuild it.
drop index if exists public.businesses_search_text_trgm;
alter table public.businesses drop column if exists search_text;
alter table public.businesses
  add column search_text text
  generated always as (
    lower(public.immutable_unaccent(
      coalesce(name, '') || ' ' || coalesce(legal_name, '') || ' ' || coalesce(description, '')
    ))
  ) stored;
create index businesses_search_text_trgm
  on public.businesses using gin (search_text extensions.gin_trgm_ops);

-- The legal name goes with the ABN, so owners can't change it.
create or replace function public.protect_business_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Admins, and server jobs without a signed-in user, can change anything.
  if (select auth.uid()) is null or public.is_admin() then
    return new;
  end if;

  if new.town_id is distinct from old.town_id
     or new.name is distinct from old.name
     or new.legal_name is distinct from old.legal_name
     or new.slug is distinct from old.slug
     or new.category_id is distinct from old.category_id
     or new.suburb is distinct from old.suburb
     or new.other_suburbs is distinct from old.other_suburbs
     or new.other_locations is distinct from old.other_locations
     or new.postcode_id is distinct from old.postcode_id
     or new.abn is distinct from old.abn
     or new.listing_type is distinct from old.listing_type
     or new.status is distinct from old.status
     or new.tier_id is distinct from old.tier_id
     or new.owner_id is distinct from old.owner_id
     or new.source is distinct from old.source
     or new.source_detail is distinct from old.source_detail
     or new.source_url is distinct from old.source_url
     or new.possible_duplicate_of is distinct from old.possible_duplicate_of
     or new.created_at is distinct from old.created_at then
    raise exception 'Only Common Local can change the name, category, location, ABN, tier or status of a listing';
  end if;

  -- The owner has just looked over their details.
  new.last_checked_at := now();
  return new;
end;
$$;
