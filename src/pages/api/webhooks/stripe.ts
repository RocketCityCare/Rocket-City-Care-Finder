import type { APIRoute } from 'astro';
import {
  applyStripeSubscription,
  findSubscriptionByStripeId,
  linkCheckoutSession,
} from '../../../lib/billing';
import { createServiceClient } from '../../../lib/supabase/server';
import {
  getBillingConfig,
  retrieveSubscription,
  verifyStripeWebhookSignature,
} from '../../../lib/stripe';
import type { Json } from '../../../lib/supabase/types';

type StripeEvent = {
  id?: string;
  type?: string;
  livemode?: boolean;
  data?: { object?: Record<string, unknown> };
};

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

export const POST: APIRoute = async ({ request }) => {
  const config = getBillingConfig();
  const rawBody = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!config.webhookSecret) {
    return json(400, { error: 'Webhook secret is not configured.' });
  }

  const valid = await verifyStripeWebhookSignature(rawBody, signature, config.webhookSecret);
  if (!valid) {
    return json(400, { error: 'Invalid Stripe signature.' });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody) as StripeEvent;
  } catch {
    return json(400, { error: 'Invalid JSON payload.' });
  }

  if (!event.id || !event.type) {
    return json(400, { error: 'Stripe event is missing an id or type.' });
  }

  if (event.livemode && config.stripeMode !== 'live') {
    return json(400, { error: 'Live Stripe webhook events are blocked while STRIPE_MODE is not live.' });
  }

  const service = createServiceClient();
  if (!service) {
    return json(503, { error: 'Server billing credentials are not configured.' });
  }

  const { data: existing } = await service
    .from('billing_webhook_events')
    .select('id, status')
    .eq('stripe_event_id', event.id)
    .maybeSingle();
  if (existing && existing.status !== 'failed') {
    return json(200, { received: true, duplicate: true });
  }

  const object = event.data?.object ?? {};
  let status: 'processed' | 'ignored' | 'failed' = 'processed';
  let errorMessage: string | null = null;
  let providerId: string | null = asString(asRecord(object.metadata)?.provider_id);
  let subscriptionRowId: string | null = null;

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const row = await linkCheckoutSession(service, config, {
          customer: (object.customer as string | { id?: string } | null) ?? null,
          subscription: (object.subscription as string | { id?: string } | null) ?? null,
          metadata: (asRecord(object.metadata) as Record<string, string> | null) ?? null,
          client_reference_id: asString(object.client_reference_id),
        });
        providerId = row?.provider_id ?? providerId;
        subscriptionRowId = row?.id ?? null;
        if (!row) status = 'ignored';
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const stripeId = asString(object.id);
        if (!stripeId) {
          status = 'ignored';
          break;
        }
        const stripeSubscription = config.stripeConfigured
          ? await retrieveSubscription(config, stripeId)
          : (object as never);
        const row = await applyStripeSubscription(service, config, stripeSubscription, {
          providerId: asString(asRecord(object.metadata)?.provider_id) ?? providerId,
          paymentEventId: event.id,
        });
        providerId = row?.provider_id ?? providerId;
        subscriptionRowId = row?.id ?? null;
        if (!row) status = 'ignored';
        break;
      }
      case 'invoice.paid':
      case 'invoice.payment_failed': {
        const stripeSubscriptionId =
          asString(object.subscription) ?? asString(asRecord(object.subscription)?.id);
        if (!stripeSubscriptionId) {
          status = 'ignored';
          break;
        }
        const local = await findSubscriptionByStripeId(service, stripeSubscriptionId);
        const stripeSubscription = config.stripeConfigured
          ? await retrieveSubscription(config, stripeSubscriptionId)
          : null;
        if (!stripeSubscription) {
          status = 'ignored';
          break;
        }
        const failed = event.type === 'invoice.payment_failed';
        const lastError = asRecord(object.last_finalization_error) ?? asRecord(object.last_payment_error);
        const row = await applyStripeSubscription(service, config, stripeSubscription, {
          providerId: local?.provider_id ?? asString(asRecord(stripeSubscription.metadata)?.provider_id),
          verifiedPaymentAt: failed ? undefined : new Date().toISOString(),
          clearPaymentError: !failed,
          paymentFailedAt: failed ? new Date().toISOString() : undefined,
          paymentError: failed
            ? asString(lastError?.message) ?? 'Stripe reported a failed subscription payment.'
            : undefined,
          paymentEventId: event.id,
        });
        if (failed && row) {
          await service
            .from('provider_subscriptions')
            .update({
              status: 'past_due',
              last_payment_failed_at: new Date().toISOString(),
              last_payment_error:
                asString(lastError?.message) ?? 'Stripe reported a failed subscription payment.',
            })
            .eq('id', row.id);
        }
        if (!failed && row) {
          await service
            .from('provider_subscriptions')
            .update({
              status: stripeSubscription.status === 'trialing' ? 'trialing' : 'active',
              verified_payment_at: new Date().toISOString(),
              last_payment_error: null,
              last_payment_failed_at: null,
            })
            .eq('id', row.id);
        }
        providerId = row?.provider_id ?? local?.provider_id ?? providerId;
        subscriptionRowId = row?.id ?? local?.id ?? null;
        if (!row) status = 'ignored';
        break;
      }
      default:
        status = 'ignored';
    }
  } catch (error) {
    status = 'failed';
    errorMessage = error instanceof Error ? error.message.slice(0, 2000) : 'Webhook processing failed.';
  }

  const summary: Json = {
    object_id: asString(object.id),
    customer: asString(object.customer) ?? asString(asRecord(object.customer)?.id),
    subscription: asString(object.subscription) ?? asString(asRecord(object.subscription)?.id),
  };

  const eventRecord = {
    stripe_event_id: event.id,
    event_type: event.type,
    livemode: Boolean(event.livemode),
    provider_id: providerId,
    subscription_id: subscriptionRowId,
    status,
    error_message: errorMessage,
    payload_summary: summary,
    processed_at: new Date().toISOString(),
  };

  const { error: insertError } = existing
    ? await service.from('billing_webhook_events').update(eventRecord).eq('id', existing.id)
    : await service.from('billing_webhook_events').insert(eventRecord);

  if (insertError && !insertError.message.toLowerCase().includes('duplicate')) {
    return json(500, { error: 'The webhook was verified but could not be recorded.' });
  }

  if (status === 'failed') {
    return json(500, { error: 'Webhook processing failed.' });
  }

  return json(200, { received: true });
};
