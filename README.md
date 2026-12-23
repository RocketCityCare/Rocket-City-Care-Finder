# Rocket City Care Finder

Public website for **Rocket City Care Finder**, a North Alabama childcare directory for families in Huntsville, Madison, and nearby cities.

The live Supabase project is already migrated. This repository contains the public Astro site, Cloudflare hosting config, and the same SQL migrations used to create that database.

## What this site does

- Helps parents browse approved childcare listings with honest empty states
- Lets providers register, sign in, submit a listing for review, claim an existing approved listing, and manage owned listings from a dashboard
- Gives administrators a protected dashboard to approve listings, verify claims, manage featured placements, read contact messages, and review the audit log
- Shows availability, subsidy, and inquiry status only when those details are confirmed
- Never invents businesses, reviews, ratings, or openings

## Tech stack

- [Astro](https://astro.build/) with server rendering
- [`@astrojs/cloudflare`](https://docs.astro.build/en/guides/integrations-guide/cloudflare/) and Wrangler
- Supabase (`@supabase/supabase-js` and `@supabase/ssr`)
- Zod for form validation

## Local setup

1. Install Node.js 22 or newer.
2. Install packages:

```bash
npm install
```

3. Copy the example environment file and fill in the public Supabase values:

```bash
cp .env.example .env
```

Use:

- `PUBLIC_SUPABASE_URL` = `https://ahgglxrgtrvmqwsoelwf.supabase.co`
- `PUBLIC_SUPABASE_ANON_KEY` = the project's publishable or anon key from the Supabase dashboard

4. Start the local site:

```bash
npm run dev
```

If the Supabase variables are missing, pages still render with empty directory results instead of crashing.

## Development sample mode

Filled sample cards are **off** by default. They appear only when both of these are true:

- you are running `astro dev`
- `PUBLIC_ENABLE_DEV_SAMPLES=true`

Every sample card and profile shows the banner **Development Sample — Not a Real Business**. Production builds never render sample records.

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local Astro development server |
| `npm run build` | Type-check and build for Cloudflare |
| `npm run preview:wrangler` | Preview the production Worker locally |
| `npm run test:billing` | Check plan math, webhook signatures, Free Launch Mode, and preview HTTP responses |

## Database

Migrations live in `supabase/migrations/`:

1. `001_initial_schema.sql`
2. `002_rls_policies.sql`
3. `003_storage_bucket.sql`
4. `004_seed_north_alabama_reference.sql`
5. `005_public_site_extensions.sql`
6. `006_authenticated_owned_listing_submit.sql`
7. `007_complete_backend_hardening.sql`
8. `008_monetization_stripe_billing.sql`

The seed files add cities and categories only. They do not add businesses.

Paid subscriptions stay in Free Launch Mode until you follow [BILLING_SETUP.md](./BILLING_SETUP.md).

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the Owner Launch Handbook, including admin setup, first listing approval, Google Search Console, free Cloudflare Web Analytics, and a later custom domain. See [SEO_AUDIT.md](./SEO_AUDIT.md) for the technical SEO audit, target-search page map, and crawl-check notes.
