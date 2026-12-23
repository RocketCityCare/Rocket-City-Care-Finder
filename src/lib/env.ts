function readProcessEnv(name: string): string | undefined {
  try {
    const value = typeof process !== 'undefined' ? process.env?.[name] : undefined;
    return value && value.length > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

function readImportMeta(name: keyof ImportMetaEnv | 'DEV' | 'PROD'): string | undefined {
  try {
    const meta = import.meta.env;
    if (!meta) return undefined;
    const value = meta[name as keyof ImportMetaEnv];
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

export function getEnv(name: string): string | undefined {
  // Prefer runtime process/Worker values so Cloudflare dashboard vars can change
  // without rebuilding. Fall back to build-time public Astro env.
  return readProcessEnv(name) ?? readImportMeta(name as keyof ImportMetaEnv);
}

export function isBillingEnabled(): boolean {
  return getEnv('PUBLIC_BILLING_ENABLED') === 'true';
}

export function getSiteUrl(fallbackOrigin?: string): string {
  const configured = getEnv('PUBLIC_SITE_URL');
  if (configured) return configured.replace(/\/$/, '');
  if (fallbackOrigin) return fallbackOrigin.replace(/\/$/, '');
  return 'https://rocket-city-care-finder.rocketcitycare.workers.dev';
}

export function getGoogleSiteVerification(): string | undefined {
  const token = getEnv('PUBLIC_GSC_VERIFICATION')?.trim();
  if (!token) return undefined;
  // Search Console HTML-tag tokens are public, but reject unexpected characters
  // before writing them into a meta tag.
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(token)) return undefined;
  return token;
}

export function getCloudflareAnalyticsToken(): string | undefined {
  const token = getEnv('PUBLIC_CF_ANALYTICS_TOKEN')?.trim();
  if (!token) return undefined;
  // Cloudflare site tokens are public, but reject unexpected characters before
  // interpolating into the beacon attribute.
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(token)) return undefined;
  return token;
}

export function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = getEnv('PUBLIC_SUPABASE_URL');
  const anonKey = getEnv('PUBLIC_SUPABASE_ANON_KEY');
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function getServiceRoleKey(): string | undefined {
  return getEnv('SUPABASE_SERVICE_ROLE_KEY');
}

export function isDevSampleMode(): boolean {
  return import.meta.env.DEV === true && getEnv('PUBLIC_ENABLE_DEV_SAMPLES') === 'true';
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
