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

`wrangler.jsonc` already includes the public values `PUBLIC_SITE_URL`, `PUBLIC_SUPABASE_URL`, and `PUBLIC_SUPABASE_ANON_KEY` so Cloudflare Git deploys keep those runtime variables. The service role key is a secret and must never be placed in `wrangler.jsonc`:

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

## Promoting Your Account to Admin

Administrator pages such as `/admin` stay closed until your account role is `admin`. New accounts always start as providers.

1. Open `/auth/register` on the live site and create the owner account with your own email and password.
2. Confirm the email if Supabase asks you to, then sign in once so the profile row exists.
3. In the Supabase dashboard, open **SQL Editor**.
4. Find your user id: open **Authentication → Users**, copy the UUID for your email, or run `select id, email, role from public.profiles;`
5. Run this one-line statement, replacing `YOUR-USER-UUID` with that id:

```sql
update public.profiles set role = 'admin' where id = 'YOUR-USER-UUID';
```

6. Sign out and sign back in, then open `/admin`. The **Admin** link appears in the site header only for administrator accounts.

Do not put admin emails, passwords, or the Supabase service role key in website code or `wrangler.jsonc`. Admin reads and changes use the signed-in admin session, and the database still checks `private.is_admin()`.

## Local production preview

```bash
npm run build
npx wrangler dev
```

Create a `.dev.vars` file for Wrangler preview values. Do not commit `.dev.vars` or `.env`.
