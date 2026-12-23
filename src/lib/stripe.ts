import { getEnv } from './env';
import { getPlan, isPlanTier, type PlanTier } from './plans';

export type StripeMode = 'test' | 'live';

export type BillingEnv = {
  PUBLIC_BILLING_ENABLED?: string;
  STRIPE_MODE?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_FEATURED_MONTHLY?: string;
  STRIPE_PRICE_PREMIUM_MONTHLY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
};

export type BillingConfig = {
  billingEnabled: boolean;
  stripeMode: StripeMode;
  secretKey: string | undefined;
  webhookSecret: string | undefined;
  featuredPriceId: string | undefined;
  premiumPriceId: string | undefined;
  serviceRoleConfigured: boolean;
  stripeConfigured: boolean;
  liveKeyBlocked: boolean;
  usingTestKey: boolean;
  displayMode: 'free_launch' | 'stripe_test' | 'stripe_live' | 'misconfigured';
};

const STRIPE_API = 'https://api.stripe.com/v1';

function readEnvValue(env: BillingEnv | undefined, name: keyof BillingEnv): string | undefined {
  const fromBag = env?.[name];
  if (typeof fromBag === 'string' && fromBag.length > 0) return fromBag;
  return getEnv(name);
}

export function getBillingConfig(env?: BillingEnv): BillingConfig {
  const billingEnabled = readEnvValue(env, 'PUBLIC_BILLING_ENABLED') === 'true';
  const stripeMode: StripeMode = readEnvValue(env, 'STRIPE_MODE') === 'live' ? 'live' : 'test';
  const secretKey = readEnvValue(env, 'STRIPE_SECRET_KEY');
  const webhookSecret = readEnvValue(env, 'STRIPE_WEBHOOK_SECRET');
  const featuredPriceId = readEnvValue(env, 'STRIPE_PRICE_FEATURED_MONTHLY');
  const premiumPriceId = readEnvValue(env, 'STRIPE_PRICE_PREMIUM_MONTHLY');
  const serviceRoleConfigured = Boolean(readEnvValue(env, 'SUPABASE_SERVICE_ROLE_KEY'));
  const liveKeyBlocked = Boolean(secretKey?.startsWith('sk_live_') && stripeMode !== 'live');
  const usingTestKey = Boolean(secretKey?.startsWith('sk_test_'));
  const stripeConfigured = Boolean(
    secretKey && webhookSecret && featuredPriceId && premiumPriceId && !liveKeyBlocked,
  );

  let displayMode: BillingConfig['displayMode'] = 'free_launch';
  if (billingEnabled && liveKeyBlocked) displayMode = 'misconfigured';
  else if (billingEnabled && stripeConfigured && stripeMode === 'live' && secretKey?.startsWith('sk_live_')) {
    displayMode = 'stripe_live';
  } else if (billingEnabled && stripeConfigured) displayMode = 'stripe_test';
  else if (billingEnabled) displayMode = 'misconfigured';

  return {
    billingEnabled,
    stripeMode,
    secretKey,
    webhookSecret,
    featuredPriceId,
    premiumPriceId,
    serviceRoleConfigured,
    stripeConfigured,
    liveKeyBlocked,
    usingTestKey,
    displayMode,
  };
}

export function billingModeLabel(config: BillingConfig): string {
  if (!config.billingEnabled) return 'Free Launch Mode';
  if (config.liveKeyBlocked) return 'Live key blocked';
  if (config.usingTestKey || config.stripeMode === 'test') return 'Stripe Test Mode';
  if (config.displayMode === 'stripe_live') return 'Stripe Live Mode';
  return 'Billing misconfigured';
}

export function assertSafeStripeKey(secretKey: string, stripeMode: StripeMode): void {
  if (secretKey.startsWith('sk_live_') && stripeMode !== 'live') {
    throw new Error('Refusing to call Stripe with a live secret key unless STRIPE_MODE=live.');
  }
}

export function priceIdForPlan(config: BillingConfig, tier: PlanTier): string | undefined {
  if (tier === 'featured') return config.featuredPriceId;
  if (tier === 'premium') return config.premiumPriceId;
  return undefined;
}

export function planTierFromPriceId(config: BillingConfig, priceId: string | null | undefined): PlanTier | null {
  if (!priceId) return null;
  if (config.featuredPriceId && priceId === config.featuredPriceId) return 'featured';
  if (config.premiumPriceId && priceId === config.premiumPriceId) return 'premium';
  return null;
}

type StripeErrorBody = { error?: { message?: string } };

async function stripeRequest<T>(
  config: BillingConfig,
  method: 'GET' | 'POST',
  path: string,
  params?: URLSearchParams,
): Promise<T> {
  if (!config.secretKey) throw new Error('Stripe is not configured.');
  assertSafeStripeKey(config.secretKey, config.stripeMode);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.secretKey}`,
  };
  let url = `${STRIPE_API}${path}`;
  let body: string | undefined;
  if (method === 'GET' && params && [...params.keys()].length > 0) {
    url += `?${params.toString()}`;
  } else if (method === 'POST') {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = params?.toString() ?? '';
  }

  const response = await fetch(url, { method, headers, body });
  const json = (await response.json()) as T & StripeErrorBody;
  if (!response.ok) {
    throw new Error(json.error?.message || `Stripe request failed (${response.status}).`);
  }
  return json;
}

export type CheckoutSessionInput = {
  priceId: string;
  providerId: string;
  ownerId: string;
  planTier: PlanTier;
  customerId?: string | null;
  customerEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
};

export async function createCheckoutSession(
  config: BillingConfig,
  input: CheckoutSessionInput,
): Promise<{ id: string; url: string }> {
  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('success_url', input.successUrl);
  params.set('cancel_url', input.cancelUrl);
  params.set('client_reference_id', input.providerId);
  params.set('line_items[0][price]', input.priceId);
  params.set('line_items[0][quantity]', '1');
  params.set('metadata[provider_id]', input.providerId);
  params.set('metadata[owner_id]', input.ownerId);
  params.set('metadata[plan_tier]', input.planTier);
  params.set('subscription_data[metadata][provider_id]', input.providerId);
  params.set('subscription_data[metadata][owner_id]', input.ownerId);
  params.set('subscription_data[metadata][plan_tier]', input.planTier);
  params.set('allow_promotion_codes', 'false');
  if (input.customerId) params.set('customer', input.customerId);
  else if (input.customerEmail) params.set('customer_email', input.customerEmail);

  const session = await stripeRequest<{ id: string; url?: string | null }>(
    config,
    'POST',
    '/checkout/sessions',
    params,
  );
  if (!session.url) throw new Error('Stripe Checkout did not return a URL.');
  return { id: session.id, url: session.url };
}

export async function createBillingPortalSession(
  config: BillingConfig,
  customerId: string,
  returnUrl: string,
): Promise<{ url: string }> {
  const params = new URLSearchParams();
  params.set('customer', customerId);
  params.set('return_url', returnUrl);
  const session = await stripeRequest<{ url?: string | null }>(config, 'POST', '/billing_portal/sessions', params);
  if (!session.url) throw new Error('Stripe Billing Portal did not return a URL.');
  return { url: session.url };
}

export type StripeSubscription = {
  id: string;
  status: string;
  customer: string | { id?: string } | null;
  cancel_at_period_end?: boolean;
  current_period_start?: number;
  current_period_end?: number;
  metadata?: Record<string, string>;
  items?: { data?: Array<{ price?: { id?: string; unit_amount?: number | null } }> };
};

export async function retrieveSubscription(config: BillingConfig, subscriptionId: string): Promise<StripeSubscription> {
  return stripeRequest<StripeSubscription>(config, 'GET', `/subscriptions/${encodeURIComponent(subscriptionId)}`);
}

function parseStripeSignatureHeader(header: string): { timestamp: number; signatures: string[] } | null {
  const timestampPart = header
    .split(',')
    .map((part) => part.trim())
    .find((part) => part.startsWith('t='));
  const signatures = header
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('v1='))
    .map((part) => part.slice(3));
  if (!timestampPart || signatures.length === 0) return null;
  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp)) return null;
  return { timestamp, signatures };
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left[i] ^ right[i];
  }
  return diff === 0;
}

function bytesToHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function signStripePayload(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return bytesToHex(signature);
}

export async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  webhookSecret: string,
  toleranceSeconds = 300,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;
  const parsed = parseStripeSignatureHeader(signatureHeader);
  if (!parsed) return false;
  if (Math.abs(nowSeconds - parsed.timestamp) > toleranceSeconds) return false;

  const expectedHex = await signStripePayload(webhookSecret, `${parsed.timestamp}.${rawBody}`);
  const expected = hexToBytes(expectedHex);
  if (!expected) return false;

  return parsed.signatures.some((candidate) => {
    const actual = hexToBytes(candidate);
    return actual ? timingSafeEqual(expected, actual) : false;
  });
}

export function mapStripeSubscriptionStatus(status: string): string {
  switch (status) {
    case 'trialing':
    case 'active':
    case 'past_due':
    case 'unpaid':
    case 'canceled':
    case 'incomplete':
      return status;
    case 'incomplete_expired':
      return 'canceled';
    case 'paused':
      return 'inactive';
    default:
      return 'inactive';
  }
}

export function stripeCustomerId(customer: StripeSubscription['customer']): string | null {
  if (!customer) return null;
  if (typeof customer === 'string') return customer;
  return customer.id ?? null;
}

export function stripePriceFromSubscription(subscription: StripeSubscription): {
  priceId: string | null;
  unitAmount: number | null;
} {
  const price = subscription.items?.data?.[0]?.price;
  return {
    priceId: price?.id ?? null,
    unitAmount: typeof price?.unit_amount === 'number' ? price.unit_amount : null,
  };
}

export function resolvePlanTier(
  config: BillingConfig,
  metadataTier: string | undefined,
  priceId: string | null,
): PlanTier {
  const fromPrice = planTierFromPriceId(config, priceId);
  if (fromPrice) return fromPrice;
  if (isPlanTier(metadataTier) && metadataTier !== 'free') return metadataTier;
  return 'featured';
}

export function monthlyAmountForPlan(tier: PlanTier, unitAmount: number | null): number {
  if (typeof unitAmount === 'number' && unitAmount >= 0) return unitAmount;
  return getPlan(tier).monthlyAmountCents;
}

export function unixToIso(value: number | undefined): string | null {
  if (!value || !Number.isFinite(value)) return null;
  return new Date(value * 1000).toISOString();
}
