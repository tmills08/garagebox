-- Garagebox database tests (pgTAP). Run with the local stack up:  npx supabase test db
--
-- They check the security rules by pretending to be different people: "Mel" and "Dave" (two
-- signed-in users) and an anonymous visitor. Everything runs inside one transaction that is
-- rolled back at the end, so the real data is never changed.
--
-- How the pretending works: Supabase decides who you are from the login token's claims.
-- `set local role authenticated` + a `request.jwt.claims` setting with a user id is exactly what
-- the API does for a signed-in request, so auth.uid() returns that id.

begin;
create extension if not exists pgtap with schema extensions;
select plan(52);

-- ---------------------------------------------------------------------------------------------
-- Fixture: a made-up make, so the tests never clash with the real (seeded) catalogue.
-- ---------------------------------------------------------------------------------------------
insert into public.makes (name, slug) values ('Zorvex', 'zorvex-test');
insert into public.models (make_id, name, slug, vehicle_type, aliases)
  select id, 'Sprite', 'sprite', 'car', '{spritely}' from public.makes where slug = 'zorvex-test';
insert into public.model_years (model_id, year)
  select m.id, y
  from public.models m
  join public.makes mk on mk.id = m.make_id
  cross join generate_series(2012, 2016) as y
  where mk.slug = 'zorvex-test';

-- The 2014 and 2015 Sprites' ids, readable by every role in this session.
create temporary table fixture on commit drop as
  select
    max(my.id) filter (where my.year = 2014) as sprite_2014,
    max(my.id) filter (where my.year = 2015) as sprite_2015
  from public.model_years my
  join public.models m on m.id = my.model_id
  join public.makes mk on mk.id = m.make_id
  where mk.slug = 'zorvex-test';
grant select on fixture to public;

-- Creating users in auth.users fires the trigger that makes their profiles.
-- raw_user_meta_data is what the browser sent with the sign-up (or Google's profile);
-- raw_app_meta_data is set by Supabase itself and says how they signed up.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, aud, role) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'mel.test@example.com',
   '{"username":"test_mel","display_name":"Mel"}', '{"provider":"email"}',
   'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'dave.test@example.com',
   '{"full_name":"Dave Tester"}', '{"provider":"email"}', 'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'copycat.test@example.com',
   '{"username":"test_mel"}', '{"provider":"email"}', 'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000004', 'long.test@example.com',
   '{"username":"_a_long_username_20c"}', '{"provider":"email"}', 'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000005', 'sneaky.test@example.com',
   '{"username":"admin","avatar_url":"https://tracker.example/pixel.gif"}', '{"provider":"email"}',
   'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000006', 'gina.test@example.com',
   '{"full_name":"Gina Google","avatar_url":"https://lh3.googleusercontent.com/a/test-photo=s96-c"}',
   '{"provider":"google"}', 'authenticated', 'authenticated');

-- ---------------------------------------------------------------------------------------------
-- Sign-up trigger
-- ---------------------------------------------------------------------------------------------
select is(
  (select username from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'test_mel',
  'sign-up creates a profile with the username the person chose'
);
select is(
  (select username from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000002'),
  'dave_tester',
  'Google-style sign-ups get a username made from their name'
);
select matches(
  (select username from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000003'),
  '^test_mel_[0-9]{4}$',
  'a taken username gets a number added instead of failing the sign-up'
);
select is(
  (select username from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000004'),
  '_a_long_username_20c',
  'a valid chosen username is kept exactly, even at 20 characters with underscores'
);
select matches(
  (select username from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000005'),
  '^admin_[0-9]{4}$',
  'a reserved username sent straight to the API gets a number added, like a taken one'
);
select is(
  (select avatar_url from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000005'),
  null,
  'a picture address sent with an email sign-up is ignored'
);
select is(
  (select avatar_url from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000006'),
  'https://lh3.googleusercontent.com/a/test-photo=s96-c',
  'a Google sign-up keeps the Google profile photo'
);
select is(
  (select count(*)::int from public.profiles
   where is_demo and id::text like 'aaaaaaaa-0000-4000-8000-%'),
  0,
  'new accounts are never marked as demo accounts'
);

-- ---------------------------------------------------------------------------------------------
-- As Mel
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);

select isnt(
  public.save_ownership(
    p_model_year_id => (select sprite_2014 from fixture),
    p_owned_from => '2016-03-01', p_owned_until => '2021-08-01',
    p_mileage_start => 42000, p_mileage_end => 88000,
    p_rating => 4.5, p_review => 'Best car I have owned.',
    p_problem_slugs => '{rust,electrics}'
  ),
  null,
  'Mel can log a car'
);
select is(
  (select count(*)::int from public.ownership_problems op
   join public.ownerships o on o.id = op.ownership_id
   where o.user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  2,
  'her problem tags are saved with the log'
);
select throws_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2014 from fixture),
       p_owned_from => '2016-03-01', p_rating => 4.3) $$,
  '23514', null,
  'ratings must be whole or half stars'
);
select throws_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2014 from fixture),
       p_owned_from => '2099-03-01', p_rating => 4) $$,
  '22023', 'Ownership dates can''t be in the future.',
  'dates in the future are rejected'
);
select throws_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2014 from fixture),
       p_owned_from => '2010-03-01', p_rating => 4) $$,
  '22023', 'You can''t have owned a 2014 model before 2013.',
  'you cannot own a car years before it was built'
);
select throws_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2014 from fixture),
       p_owned_from => '2018-03-01', p_owned_until => '2017-01-01', p_rating => 4) $$,
  '23514', null,
  'the sold date cannot be before the bought date'
);
select lives_ok(
  $$ update public.profiles set bio = 'Miata forever'
     where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'Mel can edit her own bio'
);
select throws_ok(
  $$ update public.profiles set avatar_url = 'https://example.com/x.png'
     where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '42501', null,
  'but only the columns users are allowed to change'
);
select throws_ok(
  $$ update public.profiles set is_demo = true
     where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '42501', null,
  'users cannot label their profile a made-up demo account (only the seed script can)'
);
select throws_ok(
  $$ update public.profiles set username = 'admin'
     where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '23514', null,
  'the database refuses reserved usernames too'
);

-- Writing to the table directly (as the API allows) instead of through save_ownership.
select throws_ok(
  $$ update public.ownerships set created_at = '2099-01-01'
     where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '42501', null,
  'users cannot change when a log was created (it decides the "Recently logged" order)'
);
select throws_ok(
  $$ insert into public.ownerships (model_year_id, owned_from, rating, created_at)
     values ((select sprite_2014 from fixture), '2016-01-01', 4, '2099-01-01') $$,
  '42501', null,
  'or pick it for a new log'
);
select throws_ok(
  $$ insert into public.ownerships (model_year_id, owned_from, rating)
     values ((select sprite_2014 from fixture), '2099-01-01', 4) $$,
  '22023', 'Ownership dates can''t be in the future.',
  'the date rules also apply to logs written without save_ownership'
);
select throws_ok(
  $$ update public.ownerships set owned_from = '2001-01-01'
     where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '22023', 'You can''t have owned a 2014 model before 2013.',
  'and to edits'
);
select throws_ok(
  $$ update public.ownerships set review = '   '
     where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '23514', null,
  'a written review cannot be blank'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- As Dave, trying to mess with Mel's things
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.ownerships
   where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  1,
  'everyone can read logs'
);

update public.ownerships set rating = 1
  where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
select is(
  (select rating from public.ownerships where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  4.5,
  'Dave cannot change Mel''s rating (the update matches no rows he may touch)'
);

delete from public.ownerships where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
select is(
  (select count(*)::int from public.ownerships
   where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  1,
  'Dave cannot delete Mel''s log'
);

select throws_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2014 from fixture),
       p_owned_from => '2016-03-01', p_rating => 1, p_review => 'hacked',
       p_ownership_id => (select id from public.ownerships
                          where user_id = 'aaaaaaaa-0000-4000-8000-000000000001')) $$,
  'P0002', 'Log not found.',
  'Dave cannot edit Mel''s log through save_ownership either'
);
select throws_ok(
  $$ insert into public.ownerships (user_id, model_year_id, owned_from, rating)
     values ('aaaaaaaa-0000-4000-8000-000000000001', (select sprite_2014 from fixture),
             '2015-01-01', 1) $$,
  '42501', null,
  'Dave cannot write a log as Mel (nobody can choose a log''s user_id)'
);
select throws_ok(
  $$ insert into public.ownership_problems (ownership_id, tag_id)
     values ((select id from public.ownerships
              where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
             (select id from public.problem_tags where slug = 'gearbox')) $$,
  '42501', null,
  'Dave cannot add problem tags to Mel''s log'
);

update public.profiles set bio = 'pwned' where id = 'aaaaaaaa-0000-4000-8000-000000000001';
select is(
  (select bio from public.profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  'Miata forever',
  'Dave cannot edit Mel''s profile'
);

select throws_ok(
  $$ insert into public.makes (name, slug) values ('Hack', 'hack') $$,
  '42501', null,
  'signed-in users cannot change the car catalogue'
);

select isnt(
  public.save_ownership(
    p_model_year_id => (select sprite_2014 from fixture),
    p_owned_from => '2019-01-01', p_mileage_start => 60000,
    p_rating => 3, p_review => 'Fun but cramped.'
  ),
  null,
  'Dave can log the same car himself'
);
select lives_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2015 from fixture),
       p_owned_from => '2015-06-01', p_owned_until => '2017-01-01', p_rating => 5,
       p_problem_slugs => '{rust}') $$,
  'Dave logs a 2015 Sprite'
);
select lives_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2015 from fixture),
       p_owned_from => '2018-02-01', p_rating => 1, p_problem_slugs => '{rust}') $$,
  'and later a second 2015 Sprite'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- As an anonymous visitor
-- ---------------------------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is(
  (select count(*)::int from public.ownerships
   where model_year_id = (select sprite_2014 from fixture)),
  2,
  'visitors can read logs'
);
select throws_ok(
  $$ select public.save_ownership(p_model_year_id => (select sprite_2014 from fixture),
       p_owned_from => '2019-01-01', p_rating => 3) $$,
  '42501', null,
  'visitors cannot call save_ownership'
);
select throws_ok(
  $$ insert into public.ownerships (user_id, model_year_id, owned_from, rating)
     values ('aaaaaaaa-0000-4000-8000-000000000001', (select sprite_2014 from fixture),
             '2015-01-01', 1) $$,
  '42501', null,
  'visitors cannot write logs'
);

-- Search runs as the visitor too.
select is(
  (select model_name from public.search_vehicles('spritely') where kind = 'model' limit 1),
  'Sprite',
  'search finds a model by its nickname'
);
select is(
  (select year::int from public.search_vehicles('zorvex sprite 2014')
   where kind = 'model_year' limit 1),
  2014,
  'a year in the query finds that model-year'
);
select is_empty(
  $$ select * from public.search_vehicles('2014') $$,
  'a year on its own matches nothing'
);
reset role;

-- ---------------------------------------------------------------------------------------------
-- Stats kept up to date by the trigger (two ratings: Mel 4.5, Dave 3)
-- ---------------------------------------------------------------------------------------------
select is(
  (select rating_count from public.model_years where id = (select sprite_2014 from fixture)),
  2,
  'rating count goes up with each log'
);
select is(
  (select rating_avg from public.model_years where id = (select sprite_2014 from fixture)),
  3.75,
  'average rating is recalculated'
);
select is(
  (select review_count from public.model_years where id = (select sprite_2014 from fixture)),
  2,
  'review count counts logs with written reviews'
);
select is(
  (select rating_score from public.model_years where id = (select sprite_2014 from fixture)),
  3.375,
  'the weighted score pulls a small sample towards 3 stars'
);
select is(
  (select report_count::int from public.model_year_problem_counts
   where model_year_id = (select sprite_2014 from fixture) and slug = 'rust'),
  1,
  'problem counts show how many owners reported each problem'
);

-- Dave's two 2015 Sprites (5 stars and 1 star) are one owner, so one vote: the average, 3.
select is(
  (select rating_count from public.model_years where id = (select sprite_2015 from fixture)),
  1,
  'two logs of the same model-year by one owner count as one vote'
);
select is(
  (select rating_avg from public.model_years where id = (select sprite_2015 from fixture)),
  3.00,
  'and that vote is the average of their ratings'
);
select results_eq(
  $$ select rating::text, rating_count from public.model_year_rating_counts
     where model_year_id = (select sprite_2015 from fixture) $$,
  $$ values ('3.0', 1) $$,
  'the rating chart counts one vote per owner as well'
);
select is(
  (select report_count::int from public.model_year_problem_counts
   where model_year_id = (select sprite_2015 from fixture) and slug = 'rust'),
  1,
  'a problem reported on both of one owner''s cars counts as one owner'
);

-- ---------------------------------------------------------------------------------------------
-- Mel deletes her log: the stats and her problem tags go with it
-- ---------------------------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
delete from public.ownerships where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
reset role;

select is(
  (select rating_count from public.model_years where id = (select sprite_2014 from fixture)),
  1,
  'deleting a log updates the stats'
);
select is(
  (select rating_avg from public.model_years where id = (select sprite_2014 from fixture)),
  3.00,
  'and the average'
);
select is(
  (select count(*)::int from public.ownership_problems op
   where not exists (select 1 from public.ownerships o where o.id = op.ownership_id)),
  0,
  'no orphaned problem tags are left behind'
);

select * from finish();
rollback;
