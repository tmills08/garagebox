---
tags: [decision, tooling]
---

# Local Supabase for development

**Decision:** develop against a full Supabase stack running in Docker on your machine
(`npm run db:start`), and treat the hosted project as production.

**Why:**

- **Migrations are the source of truth.** The schema lives in `supabase/migrations/*.sql`, in
  git. `npm run db:reset` rebuilds the local database from them, so what you test is exactly
  what `npx supabase db push` will create in production. No clicking around in a dashboard and
  forgetting what you changed.
- **Safe to break.** Reset, re-seed and experiment without touching real users' data.
- **Free and offline-friendly.** No account needed to start.
- **Real email testing.** Emails go to Mailpit (http://127.0.0.1:54324) instead of inboxes.
- **Database tests** (`npx supabase test db`) run against it. See [[Architecture/Security]].

**Trade-offs:** needs Docker and about 2 GB of disk for the images; the first start is slow.
Local and hosted settings can drift: auth settings for local live in `supabase/config.jsonc`,
for hosted in the dashboard ([[Manual steps]]).

**How changes flow:**

```mermaid
flowchart LR
  A["write a migration<br/>supabase/migrations/…sql"] --> B["npm run db:reset<br/>(local)"]
  B --> C["npm run db:types<br/>regenerate TypeScript types"]
  C --> D[test locally]
  D --> E["npx supabase db push<br/>(hosted)"]
```
