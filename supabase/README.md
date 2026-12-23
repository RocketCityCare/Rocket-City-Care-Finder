# Supabase backend for Rocket City Care Finder

This folder holds the PostgreSQL database migrations for Rocket City Care Finder.
Each file in `migrations/` is one numbered step. Run them **in order** (001, 002, 003, ...).
Every migration is written to be safe to re-run (`if not exists`, `drop ... if exists`, `create or replace`).

Live project: `ahgglxrgtrvmqwsoelwf`

## What each migration does

| File | What it does |
| --- | --- |
| `001_initial_schema.sql` | Creates the enums, the core tables (profiles, cities, categories, providers, provider_categories, provider_photos, listing_claims, parent_inquiries, featured_placements, admin_audit_log), indexes, and the sign-up trigger that creates a profile. |
| `002_rls_policies.sql` | Turns on Row Level Security and adds the access rules for visitors, providers, and admins. |
| `003_storage_bucket.sql` | Creates the public `provider-photos` storage bucket and its access rules. |
| `004_seed_north_alabama_reference.sql` | Adds the North Alabama cities and childcare categories (reference data only, no businesses). |
| `005_public_site_extensions.sql` | Adds Toney and Triana, the Licensed Home Daycare category, availability/filter columns, and the `contact_messages` table. |
| `006_authenticated_owned_listing_submit.sql` | Lets signed-in providers submit a pending listing they own. |
| `007_complete_backend_hardening.sql` | Adds subscription records, availability confirmation history, the provider inquiry statistics view, the availability confirmation rule, approval tracking, input trimming and validation rules, search indexes, and a profile role-escalation guard. |
| `008_monetization_stripe_billing.sql` | Extends subscriptions and featured placements for Stripe billing, adds the verified webhook log, privacy-friendly listing analytics, and the monthly analytics view. |

## How to run a migration in the Supabase Dashboard (easiest)

1. Open https://supabase.com/dashboard and sign in.
2. Open the **Rocket City Care Finder** project (`ahgglxrgtrvmqwsoelwf`).
3. In the left sidebar click **SQL Editor**.
4. Click **+ New query** (or the **+** tab).
5. On GitHub, open the migration file you want to run (for example `supabase/migrations/007_complete_backend_hardening.sql`), click **Raw** or the copy icon, and copy the whole file.
6. Paste it into the SQL Editor.
7. Click **Run** (or press Ctrl/Cmd + Enter).
8. You should see **Success. No rows returned**. If you see a red error, copy the error text and do not run later migrations until it is fixed.
9. To check what is already applied: left sidebar **Database** (or **Migrations** under Database) shows the migration history. You can also run:
   ```sql
   select version, name from supabase_migrations.schema_migrations order by version;
   ```
   Note: migrations run by hand in the SQL Editor change the database but do not add a row to this history table. Migrations applied with `apply_migration` or `supabase db push` do.

Always run migrations in numeric order, and never paste secret keys into the SQL Editor or into any file in this repository.

## Optional: Supabase CLI

```bash
npm install -g supabase          # or: brew install supabase/tap/supabase
supabase login
supabase link --project-ref ahgglxrgtrvmqwsoelwf
supabase migration list          # compare local files with the remote history
supabase db push                 # apply migrations that are not yet on the remote
```

The CLI expects timestamped file names (`YYYYMMDDHHMMSS_name.sql`). The files here use the simple `001_`, `002_` numbering used when they were first applied, so the Dashboard SQL Editor method above is the recommended one for this project.

## Checking security after a change

In the Dashboard, open **Advisors** (under Database) and review **Security Advisor** and **Performance Advisor**. Or with the CLI: `supabase db advisors`.
"Unused index" notices are informational on a new site with little traffic; the indexes are there for directory search as listings are added.

## Backend overview

**Tables (all have Row Level Security enabled)**

- `profiles`: one row per account, linked to `auth.users`. `role` is `provider` by default and can only be changed by an admin.
- `cities` (locations) and `categories`: public reference lists, editable only by admins.
- `providers`: listings. `status` is pending, approved, rejected, or archived. `approved_at` / `approved_by` record the latest approval.
- `provider_categories`, `provider_photos`: listing categories and photos.
- `listing_claims`: ownership claims; `reviewed_by` / `reviewed_at` record the admin decision.
- `parent_inquiries`: parent messages to approved providers. Only the listing owner and admins can read them.
- `provider_availability_logs`: append-only history of availability confirmations, written automatically by a trigger.
- `provider_subscriptions`: subscription records. Owners can read their own; only admins or the server (service role, e.g. a verified payment webhook) can write.
- `featured_placements`: featured status. Only admins or the server (service role) can write. Optional `subscription_id` / `payment_event_id` link a placement to a subscription or payment.
- `contact_messages`, `admin_audit_log`: contact form messages and the admin action log, readable only by admins.

**View**

- `provider_inquiry_stats`: per-listing `total_inquiries`, `unread_inquiries`, `general_inquiries`, `availability_requests`, `inquiries_last_30_days`, `latest_inquiry_at`. Uses `security_invoker = true`, so each provider sees only their own listings and admins see all.
- `provider_monthly_analytics`: per-listing calendar-month profile views, website clicks, phone clicks, and inquiry totals. Uses `security_invoker = true`.

**Billing tables**

- `billing_webhook_events`: verified Stripe webhook audit log. Administrators can read; only the server service role can write.
- `provider_listing_events`: anonymous `profile_view`, `website_click`, and `phone_click` events. No names, emails, IP addresses, or cookies.

**Availability rule**

A listing can only be `openings_now` or `waitlist` when `availability_confirmed_at` is set. The provider dashboard always saves the confirmation date when availability is updated.

## Secret keys

`SUPABASE_SERVICE_ROLE_KEY` is a server-only secret. It must never be placed in frontend code, in a `PUBLIC_` variable, or committed to this repository. The website only uses the public anon/publishable key in the browser-facing configuration.
