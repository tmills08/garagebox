-- =============================================================================
-- 3. Ownerships: "I owned a 2014 Mazda MX-5 from 2016 to 2021, here's my review"
-- =============================================================================
-- An ownership is one log entry: which model-year, when, the mileage, a star rating, a written
-- review and any problems. One person can log the same model-year more than once (two MX-5s).
--
-- Designed so later features slot in without rewrites:
--   comments / likes   -> new tables referencing ownerships.id
--   running costs      -> ownership_costs (ownership_id, date, category, amount)
--   UK plate lookup    -> a nullable registration / vehicle column on ownerships
--   lists              -> list_items referencing model_years.id

-- Problem tags are a fixed list (reference data), so they're created here rather than in a seed.
create table public.problem_tags (
  id bigint generated always as identity primary key,
  slug text not null unique,
  label text not null,
  sort_order smallint not null default 0
);

insert into public.problem_tags (slug, label, sort_order) values
  ('engine', 'Engine', 10),
  ('gearbox', 'Gearbox / transmission', 20),
  ('clutch', 'Clutch', 30),
  ('electrics', 'Electrics', 40),
  ('rust', 'Rust', 50),
  ('suspension', 'Suspension', 60),
  ('brakes', 'Brakes', 70),
  ('steering', 'Steering', 80),
  ('cooling', 'Cooling system', 90),
  ('turbo', 'Turbo', 100),
  ('timing', 'Timing belt / chain', 110),
  ('head-gasket', 'Head gasket', 120),
  ('oil-consumption', 'Oil consumption', 130),
  ('exhaust', 'Exhaust / emissions', 140),
  ('fuel-system', 'Fuel system', 150),
  ('air-con', 'Air conditioning', 160),
  ('infotainment', 'Infotainment', 170),
  ('interior', 'Interior trim', 180),
  ('leaks', 'Water leaks', 190),
  ('paint', 'Paint / bodywork', 200),
  ('sensors', 'Sensors / warning lights', 210),
  ('battery', 'Hybrid / EV battery', 220);

create table public.ownerships (
  id uuid primary key default gen_random_uuid(),
  -- Always whoever is signed in: users can't fill this in themselves (see the grants at the
  -- bottom), and RLS double-checks it.
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  model_year_id bigint not null references public.model_years (id) on delete restrict,
  owned_from date not null,              -- the app stores the 1st of the month you picked
  owned_until date,                      -- null = "I still own it"
  mileage_start integer check (mileage_start between 0 and 2000000),  -- odometer when bought (miles)
  mileage_end integer check (mileage_end between 0 and 2000000),      -- when sold, or latest reading
  -- 1 to 5 stars in half-star steps: 1, 1.5, 2 ... 5
  rating numeric(2, 1) not null check (rating between 1 and 5 and rating * 2 = floor(rating * 2)),
  -- null = a rating without a written review. Never blank: the app turns "   " into null.
  review text check (char_length(review) <= 10000 and btrim(review) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ownerships_dates_in_order check (owned_until is null or owned_until >= owned_from),
  constraint ownerships_mileage_in_order check (
    mileage_start is null or mileage_end is null or mileage_end >= mileage_start
  )
);

comment on table public.ownerships is 'One logged car: a user''s ownership of a model-year, with rating and review.';

create index ownerships_model_year_id_created_at_idx on public.ownerships (model_year_id, created_at desc);
create index ownerships_user_id_owned_from_idx on public.ownerships (user_id, owned_from desc);
create index ownerships_created_at_idx on public.ownerships (created_at desc);

create trigger ownerships_set_updated_at
  before update on public.ownerships
  for each row execute function public.set_updated_at();

-- Date rules that hold however a log is written: through the app (save_ownership), a script,
-- or someone calling the API directly with their own login. The messages are shown to people.
create or replace function public.ownerships_check_dates()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  vehicle_year smallint;
begin
  if new.owned_from > current_date or new.owned_until > current_date then
    raise exception 'Ownership dates can''t be in the future.' using errcode = '22023';
  end if;

  -- A 2014 model can go on sale during 2013, so a year early is fine; earlier than that isn't.
  select my.year into vehicle_year from public.model_years my where my.id = new.model_year_id;
  if new.owned_from < make_date(vehicle_year - 1, 1, 1) then
    raise exception 'You can''t have owned a % model before %.', vehicle_year, vehicle_year - 1
      using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger ownerships_check_dates
  before insert or update of model_year_id, owned_from, owned_until on public.ownerships
  for each row execute function public.ownerships_check_dates();

-- Which problems an owner ran into. A join table: one row per (ownership, tag).
create table public.ownership_problems (
  ownership_id uuid not null references public.ownerships (id) on delete cascade,
  tag_id bigint not null references public.problem_tags (id) on delete cascade,
  primary key (ownership_id, tag_id)
);

create index ownership_problems_tag_id_idx on public.ownership_problems (tag_id);

-- -----------------------------------------------------------------------------
-- Stats on each model-year (average rating, number of owners...)
-- -----------------------------------------------------------------------------
-- Instead of re-counting every review on every page view, each model-year row stores its stats,
-- and a trigger recalculates them whenever a log for that model-year is added, edited or deleted.
-- One vote per owner: someone who logged two 2014 MX-5s counts once, with the average of their
-- two ratings, so nobody can push a car up the rankings by logging it over and over.
alter table public.model_years
  add column rating_count integer not null default 0,   -- owners who rated it (one vote each)
  add column rating_avg numeric(3, 2),                  -- the average of those votes
  add column owner_count integer not null default 0,    -- different people who logged it
  add column review_count integer not null default 0,   -- logs with a written review
  -- Used to rank "highest rated": a weighted average that pretends every car starts with two
  -- 3-star ratings, so one lone 5-star review can't beat twenty 4.5-star ones.
  add column rating_score numeric(4, 3) generated always as (
    (coalesce(rating_avg, 0) * rating_count + 6) / (rating_count + 2)
  ) stored;

create index model_years_rating_score_idx on public.model_years (rating_score desc) where rating_count > 0;

create or replace function public.refresh_model_year_stats(target_model_year_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Lock the row first so two people saving at the same moment queue up rather than
  -- overwriting each other's counts.
  perform 1 from public.model_years where id = target_model_year_id for update;

  -- Every log has a rating, so today the number of votes equals the number of owners. They're
  -- separate columns so that ratings could become optional later without changing the pages.
  update public.model_years
  set (rating_count, rating_avg, owner_count, review_count) = (
    select
      count(per_owner.rating)::integer,
      round(avg(per_owner.rating), 2),
      count(*)::integer,
      coalesce(sum(per_owner.reviews), 0)::integer
    from (
      select o.user_id, avg(o.rating) as rating, count(o.review) as reviews
      from public.ownerships o
      where o.model_year_id = target_model_year_id
      group by o.user_id
    ) per_owner
  )
  where id = target_model_year_id;
end;
$$;

create or replace function public.ownerships_refresh_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_model_year_stats(old.model_year_id);
  elsif tg_op = 'INSERT' then
    perform public.refresh_model_year_stats(new.model_year_id);
  else
    perform public.refresh_model_year_stats(new.model_year_id);
    if old.model_year_id <> new.model_year_id then
      perform public.refresh_model_year_stats(old.model_year_id);
    end if;
  end if;
  return null;
end;
$$;

create trigger ownerships_refresh_stats
  after insert or update or delete on public.ownerships
  for each row execute function public.ownerships_refresh_stats();

revoke execute on function public.refresh_model_year_stats(bigint) from public, anon, authenticated;
revoke execute on function public.ownerships_refresh_stats() from public, anon, authenticated;
revoke execute on function public.ownerships_check_dates() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Row-level security: everyone can read logs, only the owner can change them
-- -----------------------------------------------------------------------------
alter table public.problem_tags enable row level security;
alter table public.ownerships enable row level security;
alter table public.ownership_problems enable row level security;

create policy "Anyone can read problem tags" on public.problem_tags
  for select to anon, authenticated using (true);

create policy "Anyone can read ownership logs" on public.ownerships
  for select to anon, authenticated using (true);

create policy "Users can log their own cars" on public.ownerships
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit their own logs" on public.ownerships
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own logs" on public.ownerships
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Anyone can read reported problems" on public.ownership_problems
  for select to anon, authenticated using (true);

create policy "Users can tag problems on their own logs" on public.ownership_problems
  for insert to authenticated
  with check (exists (
    select 1 from public.ownerships o
    where o.id = ownership_id and o.user_id = (select auth.uid())
  ));

create policy "Users can remove problems from their own logs" on public.ownership_problems
  for delete to authenticated
  using (exists (
    select 1 from public.ownerships o
    where o.id = ownership_id and o.user_id = (select auth.uid())
  ));

revoke all on public.problem_tags, public.ownerships, public.ownership_problems from anon, authenticated;
grant select on public.problem_tags, public.ownerships, public.ownership_problems to anon, authenticated;
-- Signed-in users may write only the parts of a log they fill in on the form. The database sets
-- the rest: id, user_id (always you), created_at (it decides the "Recently logged" order, so
-- nobody can pin their log to the top) and updated_at.
grant insert (model_year_id, owned_from, owned_until, mileage_start, mileage_end, rating, review),
      update (model_year_id, owned_from, owned_until, mileage_start, mileage_end, rating, review)
  on public.ownerships to authenticated;
grant delete on public.ownerships to authenticated;
grant insert, delete on public.ownership_problems to authenticated;
grant all on public.problem_tags, public.ownerships, public.ownership_problems to service_role;
