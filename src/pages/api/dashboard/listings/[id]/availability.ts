import type { APIRoute } from 'astro';
import { getOwnedListing } from '../../../../../lib/dashboard';
import { availabilitySchema, formDataToObject } from '../../../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect, locals, params }) => {
  const listingId = params.id ?? '';
  const back = `/dashboard/listings/${listingId}/availability`;
  const supabase = locals.supabase;
  const user = locals.user;
  if (!supabase || !user) return redirect(`/auth/login?next=${encodeURIComponent(back)}`);

  const listing = await getOwnedListing(supabase, listingId, user.id);
  if (!listing) return new Response('Listing not found', { status: 404 });

  const payload = formDataToObject(await request.formData());
  const parsed = availabilitySchema.safeParse(payload);
  if (!parsed.success) return redirect(`${back}?error=1`);

  const confirmedAt = new Date().toISOString();
  const { error } = await supabase
    .from('providers')
    .update({
      availability: parsed.data.availability,
      open_age_groups: parsed.data.open_age_groups,
      accepting_inquiries: parsed.data.accepting_inquiries === 'true',
      availability_confirmed_at: confirmedAt,
      availability_updated_at: confirmedAt,
    })
    .eq('id', listing.id)
    .eq('owner_id', user.id);

  if (error) return redirect(`${back}?error=1`);
  return redirect(`${back}?saved=1`);
};
