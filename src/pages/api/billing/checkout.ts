import type { APIRoute } from 'astro';
import { isSameOriginRequest } from '../../../lib/admin';
import { getOwnedListing } from '../../../lib/dashboard';
import { getSiteUrl } from '../../../lib/env';
import { paidPlanTier } from '../../../lib/billing';
import { createCheckoutSession, getBillingConfig, priceIdForPlan } from '../../../lib/stripe';

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const config = getBillingConfig();
  if (!config.billingEnabled || !config.stripeConfigured || config.liveKeyBlocked) {
    return json(503, {
      error: 'Paid subscriptions are not open yet. Listings stay free until billing is enabled and Stripe is configured.',
    });
  }

  if (!isSameOriginRequest(request)) return json(403, { error: 'Invalid request origin.' });
  if (!locals.supabase || !locals.user) {
    return redirect('/auth/login?next=%2Fdashboard%2Fbilling', 302);
  }

  const form = await request.formData();
  const providerId = String(form.get('provider_id') ?? '');
  const planTier = paidPlanTier(form.get('plan_tier'));
  if (!providerId || !planTier) return json(400, { error: 'Choose a listing and a paid plan.' });

  const listing = await getOwnedListing(locals.supabase, providerId, locals.user.id);
  if (!listing) return json(403, { error: 'You can only start checkout for a listing you own.' });

  const priceId = priceIdForPlan(config, planTier);
  if (!priceId) {
    return json(503, { error: 'The selected plan is not configured in Stripe yet.' });
  }

  const { data: existing } = await locals.supabase
    .from('provider_subscriptions')
    .select('external_customer_id')
    .eq('provider_id', listing.id)
    .maybeSingle();

  const site = getSiteUrl(new URL(request.url).origin);
  try {
    const session = await createCheckoutSession(config, {
      priceId,
      providerId: listing.id,
      ownerId: locals.user.id,
      planTier,
      customerId: existing?.external_customer_id,
      customerEmail: locals.user.email,
      successUrl: `${site}/dashboard/billing?checkout=pending`,
      cancelUrl: `${site}/dashboard/billing?checkout=canceled`,
    });
    return redirect(session.url, 303);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Checkout could not be started.';
    return json(502, { error: message });
  }
};
