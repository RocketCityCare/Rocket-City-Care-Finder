-- 003_storage_bucket.sql
-- Rocket City Care Finder: provider-photos bucket (public read, 3 MB, jpeg/png/webp)
-- and folder-scoped upload/replace/delete rules.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'provider-photos',
  'provider-photos',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Helper: may the current user manage files in folder <provider_id>/... ?
create or replace function private.can_manage_provider_folder(p_folder text)
returns boolean
language plpgsql
security definer
stable
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_folder is null or p_folder !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  v_id := p_folder::uuid;
  return private.is_admin() or private.owns_provider(v_id);
end;
$$;

revoke all on function private.can_manage_provider_folder(text) from public, anon;
grant execute on function private.can_manage_provider_folder(text) to authenticated;

-- Public read (download / list) of provider photos
drop policy if exists "Public read provider photos" on storage.objects;
create policy "Public read provider photos" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'provider-photos');

-- Owners/admins upload into their own provider folder
drop policy if exists "Owners upload provider photos" on storage.objects;
create policy "Owners upload provider photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'provider-photos'
    and (select private.can_manage_provider_folder((storage.foldername(name))[1]))
  );

-- Owners/admins replace (upsert) their own provider photos
drop policy if exists "Owners update provider photos" on storage.objects;
create policy "Owners update provider photos" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'provider-photos'
    and (select private.can_manage_provider_folder((storage.foldername(name))[1]))
  )
  with check (
    bucket_id = 'provider-photos'
    and (select private.can_manage_provider_folder((storage.foldername(name))[1]))
  );

-- Owners/admins delete their own provider photos
drop policy if exists "Owners delete provider photos" on storage.objects;
create policy "Owners delete provider photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'provider-photos'
    and (select private.can_manage_provider_folder((storage.foldername(name))[1]))
  );
