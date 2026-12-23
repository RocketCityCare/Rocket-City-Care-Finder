import type { APIRoute } from 'astro';
import { getEntitlementsForProvider } from '../../../../../lib/billing';
import { getOwnedListing, isAllowedPhoto, photoExtension } from '../../../../../lib/dashboard';
import { matchesImageMagicBytes } from '../../../../../lib/security';

export const POST: APIRoute = async ({ request, redirect, locals, params }) => {
  const listingId = params.id ?? '';
  const back = `/dashboard/listings/${listingId}/photos`;
  const supabase = locals.supabase;
  const user = locals.user;
  if (!supabase || !user) return redirect(`/auth/login?next=${encodeURIComponent(back)}`);

  const listing = await getOwnedListing(supabase, listingId, user.id);
  if (!listing) return new Response('Listing not found', { status: 404 });

  const formData = await request.formData();
  const action = String(formData.get('action') ?? '');

  if (action === 'upload') {
    const file = formData.get('photo');
    const altText = String(formData.get('alt_text') ?? '').trim();
    const makePrimary = String(formData.get('is_primary') ?? '') === 'true';
    if (!(file instanceof File) || !altText) return redirect(`${back}?error=1`);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return redirect(`${back}?error=type`);
    if (file.size > 3 * 1024 * 1024) return redirect(`${back}?error=size`);
    if (!isAllowedPhoto(file)) return redirect(`${back}?error=1`);

    const ext = photoExtension(file.type);
    if (!ext) return redirect(`${back}?error=type`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesImageMagicBytes(bytes, file.type)) return redirect(`${back}?error=type`);

    const { count } = await supabase
      .from('provider_photos')
      .select('id', { count: 'exact', head: true })
      .eq('provider_id', listing.id);

    const entitlements = await getEntitlementsForProvider(supabase, listing.id);
    if ((count ?? 0) >= entitlements.photoLimit) {
      return redirect(`${back}?error=limit`);
    }

    const storagePath = `${listing.id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('provider-photos').upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) return redirect(`${back}?error=1`);

    if (makePrimary) {
      await supabase.from('provider_photos').update({ is_primary: false }).eq('provider_id', listing.id);
    }

    const { error: insertError } = await supabase.from('provider_photos').insert({
      provider_id: listing.id,
      storage_path: storagePath,
      alt_text: altText.slice(0, 160),
      is_primary: makePrimary || (count ?? 0) === 0,
      sort_order: count ?? 0,
    });

    if (insertError) {
      await supabase.storage.from('provider-photos').remove([storagePath]);
      return redirect(`${back}?error=1`);
    }
    return redirect(`${back}?saved=1`);
  }

  const photoId = String(formData.get('photo_id') ?? '');
  if (!photoId) return redirect(`${back}?error=1`);

  const { data: photo } = await supabase
    .from('provider_photos')
    .select('*')
    .eq('id', photoId)
    .eq('provider_id', listing.id)
    .maybeSingle();
  if (!photo) return redirect(`${back}?error=1`);

  if (action === 'primary') {
    await supabase.from('provider_photos').update({ is_primary: false }).eq('provider_id', listing.id);
    const { error } = await supabase.from('provider_photos').update({ is_primary: true }).eq('id', photo.id);
    if (error) return redirect(`${back}?error=1`);
    return redirect(`${back}?saved=1`);
  }

  if (action === 'delete') {
    const { error: storageError } = await supabase.storage.from('provider-photos').remove([photo.storage_path]);
    if (storageError) return redirect(`${back}?error=1`);
    const { error } = await supabase.from('provider_photos').delete().eq('id', photo.id).eq('provider_id', listing.id);
    if (error) return redirect(`${back}?error=1`);
    if (photo.is_primary) {
      const { data: remaining } = await supabase
        .from('provider_photos')
        .select('id')
        .eq('provider_id', listing.id)
        .order('sort_order')
        .limit(1);
      if (remaining?.[0]) {
        await supabase.from('provider_photos').update({ is_primary: true }).eq('id', remaining[0].id);
      }
    }
    return redirect(`${back}?saved=1`);
  }

  return redirect(`${back}?error=1`);
};
