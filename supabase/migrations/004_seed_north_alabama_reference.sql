-- 004_seed_north_alabama_reference.sql
-- Reference data ONLY: real North Alabama cities and standard childcare categories.
-- No businesses, reviews, ratings, licensing, or availability are seeded.

insert into public.cities (name, slug, county, state, sort_order) values
  ('Huntsville',         'huntsville',         'Madison County',  'AL', 1),
  ('Madison',            'madison',            'Madison County',  'AL', 2),
  ('Athens',             'athens',             'Limestone County','AL', 3),
  ('Decatur',            'decatur',            'Morgan County',   'AL', 4),
  ('Harvest',            'harvest',            'Madison County',  'AL', 5),
  ('Meridianville',      'meridianville',      'Madison County',  'AL', 6),
  ('New Market',         'new-market',         'Madison County',  'AL', 7),
  ('Owens Cross Roads',  'owens-cross-roads',  'Madison County',  'AL', 8),
  ('Hazel Green',        'hazel-green',        'Madison County',  'AL', 9),
  ('Scottsboro',         'scottsboro',         'Jackson County',  'AL', 10),
  ('Cullman',            'cullman',            'Cullman County',  'AL', 11),
  ('Gurley',             'gurley',             'Madison County',  'AL', 12)
on conflict (slug) do nothing;

insert into public.categories (name, slug, sort_order) values
  ('Daycare Centers',   'daycare-centers',   1),
  ('Preschools',        'preschools',        2),
  ('In-Home Care',      'in-home-care',      3),
  ('Montessori',        'montessori',        4),
  ('After-School Care', 'after-school-care', 5),
  ('Summer Camps',      'summer-camps',      6),
  ('Faith-Based Care',  'faith-based-care',  7),
  ('Drop-In Care',      'drop-in-care',      8)
on conflict (slug) do nothing;
