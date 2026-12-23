import type { APIRoute } from 'astro';
import { callbackUrl } from '../../../lib/auth/session';
import { createCookieClient } from '../../../lib/supabase/server';
import { checkRateLimit } from '../../../lib/rateLimit';
import { formDataToObject, resetRequestSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect, url }) => {
  const rate = checkRateLimit(request, 'auth-reset', { limit: 6, windowMs: 15 * 60 * 1000 });
  if (!rate.allowed) return redirect('/auth/reset-password?error=rate');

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
