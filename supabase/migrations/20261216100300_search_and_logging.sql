-- =============================================================================
-- 4. Database functions the app calls (search, saving a log) and read-only views
-- =============================================================================

-- -----------------------------------------------------------------------------
-- model_year_details: one flat row per model-year with its make, model and stats.
-- Handy for vehicle pages, cards and the "highest rated" list.
-- security_invoker = on means the view obeys the RLS rules of the tables underneath it.
-- -----------------------------------------------------------------------------
create view public.model_year_details
with (security_invoker = on) as
select
  my.id as model_year_id,
  my.year,
  my.rating_count,
  my.rating_avg,
  my.rating_score,
  my.owner_count,
  my.review_count,
  coalesce(my.image_url, m.image_url) as image_url,
  m.id as model_id,
  m.name as model_name,
  m.slug as model_slug,
  m.vehicle_type,
  mk.id as make_id,
  mk.name as make_name,
  mk.slug as make_slug
from public.model_years my
join public.models m on m.id = my.model_id
join public.makes mk on mk.id = m.make_id;

-- How many owners reported each problem, per model-year (e.g. 2012 Ford Focus: Gearbox x 7).
-- Counted in people, like model_years.owner_count, so "Rust: 2 of 3 owners" means just that even
-- when someone logged two of the same model-year.
create view public.model_year_problem_counts
with (security_invoker = on) as
select
  o.model_year_id,
  t.id as tag_id,
  t.slug,
  t.label,
  count(distinct o.user_id)::integer as report_count
from public.ownership_problems op
join public.ownerships o on o.id = op.ownership_id
join public.problem_tags t on t.id = op.tag_id
group by o.model_year_id, t.id, t.slug, t.label;

-- How many owners gave each star rating, per model-year (for the rating bar chart). Like the
-- average on model_years, it's one vote per owner: someone who logged the same model-year twice
-- counts once, with their average rounded to the nearest half star.
create view public.model_year_rating_counts
with (security_invoker = on) as
select model_year_id, rating, count(*)::integer as rating_count
from (
  select model_year_id, (round(avg(rating) * 2) / 2)::numeric(2, 1) as rating
  from public.ownerships
  group by model_year_id, user_id
) per_owner
group by model_year_id, rating;

grant select on public.model_year_details, public.model_year_problem_counts, public.model_year_rating_counts
  to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- search_vehicles('2014 mx5') -> matching makes, models or model-years for the search box.
-- -----------------------------------------------------------------------------
-- How it works, in plain terms:
--   1. Normalise the text ("MX-5" -> "mx5") and split it into words.
--   2. A word that looks like a year (1900-2099) becomes a year filter.
--   3. Models whose search_text contains the other words are ranked: more words matched first,
--      then exact/prefix name matches, then the most-owned models.
--   4. With a year, you get model-years ("2014 Mazda MX-5"); without, models ("Mazda MX-5").
-- kind is 'make', 'model' or 'model_year'; columns that don't apply to a kind are null.
create or replace function public.search_vehicles(query text, max_results integer default 8)
returns table (
  kind text,
  make_name text,
  make_slug text,
  model_id bigint,
  model_name text,
  model_slug text,
  vehicle_type text,
  model_year_id bigint,
  year smallint,
  first_year smallint,
  last_year smallint,
  owner_count integer,
  rating_avg numeric
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  normalized text := public.normalize_search(query);
  word text;
  wanted_year smallint;
  words text[] := '{}';
  joined text;
  last_word text;
  result_limit integer := least(greatest(coalesce(max_results, 8), 1), 25);
begin
  if normalized = '' then
    return;
  end if;

  foreach word in array regexp_split_to_array(normalized, ' ') loop
    if wanted_year is null and word ~ '^(19|20)[0-9]{2}$' then
      wanted_year := word::smallint;
    else
      words := words || word;
    end if;
  end loop;

  if cardinality(words) = 0 then
    return; -- a year on its own is too broad to be useful
  end if;

  joined := array_to_string(words, ' ');
  last_word := words[cardinality(words)];

  -- Makes ("mazda" -> Mazda) are only suggested when no year was typed.
  if wanted_year is null then
    return query
      select 'make'::text, mk.name, mk.slug,
             null::bigint, null::text, null::text, null::text, null::bigint, null::smallint,
             null::smallint, null::smallint, null::integer, null::numeric
      from public.makes mk
      where replace(public.normalize_search(mk.name), ' ', '') like replace(joined, ' ', '') || '%'
      order by mk.name
      limit 2;
  end if;

  return query
    with candidates as (
      select
        m.id,
        m.name,
        m.slug,
        m.vehicle_type,
        mk.name as make_name,
        mk.slug as make_slug,
        public.normalize_search(m.name) as norm_name,
        (select count(*) from unnest(words) w where m.search_text like '%' || w || '%') as hits
      from public.models m
      join public.makes mk on mk.id = m.make_id
      where exists (select 1 from unnest(words) w where m.search_text like '%' || w || '%')
    ),
    ranked as (
      select
        c.*,
        (c.norm_name = joined or c.norm_name = any (words)
          or replace(c.norm_name, ' ', '') = replace(joined, ' ', '')) as exact_name,
        (c.norm_name like last_word || '%') as prefix_name
      from candidates c
    )
    select
      case when wanted_year is null then 'model' else 'model_year' end,
      r.make_name, r.make_slug, r.id, r.name, r.slug, r.vehicle_type,
      my.id, my.year,
      span.first_year, span.last_year,
      case when wanted_year is null then span.owners else my.owner_count end,
      case when wanted_year is null then null else my.rating_avg end
    from ranked r
    cross join lateral (
      select min(y.year) as first_year, max(y.year) as last_year,
             coalesce(sum(y.owner_count), 0)::integer as owners
      from public.model_years y
      where y.model_id = r.id
    ) span
    left join public.model_years my on my.model_id = r.id and my.year = wanted_year
    where wanted_year is null or my.id is not null
    order by
      r.hits desc,
      r.exact_name desc,
      r.prefix_name desc,
      case when wanted_year is null then span.owners else my.owner_count end desc,
      length(r.name),
      r.name
    limit result_limit;
end;
$$;

revoke execute on function public.search_vehicles(text, integer) from public;
grant execute on function public.search_vehicles(text, integer) to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- save_ownership(...) -> creates or updates a log AND its problem tags in one transaction,
-- so you never end up with half a save. Runs as the signed-in user ("security invoker"),
-- so all the RLS rules above still apply: you can only create/edit your own logs.
-- The date rules live in a trigger on the table (ownerships_check_dates), so they also apply to
-- anything that writes logs without this function.
-- Leave out p_ownership_id to create a new log, or pass an existing id to update it.
-- Optional arguments default to null, so the app can simply leave them out.
-- -----------------------------------------------------------------------------
create or replace function public.save_ownership(
  p_model_year_id bigint,
  p_owned_from date,
  p_rating numeric,
  p_owned_until date default null,
  p_mileage_start integer default null,
  p_mileage_end integer default null,
  p_review text default null,
  p_problem_slugs text[] default '{}',
  p_ownership_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'You need to be signed in to log a car.' using errcode = '28000';
  end if;

  if not exists (select 1 from public.model_years my where my.id = p_model_year_id) then
    raise exception 'That vehicle doesn''t exist.' using errcode = '22023';
  end if;

  if p_ownership_id is null then
    -- user_id isn't listed: its default is the signed-in user, and users can't set it anyway.
    insert into public.ownerships (
      model_year_id, owned_from, owned_until, mileage_start, mileage_end, rating, review
    ) values (
      p_model_year_id, p_owned_from, p_owned_until, p_mileage_start, p_mileage_end, p_rating,
      nullif(trim(p_review), '')
    )
    returning id into saved_id;
  else
    update public.ownerships
    set model_year_id = p_model_year_id,
        owned_from = p_owned_from,
        owned_until = p_owned_until,
        mileage_start = p_mileage_start,
        mileage_end = p_mileage_end,
        rating = p_rating,
        review = nullif(trim(p_review), '')
    where id = p_ownership_id
    returning id into saved_id;

    -- RLS hides other people's logs from this update, so "not found" also covers "not yours".
    if saved_id is null then
      raise exception 'Log not found.' using errcode = 'P0002';
    end if;

    delete from public.ownership_problems where ownership_id = saved_id;
  end if;

  insert into public.ownership_problems (ownership_id, tag_id)
  select saved_id, t.id
  from public.problem_tags t
  where t.slug = any (coalesce(p_problem_slugs, '{}'));

  return saved_id;
end;
$$;

revoke execute on function public.save_ownership(bigint, date, numeric, date, integer, integer, text, text[], uuid)
  from public, anon;
grant execute on function public.save_ownership(bigint, date, numeric, date, integer, integer, text, text[], uuid)
  to authenticated, service_role;
