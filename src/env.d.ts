/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_SUPABASE_URL?: string;
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
  readonly PUBLIC_ENABLE_DEV_SAMPLES?: string;
  readonly PUBLIC_CF_ANALYTICS_TOKEN?: string;
  readonly PUBLIC_GSC_VERIFICATION?: string;
  readonly PUBLIC_BILLING_ENABLED?: string;
  readonly STRIPE_MODE?: string;
  readonly STRIPE_SECRET_KEY?: string;
  readonly STRIPE_WEBHOOK_SECRET?: string;
  readonly STRIPE_PRICE_FEATURED_MONTHLY?: string;
  readonly STRIPE_PRICE_PREMIUM_MONTHLY?: string;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    supabase: import('./lib/supabase/server').TypedClient | null;
    user: import('@supabase/supabase-js').User | null;
    profile: import('./lib/supabase/types').Tables<'profiles'> | null;
    profileRole: import('./lib/supabase/types').Enums<'user_role'> | null;
    isAdmin: boolean;
  }
}
