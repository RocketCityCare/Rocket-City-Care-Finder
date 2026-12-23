import type { APIRoute } from 'astro';
import { isSameOriginRequest, writeAuditLog } from '../../../lib/admin';
import { getPlan, paidBenefitsActive, placementFromTier } from '../../../lib/plans';
import { syncFeaturedPlacement } from '../../../lib/billing';
import { formDataToObject } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const fail = '/admin/subscriptions?error=1';
  if (!isSameOriginRequest(request)) return redirect(fail);
  if (!locals.supabase || !locals.user) return redirect('/auth/login?next=%2Fadmin%2Fsubscriptions');
  if (!locals.isAdmin) return new Response('Access restricted', { status: 403 });

  const payload = formDataToObject(await request.formData());
  const providerId = typeof payload.provider_id === 'string' ? payload.provider_id : '';
  const action = typeof payload.action === 'string' ? payload.action : '';
  if (!providerId || (action !== 'grant_featured' && action !== 'grant_premium' && action !== 'revoke')) {
    return redirect(fail);
  }

  const { data: provider } = await locals.supabase
    .from('providers')
    .select('id, name, owner_id, status')
    .eq('id', providerId)
    .maybeSingle();
  if (!provider) return redirect(fail);

  const { data: existing } = await locals.supabase
    .from('provider_subscriptions')
    .select('*')
    .eq('provider_id', provider.id)
    .maybeSingle();

  if (action === 'revoke') {
    if (!existing) return redirect('/admin/subscriptions?saved=revoked');
    const { data: updated, error } = await locals.supabase
      .from('provider_subscriptions')
      .update({
        plan_tier: 'free',
        status: 'canceled',
        billing_mode: existing.billing_mode === 'admin_comp' ? 'admin_comp' : existing.billing_mode,
        monthly_amount_cents: 0,
        cancel_at_period_end: false,
        canceled_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*')
      .maybeSingle();
    if (error || !updated) return redirect(fail);
    await syncFeaturedPlacement(locals.supabase, updated, 'admin');
    const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
      action: 'subscription.revoke',
      target_table: 'provider_subscriptions',
      target_id: updated.id,
      details: { provider_id: provider.id, provider_name: provider.name },
    });
    if (auditError) return redirect(fail);
    return redirect('/admin/subscriptions?saved=revoked');
  }

  const tier = action === 'grant_premium' ? 'premium' : 'featured';
  const plan = getPlan(tier);
  const placement = placementFromTier(tier);
  const periodEnd = new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString();
  const row = {
    provider_id: provider.id,
    owner_id: provider.owner_id,
    plan_tier: tier,
    status: 'active',
    billing_provider: 'admin',
    billing_mode: 'admin_comp',
    monthly_amount_cents: 0,
    current_period_start: new Date().toISOString(),
    current_period_end: periodEnd,
    cancel_at_period_end: false,
    canceled_at: null,
    verified_payment_at: null,
  };

  const write = existing
    ? locals.supabase.from('provider_subscriptions').update(row).eq('id', existing.id).select('*').maybeSingle()
    : locals.supabase.from('provider_subscriptions').insert(row).select('*').maybeSingle();
  const { data: saved, error } = await write;
  if (error || !saved || !placement || !paidBenefitsActive(saved)) return redirect(fail);

  await syncFeaturedPlacement(locals.supabase, saved, 'admin');
  const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
    action: `subscription.grant_${tier}`,
    target_table: 'provider_subscriptions',
    target_id: saved.id,
    details: {
      provider_id: provider.id,
      provider_name: provider.name,
      plan_tier: tier,
      billing_mode: 'admin_comp',
      photo_limit: plan.photoLimit,
    },
  });
  if (auditError) return redirect(fail);
  return redirect('/admin/subscriptions?saved=granted');
};
