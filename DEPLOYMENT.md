# Owner Launch Handbook

This handbook is for the person who owns Rocket City Care Finder. You do not need a paid API, a paid analytics plan, or a custom domain to launch.

The live site currently uses this free Cloudflare address:

`https://rocket-city-care-finder.rocketcitycare.workers.dev`

Never put `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, or `STRIPE_WEBHOOK_SECRET` in a `PUBLIC_` variable, in Git, in `wrangler.jsonc`, or in browser code.

The site launches in **Free Launch Mode**. Paid Featured and Premium plans stay closed until you follow [BILLING_SETUP.md](./BILLING_SETUP.md).

## What you need

- A free Cloudflare account
- Node.js 22 or newer
- The public Supabase URL and publishable/anon key
- Optional but recommended: the Supabase **service role** key, stored only as a Cloudflare secret, so public listing submissions can save category rows

## 1. Install and build locally

```bash
npm install
cp .env.example .env
```

Edit `.env` and set:

```bash
PUBLIC_SITE_URL=https://rocket-city-care-finder.rocketcitycare.workers.dev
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

`wrangler.jsonc` already includes the public values `PUBLIC_SITE_URL`, `PUBLIC_SUPABASE_URL`, and `PUBLIC_SUPABASE_ANON_KEY`, plus the existing `SESSION` KV and `IMAGES` bindings needed for Cloudflare preview deploys. The service role key is a secret and must never be placed in `wrangler.jsonc`:

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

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
- `/directory/madison`
- `/infant-childcare`
- `/affordable-daycare-huntsville`
- `/sitemap.xml`
- `/robots.txt`
- `/auth/register`
- `/auth/login`

Confirm that:

- the directory does not show development sample banners
- empty search results stay empty instead of showing invented businesses
- `/sitemap.xml` lists public pages only, using `https://rocket-city-care-finder.rocketcitycare.workers.dev`
- `/robots.txt` disallows `/admin`, `/dashboard`, `/auth`, and `/api`
- contact, submit, and inquiry forms can be sent

## 6. Create your owner account and become Admin

Administrator pages such as `/admin` stay closed until your account role is `admin`. New accounts always start as providers.

1. Open `/auth/register` on the live site and create **your own** account with your email and password.
2. Confirm the email if Supabase asks you to, then sign in once so the profile row exists.
3. In the Supabase dashboard, open **SQL Editor**.
4. Find your user id: open **Authentication → Users**, copy the UUID for your email, or run `select id, email, role from public.profiles;`
5. Run this one-line statement, replacing `YOUR-USER-UUID` with that id:

```sql
update public.profiles set role = 'admin' where id = 'YOUR-USER-UUID';
```

6. Sign out and sign back in, then open `/admin`. The **Admin** link appears in the site header only for administrator accounts.

Do not put admin emails, passwords, or the Supabase service role key in website code or `wrangler.jsonc`. Admin reads and changes use the signed-in admin session, and the database still checks `private.is_admin()`.

## 7. Approve your first real Huntsville or Madison providers

Only publish real programs. Do not invent businesses, reviews, ratings, licensing status, or openings.

1. Ask a real Huntsville or Madison provider to submit a listing at `/submit`, or submit it yourself after you have confirmed the details with them.
2. Sign in as Admin and open `/admin/listings`.
3. Review the pending listing. Approve it only if the business is real and the submitted details match what the provider confirmed.
4. After approval, the listing appears in `/directory`, on the matching city page such as `/directory/huntsville` or `/directory/madison`, and on its public profile.
5. Ask the provider to sign in, open the dashboard, and use **Confirm Availability**. Availability stays “not yet confirmed” until a provider or admin records a real confirmation.
6. If a provider already has an approved listing, they can claim it from the public profile. Review claims at `/admin/claims`. Ownership never changes automatically.

If a field is unknown, leave it unconfirmed. Empty search results should stay empty.

## 8. Add the site to Google Search Console

Search Console is Google’s free tool for seeing whether Google can find and index the site. You do not need a paid SEO product.

1. Open [Google Search Console](https://search.google.com/search-console) and sign in with the Google account that should own the site.
2. Click **Add property**.
3. Choose **URL prefix** and enter `https://rocket-city-care-finder.rocketcitycare.workers.dev`.
4. For verification, choose the **HTML tag** method. Google will show a tag like `<meta name="google-site-verification" content="abc123..." />`.
5. Copy only the `content` value, not the whole tag.
6. In Cloudflare, open the Worker → **Settings → Variables and Secrets** and add `PUBLIC_GSC_VERIFICATION` with that value. You can also put it in `.env` for local preview.
7. Redeploy the Worker so the homepage includes the verification tag.
8. Return to Search Console and click **Verify**.
9. After verification, open **Sitemaps**, enter `sitemap.xml`, and submit it.
10. Use **URL inspection** on the homepage, `/directory/huntsville`, and `/directory/madison`. Click **Test live URL**, then **Request indexing** if Google has not indexed the page yet.

The site emits the verification tag only when `PUBLIC_GSC_VERIFICATION` is set. Leave it blank until Search Console gives you a token.

A longer technical SEO report, including the target-search page map, lives in [SEO_AUDIT.md](./SEO_AUDIT.md).

## 9. Enable free Cloudflare Web Analytics

Cloudflare Web Analytics is free, uses no cookies, and is optional.

1. In the Cloudflare dashboard, open **Analytics & logs → Web Analytics**.
2. Add a site for `rocket-city-care-finder.rocketcitycare.workers.dev` (or your custom domain later).
3. Copy the site token. This token is public; it is not the Supabase service role key.
4. Add it as a Worker variable named `PUBLIC_CF_ANALYTICS_TOKEN`.
5. Redeploy, or wait for the next deploy.

When `PUBLIC_CF_ANALYTICS_TOKEN` is set, the site loads Cloudflare’s lightweight beacon. When it is unset, the site renders no analytics script.

You can also put the token in `.env` for local preview. Leave it blank if you do not want analytics yet.

## 10. Connect a custom domain later

You can launch on the free Workers address first.

1. In the Cloudflare dashboard, open the Worker, then add your domain under **Custom Domains**.
2. Wait until DNS is active and the custom domain opens the site.
3. Update `PUBLIC_SITE_URL` in `wrangler.jsonc` to that domain, for example `https://rocketcitycarefinder.com`.
4. Deploy again so canonical URLs, Open Graph tags, `/sitemap.xml`, and `/robots.txt` match the custom domain.
5. If you enabled Web Analytics, add the custom domain in the Web Analytics site settings as well.

Until that change is deployed, keep `PUBLIC_SITE_URL` set to `https://rocket-city-care-finder.rocketcitycare.workers.dev`.

## 11. Turn on paid subscriptions later

Leave billing off until the free directory is working.

1. Apply `supabase/migrations/008_monetization_stripe_billing.sql` if it is not already applied.
2. Follow [BILLING_SETUP.md](./BILLING_SETUP.md) to create Stripe Test Mode products, a webhook, and Cloudflare secrets.
3. Keep `STRIPE_MODE=test` until checkout, payment failure, and cancellation have been tested with Stripe test cards.
4. Set `PUBLIC_BILLING_ENABLED=true` only after those secrets exist.
5. Confirm `/admin/subscriptions` shows **Stripe Test Mode** and that MRR is `$0.00` when nobody is paying.

A provider returning from Checkout never activates paid benefits. Only a verified Stripe webhook, or an administrator grant, can do that.

## Local production preview

```bash
npm run build
npx wrangler dev
```

Create a `.dev.vars` file for Wrangler preview values. Do not commit `.dev.vars` or `.env`.
