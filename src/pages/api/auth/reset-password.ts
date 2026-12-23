import type { APIRoute } from 'astro';
import { callbackUrl } from '../../../lib/auth/session';
import { createCookieClient } from '../../../lib/supabase/server';
import { formDataToObject, resetRequestSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect, url }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const parsed = resetRequestSchema.safeParse(payload);
  if (!parsed.success) return redirect('/auth/reset-password?error=invalid');

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect('/auth/reset-password?error=config');

  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callbackUrl(url.origin, '/auth/reset-password'),
  });

  return redirect('/auth/reset-password?sent=1');
};
