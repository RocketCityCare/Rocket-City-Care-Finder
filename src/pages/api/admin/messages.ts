import type { APIRoute } from 'astro';
import { isSameOriginRequest, writeAuditLog } from '../../../lib/admin';
import { adminMessageActionSchema, formDataToObject } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const fail = '/admin/messages?error=1';
  if (!isSameOriginRequest(request)) return redirect(fail);
  if (!locals.supabase || !locals.user) return redirect('/auth/login?next=%2Fadmin%2Fmessages');
  if (!locals.isAdmin) return new Response('Access restricted', { status: 403 });

  const parsed = adminMessageActionSchema.safeParse(formDataToObject(await request.formData()));
  if (!parsed.success) return redirect(fail);

  const { data: message } = await locals.supabase
    .from('contact_messages')
    .select('id, is_read, subject, sender_email')
    .eq('id', parsed.data.message_id)
    .maybeSingle();
  if (!message) return redirect(fail);

  const isRead = parsed.data.is_read === 'true';
  const { error } = await locals.supabase.from('contact_messages').update({ is_read: isRead }).eq('id', message.id);
  if (error) return redirect(fail);

  const auditError = await writeAuditLog(locals.supabase, locals.user.id, {
    action: isRead ? 'message.reviewed' : 'message.unread',
    target_table: 'contact_messages',
    target_id: message.id,
    details: {
      subject: message.subject,
      sender_email: message.sender_email,
      previous_is_read: message.is_read,
      next_is_read: isRead,
    },
  });
  if (auditError) return redirect(fail);
  return redirect('/admin/messages?saved=updated');
};
