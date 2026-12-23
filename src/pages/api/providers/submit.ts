import type { APIRoute } from 'astro';
import { createAnonClient, createServiceClient } from '../../../lib/supabase/server';
import { slugify } from '../../../lib/format';
import { formDataToObject, honeypotTripped, submitProviderSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  if (honeypotTripped(payload.company_website)) {
    return redirect('/submit?sent=1');
  }

  const parsed = submitProviderSchema.safeParse(payload);
  if (!parsed.success) return redirect('/submit?error=1');

  const anon = createAnonClient();
  if (!anon) return redirect('/submit?error=1');

  const id = crypto.randomUUID();
  const slug = `${slugify(parsed.data.name) || 'program'}-${id.slice(0, 8)}`;

  const { error } = await anon.from('providers').insert({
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
    owner_id: null,
    availability: 'unknown',
    accepting_inquiries: false,
  });

  if (error) return redirect('/submit?error=1');

  const writer = createServiceClient() ?? anon;
  const categoryRows = parsed.data.category_ids.map((category_id) => ({
    provider_id: id,
    category_id,
  }));
  await writer.from('provider_categories').insert(categoryRows);

  return redirect('/submit?sent=1');
};
