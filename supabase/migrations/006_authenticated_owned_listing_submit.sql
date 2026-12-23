-- 006_authenticated_owned_listing_submit.sql
-- Allow signed-in providers to submit a pending listing they own.
-- Anonymous submissions still require owner_id IS NULL via the existing policy.

drop policy if exists "Authenticated providers submit owned pending listing" on public.providers;
create policy "Authenticated providers submit owned pending listing"
  on public.providers
  for insert
  to authenticated
  with check (
    status = 'pending'
    and license_verified = false
    and owner_id = (select auth.uid())
  );
