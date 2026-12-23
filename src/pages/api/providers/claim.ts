import type { APIRoute } from 'astro';
import { createCookieClient } from '../../../lib/supabase/server';
import { claimSchema, formDataToObject, honeypotTripped } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const slug = typeof payload.provider_slug === 'string' ? payload.provider_slug : '';
  const back = slug ? `/claim?provider=${encodeURIComponent(slug)}` : '/claim';

  if (honeypotTripped(payload.company_website)) {
    return redirect(`${back}&sent=1`);
  }

  const parsed = claimSchema.safeParse(payload);
  if (!parsed.success) return redirect(`${back}&error=1`);

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect(`${back}&error=1`);

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return redirect(`/auth/login?next=${encodeURIComponent(back)}`);
  }

  const { error } = await supabase.from('listing_claims').insert({
    provider_id: parsed.data.provider_id,
    claimant_id: userData.user.id,
    business_email: parsed.data.business_email,
    business_phone: parsed.data.business_phone || null,
    verification_notes: parsed.data.verification_notes,
    status: 'pending',
  });

  if (error) return redirect(`${back}&error=1`);
  return redirect(`${back}&sent=1`);
};
