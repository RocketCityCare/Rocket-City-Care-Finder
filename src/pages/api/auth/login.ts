import type { APIRoute } from 'astro';
import { createCookieClient } from '../../../lib/supabase/server';
import { formDataToObject, loginSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const next = typeof payload.next === 'string' && payload.next.startsWith('/') ? payload.next : '/claim';
  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) return redirect(`/auth/login?error=1&next=${encodeURIComponent(next)}`);

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect(`/auth/login?error=1&next=${encodeURIComponent(next)}`);

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) return redirect(`/auth/login?error=1&next=${encodeURIComponent(next)}`);
  return redirect(next);
};
