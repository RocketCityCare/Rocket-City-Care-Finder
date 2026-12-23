-- ============================================================================
-- Rocket City Care Finder — 009 QA & Security Hardening
-- Prevents duplicate active listings (same normalized name + city), prevents
-- duplicate pending claims per user/provider, and restricts claim submissions
-- to approved, unowned listings.
-- ============================================================================

-- 1. Prevent duplicate pending/approved listings with the same name in the same city
create unique index if not exists uq_providers_active_name_city
  on public.providers (city_id, lower(btrim(name)))
  where status in ('pending', 'approved');

-- 2. Prevent duplicate pending ownership claims by the same user for the same listing
create unique index if not exists uq_listing_claims_pending_per_user
  on public.listing_claims (provider_id, claimant_id)
  where status = 'pending' and claimant_id is not null;

-- 3. Harden listing_claims INSERT policy: only allow claims on approved, unowned listings
drop policy if exists "Authenticated users submit claims" on public.listing_claims;
create policy "Authenticated users submit claims"
  on public.listing_claims for insert
  to authenticated
  with check (
    claimant_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1
      from public.providers p
      where p.id = listing_claims.provider_id
        and p.status = 'approved'
        and p.owner_id is null
    )
  );
