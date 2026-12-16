-- Common Local: initial schema
-- Towns, postcodes, categories, ownership tiers, businesses (listings),
-- service areas, profiles, claims, edit requests, reports and the audit log,
-- with row-level security on every table.

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.listing_type   as enum ('community', 'owner_approved');
create type public.listing_status as enum ('draft', 'published', 'hidden', 'closed');
create type public.listing_source as enum ('owner', 'public', 'facebook_group', 'admin');
create type public.user_role      as enum ('resident', 'owner', 'admin');
create type public.request_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Places and lookups
-- ---------------------------------------------------------------------------

create table public.towns (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  state       text not null default 'WA',
  is_live     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.postcodes (
  id        uuid primary key default gen_random_uuid(),
  town_id   uuid not null references public.towns (id) on delete cascade,
  postcode  text not null check (postcode ~ '^[0-9]{4}$'),
  suburb    text not null,
  unique (postcode, suburb)
);
create index postcodes_town_id_idx on public.postcodes (town_id);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  parent_id   uuid references public.categories (id) on delete set null,
  sort_order  int not null default 0
);

-- The five-tier ownership classification. Names and rules come from the spec.
create table public.ownership_tiers (
  id           smallint primary key,
  name         text not null unique,
  description  text
);

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text,
  role          public.user_role not null default 'resident',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- A profile row for every new sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- True when the signed-in user is an admin. Used by RLS policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Only admins (or server code using the secret key) can change a role.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and (select auth.uid()) is not null
     and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------------
-- Listings
-- ---------------------------------------------------------------------------

create table public.businesses (
  id                    uuid primary key default gen_random_uuid(),
  town_id               uuid not null references public.towns (id),
  name                  text not null,
  slug                  text not null,
  category_id           uuid references public.categories (id) on delete set null,
  suburb                text,
  postcode_id           uuid references public.postcodes (id) on delete set null,
  address               text,
  phone                 text,
  email                 text,
  website               text,
  facebook_url          text,
  instagram_url         text,
  abn                   text check (abn is null or abn ~ '^[0-9]{11}$'),
  premise_type          text,                 -- shopfront, home-based, mobile, online
  description           text,
  hours                 text,
  listing_type          public.listing_type   not null default 'community',
  status                public.listing_status not null default 'published',
  tier_id               smallint references public.ownership_tiers (id),
  owner_id              uuid references public.profiles (id) on delete set null,
  source                public.listing_source not null default 'public',
  source_detail         text,                 -- e.g. "Public source A", group name
  source_url            text,
  last_checked_at       timestamptz,
  possible_duplicate_of uuid references public.businesses (id) on delete set null,
  video_uid             text,                 -- Cloudflare Stream id
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (town_id, slug),
  -- One owner account per business: an owner_approved listing must have an owner.
  check (listing_type = 'community' or owner_id is not null)
);

create index businesses_town_status_idx on public.businesses (town_id, status);
create index businesses_category_idx    on public.businesses (category_id);
create index businesses_owner_idx       on public.businesses (owner_id);
create index businesses_last_checked_idx on public.businesses (last_checked_at);
create index businesses_name_trgm_idx   on public.businesses using gin (name extensions.gin_trgm_ops);
create index businesses_phone_idx       on public.businesses (phone);
create index businesses_abn_idx         on public.businesses (abn);

create trigger businesses_set_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

-- Postcodes a business serves beyond its own suburb.
create table public.business_service_areas (
  business_id  uuid not null references public.businesses (id) on delete cascade,
  postcode_id  uuid not null references public.postcodes (id) on delete cascade,
  primary key (business_id, postcode_id)
);

-- ---------------------------------------------------------------------------
-- Workflows
-- ---------------------------------------------------------------------------

create table public.claims (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  status       public.request_status not null default 'pending',
  evidence     text,
  reviewed_by  uuid references public.profiles (id),
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index claims_status_idx on public.claims (status);
-- Only one open claim per person per business.
create unique index claims_one_pending_idx
  on public.claims (business_id, user_id) where status = 'pending';

create table public.edit_requests (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses (id) on delete cascade,
  submitted_by  uuid references public.profiles (id) on delete set null,
  changes       jsonb not null,
  note          text,
  status        public.request_status not null default 'pending',
  reviewed_by   uuid references public.profiles (id),
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index edit_requests_status_idx on public.edit_requests (status);

-- "Phone reported dead", "closed down", wrong details.
create table public.reports (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses (id) on delete cascade,
  reported_by  uuid references public.profiles (id) on delete set null,
  reason       text not null check (reason in ('phone_dead', 'closed', 'wrong_details', 'duplicate', 'other')),
  note         text,
  resolved     boolean not null default false,
  created_at   timestamptz not null default now()
);
create index reports_open_idx on public.reports (business_id) where not resolved;

create table public.audit_log (
  id            bigint generated always as identity primary key,
  actor_id      uuid references public.profiles (id) on delete set null,
  action        text not null,               -- e.g. 'claim.approve', 'listing.merge'
  target_table  text not null,
  target_id     uuid,
  details       jsonb,
  at            timestamptz not null default now()
);
create index audit_log_target_idx on public.audit_log (target_table, target_id);

-- ---------------------------------------------------------------------------
-- Admin listing view: everything the "All listings" page shows, with flags
-- ---------------------------------------------------------------------------

create view public.admin_listings
with (security_invoker = true)
as
select
  b.id,
  b.town_id,
  b.name,
  b.slug,
  b.suburb,
  b.phone,
  b.abn,
  c.name                                            as category,
  b.listing_type,
  b.status,
  t.name                                            as tier,
  b.source,
  b.source_detail,
  b.last_checked_at,
  b.possible_duplicate_of is not null               as is_possible_duplicate,
  exists (select 1 from public.reports r
          where r.business_id = b.id and not r.resolved) as is_reported,
  (b.last_checked_at is null
     or b.last_checked_at < now() - interval '12 months') as is_stale,
  b.updated_at
from public.businesses b
left join public.categories c on c.id = b.category_id
left join public.ownership_tiers t on t.id = b.tier_id;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.towns                  enable row level security;
alter table public.postcodes              enable row level security;
alter table public.categories             enable row level security;
alter table public.ownership_tiers        enable row level security;
alter table public.profiles               enable row level security;
alter table public.businesses             enable row level security;
alter table public.business_service_areas enable row level security;
alter table public.claims                 enable row level security;
alter table public.edit_requests          enable row level security;
alter table public.reports                enable row level security;
alter table public.audit_log              enable row level security;

-- Lookups: everyone reads, admins write.
create policy "lookups readable" on public.towns           for select using (true);
create policy "lookups readable" on public.postcodes       for select using (true);
create policy "lookups readable" on public.categories      for select using (true);
create policy "lookups readable" on public.ownership_tiers for select using (true);
create policy "admins manage"    on public.towns           for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage"    on public.postcodes       for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage"    on public.categories      for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage"    on public.ownership_tiers for all using (public.is_admin()) with check (public.is_admin());

-- Profiles: you read and edit your own (not your role); admins see everyone.
create policy "own profile readable" on public.profiles
  for select using (id = (select auth.uid()) or public.is_admin());
create policy "own profile editable" on public.profiles
  for update using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy "admins manage profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Listings: the public sees published ones; owners see and edit their own; admins everything.
create policy "published listings readable" on public.businesses
  for select using (status = 'published' or owner_id = (select auth.uid()) or public.is_admin());
create policy "owners edit own listing" on public.businesses
  for update using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and listing_type = 'owner_approved');
create policy "admins manage listings" on public.businesses
  for all using (public.is_admin()) with check (public.is_admin());

create policy "service areas readable" on public.business_service_areas
  for select using (true);
create policy "owners manage own service areas" on public.business_service_areas
  for all using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "admins manage service areas" on public.business_service_areas
  for all using (public.is_admin()) with check (public.is_admin());

-- Claims, edit requests, reports: signed-in users create and see their own; admins review.
create policy "own claims" on public.claims
  for select using (user_id = (select auth.uid()) or public.is_admin());
create policy "create own claim" on public.claims
  for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');
create policy "admins review claims" on public.claims
  for update using (public.is_admin()) with check (public.is_admin());

create policy "own edit requests" on public.edit_requests
  for select using (submitted_by = (select auth.uid()) or public.is_admin());
create policy "create edit request" on public.edit_requests
  for insert to authenticated with check (submitted_by = (select auth.uid()) and status = 'pending');
create policy "admins review edit requests" on public.edit_requests
  for update using (public.is_admin()) with check (public.is_admin());

create policy "create report" on public.reports
  for insert to authenticated with check (reported_by = (select auth.uid()));
create policy "admins manage reports" on public.reports
  for all using (public.is_admin()) with check (public.is_admin());

-- Audit log: admins read; rows are written by server code with the secret key.
create policy "admins read audit log" on public.audit_log
  for select using (public.is_admin());

-- The admin view is for signed-in staff only.
revoke all on public.admin_listings from anon;
