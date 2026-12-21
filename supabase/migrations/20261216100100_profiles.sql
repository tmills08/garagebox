-- =============================================================================
-- 2. Profiles: the public side of a user account
-- =============================================================================
-- Supabase Auth keeps private account data (email, password hash) in auth.users, which the app
-- can't query directly. Each account gets one public row here: username, display name, bio.
-- Future features hang off profiles.id, e.g. follows (follower_id, followee_id) or subscriptions.

-- Usernames that would look official. The app checks the same list (src/lib/validation/
-- username.ts) so it can say so nicely; this copy stops anyone getting round it by calling the
-- API directly. Keep the two lists the same.
create or replace function public.is_reserved_username(name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select name = any (array[
    'admin', 'api', 'auth', 'cars', 'garage', 'garagebox', 'help', 'log', 'login', 'logout',
    'search', 'settings', 'signup', 'support'
  ]);
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- 3-20 characters: lower-case letters, numbers and underscores. Used in URLs: /garage/<username>
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) between 1 and 50),
  bio text check (char_length(bio) <= 300),
  location text check (char_length(location) <= 60),
  avatar_url text,                       -- filled from Google sign-in when available
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_not_reserved check (not public.is_reserved_username(username))
);

comment on table public.profiles is 'Public profile for each user account (one row per auth.users row).';

-- Reusable trigger function: stamps updated_at on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- When someone signs up (email or Google), create their profile automatically.
-- The username comes from the sign-up form if given, otherwise from their name or email.
-- If it's taken or reserved, a number is added (e.g. "mel_4821"), so sign-up never fails
-- because of it.
-- "security definer" means it runs with the table owner's rights, because the new user isn't
-- allowed to insert into profiles themselves.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  chosen text := lower(nullif(meta ->> 'username', ''));
  avatar text;
  base text;
  candidate text;
  attempts integer := 0;
begin
  -- A username picked on the sign-up form is kept exactly as typed when it's valid and free.
  if chosen ~ '^[a-z0-9_]{3,20}$'
     and not public.is_reserved_username(chosen)
     and not exists (select 1 from public.profiles p where p.username = chosen) then
    candidate := chosen;
  end if;

  -- Otherwise (Google sign-ups, or the name was taken a moment ago) make one up from the name
  -- or email: lowercase, odd characters turned into "_", at most 15 characters so there's
  -- room for a "_1234" suffix if it's taken.
  base := lower(coalesce(
    nullif(meta ->> 'username', ''),
    nullif(meta ->> 'full_name', ''),
    nullif(meta ->> 'name', ''),
    split_part(coalesce(new.email, ''), '@', 1)
  ));
  base := trim(both '_' from regexp_replace(base, '[^a-z0-9_]+', '_', 'g'));
  base := left(base, 15);
  if char_length(base) < 3 then
    base := 'driver';
  end if;

  candidate := coalesce(candidate, base);
  while public.is_reserved_username(candidate)
        or exists (select 1 from public.profiles p where p.username = candidate) loop
    attempts := attempts + 1;
    if attempts > 20 then
      candidate := 'driver_' || left(replace(new.id::text, '-', ''), 12);
      exit;
    end if;
    candidate := base || '_' || (1000 + floor(random() * 9000))::integer;
  end loop;

  -- The profile picture comes only from Google, which sends the address of the person's Google
  -- photo. With an email sign-up these details come straight from the browser, so they could
  -- point anywhere (a tracking pixel, say): ignore them. raw_app_meta_data is set by Supabase,
  -- not the browser, so it's safe to trust for which sign-in method was used.
  if new.raw_app_meta_data ->> 'provider' = 'google' then
    avatar := coalesce(nullif(meta ->> 'avatar_url', ''), nullif(meta ->> 'picture', ''));
    if avatar !~ '^https://[a-z0-9.-]+\.googleusercontent\.com/' then
      avatar := null;
    end if;
  end if;

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    candidate,
    left(coalesce(
      nullif(meta ->> 'display_name', ''),
      nullif(meta ->> 'full_name', ''),
      nullif(meta ->> 'name', ''),
      candidate
    ), 50),
    avatar
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS: anyone can view profiles (garages are public); you can only edit your own.
alter table public.profiles enable row level security;

create policy "Anyone can read profiles" on public.profiles
  for select to anon, authenticated using (true);

create policy "Users can update their own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert/delete policies: profiles are created by the trigger above and deleted with the account.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
-- Signed-in users may change only these columns (and RLS limits it to their own row).
grant update (username, display_name, bio, location) on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- Trigger functions aren't meant to be called directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
