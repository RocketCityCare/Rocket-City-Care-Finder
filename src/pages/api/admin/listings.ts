import type { APIRoute } from 'astro';
import { isSameOriginRequest, writeAuditLog } from '../../../lib/admin';
import { adminListingActionSchema, formDataToObject } from '../../../lib/validation';

function listingsRedirect(status: string | undefined, q: string | undefined, flag: 'saved' | 'error', value: string): string {
  const params = new URLSearchParams();
  params.set('status', status || 'pending');
  if (q) params.set('q', q);
  params.set(flag, value);
  return `/admin/listings?${params.toString()}`;
}

export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const payload = formDataToObject(await request.formData());
  const parsed = adminListingActionSchema.safeParse(payload);
  const status = parsed.success ? parsed.data.return_status : 'pending';
  const q = parsed.success ? parsed.data.return_q : '';
  const fail = listingsRedirect(status, q, 'error', '1');

  if (!isSameOriginRequest(request)) return redirect(fail);
  if (!locals.supabase || !locals.user) return redirect('/auth/login?next=%2Fadmin%2Flistings');
  if (!locals.isAdmin) return new Response('Access restricted', { status: 403 });
  if (!parsed.success) return redirect(fail);

  const { data: listing, error: loadError } = await locals.supabase
    .from('providers')
    .select('id, status, name, rejection_reason')
    .eq('id', parsed.data.listing_id)
    .maybeSingle();

  if (loadError || !listing) return redirect(fail);

  const note = parsed.data.review_note?.trim() || null;
  const nextStatus =
    parsed.data.action === 'approve'
      ? 'approved'
      : parsed.data.action === 'reject'
        ? 'rejected'
        : parsed.data.action === 'archive'
          ? 'archived'
          : 'pending';

  const { error: updateError } = await locals.supabase
    .from('providers')
    .update({
      status: nextStatus,
      rejection_reason: parsed.data.action === 'reject' ? note : parsed.data.action === 'approve' ? null : listing.rejection_reason,
    })
    .eq('id', listing.id);

  if (updateError) return redirect(fail);

  const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
    action: `listing.${parsed.data.action}`,
    target_table: 'providers',
    target_id: listing.id,
    details: {
      name: listing.name,
      previous_status: listing.status,
      next_status: nextStatus,
      review_note: note,
    },
  });

  if (auditError) return redirect(fail);

  const saved =
    parsed.data.action === 'approve'
      ? 'approved'
      : parsed.data.action === 'reject'
        ? 'rejected'
        : parsed.data.action === 'archive'
          ? 'archived'
          : 'restored';
  return redirect(listingsRedirect(status, q, 'saved', saved));
};
