-- 007_complete_backend_hardening.sql
-- Rocket City Care Finder: complete and harden the Supabase backend.
--
-- Adds / tightens:
--   * provider_subscriptions (subscription records) with strict RLS
--   * provider_availability_logs (append-only availability confirmation history)
--   * provider_inquiry_stats view (security_invoker) for provider inquiry statistics
--   * availability confirmation rule: 'openings_now'/'waitlist' require availability_confirmed_at
--   * approval tracking columns providers.approved_at / providers.approved_by (trigger-maintained)
--   * featured_placements.subscription_id / payment_event_id links (admin / verified payment only)
--   * profiles role-escalation guard trigger (defense in depth)
--   * input normalization (btrim) triggers + validation CHECK constraints on user-submitted tables
--   * search performance indexes (trigram keyword search, full-text, composite, foreign keys)
--   * merges duplicate permissive policies (same rules, fewer policy evaluations)
--
-- Safe for the live site: only nullable columns are added, no column is renamed or dropped,
-- and no rows are inserted. Existing rows (none in providers today) are normalized before
-- constraints are added.

-- ---------------------------------------------------------------------------
-- 0. Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- 1. Approval tracking on providers (nullable; maintained by trigger)
-- ---------------------------------------------------------------------------
alter table public.providers
  add column if not exists approved_at timestamptz,
  add column if not exists approved_by uuid references public.profiles(id) on delete set null;

comment on column public.providers.approved_at is
  'When an administrator most recently approved this listing. NULL if never approved. Set automatically.';
comment on column public.providers.approved_by is
  'Administrator who most recently approved this listing. Set automatically.';

create or replace function private.track_provider_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    new.approved_at := now();
    new.approved_by := (select auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function private.track_provider_approval() from public, anon, authenticated;

drop trigger if exists track_provider_approval on public.providers;
create trigger track_provider_approval
  before insert or update of status on public.providers
  for each row execute function private.track_provider_approval();

-- ---------------------------------------------------------------------------
-- 2. Availability confirmation rule + append-only history
-- ---------------------------------------------------------------------------
-- Backfill guard: if any existing row claims openings/waitlist without a confirmation
-- date, treat its last availability update (or updated_at) as the confirmation.
update public.providers
   set availability_confirmed_at = coalesce(availability_updated_at, updated_at, now())
 where availability in ('openings_now', 'waitlist')
   and availability_confirmed_at is null;

alter table public.providers
  drop constraint if exists providers_availability_confirmation_required;
alter table public.providers
  add constraint providers_availability_confirmation_required
  check (
    availability not in ('openings_now', 'waitlist')
    or availability_confirmed_at is not null
  );

create table if not exists public.provider_availability_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  previous_availability public.availability_status,
  availability public.availability_status not null,
  open_age_groups text[] not null default '{}',
  accepting_inquiries boolean not null default false,
  availability_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.provider_availability_logs is
  'Append-only history of provider availability confirmations. Written only by a trigger.';

create index if not exists idx_provider_availability_logs_provider
  on public.provider_availability_logs (provider_id, created_at desc);
create index if not exists idx_provider_availability_logs_changed_by
  on public.provider_availability_logs (changed_by);

alter table public.provider_availability_logs enable row level security;
revoke all on public.provider_availability_logs from public, anon, authenticated;
grant select on public.provider_availability_logs to authenticated;

drop policy if exists "Owners or admins read availability history" on public.provider_availability_logs;
create policy "Owners or admins read availability history"
  on public.provider_availability_logs
  for select
  to authenticated
  using (
    (select private.owns_provider(provider_availability_logs.provider_id))
    or (select private.is_admin())
  );
-- No INSERT/UPDATE/DELETE policies or grants: history is append-only via trigger.

create or replace function private.log_provider_availability()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.availability <> 'unknown' or new.availability_confirmed_at is not null then
      insert into public.provider_availability_logs (
        provider_id, changed_by, previous_availability, availability,
        open_age_groups, accepting_inquiries, availability_confirmed_at
      ) values (
        new.id, (select auth.uid()), null, new.availability,
        new.open_age_groups, new.accepting_inquiries, new.availability_confirmed_at
      );
    end if;
  elsif new.availability is distinct from old.availability
     or new.availability_confirmed_at is distinct from old.availability_confirmed_at
     or new.open_age_groups is distinct from old.open_age_groups
     or new.accepting_inquiries is distinct from old.accepting_inquiries then
    insert into public.provider_availability_logs (
      provider_id, changed_by, previous_availability, availability,
      open_age_groups, accepting_inquiries, availability_confirmed_at
    ) values (
      new.id, (select auth.uid()), old.availability, new.availability,
      new.open_age_groups, new.accepting_inquiries, new.availability_confirmed_at
    );
  end if;
  return null;
end;
$$;
revoke all on function private.log_provider_availability() from public, anon, authenticated;

drop trigger if exists log_provider_availability on public.providers;
create trigger log_provider_availability
  after insert or update of availability, availability_confirmed_at, open_age_groups, accepting_inquiries
  on public.providers
  for each row execute function private.log_provider_availability();

-- ---------------------------------------------------------------------------
-- 3. Subscription records
-- ---------------------------------------------------------------------------
create table if not exists public.provider_subscriptions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete set null,
  plan_tier text not null default 'free',
  status text not null default 'inactive',
  billing_provider text,
  external_customer_id text,
  external_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  verified_payment_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint provider_subscriptions_plan_tier_check
    check (plan_tier in ('free', 'featured', 'premium')),
  constraint provider_subscriptions_status_check
    check (status in ('inactive', 'trialing', 'active', 'past_due', 'canceled', 'expired')),
  constraint provider_subscriptions_period_check
    check (current_period_end is null or current_period_start is null or current_period_end > current_period_start),
  constraint provider_subscriptions_external_ids_len
    check (
      (billing_provider is null or char_length(billing_provider) <= 40)
      and (external_customer_id is null or char_length(external_customer_id) <= 255)
      and (external_subscription_id is null or char_length(external_subscription_id) <= 255)
    )
);

comment on table public.provider_subscriptions is
  'Provider subscription records. Owners may read their own; only admins or a verified payment webhook (service_role) may write.';

create index if not exists idx_provider_subscriptions_provider
  on public.provider_subscriptions (provider_id);
create index if not exists idx_provider_subscriptions_owner
  on public.provider_subscriptions (owner_id);
create unique index if not exists uq_provider_subscriptions_external
  on public.provider_subscriptions (billing_provider, external_subscription_id)
  where external_subscription_id is not null;

drop trigger if exists set_provider_subscriptions_updated_at on public.provider_subscriptions;
create trigger set_provider_subscriptions_updated_at
  before update on public.provider_subscriptions
  for each row execute function public.set_updated_at();

alter table public.provider_subscriptions enable row level security;
revoke all on public.provider_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on public.provider_subscriptions to authenticated;
grant all on public.provider_subscriptions to service_role;

drop policy if exists "Owners or admins read subscriptions" on public.provider_subscriptions;
create policy "Owners or admins read subscriptions"
  on public.provider_subscriptions
  for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or (select private.owns_provider(provider_subscriptions.provider_id))
    or (select private.is_admin())
  );

drop policy if exists "Admins insert subscriptions" on public.provider_subscriptions;
create policy "Admins insert subscriptions"
  on public.provider_subscriptions
  for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update subscriptions" on public.provider_subscriptions;
create policy "Admins update subscriptions"
  on public.provider_subscriptions
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete subscriptions" on public.provider_subscriptions;
create policy "Admins delete subscriptions"
  on public.provider_subscriptions
  for delete
  to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 4. Featured placements: link to subscription / verified payment event
--    Writes remain admin-only (RLS) or service_role (verified payment webhook).
-- ---------------------------------------------------------------------------
alter table public.featured_placements
  add column if not exists subscription_id uuid references public.provider_subscriptions(id) on delete set null,
  add column if not exists payment_event_id text;

alter table public.featured_placements
  drop constraint if exists featured_placements_payment_event_len;
alter table public.featured_placements
  add constraint featured_placements_payment_event_len
  check (payment_event_id is null or char_length(payment_event_id) <= 255);

create index if not exists idx_featured_placements_provider
  on public.featured_placements (provider_id);
create index if not exists idx_featured_placements_subscription
  on public.featured_placements (subscription_id);

-- ---------------------------------------------------------------------------
-- 5. Provider inquiry statistics (security_invoker => inherits RLS)
-- ---------------------------------------------------------------------------
create or replace view public.provider_inquiry_stats
with (security_invoker = true) as
select
  p.id as provider_id,
  p.owner_id,
  count(i.id) as total_inquiries,
  count(i.id) filter (where not i.is_read) as unread_inquiries,
  count(i.id) filter (where i.request_type = 'general') as general_inquiries,
  count(i.id) filter (where i.request_type = 'availability_update') as availability_requests,
  count(i.id) filter (where i.created_at >= now() - interval '30 days') as inquiries_last_30_days,
  max(i.created_at) as latest_inquiry_at
from public.providers p
left join public.parent_inquiries i on i.provider_id = p.id
where p.owner_id = (select auth.uid())
   or (select private.is_admin())
group by p.id, p.owner_id;

comment on view public.provider_inquiry_stats is
  'Per-provider inquiry statistics. security_invoker: callers only see listings they own (or all, if admin).';

revoke all on public.provider_inquiry_stats from public, anon, authenticated;
grant select on public.provider_inquiry_stats to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Profiles: role escalation guard (defense in depth)
-- ---------------------------------------------------------------------------
create or replace function private.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user in ('anon', 'authenticated')
     and not coalesce(private.is_admin(), false) then
    raise exception 'Only an administrator can change an account role.'
      using errcode = '42501';
  end if;
  if new.id is distinct from old.id then
    raise exception 'Account id cannot be changed.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_profile_role() from public, anon, authenticated;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before update on public.profiles
  for each row execute function private.guard_profile_role();

-- ---------------------------------------------------------------------------
-- 7. Input normalization (trim) on user-submitted tables
-- ---------------------------------------------------------------------------
create or replace function private.normalize_providers()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name := btrim(new.name);
  new.slug := lower(btrim(new.slug));
  new.summary := nullif(btrim(new.summary), '');
  new.description := nullif(btrim(new.description), '');
  new.address_line1 := nullif(btrim(new.address_line1), '');
  new.zip_code := nullif(btrim(new.zip_code), '');
  new.phone := nullif(btrim(new.phone), '');
  new.email := lower(nullif(btrim(new.email), ''));
  new.website_url := nullif(btrim(new.website_url), '');
  new.hours_text := nullif(btrim(new.hours_text), '');
  new.license_number := nullif(btrim(new.license_number), '');
  new.submitted_by_email := lower(nullif(btrim(new.submitted_by_email), ''));
  new.rejection_reason := nullif(btrim(new.rejection_reason), '');
  return new;
end;
$$;

create or replace function private.normalize_parent_inquiries()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.parent_name := btrim(new.parent_name);
  new.parent_email := lower(btrim(new.parent_email));
  new.parent_phone := nullif(btrim(new.parent_phone), '');
  new.child_age_group := nullif(btrim(new.child_age_group), '');
  new.message := btrim(new.message);
  return new;
end;
$$;

create or replace function private.normalize_listing_claims()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.business_email := lower(btrim(new.business_email));
  new.business_phone := nullif(btrim(new.business_phone), '');
  new.verification_notes := btrim(new.verification_notes);
  return new;
end;
$$;

create or replace function private.normalize_contact_messages()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.sender_name := btrim(new.sender_name);
  new.sender_email := lower(btrim(new.sender_email));
  new.subject := btrim(new.subject);
  new.message := btrim(new.message);
  return new;
end;
$$;

create or replace function private.normalize_profiles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.full_name := nullif(btrim(new.full_name), '');
  new.phone := nullif(btrim(new.phone), '');
  return new;
end;
$$;

revoke all on function private.normalize_providers() from public, anon, authenticated;
revoke all on function private.normalize_parent_inquiries() from public, anon, authenticated;
revoke all on function private.normalize_listing_claims() from public, anon, authenticated;
revoke all on function private.normalize_contact_messages() from public, anon, authenticated;
revoke all on function private.normalize_profiles() from public, anon, authenticated;

drop trigger if exists normalize_providers on public.providers;
create trigger normalize_providers
  before insert or update on public.providers
  for each row execute function private.normalize_providers();

drop trigger if exists normalize_parent_inquiries on public.parent_inquiries;
create trigger normalize_parent_inquiries
  before insert or update on public.parent_inquiries
  for each row execute function private.normalize_parent_inquiries();

drop trigger if exists normalize_listing_claims on public.listing_claims;
create trigger normalize_listing_claims
  before insert or update on public.listing_claims
  for each row execute function private.normalize_listing_claims();

drop trigger if exists normalize_contact_messages on public.contact_messages;
create trigger normalize_contact_messages
  before insert or update on public.contact_messages
  for each row execute function private.normalize_contact_messages();

drop trigger if exists normalize_profiles on public.profiles;
create trigger normalize_profiles
  before insert or update on public.profiles
  for each row execute function private.normalize_profiles();

-- Normalize existing rows so the new constraints can be validated.
update public.providers set name = name;
update public.parent_inquiries set parent_name = parent_name;
update public.listing_claims set business_email = business_email;
update public.contact_messages set sender_name = sender_name;
update public.profiles set id = id;

-- ---------------------------------------------------------------------------
-- 8. Validation CHECK constraints
-- ---------------------------------------------------------------------------
alter table public.providers
  drop constraint if exists providers_name_valid,
  drop constraint if exists providers_slug_valid,
  drop constraint if exists providers_text_lengths,
  drop constraint if exists providers_email_format,
  drop constraint if exists providers_submitted_by_email_format,
  drop constraint if exists providers_website_format,
  drop constraint if exists providers_age_groups_valid,
  drop constraint if exists providers_open_age_groups_valid;

alter table public.providers
  add constraint providers_name_valid
    check (name = btrim(name) and char_length(name) between 2 and 160),
  add constraint providers_slug_valid
    check (char_length(slug) between 1 and 200 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add constraint providers_text_lengths
    check (
      (summary is null or char_length(summary) <= 280)
      and (description is null or char_length(description) <= 5000)
      and (address_line1 is null or char_length(address_line1) <= 200)
      and (zip_code is null or char_length(zip_code) <= 12)
      and (phone is null or char_length(phone) <= 40)
      and (hours_text is null or char_length(hours_text) <= 500)
      and (license_number is null or char_length(license_number) <= 80)
      and (rejection_reason is null or char_length(rejection_reason) <= 2000)
    ),
  add constraint providers_email_format
    check (email is null or (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  add constraint providers_submitted_by_email_format
    check (submitted_by_email is null or (char_length(submitted_by_email) <= 254 and submitted_by_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  add constraint providers_website_format
    check (website_url is null or (char_length(website_url) <= 300 and website_url ~* '^https?://[^[:space:]]+$')),
  add constraint providers_age_groups_valid
    check (age_groups <@ array['infant', 'toddler', 'preschool', 'school_age']::text[]),
  add constraint providers_open_age_groups_valid
    check (open_age_groups <@ array['infant', 'toddler', 'preschool', 'school_age']::text[]);

alter table public.parent_inquiries
  drop constraint if exists parent_inquiries_name_valid,
  drop constraint if exists parent_inquiries_email_format,
  drop constraint if exists parent_inquiries_phone_valid,
  drop constraint if exists parent_inquiries_message_valid,
  drop constraint if exists parent_inquiries_child_age_group_valid;

alter table public.parent_inquiries
  add constraint parent_inquiries_name_valid
    check (parent_name = btrim(parent_name) and char_length(parent_name) between 1 and 120),
  add constraint parent_inquiries_email_format
    check (char_length(parent_email) between 3 and 254 and parent_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  add constraint parent_inquiries_phone_valid
    check (parent_phone is null or char_length(parent_phone) <= 40),
  add constraint parent_inquiries_message_valid
    check (message = btrim(message) and char_length(message) between 1 and 5000),
  add constraint parent_inquiries_child_age_group_valid
    check (child_age_group is null or child_age_group in ('infant', 'toddler', 'preschool', 'school_age'));

alter table public.listing_claims
  drop constraint if exists listing_claims_email_format,
  drop constraint if exists listing_claims_phone_valid,
  drop constraint if exists listing_claims_notes_valid;

alter table public.listing_claims
  add constraint listing_claims_email_format
    check (char_length(business_email) between 3 and 254 and business_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  add constraint listing_claims_phone_valid
    check (business_phone is null or char_length(business_phone) <= 40),
  add constraint listing_claims_notes_valid
    check (verification_notes = btrim(verification_notes) and char_length(verification_notes) between 10 and 2000);

alter table public.contact_messages
  drop constraint if exists contact_messages_email_format,
  drop constraint if exists contact_messages_trimmed;

alter table public.contact_messages
  add constraint contact_messages_email_format
    check (sender_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  add constraint contact_messages_trimmed
    check (
      sender_name = btrim(sender_name)
      and subject = btrim(subject)
      and message = btrim(message)
    );

alter table public.profiles
  drop constraint if exists profiles_text_lengths;
alter table public.profiles
  add constraint profiles_text_lengths
    check (
      char_length(email) <= 254
      and (full_name is null or char_length(full_name) <= 120)
      and (phone is null or char_length(phone) <= 40)
    );

-- ---------------------------------------------------------------------------
-- 9. Search performance indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_providers_approved_city_availability
  on public.providers (city_id, availability)
  where status = 'approved';

create index if not exists idx_providers_name_trgm
  on public.providers using gin (name extensions.gin_trgm_ops);
create index if not exists idx_providers_summary_trgm
  on public.providers using gin (summary extensions.gin_trgm_ops);
create index if not exists idx_providers_description_trgm
  on public.providers using gin (description extensions.gin_trgm_ops);

create index if not exists idx_providers_search_fts
  on public.providers using gin (
    to_tsvector('english', coalesce(name, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(description, ''))
  )
  where status = 'approved';

create index if not exists idx_providers_age_groups
  on public.providers using gin (age_groups);

create index if not exists idx_providers_approved_by
  on public.providers (approved_by);

create index if not exists idx_inquiries_provider_unread
  on public.parent_inquiries (provider_id)
  where is_read = false;

-- ---------------------------------------------------------------------------
-- 10. Merge duplicate permissive policies (identical rules, one evaluation)
-- ---------------------------------------------------------------------------
-- profiles UPDATE (authenticated): own profile without role change, or any profile if admin.
drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Admins update profiles" on public.profiles;
drop policy if exists "Users or admins update profiles" on public.profiles;
create policy "Users or admins update profiles"
  on public.profiles
  for update
  to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_admin())
  )
  with check (
    (
      id = (select auth.uid())
      and role = (select private."current_role"())
    )
    or (select private.is_admin())
  );

-- providers INSERT: anon may only submit unowned pending listings.
drop policy if exists "Anyone can submit pending listing" on public.providers;
drop policy if exists "Anonymous visitors submit pending listing" on public.providers;
create policy "Anonymous visitors submit pending listing"
  on public.providers
  for insert
  to anon
  with check (
    status = 'pending'
    and license_verified = false
    and owner_id is null
  );

-- providers INSERT: signed-in users may submit pending listings that are unowned or their own.
drop policy if exists "Authenticated providers submit owned pending listing" on public.providers;
drop policy if exists "Signed-in users submit pending listing" on public.providers;
create policy "Signed-in users submit pending listing"
  on public.providers
  for insert
  to authenticated
  with check (
    status = 'pending'
    and license_verified = false
    and (owner_id is null or owner_id = (select auth.uid()))
  );

-- providers UPDATE (authenticated): owner edits own non-protected fields, or admin manages any listing.
drop policy if exists "Owners update own listing fields" on public.providers;
drop policy if exists "Admins update providers" on public.providers;
drop policy if exists "Owners or admins update providers" on public.providers;
create policy "Owners or admins update providers"
  on public.providers
  for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    or (select private.is_admin())
  )
  with check (
    (select private.is_admin())
    or (
      owner_id = (select auth.uid())
      and exists (
        select 1
        from private.provider_protected(providers.id) pp
        where pp.owner_id = (select auth.uid())
          and pp.status = providers.status
          and pp.license_verified = providers.license_verified
      )
    )
  );
