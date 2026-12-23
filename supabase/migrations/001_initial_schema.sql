-- 001_initial_schema.sql
-- Rocket City Care Finder: enums, 10 tables, indexes, triggers.

-- Enums (idempotent)
do $$ begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typname = 'user_role') then
    create type public.user_role as enum ('parent', 'provider', 'admin');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typname = 'listing_status') then
    create type public.listing_status as enum ('pending', 'approved', 'rejected', 'archived');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typname = 'availability_status') then
    create type public.availability_status as enum ('openings_now', 'waitlist', 'full', 'unknown');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typname = 'claim_status') then
    create type public.claim_status as enum ('pending', 'approved', 'rejected');
  end if;
end $$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role public.user_role not null default 'provider',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. cities
create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  county text not null,
  state text not null default 'AL',
  description text,
  sort_order int not null default 0
);

-- 3. categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order int not null default 0
);

-- 4. providers
create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  city_id uuid not null references public.cities(id),
  name text not null,
  slug text not null unique,
  summary text,
  description text,
  address_line1 text,
  zip_code text,
  phone text,
  email text,
  website_url text,
  hours_text text,
  age_groups text[] not null default '{}',          -- e.g. {'infant','toddler','preschool','school_age'}
  availability public.availability_status not null default 'unknown',
  availability_updated_at timestamptz,
  accepts_subsidy boolean,                          -- nullable: never guessed
  license_number text,                              -- nullable: only entered when verified/provided
  license_verified boolean not null default false,
  status public.listing_status not null default 'pending',
  submitted_by_email text,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. provider_categories
create table if not exists public.provider_categories (
  provider_id uuid not null references public.providers(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (provider_id, category_id)
);

-- 6. provider_photos
create table if not exists public.provider_photos (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  storage_path text not null,
  alt_text text not null,
  is_primary boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 7. listing_claims
create table if not exists public.listing_claims (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  business_email text not null,
  business_phone text,
  verification_notes text not null,
  status public.claim_status not null default 'pending',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8. parent_inquiries
create table if not exists public.parent_inquiries (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  parent_name text not null,
  parent_email text not null,
  parent_phone text,
  child_age_group text,
  desired_start_date date,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. featured_placements
create table if not exists public.featured_placements (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  tier text not null default 'featured',            -- ready for future subscription tiers
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  is_active boolean not null default true,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint featured_placements_window check (ends_at > starts_at)
);

-- 10. admin_audit_log
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id),
  action text not null,
  target_table text not null,
  target_id uuid not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes for fast public search & SEO lookups
create index if not exists idx_providers_status_city on public.providers(status, city_id);
create index if not exists idx_providers_city on public.providers(city_id);
create index if not exists idx_providers_availability on public.providers(availability) where status = 'approved';
create index if not exists idx_providers_owner on public.providers(owner_id);
create index if not exists idx_featured_active on public.featured_placements(provider_id, ends_at) where is_active = true;
create index if not exists idx_featured_created_by on public.featured_placements(created_by);
create index if not exists idx_inquiries_provider on public.parent_inquiries(provider_id, created_at desc);
create index if not exists idx_provider_categories_category on public.provider_categories(category_id);
create index if not exists idx_provider_photos_provider on public.provider_photos(provider_id);
create index if not exists idx_listing_claims_provider on public.listing_claims(provider_id);
create index if not exists idx_listing_claims_claimant on public.listing_claims(claimant_id);
create index if not exists idx_listing_claims_reviewed_by on public.listing_claims(reviewed_by);
create index if not exists idx_admin_audit_log_admin on public.admin_audit_log(admin_id);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_providers_updated_at on public.providers;
create trigger set_providers_updated_at
  before update on public.providers
  for each row execute function public.set_updated_at();

-- Create a profile row whenever a new auth user signs up.
-- Role is always 'provider' here; it is never taken from user-editable metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'provider'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
