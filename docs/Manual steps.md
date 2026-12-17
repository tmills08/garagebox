---
tags: [setup, checklist]
---

# Manual steps

Things only you can do: they need your accounts, keys or a decision. The exact commands are in
the README; this is the checklist.

## To run it on your computer

- [ ] Install **Node.js 20.9+** and **Docker Desktop**, and start Docker.
- [ ] `npm install`, then `npm run db:start` (first run downloads the Supabase containers).
- [ ] Create `.env.local` from `.env.example`, filled in from `npx supabase status`
      (README → "Environment variables").
- [ ] `npm run seed:vehicles`, then optionally `npm run seed:demo` (demo password:
      `garagebox-demo`). See [[Features/Vehicle seed]] and [[Features/Demo data]].
- [ ] `npm run dev` and open http://localhost:3000.

## To put it online

- [ ] **Create a Supabase project** (free tier is fine) and keep the database password.
- [ ] **Push the schema**: `npx supabase login`, `npx supabase link --project-ref <ref>`,
      `npx supabase db push`.
- [ ] **Load the cars into it**: point `.env.local` at the hosted project (URL, publishable key,
      secret key), then `npm run seed:vehicles`.
- [ ] **Auth URLs** (Authentication → URL Configuration): Site URL = your live address;
      Redirect URLs = `https://<your-site>/**` (and `http://localhost:3000/**` if you develop
      against this project).
- [ ] **Email**: confirmation is on by default for hosted projects. Add an SMTP provider before
      real people sign up: the built-in sender allows only a few emails an hour.
- [ ] **Vercel**: import the repo and set `NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL`. **Not** the secret key.

## Optional: Google sign-in

- [ ] Google Cloud Console: OAuth consent screen + an OAuth client ID ("Web application").
- [ ] Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback` (hosted) or
      `http://127.0.0.1:54321/auth/v1/callback` (local). It points at Supabase, not Garagebox.
- [ ] Hosted: Authentication → Sign In / Providers → Google → paste ID and secret.
      Local: put them in `supabase/.env`, set `"enabled": true` under `google` in
      `supabase/config.jsonc`, restart the stack.
- [ ] Restart the app (it caches "is Google on?" for up to an hour). See [[Features/Auth]].

## Never

> [!danger] The secret key
> `SUPABASE_SECRET_KEY` (or the old `service_role` key) skips every security rule. It lives only
> in `.env.local` on your machine for the seed scripts. Not in git, not in Vercel, never in a
> `NEXT_PUBLIC_` variable. If it leaks, roll it in the Supabase dashboard (Project Settings → API
> Keys). See [[Architecture/Security]].

## Nice to have later

- [ ] A custom domain on Vercel (then update `NEXT_PUBLIC_SITE_URL` and the Supabase URLs).
- [ ] Change the "Confirm signup" email template to link to
      `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email`, so confirmation links
      also work when opened in a different browser from the one used to sign up.
- [ ] Real car photos: `models.image_url` / `model_years.image_url` are ready for them.
