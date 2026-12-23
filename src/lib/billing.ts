import type { TypedClient } from './supabase/server';
import type { Tables } from './supabase/types';
import {
  entitlementsForSubscription,
  getPlan,
  paidBenefitsActive,
  placementFromTier,
  type PlanDefinition,
  type PlanTier,
} from './plans';
import {
  getBillingConfig,
  mapStripeSubscriptionStatus,
  monthlyAmountForPlan,
  resolvePlanTier,
  retrieveSubscription,
  stripeCustomerId,
  stripePriceFromSubscription,
  unixToIso,
  type BillingConfig,
  type StripeSubscription,
} from './stripe';

export type SubscriptionRow = Tables<'provider_subscriptions'>;

export async function getSubscriptionForProvider(
  supabase: TypedClient,
  providerId: string,
): Promise<SubscriptionRow | null> {
  const { data } = await supabase
    .from('provider_subscriptions')
    .select('*')
    .eq('provider_id', providerId)
    .maybeSingle();
  return data ?? null;
}

export async function getEntitlementsForProvider(
  supabase: TypedClient,
  providerId: string,
): Promise<PlanDefinition> {
  const subscription = await getSubscriptionForProvider(supabase, providerId);
  return entitlementsForSubscription(subscription);
}

export function subscriptionStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'trialing':
      return 'Trialing';
    case 'past_due':
      return 'Past due';
    case 'unpaid':
      return 'Unpaid';
    case 'canceled':
      return 'Canceled';
    case 'incomplete':
      return 'Incomplete';
    case 'expired':
      return 'Expired';
    default:
      return 'Inactive';
  }
}

export async function upsertSubscriptionFromStripe(
  service: TypedClient,
  config: BillingConfig,
  input: {
    providerId: string;
    ownerId?: string | null;
    stripeSubscription: StripeSubscription;
    customerId?: string | null;
    verifiedPaymentAt?: string | null;
    clearPaymentError?: boolean;
    paymentFailedAt?: string | null;
    paymentError?: string | null;
    canceledAt?: string | null;
  },
): Promise<SubscriptionRow | null> {
  const { priceId, unitAmount } = stripePriceFromSubscription(input.stripeSubscription);
  const planTier = resolvePlanTier(config, input.stripeSubscription.metadata?.plan_tier, priceId);
  const status = mapStripeSubscriptionStatus(input.stripeSubscription.status);
  const customerId = input.customerId ?? stripeCustomerId(input.stripeSubscription.customer);
  const existing = await getSubscriptionForProvider(service, input.providerId);

  const row = {
    provider_id: input.providerId,
    owner_id: input.ownerId ?? existing?.owner_id ?? input.stripeSubscription.metadata?.owner_id ?? null,
    plan_tier: status === 'canceled' ? existing?.plan_tier ?? planTier : planTier,
    status,
    billing_provider: 'stripe',
    billing_mode: config.stripeMode,
    monthly_amount_cents: monthlyAmountForPlan(planTier, unitAmount),
    stripe_price_id: priceId,
    external_customer_id: customerId,
    external_subscription_id: input.stripeSubscription.id,
    current_period_start: unixToIso(input.stripeSubscription.current_period_start),
    current_period_end: unixToIso(input.stripeSubscription.current_period_end),
    cancel_at_period_end: Boolean(input.stripeSubscription.cancel_at_period_end),
    verified_payment_at:
      input.verifiedPaymentAt ??
      (status === 'active' || status === 'trialing' ? existing?.verified_payment_at ?? null : existing?.verified_payment_at ?? null),
    last_payment_failed_at: input.clearPaymentError ? null : input.paymentFailedAt ?? existing?.last_payment_failed_at ?? null,
    last_payment_error: input.clearPaymentError ? null : input.paymentError ?? existing?.last_payment_error ?? null,
    canceled_at: status === 'canceled' ? input.canceledAt ?? new Date().toISOString() : null,
  };

  if (existing) {
    const { data, error } = await service
      .from('provider_subscriptions')
      .update(row)
      .eq('id', existing.id)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await service.from('provider_subscriptions').insert(row).select('*').maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function syncFeaturedPlacement(
  service: TypedClient,
  subscription: SubscriptionRow,
  source: 'admin' | 'stripe_webhook',
  paymentEventId?: string | null,
): Promise<void> {
  const entitled = paidBenefitsActive(subscription);
  const placement = entitled ? placementFromTier(getPlan(subscription.plan_tier).tier) : null;
  const now = new Date();

  const { data: existingRows } = await service
    .from('featured_placements')
    .select('id, starts_at, ends_at, is_active, source')
    .eq('provider_id', subscription.provider_id)
    .eq('source', source)
    .order('created_at', { ascending: false });

  const current = existingRows?.[0] ?? null;

  if (!placement) {
    if (current?.is_active) {
      const endsAt =
        now > new Date(current.starts_at)
          ? now.toISOString()
          : new Date(new Date(current.starts_at).getTime() + 1000).toISOString();
      await service
        .from('featured_placements')
        .update({ is_active: false, ends_at: endsAt })
        .eq('id', current.id);
    }
    return;
  }

  const endsAt = subscription.current_period_end ?? new Date(now.getTime() + 32 * 24 * 60 * 60 * 1000).toISOString();
  const startsAt = current?.starts_at && new Date(current.starts_at) < now ? current.starts_at : now.toISOString();
  const safeEnds = new Date(endsAt) > new Date(startsAt) ? endsAt : new Date(new Date(startsAt).getTime() + 1000).toISOString();

  if (current) {
    await service
      .from('featured_placements')
      .update({
        tier: placement.tier,
        priority_rank: placement.priorityRank,
        is_active: true,
        starts_at: startsAt,
        ends_at: safeEnds,
        subscription_id: subscription.id,
        payment_event_id: paymentEventId ?? null,
        source,
      })
      .eq('id', current.id);
    return;
  }

  await service.from('featured_placements').insert({
    provider_id: subscription.provider_id,
    tier: placement.tier,
    priority_rank: placement.priorityRank,
    starts_at: startsAt,
    ends_at: safeEnds,
    is_active: true,
    notes: source === 'stripe_webhook' ? 'Activated after a verified Stripe webhook.' : 'Administrator complimentary grant.',
    subscription_id: subscription.id,
    payment_event_id: paymentEventId ?? null,
    source,
  });
}

export async function applyStripeSubscription(
  service: TypedClient,
  config: BillingConfig,
  stripeSubscription: StripeSubscription,
  extras?: {
    providerId?: string | null;
    ownerId?: string | null;
    verifiedPaymentAt?: string | null;
    clearPaymentError?: boolean;
    paymentFailedAt?: string | null;
    paymentError?: string | null;
    paymentEventId?: string | null;
  },
): Promise<SubscriptionRow | null> {
  const providerId = extras?.providerId ?? stripeSubscription.metadata?.provider_id ?? null;
  if (!providerId) return null;

  const { data: provider } = await service
    .from('providers')
    .select('id, owner_id')
    .eq('id', providerId)
    .maybeSingle();
  if (!provider) return null;

  const subscription = await upsertSubscriptionFromStripe(service, config, {
    providerId: provider.id,
    ownerId: extras?.ownerId ?? provider.owner_id,
    stripeSubscription,
    verifiedPaymentAt: extras?.verifiedPaymentAt,
    clearPaymentError: extras?.clearPaymentError,
    paymentFailedAt: extras?.paymentFailedAt,
    paymentError: extras?.paymentError,
  });
  if (!subscription) return null;
  await syncFeaturedPlacement(service, subscription, 'stripe_webhook', extras?.paymentEventId);
  return subscription;
}

export async function linkCheckoutSession(
  service: TypedClient,
  config: BillingConfig,
  session: {
    customer?: string | { id?: string } | null;
    subscription?: string | { id?: string } | null;
    metadata?: Record<string, string> | null;
    client_reference_id?: string | null;
  },
): Promise<SubscriptionRow | null> {
  const providerId = session.metadata?.provider_id ?? session.client_reference_id ?? null;
  if (!providerId) return null;
  const subscriptionId =
    typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null;
  const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null;

  if (subscriptionId && config.stripeConfigured) {
    const stripeSubscription = await retrieveSubscription(config, subscriptionId);
    return applyStripeSubscription(service, config, stripeSubscription, {
      providerId,
      ownerId: session.metadata?.owner_id ?? null,
    });
  }

  const existing = await getSubscriptionForProvider(service, providerId);
  const patch = {
    billing_provider: 'stripe',
    billing_mode: config.stripeMode,
    external_customer_id: customerId,
    external_subscription_id: subscriptionId,
    owner_id: session.metadata?.owner_id ?? existing?.owner_id ?? null,
  };

  if (existing) {
    const { data } = await service.from('provider_subscriptions').update(patch).eq('id', existing.id).select('*').maybeSingle();
    return data;
  }

  const { data } = await service
    .from('provider_subscriptions')
    .insert({
      provider_id: providerId,
      plan_tier: 'free',
      status: 'incomplete',
      monthly_amount_cents: 0,
      ...patch,
    })
    .select('*')
    .maybeSingle();
  return data;
}

export async function findSubscriptionByStripeId(
  service: TypedClient,
  stripeSubscriptionId: string,
): Promise<SubscriptionRow | null> {
  const { data } = await service
    .from('provider_subscriptions')
    .select('*')
    .eq('external_subscription_id', stripeSubscriptionId)
    .maybeSingle();
  return data ?? null;
}

export function currentBillingConfig(): BillingConfig {
  return getBillingConfig();
}

export function paidPlanTier(value: unknown): PlanTier | null {
  return value === 'featured' || value === 'premium' ? value : null;
}
