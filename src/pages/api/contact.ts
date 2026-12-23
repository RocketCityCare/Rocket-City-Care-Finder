import type { APIRoute } from 'astro';
import { createAnonClient } from '../../lib/supabase/server';
import { contactSchema, formDataToObject, honeypotTripped } from '../../lib/validation';

export const POST: APIRoute = async ({ request, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  if (honeypotTripped(payload.company_website)) {
    return redirect('/contact?sent=1');
  }

  const parsed = contactSchema.safeParse(payload);
  if (!parsed.success) return redirect('/contact?error=1');

  const client = createAnonClient();
  if (!client) return redirect('/contact?error=1');

  const { error } = await client.from('contact_messages').insert({
    sender_name: parsed.data.sender_name,
    sender_email: parsed.data.sender_email,
    subject: parsed.data.subject,
    message: parsed.data.message,
    is_read: false,
  });

  if (error) return redirect('/contact?error=1');
  return redirect('/contact?sent=1');
};
