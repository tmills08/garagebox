-- =============================================================================
-- 5. Demo accounts
-- =============================================================================
-- The demo seed (scripts/seed-demo.ts) fills the site with made-up owners and reviews, so a new
-- site doesn't look empty. Visitors mustn't take those for real owners' experiences, so demo
-- profiles carry this flag and the app labels their reviews and garages as examples.
--
-- Signed-in users can't change it: they may update only the profile columns granted in the
-- profiles migration, and this isn't one of them. Only the secret key (the seed script) sets it.
alter table public.profiles
  add column is_demo boolean not null default false;

comment on column public.profiles.is_demo is
  'True for the made-up accounts of the demo seed. The app labels their reviews as examples.';
