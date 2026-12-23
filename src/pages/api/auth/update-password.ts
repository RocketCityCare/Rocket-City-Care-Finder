import type { APIRoute } from 'astro';
import { createCookieClient } from '../../../lib/supabase/server';
import { formDataToObject, updatePasswordSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const payload = formDataToObject(formData);
  const parsed = updatePasswordSchema.safeParse(payload);
  if (!parsed.success) {
    const mismatch = parsed.error.issues.some((issue) => issue.path.includes('confirm_password'));
    return redirect(`/auth/reset-password?error=${mismatch ? 'mismatch' : 'invalid'}`);
  }

  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect('/auth/reset-password?error=config');

  const { data } = await supabase.auth.getUser();
  if (!data.user) return redirect('/auth/reset-password?error=session');

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return redirect('/auth/reset-password?error=failed');
  return redirect('/dashboard?password_updated=1');
};
