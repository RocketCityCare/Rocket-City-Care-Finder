-- 008_monetization_stripe_billing.sql
-- Rocket City Care Finder: subscription billing columns, featured placement ranks,
-- verified Stripe webhook audit log, privacy-friendly listing analytics, and a
-- monthly analytics view. Builds on 001–007. Safe to re-run.
--
-- Paid benefits are never granted from a browser click. Only a verified Stripe
-- webhook (service_role) or an administrator may write subscription and
-- placement rows.

-- ---------------------------------------------------------------------------
-- 1. Extend provider_subscriptions
-- ---------------------------------------------------------------------------
alter table public.provider_subscriptions
  add column if not exists monthly_amount_cents integer not null default 0,
  add column if not exists stripe_price_id text,
  add column if not exists last_payment_failed_at timestamptz,
  add column if not exists last_payment_error text,
  add column if not exists canceled_at timestamptz,
  add column if not exists billing_mode text not null default 'test';

alter table public.provider_subscriptions
  drop constraint if exists provider_subscriptions_monthly_amount_cents_check;
alter table public.provider_subscriptions
  add constraint provider_subscriptions_monthly_amount_cents_check
  check (monthly_amount_cents >= 0);

alter table public.provider_subscriptions
  drop constraint if exists provider_subscriptions_billing_mode_check;
alter table public.provider_subscriptions
  add constraint provider_subscriptions_billing_mode_check
  check (billing_mode in ('test', 'live', 'admin_comp'));

alter table public.provider_subscriptions
  drop constraint if exists provider_subscriptions_stripe_price_id_len;
alter table public.provider_subscriptions
  add constraint provider_subscriptions_stripe_price_id_len
  check (stripe_price_id is null or char_length(stripe_price_id) <= 255);

alter table public.provider_subscriptions
  drop constraint if exists provider_subscriptions_last_payment_error_len;
alter table public.provider_subscriptions
  add constraint provider_subscriptions_last_payment_error_len
  check (last_payment_error is null or char_length(last_payment_error) <= 2000);

-- Keep historical 'expired' rows valid while adding Stripe statuses.
alter table public.provider_subscriptions
  drop constraint if exists provider_subscriptions_status_check;
alter table public.provider_subscriptions
  add constraint provider_subscriptions_status_check
  check (status in (
    'inactive', 'trialing', 'active', 'past_due', 'unpaid', 'canceled', 'incomplete', 'expired'
  ));

alter table public.provider_subscriptions
  drop constraint if exists provider_subscriptions_plan_tier_check;
alter table public.provider_subscriptions
  add constraint provider_subscriptions_plan_tier_check
  check (plan_tier in ('free', 'featured', 'premium'));

create unique index if not exists uq_provider_subscriptions_external_subscription_id
  on public.provider_subscriptions (external_subscription_id)
  where external_subscription_id is not null;

create unique index if not exists uq_provider_subscriptions_provider
  on public.provider_subscriptions (provider_id);

comment on column public.provider_subscriptions.monthly_amount_cents is
  'Recurring monthly amount in cents. 0 for free listings. Used for live MRR.';
comment on column public.provider_subscriptions.billing_mode is
  'test or live Stripe mode, or admin_comp when an administrator grants a plan without payment.';

-- ---------------------------------------------------------------------------
-- 2. Extend featured_placements
-- ---------------------------------------------------------------------------
update public.featured_placements
   set tier = 'featured'
 where tier is null or tier not in ('featured', 'premium');

alter table public.featured_placements
  add column if not exists priority_rank smallint not null default 1,
  add column if not exists source text not null default 'admin';

alter table public.featured_placements
  drop constraint if exists featured_placements_tier_check;
alter table public.featured_placements
  add constraint featured_placements_tier_check
  check (tier in ('featured', 'premium'));

alter table public.featured_placements
  drop constraint if exists featured_placements_priority_rank_check;
alter table public.featured_placements
  add constraint featured_placements_priority_rank_check
  check (priority_rank in (1, 2));

alter table public.featured_placements
  drop constraint if exists featured_placements_source_check;
alter table public.featured_placements
  add constraint featured_placements_source_check
  check (source in ('admin', 'stripe_webhook'));

update public.featured_placements
   set priority_rank = case when tier = 'premium' then 2 else 1 end
 where priority_rank is distinct from case when tier = 'premium' then 2 else 1 end;

create index if not exists idx_featured_placements_rank
  on public.featured_placements (priority_rank desc, provider_id)
  where is_active = true;

-- ---------------------------------------------------------------------------
-- 3. Verified Stripe webhook audit / idempotency log
-- ---------------------------------------------------------------------------
create table if not exists public.billing_webhook_events (
  id uuid primary key default gen_random_uuid(),
  stripe_event_id text not null unique,
  event_type text not null,
  livemode boolean not null default false,
  provider_id uuid references public.providers(id) on delete set null,
  subscription_id uuid references public.provider_subscriptions(id) on delete set null,
  status text not null default 'processed',
  error_message text,
  payload_summary jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now(),
  constraint billing_webhook_events_status_check
    check (status in ('processed', 'ignored', 'failed')),
  constraint billing_webhook_events_event_id_len
    check (char_length(stripe_event_id) between 1 and 255),
  constraint billing_webhook_events_event_type_len
    check (char_length(event_type) between 1 and 120),
  constraint billing_webhook_events_error_len
    check (error_message is null or char_length(error_message) <= 2000)
);

comment on table public.billing_webhook_events is
  'Idempotency and audit log for cryptographically verified Stripe webhooks. Administrators may read; only service_role writes.';

create index if not exists idx_billing_webhook_events_processed
  on public.billing_webhook_events (processed_at desc);
create index if not exists idx_billing_webhook_events_provider
  on public.billing_webhook_events (provider_id);
create index if not exists idx_billing_webhook_events_subscription
  on public.billing_webhook_events (subscription_id);

alter table public.billing_webhook_events enable row level security;
revoke all on public.billing_webhook_events from public, anon, authenticated;
grant select on public.billing_webhook_events to authenticated;
grant all on public.billing_webhook_events to service_role;

drop policy if exists "Admins read billing webhook events" on public.billing_webhook_events;
create policy "Admins read billing webhook events"
  on public.billing_webhook_events
  for select
  to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 4. Privacy-friendly listing analytics (no PII, no cookies)
-- ---------------------------------------------------------------------------
create table if not exists public.provider_listing_events (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  event_type text not null,
  created_at timestamptz not null default now(),
  constraint provider_listing_events_type_check
    check (event_type in ('profile_view', 'website_click', 'phone_click'))
);

comment on table public.provider_listing_events is
  'Anonymous listing events: profile views and contact clicks. No names, emails, IP addresses, or cookies.';

create index if not exists idx_provider_listing_events_provider_created
  on public.provider_listing_events (provider_id, created_at desc);
create index if not exists idx_provider_listing_events_provider_type_created
  on public.provider_listing_events (provider_id, event_type, created_at desc);

alter table public.provider_listing_events enable row level security;
revoke all on public.provider_listing_events from public, anon, authenticated;
grant insert on public.provider_listing_events to anon, authenticated;
grant select on public.provider_listing_events to authenticated;
grant all on public.provider_listing_events to service_role;

drop policy if exists "Public insert listing events for approved providers" on public.provider_listing_events;
create policy "Public insert listing events for approved providers"
  on public.provider_listing_events
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.providers p
      where p.id = provider_id and p.status = 'approved'
    )
  );

drop policy if exists "Owners or admins read listing events" on public.provider_listing_events;
create policy "Owners or admins read listing events"
  on public.provider_listing_events
  for select
  to authenticated
  using (
    (select private.owns_provider(provider_listing_events.provider_id))
    or (select private.is_admin())
  );

-- ---------------------------------------------------------------------------
-- 5. Monthly analytics view (security_invoker inherits RLS)
-- ---------------------------------------------------------------------------
create or replace view public.provider_monthly_analytics
with (security_invoker = true) as
with event_months as (
  select
    e.provider_id,
    date_trunc('month', e.created_at) as month_start,
    count(*) filter (where e.event_type = 'profile_view') as profile_views,
    count(*) filter (where e.event_type = 'website_click') as website_clicks,
    count(*) filter (where e.event_type = 'phone_click') as phone_clicks
  from public.provider_listing_events e
  group by e.provider_id, date_trunc('month', e.created_at)
),
inquiry_months as (
  select
    i.provider_id,
    date_trunc('month', i.created_at) as month_start,
    count(*) as inquiries,
    count(*) filter (where i.request_type = 'general') as general_inquiries,
    count(*) filter (where i.request_type = 'availability_update') as availability_requests,
    count(*) filter (where i.is_read) as read_inquiries
  from public.parent_inquiries i
  group by i.provider_id, date_trunc('month', i.created_at)
),
combined as (
  select
    coalesce(e.provider_id, i.provider_id) as provider_id,
    coalesce(e.month_start, i.month_start) as month_start,
    coalesce(e.profile_views, 0) as profile_views,
    coalesce(e.website_clicks, 0) as website_clicks,
    coalesce(e.phone_clicks, 0) as phone_clicks,
    coalesce(i.inquiries, 0) as inquiries,
    coalesce(i.general_inquiries, 0) as general_inquiries,
    coalesce(i.availability_requests, 0) as availability_requests,
    coalesce(i.read_inquiries, 0) as read_inquiries
  from event_months e
  full outer join inquiry_months i
    on e.provider_id = i.provider_id
   and e.month_start = i.month_start
)
select
  c.provider_id,
  p.owner_id,
  c.month_start,
  c.profile_views,
  c.website_clicks,
  c.phone_clicks,
  c.inquiries,
  c.general_inquiries,
  c.availability_requests,
  c.read_inquiries
from combined c
join public.providers p on p.id = c.provider_id
where p.owner_id = (select auth.uid())
   or (select private.is_admin());

comment on view public.provider_monthly_analytics is
  'Per-provider calendar-month listing and inquiry totals. security_invoker: owners see their listings; admins see all.';

revoke all on public.provider_monthly_analytics from public, anon, authenticated;
grant select on public.provider_monthly_analytics to authenticated, service_role;
