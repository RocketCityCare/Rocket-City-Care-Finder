import type { APIRoute } from 'astro';
import { checkRateLimit } from '../../../lib/rateLimit';
import { safeSlug } from '../../../lib/security';
import { createCookieClient } from '../../../lib/supabase/server';
import { claimSchema, formDataToObject, honeypotTripped } from '../../../lib/validation';

function claimRedirect(slug: string | null, key: 'sent' | 'error', value: string): string {
  const params = new URLSearchParams();
  if (slug) params.set('provider', slug);
  params.set(key, value);
  return `/claim?${params.toString()}`;
}

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const slug = safeSlug(payload.provider_slug);
  const back = slug ? `/claim?provider=${encodeURIComponent(slug)}` : '/claim';

  const rate = checkRateLimit(request, 'claim', { limit: 8, windowMs: 15 * 60 * 1000 });
  if (!rate.allowed) {
    return redirect(claimRedirect(slug, 'error', 'rate'));
  }

  if (honeypotTripped(payload.company_website)) {
    return redirect(claimRedirect(slug, 'sent', '1'));
  }

  const parsed = claimSchema.safeParse(payload);
  if (!parsed.success) return redirect(claimRedirect(slug, 'error', '1'));

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect(claimRedirect(slug, 'error', '1'));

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

  if (error) {
    const code = error.code === '23505' ? 'duplicate' : '1';
    return redirect(claimRedirect(slug, 'error', code));
  }
  return redirect(claimRedirect(slug, 'sent', '1'));
};
