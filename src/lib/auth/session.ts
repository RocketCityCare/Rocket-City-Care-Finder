import type { User } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';
import { createCookieClient, type TypedClient } from '../supabase/server';
import type { Tables } from '../supabase/types';

export type AuthContext = {
  supabase: TypedClient | null;
  user: User | null;
  profile: Tables<'profiles'> | null;
};

export async function loadAuthContext(request: Request, cookies: AstroCookies): Promise<AuthContext> {
  const supabase = createCookieClient(request, cookies);
  if (!supabase) {
    return { supabase: null, user: null, profile: null };
  }

  const { data, error } = await supabase.auth.getUser();
  const user = error ? null : data.user;
  if (!user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return { supabase, user, profile: profile ?? null };
}

export function displayName(user: User | null, profile: Tables<'profiles'> | null): string {
  const fromProfile = profile?.full_name?.trim();
  if (fromProfile) return fromProfile;
  const fromMeta = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  if (fromMeta) return fromMeta;
  return user?.email ?? 'Provider';
}

export function callbackUrl(origin: string, nextPath: string): string {
  const next = encodeURIComponent(nextPath);
  return `${origin.replace(/\/$/, '')}/auth/callback?next=${next}`;
}
