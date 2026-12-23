import type { APIRoute } from 'astro';
import { createCookieClient } from '../../lib/supabase/server';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const supabase = createCookieClient(request, cookies);
  if (supabase) {
    await supabase.auth.signOut();
  }
  return redirect('/');
};

export const GET: APIRoute = async ({ redirect }) => redirect('/');
