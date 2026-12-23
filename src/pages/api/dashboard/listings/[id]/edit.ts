import type { APIRoute } from 'astro';
import { getOwnedListing } from '../../../../../lib/dashboard';
import { formDataToObject, listingEditSchema, parseTriState } from '../../../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect, locals, params }) => {
  const listingId = params.id ?? '';
  const back = `/dashboard/listings/${listingId}/edit`;
  const supabase = locals.supabase;
  const user = locals.user;
  if (!supabase || !user) return redirect(`/auth/login?next=${encodeURIComponent(back)}`);

  const listing = await getOwnedListing(supabase, listingId, user.id);
  if (!listing) return new Response('Listing not found', { status: 404 });

  const payload = formDataToObject(await request.formData());
  const parsed = listingEditSchema.safeParse(payload);
  if (!parsed.success) return redirect(`${back}?error=1`);

  const { error } = await supabase
    .from('providers')
    .update({
      name: parsed.data.name,
      city_id: parsed.data.city_id,
      summary: parsed.data.summary || null,
      description: parsed.data.description || null,
      address_line1: parsed.data.address_line1 || null,
      zip_code: parsed.data.zip_code || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      website_url: parsed.data.website_url || null,
      hours_text: parsed.data.hours_text || null,
      license_number: parsed.data.license_number || null,
      operating_hours_type: parsed.data.operating_hours_type || null,
      age_groups: parsed.data.age_groups,
      offers_infant_care: parseTriState(parsed.data.offers_infant_care),
      offers_evening_care: parseTriState(parsed.data.offers_evening_care),
      offers_weekend_care: parseTriState(parsed.data.offers_weekend_care),
      offers_part_time: parseTriState(parsed.data.offers_part_time),
      accepts_subsidy: parseTriState(parsed.data.accepts_subsidy),
      special_needs_experience: parseTriState(parsed.data.special_needs_experience),
    })
    .eq('id', listing.id)
    .eq('owner_id', user.id);

  if (error) return redirect(`${back}?error=1`);

  const { data: existing } = await supabase.from('provider_categories').select('category_id').eq('provider_id', listing.id);
  const current = new Set((existing ?? []).map((row) => row.category_id));
  const next = new Set(parsed.data.category_ids);
  const toDelete = [...current].filter((id) => !next.has(id));
  const toInsert = [...next].filter((id) => !current.has(id));

  if (toDelete.length > 0) {
    await supabase.from('provider_categories').delete().eq('provider_id', listing.id).in('category_id', toDelete);
  }
  if (toInsert.length > 0) {
    await supabase.from('provider_categories').insert(toInsert.map((category_id) => ({ provider_id: listing.id, category_id })));
  }

  return redirect(`${back}?saved=1`);
};
