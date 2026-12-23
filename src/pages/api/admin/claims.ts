import type { APIRoute } from 'astro';
import { isSameOriginRequest, writeAuditLog } from '../../../lib/admin';
import { adminClaimActionSchema, formDataToObject } from '../../../lib/validation';

function claimsRedirect(status: string | undefined, flag: 'saved' | 'error', value: string): string {
  const params = new URLSearchParams();
  params.set('status', status || 'pending');
  params.set(flag, value);
  return `/admin/claims?${params.toString()}`;
}

export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const payload = formDataToObject(await request.formData());
  const parsed = adminClaimActionSchema.safeParse(payload);
  const status = parsed.success ? parsed.data.return_status : 'pending';
  const fail = claimsRedirect(status, 'error', '1');

  if (!isSameOriginRequest(request)) return redirect(fail);
  if (!locals.supabase || !locals.user) return redirect('/auth/login?next=%2Fadmin%2Fclaims');
  if (!locals.isAdmin) return new Response('Access restricted', { status: 403 });
  if (!parsed.success) return redirect(fail);

  const { data: claim, error: loadError } = await locals.supabase
    .from('listing_claims')
    .select('id, status, provider_id, claimant_id, business_email')
    .eq('id', parsed.data.claim_id)
    .maybeSingle();

  if (loadError || !claim) return redirect(fail);

  const note = parsed.data.review_note?.trim() || null;
  const reviewedAt = new Date().toISOString();

  if (parsed.data.action === 'approve' && claim.claimant_id) {
    const { error: ownerError } = await locals.supabase
      .from('providers')
      .update({ owner_id: claim.claimant_id })
      .eq('id', claim.provider_id);
    if (ownerError) return redirect(fail);
  }

  const { error: updateError } = await locals.supabase
    .from('listing_claims')
    .update({
      status: parsed.data.action === 'approve' ? 'approved' : 'rejected',
      reviewed_by: locals.user.id,
      reviewed_at: reviewedAt,
    })
    .eq('id', claim.id);

  if (updateError) return redirect(fail);

  const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
    action: `claim.${parsed.data.action}`,
    target_table: 'listing_claims',
    target_id: claim.id,
    details: {
      provider_id: claim.provider_id,
      claimant_id: claim.claimant_id,
      previous_status: claim.status,
      next_status: parsed.data.action === 'approve' ? 'approved' : 'rejected',
      owner_assigned: parsed.data.action === 'approve' && Boolean(claim.claimant_id),
      review_note: note,
    },
  });

  if (auditError) return redirect(fail);
  return redirect(claimsRedirect(status, 'saved', parsed.data.action === 'approve' ? 'approved' : 'rejected'));
};
