import type { APIRoute } from 'astro';
import { isSameOriginRequest } from '../../../lib/admin';
import { getSiteUrl } from '../../../lib/env';
import { createBillingPortalSession, getBillingConfig } from '../../../lib/stripe';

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
      error: 'The billing portal is unavailable until paid subscriptions are enabled and Stripe is configured.',
    });
  }

  if (!isSameOriginRequest(request)) return json(403, { error: 'Invalid request origin.' });
  if (!locals.supabase || !locals.user) {
    return redirect('/auth/login?next=%2Fdashboard%2Fbilling', 302);
  }

  const form = await request.formData();
  const providerId = String(form.get('provider_id') ?? '');
  if (!providerId) return json(400, { error: 'Choose a listing.' });

  const { data: listing } = await locals.supabase
    .from('providers')
    .select('id')
    .eq('id', providerId)
    .eq('owner_id', locals.user.id)
    .maybeSingle();
  if (!listing) return json(403, { error: 'You can only manage billing for a listing you own.' });

  const { data: subscription } = await locals.supabase
    .from('provider_subscriptions')
    .select('external_customer_id')
    .eq('provider_id', listing.id)
    .maybeSingle();

  if (!subscription?.external_customer_id) {
    return json(400, { error: 'No Stripe customer is linked to this listing yet.' });
  }

  const site = getSiteUrl(new URL(request.url).origin);
  try {
    const session = await createBillingPortalSession(
      config,
      subscription.external_customer_id,
      `${site}/dashboard/billing`,
    );
    return redirect(session.url, 303);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The billing portal could not be opened.';
    return json(502, { error: message });
  }
};
