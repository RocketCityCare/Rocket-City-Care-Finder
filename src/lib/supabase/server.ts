import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { AstroCookies } from 'astro';
import type { Database } from './types';
import { getServiceRoleKey, getSupabaseConfig } from '../env';

export type TypedClient = SupabaseClient<Database>;

export function createAnonClient(): TypedClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient<Database>(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createServiceClient(): TypedClient | null {
  const config = getSupabaseConfig();
  const serviceKey = getServiceRoleKey();
  if (!config || !serviceKey) return null;
  return createClient<Database>(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function createCookieClient(request: Request, cookies: AstroCookies): TypedClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;

  return createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '').map(({ name, value }) => ({
          name,
          value: value ?? '',
        }));
      },
      setAll(cookiesToSet) {
        const isHttps = new URL(request.url).protocol === 'https:';
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: 'lax',
            secure: isHttps,
            path: options?.path ?? '/',
          });
        });
      },
    },
  });
}

export function photoPublicUrl(storagePath: string): string | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  const cleaned = storagePath.replace(/^\/+/, '');
  return `${config.url}/storage/v1/object/public/provider-photos/${cleaned}`;
}
