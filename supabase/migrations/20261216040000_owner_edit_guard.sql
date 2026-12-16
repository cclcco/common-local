-- Owners can update their own listing (RLS allows it), but only the details they
-- know best. Name, category, location, tier, status and ownership stay with Common Local.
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

create trigger businesses_protect_fields
  before update on public.businesses
  for each row execute function public.protect_business_fields();
