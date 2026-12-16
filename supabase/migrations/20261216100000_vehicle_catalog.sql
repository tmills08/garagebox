-- =============================================================================
-- 1. Vehicle catalogue: makes -> models -> model-years
-- =============================================================================
-- Example: make "Mazda" -> model "MX-5" -> model-year 2014.
-- People review a *model-year* ("2014 Mazda MX-5"), so that is what ownership logs point at.
--
-- The catalogue is filled by `npm run seed:vehicles` (data from the NHTSA vPIC API).
-- Everyone can read it; only the seed script (using the secret/service-role key) can write it.

create extension if not exists pg_trgm with schema extensions;

-- Turns "Mercedes-Benz C-Class" into "mercedesbenz cclass" so that searches for
-- "mx5", "MX-5" and "mx 5" all find the MX-5. Lower-cases, drops punctuation, squashes spaces.
create or replace function public.normalize_search(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select trim(regexp_replace(
    regexp_replace(lower(coalesce(input, '')), '[^a-z0-9\s]+', '', 'g'),
    '\s+', ' ', 'g'
  ));
$$;

create table public.makes (
  id bigint generated always as identity primary key,
  name text not null,                    -- display name, e.g. "Mercedes-Benz"
  slug text not null unique,             -- used in URLs: /cars/mercedes-benz
  nhtsa_make_id integer unique,          -- id in the NHTSA vPIC database (null for non-NHTSA makes later)
  created_at timestamptz not null default now()
);

comment on table public.makes is 'Car manufacturers, e.g. Mazda. Seeded from the NHTSA vPIC API.';

create table public.models (
  id bigint generated always as identity primary key,
  make_id bigint not null references public.makes (id) on delete cascade,
  name text not null,                    -- "MX-5"
  slug text not null,                    -- "mx-5" (unique within its make)
  -- Rough body style, used to pick the placeholder artwork: car | suv | truck | van.
  vehicle_type text not null default 'car' check (vehicle_type in ('car', 'suv', 'truck', 'van')),
  aliases text[] not null default '{}',  -- extra search words, e.g. {miata} for the MX-5
  search_text text not null default '',  -- filled in by a trigger (below); what search matches against
  nhtsa_model_id integer,
  image_url text,                        -- for real photos later; null = show the placeholder art
  created_at timestamptz not null default now(),
  unique (make_id, slug)
);

comment on table public.models is 'Car models, e.g. MX-5. One row per make + model name.';
comment on column public.models.search_text is 'normalize_search(make + model + aliases). Kept up to date by a trigger.';

create index models_search_text_trgm_idx on public.models using gin (search_text extensions.gin_trgm_ops);

-- Keep models.search_text in sync whenever a model is inserted or renamed.
create or replace function public.models_set_search_text()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select public.normalize_search(mk.name || ' ' || new.name || ' ' || array_to_string(new.aliases, ' '))
    into new.search_text
  from public.makes mk
  where mk.id = new.make_id;
  return new;
end;
$$;

create trigger models_set_search_text
  before insert or update of name, aliases, make_id on public.models
  for each row execute function public.models_set_search_text();

create table public.model_years (
  id bigint generated always as identity primary key,
  model_id bigint not null references public.models (id) on delete cascade,
  year smallint not null check (year between 1900 and 2100),
  image_url text,                        -- for real photos later
  created_at timestamptz not null default now(),
  unique (model_id, year)
);

comment on table public.model_years is 'One row per model per year, e.g. 2014 Mazda MX-5. This is what people review.';

-- Row-level security (RLS): with RLS on, a table is locked until a policy allows something.
alter table public.makes enable row level security;
alter table public.models enable row level security;
alter table public.model_years enable row level security;

create policy "Anyone can read makes" on public.makes
  for select to anon, authenticated using (true);
create policy "Anyone can read models" on public.models
  for select to anon, authenticated using (true);
create policy "Anyone can read model years" on public.model_years
  for select to anon, authenticated using (true);

-- Grants decide which *kinds* of statement a role may run at all; RLS policies then decide which
-- *rows*. Visitors (anon) and signed-in users (authenticated) may only read the catalogue.
revoke all on public.makes, public.models, public.model_years from anon, authenticated;
grant select on public.makes, public.models, public.model_years to anon, authenticated;
grant all on public.makes, public.models, public.model_years to service_role;
