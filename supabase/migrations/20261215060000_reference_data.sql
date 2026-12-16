-- Reference data every environment needs, production included.
-- Before this, it lived only in seed.sql, which production never runs.
-- Safe to run on a database that already has these rows (staging).

-- Port Hedland. Not live: flip is_live to true on launch day.
insert into public.towns (id, name, slug, state, is_live)
values ('00000000-0000-0000-0000-000000000001', 'Port Hedland', 'port-hedland', 'WA', false)
on conflict (slug) do nothing;

insert into public.postcodes (town_id, postcode, suburb)
select t.id, v.postcode, v.suburb
from public.towns t
cross join (values
  ('6721', 'Port Hedland'),
  ('6722', 'South Hedland'),
  ('6721', 'Wedgefield')
) as v(postcode, suburb)
where t.slug = 'port-hedland'
on conflict (postcode, suburb) do nothing;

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
  ('Community group', 'community-group', 10)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

-- The five locality tiers, 5 = most local.
insert into public.ownership_tiers (id, name, description) values
  (5, 'Dead Set Local', 'Owned and run by people who live in town'),
  (4, 'Pilbara Local',  'Owned in the region, not in town'),
  (3, 'Local Stake',    'Part-owned locally or a local franchise'),
  (2, 'Local Branch',   'Owned elsewhere, here year-round'),
  (1, 'Serves Hedland', 'Based outside the region, long-standing service here')
on conflict (id) do update set name = excluded.name, description = excluded.description;
