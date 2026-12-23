import type { APIRoute } from 'astro';
import { formDataToObject, inquiryStatusSchema } from '../../../lib/validation';

export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const supabase = locals.supabase;
  const user = locals.user;
  if (!supabase || !user) return redirect('/auth/login?next=%2Fdashboard%2Finquiries');

  const payload = formDataToObject(await request.formData());
  const parsed = inquiryStatusSchema.safeParse(payload);
  if (!parsed.success) return redirect('/dashboard/inquiries?error=1');

  const { error } = await supabase
    .from('parent_inquiries')
    .update({ is_read: parsed.data.is_read === 'true' })
    .eq('id', parsed.data.inquiry_id);

  if (error) return redirect('/dashboard/inquiries?error=1');
  return redirect('/dashboard/inquiries?updated=1');
};
