-- Anyone can report a problem with a published listing, signed in or not.
-- Reports go through this function so the rules live in one place;
-- visitors still can't read, change or delete reports (admins only).
create or replace function public.submit_report(
  p_business_id uuid,
  p_reason text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_reason not in ('phone_dead', 'closed', 'wrong_details', 'duplicate', 'other') then
    raise exception 'invalid reason';
  end if;

  if not exists (
    select 1 from public.businesses where id = p_business_id and status = 'published'
  ) then
    raise exception 'listing not found';
  end if;

  -- Cap open reports per listing, so a script can't flood one listing.
  if (select count(*) from public.reports
      where business_id = p_business_id and not resolved) >= 25 then
    return;
  end if;

  insert into public.reports (business_id, reported_by, reason, note)
  values (
    p_business_id,
    auth.uid(), -- null for visitors who aren't signed in
    p_reason,
    nullif(left(trim(coalesce(p_note, '')), 500), '')
  );
end;
$$;

revoke all on function public.submit_report(uuid, text, text) from public;
grant execute on function public.submit_report(uuid, text, text) to anon, authenticated;
