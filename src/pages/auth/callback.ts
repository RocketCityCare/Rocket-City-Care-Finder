import type { APIRoute } from 'astro';
import { safeInternalPath } from '../../lib/auth/redirect';
import { createCookieClient } from '../../lib/supabase/server';

export const GET: APIRoute = async ({ request, cookies, redirect, url }) => {
  const next = safeInternalPath(url.searchParams.get('next'), '/dashboard');
  const supabase = createCookieClient(request, cookies);
  if (!supabase) return redirect('/auth/login?error=config');

  const code = url.searchParams.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return redirect('/auth/login?error=callback');
    return redirect(next);
  }

  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as 'signup' | 'invite' | 'magiclink' | 'recovery' | 'email_change' | 'email',
    });
    if (error) return redirect('/auth/login?error=callback');
    return redirect(next);
  }

  return redirect('/auth/login?error=callback');
};
