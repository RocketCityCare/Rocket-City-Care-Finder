import type { APIRoute } from 'astro';
import { createAnonClient, createCookieClient, createServiceClient } from '../../../lib/supabase/server';
import { slugify } from '../../../lib/format';
import { checkRateLimit } from '../../../lib/rateLimit';
import { formDataToObject, honeypotTripped, submitProviderSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect, locals }) => {
  const rate = checkRateLimit(request, 'submit', { limit: 6, windowMs: 15 * 60 * 1000 });
  if (!rate.allowed) return redirect('/submit?error=rate');

  const formData = await request.formData();
  const payload = formDataToObject(formData);
  if (honeypotTripped(payload.company_website)) {
    return redirect('/submit?sent=1');
  }

  const parsed = submitProviderSchema.safeParse(payload);
  if (!parsed.success) return redirect('/submit?error=1');

  const cookieClient = locals.supabase ?? createCookieClient(request, cookies);
  const user = locals.user ?? (cookieClient ? (await cookieClient.auth.getUser()).data.user : null);
  const writer = user && cookieClient ? cookieClient : createAnonClient();
  if (!writer) return redirect('/submit?error=1');

  const id = crypto.randomUUID();
  const slug = `${slugify(parsed.data.name) || 'program'}-${id.slice(0, 8)}`;

  const { error } = await writer.from('providers').insert({
    id,
    city_id: parsed.data.city_id,
    name: parsed.data.name,
    slug,
    summary: parsed.data.summary || null,
    description: parsed.data.description || null,
    address_line1: parsed.data.address_line1 || null,
    zip_code: parsed.data.zip_code || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email,
    website_url: parsed.data.website_url || null,
    hours_text: parsed.data.hours_text || null,
    age_groups: parsed.data.age_groups,
    submitted_by_email: parsed.data.submitted_by_email,
    status: 'pending',
    license_verified: false,
    owner_id: user?.id ?? null,
    availability: 'unknown',
    accepting_inquiries: false,
  });

  if (error) {
    const code = error.code === '23505' ? 'duplicate' : '1';
    return redirect(`/submit?error=${code}`);
  }

  const categoryRows = parsed.data.category_ids.map((category_id) => ({
    provider_id: id,
    category_id,
  }));

  if (user && cookieClient) {
    const { error: categoryError } = await cookieClient.from('provider_categories').insert(categoryRows);
    if (categoryError) return redirect('/submit?error=1');
  } else {
    const service = createServiceClient();
    if (service) {
      await service.from('provider_categories').insert(categoryRows);
    }
  }

  return redirect(user ? '/dashboard?submitted=1' : '/submit?sent=1');
};
