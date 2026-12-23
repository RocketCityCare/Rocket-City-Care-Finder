-- 005_public_site_extensions.sql
-- Rocket City Care Finder: extensions for the public site.
-- Adds Toney and Triana, the Licensed Home Daycare category, provider filter and
-- confirmed-availability columns, the public contact_messages table (RLS, admin-only reads),
-- and a request_type on parent_inquiries.
-- No businesses, reviews, ratings, licensing, or availability are seeded.

-- ---------------------------------------------------------------------------
-- 1. Missing North Alabama cities
-- ---------------------------------------------------------------------------
insert into public.cities (name, slug, county, state, sort_order) values
  ('Toney',  'toney',  'Madison County', 'AL', 13),
  ('Triana', 'triana', 'Madison County', 'AL', 14)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Licensed Home Daycare category (existing "In-Home Care" is kept unchanged)
-- ---------------------------------------------------------------------------
insert into public.categories (name, slug, sort_order) values
  ('Licensed Home Daycare', 'licensed-home-daycare', 9)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Provider filter and confirmed-availability columns.
--    Nullable booleans mean "not confirmed" (NULL) rather than yes/no, so nothing
--    is assumed. accepting_inquiries defaults to false, so no provider is ever
--    labeled as accepting children without confirmation.
-- ---------------------------------------------------------------------------
alter table public.providers
  add column if not exists offers_evening_care boolean,
  add column if not exists offers_weekend_care boolean,
  add column if not exists offers_part_time boolean,
  add column if not exists offers_infant_care boolean,
  add column if not exists special_needs_experience boolean,
  add column if not exists accepting_inquiries boolean not null default false,
  add column if not exists open_age_groups text[] not null default '{}',
  add column if not exists availability_confirmed_at timestamptz,
  add column if not exists operating_hours_type text;

alter table public.providers
  drop constraint if exists providers_operating_hours_type_check;
alter table public.providers
  add constraint providers_operating_hours_type_check
  check (operating_hours_type is null or operating_hours_type in ('standard', 'extended', 'evening_weekend', '24_hour'));

comment on column public.providers.accepting_inquiries is
  'True only after the provider or an admin confirms the provider is accepting inquiries. Defaults to false.';
comment on column public.providers.availability_confirmed_at is
  'When availability was last confirmed by the provider or an admin. NULL means never confirmed.';
comment on column public.providers.open_age_groups is
  'Age groups with confirmed openings. Empty means none confirmed.';

-- Partial indexes for filtering approved providers
create index if not exists idx_providers_approved_accepting_inquiries
  on public.providers (accepting_inquiries) where status = 'approved';
create index if not exists idx_providers_approved_accepts_subsidy
  on public.providers (accepts_subsidy) where status = 'approved';
create index if not exists idx_providers_approved_special_needs
  on public.providers (special_needs_experience) where status = 'approved';
create index if not exists idx_providers_approved_weekend_care
  on public.providers (offers_weekend_care) where status = 'approved';
create index if not exists idx_providers_approved_part_time
  on public.providers (offers_part_time) where status = 'approved';
create index if not exists idx_providers_approved_infant_care
  on public.providers (offers_infant_care) where status = 'approved';
create index if not exists idx_providers_approved_operating_hours_type
  on public.providers (operating_hours_type) where status = 'approved';
create index if not exists idx_providers_open_age_groups
  on public.providers using gin (open_age_groups);

-- ---------------------------------------------------------------------------
-- 4. Public contact form messages
-- ---------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  subject text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint contact_messages_sender_name_len check (char_length(sender_name) between 1 and 120),
  constraint contact_messages_sender_email_len check (char_length(sender_email) between 3 and 254),
  constraint contact_messages_subject_len check (char_length(subject) between 1 and 200),
  constraint contact_messages_message_len check (char_length(message) between 1 and 5000)
);

create index if not exists idx_contact_messages_created_at
  on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

revoke all on public.contact_messages from public, anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;

drop policy if exists "Public submit contact message" on public.contact_messages;
create policy "Public submit contact message" on public.contact_messages
  for insert to anon, authenticated
  with check (is_read = false);

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages" on public.contact_messages
  for select to authenticated
  using ((select private.is_admin()));

drop policy if exists "Admins update contact messages" on public.contact_messages;
create policy "Admins update contact messages" on public.contact_messages
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 5. Inquiry type: general inquiry or request for updated availability
-- ---------------------------------------------------------------------------
alter table public.parent_inquiries
  add column if not exists request_type text not null default 'general';

alter table public.parent_inquiries
  drop constraint if exists parent_inquiries_request_type_check;
alter table public.parent_inquiries
  add constraint parent_inquiries_request_type_check
  check (request_type in ('general', 'availability_update'));
