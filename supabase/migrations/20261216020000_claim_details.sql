-- Claims: what the owner tells us, so an admin can verify them.
alter table public.claims
  add column contact_name      text,
  add column contact_phone     text,
  add column role              text check (role in ('owner', 'manager', 'authorised')),
  add column abn               text check (abn ~ '^[0-9]{11}$'),
  add column requested_tier_id smallint references public.ownership_tiers (id),
  add column review_note       text;

-- Only published community listings can be claimed. Owner-approved ones already have an owner.
drop policy "create own claim" on public.claims;
create policy "create own claim" on public.claims
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1 from public.businesses b
      where b.id = business_id
        and b.status = 'published'
        and b.listing_type = 'community'
    )
  );
