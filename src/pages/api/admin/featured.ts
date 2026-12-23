import type { APIRoute } from 'astro';
import { isSameOriginRequest, parseDatetimeLocal, writeAuditLog } from '../../../lib/admin';
import { adminFeaturedActionSchema, adminFeaturedCreateSchema, formDataToObject } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const fail = '/admin/featured?error=1';
  if (!isSameOriginRequest(request)) return redirect(fail);
  if (!locals.supabase || !locals.user) return redirect('/auth/login?next=%2Fadmin%2Ffeatured');
  if (!locals.isAdmin) return new Response('Access restricted', { status: 403 });

  const payload = formDataToObject(await request.formData());
  const intent = typeof payload.intent === 'string' ? payload.intent : '';

  if (intent === 'create') {
    const parsed = adminFeaturedCreateSchema.safeParse(payload);
    if (!parsed.success) return redirect(fail);

    const startsAt = parseDatetimeLocal(parsed.data.starts_at);
    const endsAt = parseDatetimeLocal(parsed.data.ends_at);
    if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)) return redirect(fail);

    const { data: provider } = await locals.supabase
      .from('providers')
      .select('id, name, status')
      .eq('id', parsed.data.provider_id)
      .eq('status', 'approved')
      .maybeSingle();
    if (!provider) return redirect(fail);

    const tier = parsed.data.tier === 'premium' ? 'premium' : 'featured';
    const { data: created, error } = await locals.supabase
      .from('featured_placements')
      .insert({
        provider_id: provider.id,
        tier,
        priority_rank: tier === 'premium' ? 2 : 1,
        source: 'admin',
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: parsed.data.is_active === 'true',
        notes: parsed.data.notes || null,
        created_by: locals.user.id,
      })
      .select('id')
      .maybeSingle();

    if (error || !created) return redirect(fail);

    const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
      action: 'featured.create',
      target_table: 'featured_placements',
      target_id: created.id,
      details: {
        provider_id: provider.id,
        provider_name: provider.name,
        tier: parsed.data.tier || 'featured',
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: parsed.data.is_active === 'true',
      },
    });
    if (auditError) return redirect(fail);
    return redirect('/admin/featured?saved=featured');
  }

  const parsed = adminFeaturedActionSchema.safeParse(payload);
  if (!parsed.success) return redirect(fail);

  const { data: placement } = await locals.supabase
    .from('featured_placements')
    .select('id, provider_id, is_active, starts_at, ends_at, tier')
    .eq('id', parsed.data.placement_id)
    .maybeSingle();
  if (!placement) return redirect(fail);

  const now = new Date();
  const updates =
    parsed.data.action === 'activate'
      ? { is_active: true }
      : parsed.data.action === 'deactivate'
        ? { is_active: false }
        : {
            is_active: false,
            ends_at:
              now > new Date(placement.starts_at)
                ? now.toISOString()
                : placement.ends_at,
          };

  if (parsed.data.action === 'end' && new Date(updates.ends_at ?? placement.ends_at) <= new Date(placement.starts_at)) {
    updates.ends_at = new Date(new Date(placement.starts_at).getTime() + 1000).toISOString();
  }

  const { error } = await locals.supabase.from('featured_placements').update(updates).eq('id', placement.id);
  if (error) return redirect(fail);

  const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
    action: `featured.${parsed.data.action}`,
    target_table: 'featured_placements',
    target_id: placement.id,
    details: {
      provider_id: placement.provider_id,
      previous_active: placement.is_active,
      previous_ends_at: placement.ends_at,
      next_active: updates.is_active,
      next_ends_at: 'ends_at' in updates ? updates.ends_at : placement.ends_at,
    },
  });
  if (auditError) return redirect(fail);
  return redirect('/admin/featured?saved=updated');
};
