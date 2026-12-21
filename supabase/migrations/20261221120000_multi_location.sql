-- Businesses with more than one location.
-- suburb stays the main location in the town. other_suburbs are more branches in the same town
-- (they count for the suburb filter). other_locations are places outside the town (shown only).
alter table public.businesses
  add column if not exists other_suburbs text[] not null default '{}',
  add column if not exists other_locations text[] not null default '{}';

alter table public.businesses
  drop constraint if exists businesses_other_suburbs_size,
  add constraint businesses_other_suburbs_size check (cardinality(other_suburbs) <= 10),
  drop constraint if exists businesses_other_locations_size,
  add constraint businesses_other_locations_size check (cardinality(other_locations) <= 30);

-- Every suburb in the town the business is in, for the suburb filter.
alter table public.businesses
  add column if not exists all_suburbs text[]
  generated always as (
    case when suburb is null then other_suburbs else array_prepend(suburb, other_suburbs) end
  ) stored;

create index if not exists businesses_all_suburbs_gin on public.businesses using gin (all_suburbs);

-- Locations are evidence for the locality tier, so owners can't change them.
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
