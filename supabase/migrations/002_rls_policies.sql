-- 002_rls_policies.sql
-- Rocket City Care Finder: private admin helper + Row Level Security on all 10 tables.

-- Private (non-exposed) schema for security-definer helpers
create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Returns the stored role of the current user (bypasses RLS to avoid policy recursion).
create or replace function private.current_role()
returns public.user_role
language sql
security definer
stable
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

-- Returns stored protected fields of a provider row (bypasses RLS to avoid policy recursion).
create or replace function private.provider_protected(p_id uuid)
returns table (owner_id uuid, status public.listing_status, license_verified boolean)
language sql
security definer
stable
set search_path = ''
as $$
  select p.owner_id, p.status, p.license_verified from public.providers p where p.id = p_id;
$$;

-- True when the current user owns the given provider listing.
create or replace function private.owns_provider(p_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.providers p
    where p.id = p_id and p.owner_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public, anon;
revoke all on function private.current_role() from public, anon;
revoke all on function private.provider_protected(uuid) from public, anon;
revoke all on function private.owns_provider(uuid) from public, anon;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.current_role() to authenticated;
grant execute on function private.provider_protected(uuid) to authenticated;
grant execute on function private.owns_provider(uuid) to authenticated;

-- Enable RLS on all 10 tables
alter table public.profiles enable row level security;
alter table public.cities enable row level security;
alter table public.categories enable row level security;
alter table public.providers enable row level security;
alter table public.provider_categories enable row level security;
alter table public.provider_photos enable row level security;
alter table public.listing_claims enable row level security;
alter table public.parent_inquiries enable row level security;
alter table public.featured_placements enable row level security;
alter table public.admin_audit_log enable row level security;

-- ---------------------------------------------------------------------------
-- Table privileges: RLS decides rows; GRANTs decide which operations are even possible.
-- ---------------------------------------------------------------------------
revoke all on public.profiles, public.cities, public.categories, public.providers,
  public.provider_categories, public.provider_photos, public.listing_claims,
  public.parent_inquiries, public.featured_placements, public.admin_audit_log
  from anon, authenticated;

grant select on public.cities, public.categories, public.providers,
  public.provider_categories, public.provider_photos, public.featured_placements to anon;
grant insert on public.providers, public.parent_inquiries to anon;

grant select, insert, update, delete on public.cities, public.categories, public.providers,
  public.provider_categories, public.provider_photos, public.listing_claims,
  public.parent_inquiries, public.featured_placements to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.admin_audit_log to authenticated;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists "Users view own profile" on public.profiles;
create policy "Users view own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and role = (select private.current_role())   -- cannot change own role
  );

drop policy if exists "Admins update profiles" on public.profiles;
create policy "Admins update profiles" on public.profiles
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- cities / categories: public read, admin write
-- ---------------------------------------------------------------------------
drop policy if exists "Public read cities" on public.cities;
create policy "Public read cities" on public.cities
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins insert cities" on public.cities;
create policy "Admins insert cities" on public.cities
  for insert to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update cities" on public.cities;
create policy "Admins update cities" on public.cities
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete cities" on public.cities;
create policy "Admins delete cities" on public.cities
  for delete to authenticated
  using ((select private.is_admin()));

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories" on public.categories
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins insert categories" on public.categories;
create policy "Admins insert categories" on public.categories
  for insert to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update categories" on public.categories;
create policy "Admins update categories" on public.categories
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete categories" on public.categories;
create policy "Admins delete categories" on public.categories
  for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- providers
-- ---------------------------------------------------------------------------
drop policy if exists "Public read approved providers" on public.providers;
create policy "Public read approved providers" on public.providers
  for select to anon
  using (status = 'approved');

drop policy if exists "Signed-in read providers" on public.providers;
create policy "Signed-in read providers" on public.providers
  for select to authenticated
  using (
    status = 'approved'
    or owner_id = (select auth.uid())
    or (select private.is_admin())
  );

-- Public business submission: always lands as pending, unverified, unowned.
drop policy if exists "Anyone can submit pending listing" on public.providers;
create policy "Anyone can submit pending listing" on public.providers
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and license_verified = false
    and owner_id is null
  );

drop policy if exists "Owners update own listing fields" on public.providers;
create policy "Owners update own listing fields" on public.providers
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from private.provider_protected(providers.id) pp
      where pp.owner_id = (select auth.uid())
        and pp.status = providers.status                 -- cannot self-approve
        and pp.license_verified = providers.license_verified  -- cannot self-verify license
    )
  );

drop policy if exists "Admins update providers" on public.providers;
create policy "Admins update providers" on public.providers
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete providers" on public.providers;
create policy "Admins delete providers" on public.providers
  for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- provider_categories / provider_photos
-- ---------------------------------------------------------------------------
drop policy if exists "Public read categories of approved providers" on public.provider_categories;
create policy "Public read categories of approved providers" on public.provider_categories
  for select to anon
  using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));

drop policy if exists "Signed-in read provider categories" on public.provider_categories;
create policy "Signed-in read provider categories" on public.provider_categories
  for select to authenticated
  using (
    exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved')
    or (select private.owns_provider(provider_id))
    or (select private.is_admin())
  );

drop policy if exists "Owners or admins insert provider categories" on public.provider_categories;
create policy "Owners or admins insert provider categories" on public.provider_categories
  for insert to authenticated
  with check ((select private.owns_provider(provider_id)) or (select private.is_admin()));

drop policy if exists "Owners or admins update provider categories" on public.provider_categories;
create policy "Owners or admins update provider categories" on public.provider_categories
  for update to authenticated
  using ((select private.owns_provider(provider_id)) or (select private.is_admin()))
  with check ((select private.owns_provider(provider_id)) or (select private.is_admin()));

drop policy if exists "Owners or admins delete provider categories" on public.provider_categories;
create policy "Owners or admins delete provider categories" on public.provider_categories
  for delete to authenticated
  using ((select private.owns_provider(provider_id)) or (select private.is_admin()));

drop policy if exists "Public read photos of approved providers" on public.provider_photos;
create policy "Public read photos of approved providers" on public.provider_photos
  for select to anon
  using (exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'));

drop policy if exists "Signed-in read provider photos" on public.provider_photos;
create policy "Signed-in read provider photos" on public.provider_photos
  for select to authenticated
  using (
    exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved')
    or (select private.owns_provider(provider_id))
    or (select private.is_admin())
  );

drop policy if exists "Owners or admins insert provider photos" on public.provider_photos;
create policy "Owners or admins insert provider photos" on public.provider_photos
  for insert to authenticated
  with check ((select private.owns_provider(provider_id)) or (select private.is_admin()));

drop policy if exists "Owners or admins update provider photos" on public.provider_photos;
create policy "Owners or admins update provider photos" on public.provider_photos
  for update to authenticated
  using ((select private.owns_provider(provider_id)) or (select private.is_admin()))
  with check ((select private.owns_provider(provider_id)) or (select private.is_admin()));

drop policy if exists "Owners or admins delete provider photos" on public.provider_photos;
create policy "Owners or admins delete provider photos" on public.provider_photos
  for delete to authenticated
  using ((select private.owns_provider(provider_id)) or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- listing_claims
-- ---------------------------------------------------------------------------
drop policy if exists "Authenticated users submit claims" on public.listing_claims;
create policy "Authenticated users submit claims" on public.listing_claims
  for insert to authenticated
  with check (
    claimant_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

drop policy if exists "Users view own claims" on public.listing_claims;
create policy "Users view own claims" on public.listing_claims
  for select to authenticated
  using (claimant_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "Admins update claims" on public.listing_claims;
create policy "Admins update claims" on public.listing_claims
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete claims" on public.listing_claims;
create policy "Admins delete claims" on public.listing_claims
  for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- parent_inquiries
-- ---------------------------------------------------------------------------
drop policy if exists "Public submit inquiry" on public.parent_inquiries;
create policy "Public submit inquiry" on public.parent_inquiries
  for insert to anon, authenticated
  with check (
    is_read = false
    and exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved')
  );

drop policy if exists "Owner or admin reads inquiries" on public.parent_inquiries;
create policy "Owner or admin reads inquiries" on public.parent_inquiries
  for select to authenticated
  using (
    (select private.is_admin())
    or (select private.owns_provider(provider_id))
  );

drop policy if exists "Owner or admin updates inquiries" on public.parent_inquiries;
create policy "Owner or admin updates inquiries" on public.parent_inquiries
  for update to authenticated
  using ((select private.is_admin()) or (select private.owns_provider(provider_id)))
  with check ((select private.is_admin()) or (select private.owns_provider(provider_id)));

drop policy if exists "Owner or admin deletes inquiries" on public.parent_inquiries;
create policy "Owner or admin deletes inquiries" on public.parent_inquiries
  for delete to authenticated
  using ((select private.is_admin()) or (select private.owns_provider(provider_id)));

-- ---------------------------------------------------------------------------
-- featured_placements
-- ---------------------------------------------------------------------------
drop policy if exists "Public read active featured" on public.featured_placements;
create policy "Public read active featured" on public.featured_placements
  for select to anon
  using (
    is_active = true and starts_at <= now() and ends_at >= now()
    and exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved')
  );

drop policy if exists "Signed-in read featured" on public.featured_placements;
create policy "Signed-in read featured" on public.featured_placements
  for select to authenticated
  using (
    (is_active = true and starts_at <= now() and ends_at >= now()
      and exists (select 1 from public.providers p where p.id = provider_id and p.status = 'approved'))
    or (select private.is_admin())
  );

drop policy if exists "Admins insert featured" on public.featured_placements;
create policy "Admins insert featured" on public.featured_placements
  for insert to authenticated
  with check ((select private.is_admin()));

drop policy if exists "Admins update featured" on public.featured_placements;
create policy "Admins update featured" on public.featured_placements
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins delete featured" on public.featured_placements;
create policy "Admins delete featured" on public.featured_placements
  for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- admin_audit_log (append-only for admins)
-- ---------------------------------------------------------------------------
drop policy if exists "Admins read audit log" on public.admin_audit_log;
create policy "Admins read audit log" on public.admin_audit_log
  for select to authenticated
  using ((select private.is_admin()));

drop policy if exists "Admins write audit log" on public.admin_audit_log;
create policy "Admins write audit log" on public.admin_audit_log
  for insert to authenticated
  with check ((select private.is_admin()) and admin_id = (select auth.uid()));
