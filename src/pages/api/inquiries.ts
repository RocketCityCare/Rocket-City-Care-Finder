import type { APIRoute } from 'astro';
import { safeInternalPath } from '../../lib/auth/redirect';
import { checkRateLimit } from '../../lib/rateLimit';
import { safeSlug } from '../../lib/security';
import { createAnonClient } from '../../lib/supabase/server';
import { formDataToObject, honeypotTripped, inquirySchema } from '../../lib/validation';

export const POST: APIRoute = async ({ request, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const slug = safeSlug(payload.provider_slug);
  const back = slug ? safeInternalPath(`/providers/${slug}`, '/directory') : '/directory';

  const rate = checkRateLimit(request, 'inquiries', { limit: 10, windowMs: 10 * 60 * 1000 });
  if (!rate.allowed) {
    return redirect(`${back}?error=rate`);
  }

  if (honeypotTripped(payload.company_website)) {
    return redirect(`${back}?sent=inquiry`);
  }

  const parsed = inquirySchema.safeParse(payload);
  if (!parsed.success) return redirect(`${back}?error=1`);
  if (parsed.data.provider_id.startsWith('00000000-0000-4000-8000-')) {
    return redirect(`${back}?error=1`);
  }

  const client = createAnonClient();
  if (!client) return redirect(`${back}?error=1`);

  const { error } = await client.from('parent_inquiries').insert({
    provider_id: parsed.data.provider_id,
    parent_name: parsed.data.parent_name,
    parent_email: parsed.data.parent_email,
    parent_phone: parsed.data.parent_phone || null,
    child_age_group: parsed.data.child_age_group || null,
    desired_start_date: parsed.data.desired_start_date || null,
    message: parsed.data.message,
    request_type: parsed.data.request_type,
    is_read: false,
  });

  if (error) return redirect(`${back}?error=1`);
  const sent = parsed.data.request_type === 'availability_update' ? 'availability' : 'inquiry';
  return redirect(`${back}?sent=${sent}`);
};
