import type { APIRoute } from 'astro';
import { safeInternalPath } from '../../../lib/auth/redirect';
import { createCookieClient } from '../../../lib/supabase/server';
import { checkRateLimit } from '../../../lib/rateLimit';
import { formDataToObject, loginSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const rate = checkRateLimit(request, 'auth-login', { limit: 15, windowMs: 15 * 60 * 1000 });
  if (!rate.allowed) return redirect('/auth/login?error=rate');

  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const next = safeInternalPath(payload.next, '/dashboard');
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return redirect(`/auth/login?error=invalid&next=${encodeURIComponent(next)}`);
  }

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect(`/auth/login?error=config&next=${encodeURIComponent(next)}`);

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const code = error.message.toLowerCase().includes('confirm') ? 'unconfirmed' : 'invalid';
    return redirect(`/auth/login?error=${code}&next=${encodeURIComponent(next)}`);
  }
  return redirect(next);
};
