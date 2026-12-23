# Deploy Rocket City Care Finder to Cloudflare

This site is built for Cloudflare Workers using Astro and Wrangler. You do not need a paid API.

## Before you start

You need:

- A free Cloudflare account
- Node.js 22 or newer
- The public Supabase URL and publishable/anon key
- Optional but recommended: the Supabase **service role** key, stored only as a Cloudflare secret, so public listing submissions can save category rows

Never put the service role key in a `PUBLIC_` variable, in Git, or in browser code.

## 1. Install and build locally

```bash
npm install
cp .env.example .env
```

Edit `.env` and set:

```bash
PUBLIC_SITE_URL=https://YOUR-WORKER-OR-DOMAIN
PUBLIC_SUPABASE_URL=https://ahgglxrgtrvmqwsoelwf.supabase.co
PUBLIC_SUPABASE_ANON_KEY=your_publishable_or_anon_key
PUBLIC_ENABLE_DEV_SAMPLES=false
```

Then build:

```bash
npm run build
```

The build must finish with 0 errors.

## 2. Log in to Cloudflare

```bash
npx wrangler login
```

Follow the browser prompt.

## 3. Add production variables

`wrangler.jsonc` already includes the public values `PUBLIC_SITE_URL`, `PUBLIC_SUPABASE_URL`, and `PUBLIC_SUPABASE_ANON_KEY`, plus the existing `SESSION` KV namespace and `IMAGES` binding, so Cloudflare Git deploys keep those runtime settings. The service role key is a secret and must never be placed in `wrangler.jsonc`:

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

Also set `PUBLIC_SITE_URL` to the final site address, for example `https://rocketcitycarefinder.com`.

If you prefer the dashboard: open the Worker → Settings → Variables and Secrets, then add the same names.

## 4. Deploy

```bash
npx wrangler deploy
```

Wrangler will publish the Worker named `rocket-city-care-finder` from `wrangler.jsonc`.

## 5. Check the live site

Open these addresses on the deployed hostname:

- `/`
- `/directory`
- `/directory/huntsville`
- `/sitemap.xml`
- `/robots.txt`

Confirm that:

- the directory does not show development sample banners
- empty search results stay empty instead of showing invented businesses
- contact, submit, and inquiry forms can be sent

## 6. Optional custom domain

In the Cloudflare dashboard, open the Worker, then add your domain under **Custom Domains**. After DNS is active, update `PUBLIC_SITE_URL` to that domain and deploy again so canonical URLs and the sitemap match.

## Local production preview

```bash
npm run build
npx wrangler dev
```

Create a `.dev.vars` file for Wrangler preview values. Do not commit `.dev.vars` or `.env`.
