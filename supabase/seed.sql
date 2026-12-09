-- Common Local: local and staging seed data. FICTIONAL ONLY.
-- Real listings (the Facebook capture) never go in this file.
-- Loaded by `npx supabase db reset`.

-- Town and postcodes -------------------------------------------------------

insert into public.towns (id, name, slug, state, is_live) values
  ('00000000-0000-0000-0000-000000000001', 'Port Hedland', 'port-hedland', 'WA', true);

insert into public.postcodes (town_id, postcode, suburb) values
  ('00000000-0000-0000-0000-000000000001', '6721', 'Port Hedland'),
  ('00000000-0000-0000-0000-000000000001', '6722', 'South Hedland'),
  ('00000000-0000-0000-0000-000000000001', '6721', 'Wedgefield');

-- Categories -----------------------------------------------------------------

insert into public.categories (name, slug, sort_order) values
  ('Trades',          'trades',          1),
  ('Mechanic',        'mechanic',        2),
  ('Electrician',     'electrician',     3),
  ('Earthworks',      'earthworks',      4),
  ('Food & drink',    'food-drink',      5),
  ('Café',            'cafe',            6),
  ('Hair & beauty',   'hair-beauty',     7),
  ('Health',          'health',          8),
  ('Retail',          'retail',          9),
  ('Community group', 'community-group', 10);

-- Ownership tiers ------------------------------------------------------------
-- Placeholder names except the two in the wireframes. Replace with the
-- five tiers from the spec before launch.

insert into public.ownership_tiers (id, name, description) values
  (5, 'Dead Set Local',  'Owner lives local and the business is registered local'),
  (4, 'Tier 4 (TBC)',    null),
  (3, 'Tier 3 (TBC)',    null),
  (2, 'Tier 2 (TBC)',    null),
  (1, 'Serves Hedland',  'Based elsewhere but serves the town');

-- The five QA listings -------------------------------------------------------

insert into public.businesses
  (town_id, name, slug, category_id, suburb, phone, listing_type, status, source, source_detail, last_checked_at)
select
  '00000000-0000-0000-0000-000000000001', v.name, v.slug,
  (select id from public.categories where slug = v.cat),
  v.suburb, v.phone, 'community', 'published', v.source::public.listing_source, v.detail, v.checked
from (values
  ('Test Cakes Co',            'test-cakes-co',            'cafe',        'South Hedland', '0400 000 001', 'public',         'Public source A', now() - interval '2 months'),
  ('Test Edit Case Pty Ltd',   'test-edit-case',           'mechanic',    'Wedgefield',    '0400 000 002', 'public',         'Public source B', now() - interval '14 months'),
  ('Test Sparks Electrical',   'test-sparks-electrical',   'electrician', 'Port Hedland',  '0400 000 003', 'facebook_group', 'Facebook groups', now() - interval '1 month'),
  ('Test Dirt Movers',         'test-dirt-movers',         'earthworks',  'Wedgefield',    '0400 000 004', 'public',         'Public source A', now() - interval '3 weeks'),
  ('Test Cuts Hair',           'test-cuts-hair',           'hair-beauty', 'South Hedland', '0400 000 005', 'public',         'Public source A', null)
) as v(name, slug, cat, suburb, phone, source, detail, checked);

-- A possible duplicate of Test Cakes Co, and a report on Test Sparks Electrical
insert into public.businesses
  (town_id, name, slug, category_id, suburb, listing_type, status, source, source_detail, last_checked_at, possible_duplicate_of)
select '00000000-0000-0000-0000-000000000001', 'Test Cakes Company', 'test-cakes-company',
       (select id from public.categories where slug = 'cafe'), 'South Hedland', 'community', 'published', 'public', 'Public source B',
       now() - interval '5 months', (select id from public.businesses where slug = 'test-cakes-co');

insert into public.reports (business_id, reason, note)
select id, 'phone_dead', 'QA: phone reported dead' from public.businesses where slug = 'test-sparks-electrical';

-- 300 generated listings so search, filters and pagination have something to page through
insert into public.businesses
  (town_id, name, slug, category_id, suburb, listing_type, status, source, source_detail, last_checked_at)
select
  '00000000-0000-0000-0000-000000000001',
  'Sample Business ' || n,
  'sample-business-' || n,
  (select id from public.categories order by sort_order offset (n % 10) limit 1),
  (array['Port Hedland', 'South Hedland', 'Wedgefield'])[1 + n % 3],
  'community',
  case when n % 40 = 0 then 'closed'::public.listing_status else 'published'::public.listing_status end,
  (array['public', 'facebook_group', 'admin'])[1 + n % 3]::public.listing_source,
  'Generated',
  now() - (n % 20) * interval '1 month'
from generate_series(1, 300) as n;
