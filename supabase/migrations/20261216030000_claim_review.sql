-- Admins approve or reject claims. Each runs as one transaction, so a listing
-- never ends up half approved.

alter table public.claims add column contact_email text;

create or replace function public.approve_claim(
  p_claim_id uuid,
  p_tier_id smallint,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.claims;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review claims';
  end if;

  select * into c from public.claims where id = p_claim_id for update;
  if c.id is null or c.status <> 'pending' then
    raise exception 'This claim is not waiting for review';
  end if;

  if not exists (select 1 from public.ownership_tiers where id = p_tier_id) then
    raise exception 'Pick a tier';
  end if;

  -- The listing becomes owner approved, owned by the claimant, with the tier.
  update public.businesses
     set owner_id = c.user_id,
         listing_type = 'owner_approved',
         tier_id = p_tier_id,
         last_checked_at = now()
   where id = c.business_id
     and listing_type = 'community';
  if not found then
    raise exception 'This listing already has an owner';
  end if;

  update public.claims
     set status = 'approved',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = nullif(trim(coalesce(p_note, '')), '')
   where id = c.id;

  -- Anyone else waiting on the same listing is turned down.
  update public.claims
     set status = 'rejected',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = 'Another claim for this listing was approved'
   where business_id = c.business_id
     and status = 'pending';

  -- Residents who now own a listing become owners. Admins stay admins.
  update public.profiles set role = 'owner' where id = c.user_id and role = 'resident';

  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values
    (auth.uid(), 'claim.approve', 'claims', c.id, jsonb_build_object('tier_id', p_tier_id)),
    (auth.uid(), 'listing.owner_approved', 'businesses', c.business_id,
     jsonb_build_object('owner_id', c.user_id, 'tier_id', p_tier_id));
end;
$$;

create or replace function public.reject_claim(
  p_claim_id uuid,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can review claims';
  end if;

  update public.claims
     set status = 'rejected',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = nullif(trim(coalesce(p_note, '')), '')
   where id = p_claim_id
     and status = 'pending';
  if not found then
    raise exception 'This claim is not waiting for review';
  end if;

  insert into public.audit_log (actor_id, action, target_table, target_id)
  values (auth.uid(), 'claim.reject', 'claims', p_claim_id);
end;
$$;

revoke all on function public.approve_claim(uuid, smallint, text) from public;
revoke all on function public.reject_claim(uuid, text) from public;
grant execute on function public.approve_claim(uuid, smallint, text) to authenticated;
grant execute on function public.reject_claim(uuid, text) to authenticated;
