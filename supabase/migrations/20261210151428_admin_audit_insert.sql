-- Admins can add audit entries, only in their own name.
create policy "admins write audit log" on public.audit_log
  for insert with check (public.is_admin() and actor_id = (select auth.uid()));