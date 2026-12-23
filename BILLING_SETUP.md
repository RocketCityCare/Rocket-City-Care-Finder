# Billing setup for Rocket City Care Finder

This guide is for the site owner. You do not need a Stripe account to launch.

The live site address is:

`https://rocket-city-care-finder.rocketcitycare.workers.dev`

Never put `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` in Git, in `wrangler.jsonc`, in a `PUBLIC_` variable, or in browser code.

## 1. Free Launch Mode is the default

The website starts with paid billing turned **off**.

- `PUBLIC_BILLING_ENABLED` is `false` unless you change it.
- Listings stay free.
- No Stripe account is required.
- Checkout stays closed. A button click cannot upgrade a listing.
- `/dashboard/billing` explains Free Launch Mode and shows the three plan cards without fake payment buttons.

You can run the directory this way for as long as you want. Turning billing on later does not require rebuilding the website from scratch. You add Cloudflare variables and secrets, then set `PUBLIC_BILLING_ENABLED=true`.

## 2. Create a free Stripe account and stay in Test Mode

When you are ready to accept payments:

1. Open [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register) and create a free Stripe account.
2. Stay in **Test Mode**. In the Stripe dashboard, the Test Mode switch is usually near the top. Test Mode uses keys that start with `sk_test_` and `pk_test_`.
3. Do **not** switch to live keys yet.
4. This project defaults `STRIPE_MODE` to `test`. If a live secret key (`sk_live_`) is present while `STRIPE_MODE` is not `live`, the site refuses to call Stripe.

Test Mode lets you practice checkout, failed cards, and cancellation without charging a real card.

## 3. Create the two monthly products

In Stripe Test Mode:

1. Open **Product catalog**.
2. Create a product named `Featured` with a **recurring monthly** price of **$19.00**.
3. Create a product named `Premium` with a **recurring monthly** price of **$39.00**.
4. Open each price and copy the Price ID. It looks like `price_...`.
5. Keep those two Price IDs. They are not secret, but they must match Test Mode until you go live.

You will store them as:

- `STRIPE_PRICE_FEATURED_MONTHLY`
- `STRIPE_PRICE_PREMIUM_MONTHLY`

## 4. Point a Stripe webhook at the website

Paid benefits turn on only after this website receives a **verified** Stripe webhook. A parent or provider returning from Checkout is **not** proof of payment.

1. In Stripe, open **Developers → Webhooks**.
2. Add an endpoint:
   `https://rocket-city-care-finder.rocketcitycare.workers.dev/api/webhooks/stripe`
3. Select these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
4. Save the endpoint and copy the **signing secret**. It starts with `whsec_`.
5. Also open **Settings → Billing → Customer portal** and turn the portal on so providers can update a card or cancel.

If you later connect a custom domain, add a second webhook for that domain as well.

## 5. Add Cloudflare secrets and turn billing on

In the Cloudflare dashboard, open the `rocket-city-care-finder` Worker → **Settings → Variables and Secrets**.

Add these **secrets** (encrypted, never public):

- `STRIPE_SECRET_KEY` = your Test Mode secret key (`sk_test_...`)
- `STRIPE_WEBHOOK_SECRET` = the webhook signing secret (`whsec_...`)
- `SUPABASE_SERVICE_ROLE_KEY` = the Supabase service role key, if it is not already stored

Add these **variables**:

- `STRIPE_MODE` = `test`
- `STRIPE_PRICE_FEATURED_MONTHLY` = the Featured Price ID
- `STRIPE_PRICE_PREMIUM_MONTHLY` = the Premium Price ID
- `PUBLIC_BILLING_ENABLED` = `true` only after the secrets above are saved

`wrangler.jsonc` already keeps `SESSION` and `IMAGES` bindings. Do not put secret keys in that file.

After the values are saved, open `/admin/subscriptions`. With a test key you should see **Stripe Test Mode**.

Also run `supabase/migrations/008_monetization_stripe_billing.sql` in the Supabase SQL Editor if it has not been applied yet.

## 6. Test checkout, payment failure, and cancellation before going live

Stay in Stripe Test Mode and use Stripe’s official test cards:

- Successful payment: `4242 4242 4242 4242`, any future expiry, any CVC, any ZIP
- Payment that fails: `4000 0000 0000 0341`
- More test cards: [https://docs.stripe.com/testing](https://docs.stripe.com/testing)

Then check:

1. Sign in as a provider who owns a listing and open `/dashboard/billing`.
2. Start Featured or Premium Checkout. After Stripe returns you to the site, you should see **Payment received — confirming with Stripe…**. The listing must **not** jump to Featured just because Checkout finished.
3. In `/admin/subscriptions`, confirm a verified webhook row appeared.
4. Refresh the provider billing page. The plan should change only after that webhook.
5. Use the failing test card and confirm the provider sees a past-due warning and a billing-portal button.
6. Cancel from the Stripe Customer Portal and confirm the subscription shows cancel-at-period-end or canceled, and that sponsored placement ends when Stripe says the subscription is canceled or unpaid.
7. Confirm `/admin/subscriptions` MRR is `$0.00` when nobody is paying.

Only after those tests pass should you consider live mode:

1. Switch the Stripe dashboard to live mode.
2. Recreate the two monthly prices in live mode and copy the new live Price IDs.
3. Create a live webhook to the same `/api/webhooks/stripe` path and copy the live signing secret.
4. Replace the Cloudflare secrets with the live `sk_live_...` key and live webhook secret.
5. Set `STRIPE_MODE=live`.
6. Keep watching `/admin/subscriptions` for verified live webhook events.

If anything looks wrong, set `PUBLIC_BILLING_ENABLED=false` again. Free listings keep working.
