import type { APIRoute } from 'astro';
import { callbackUrl } from '../../../lib/auth/session';
import { createCookieClient } from '../../../lib/supabase/server';
import { checkRateLimit } from '../../../lib/rateLimit';
import { formDataToObject, registerSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect, url }) => {
  const rate = checkRateLimit(request, 'auth-register', { limit: 8, windowMs: 15 * 60 * 1000 });
  if (!rate.allowed) return redirect('/auth/register?error=rate');

  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    const mismatch = parsed.error.issues.some((issue) => issue.path.includes('confirm_password'));
    return redirect(`/auth/register?error=${mismatch ? 'mismatch' : 'invalid'}`);
  }

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect('/auth/register?error=config');

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: callbackUrl(url.origin, '/dashboard'),
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    const code = message.includes('already')
      ? 'taken'
      : message.includes('invalid')
        ? 'email'
        : message.includes('rate')
          ? 'rate'
          : 'failed';
    return redirect(`/auth/register?error=${code}`);
  }

  if (data.session) return redirect('/dashboard');
  return redirect('/auth/register?check_email=1');
};
