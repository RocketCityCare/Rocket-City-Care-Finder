import type { APIRoute } from 'astro';
import { isSameOriginRequest } from '../../../lib/admin';
import { checkRateLimit } from '../../../lib/rateLimit';
import { createAnonClient } from '../../../lib/supabase/server';

const EVENT_TYPES = new Set(['profile_view', 'website_click', 'phone_click']);

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOriginRequest(request)) {
    return json(403, { error: 'Invalid request origin.' });
  }

  const rate = checkRateLimit(request, 'analytics', { limit: 60, windowMs: 5 * 60 * 1000 });
  if (!rate.allowed) {
    return json(429, { error: 'Too many requests.' });
  }

  let payload: { provider_id?: unknown; event_type?: unknown } = {};
  const contentType = request.headers.get('content-type') ?? '';
  try {
    if (contentType.includes('application/json')) {
      payload = (await request.json()) as typeof payload;
    } else {
      const form = await request.formData();
      payload = {
        provider_id: form.get('provider_id'),
        event_type: form.get('event_type'),
      };
    }
  } catch {
    return json(400, { error: 'Invalid analytics payload.' });
  }

  const providerId = typeof payload.provider_id === 'string' ? payload.provider_id : '';
  const eventType = typeof payload.event_type === 'string' ? payload.event_type : '';
  if (!/^[0-9a-f-]{36}$/i.test(providerId) || !EVENT_TYPES.has(eventType)) {
    return json(400, { error: 'A provider id and a supported event type are required.' });
  }
  if (providerId.startsWith('00000000-0000-4000-8000-')) {
    return new Response(null, { status: 204 });
  }

  const client = createAnonClient();
  if (!client) return json(503, { error: 'Analytics storage is not configured.' });

  const { error } = await client.from('provider_listing_events').insert({
    provider_id: providerId,
    event_type: eventType,
  });

  if (error) return json(400, { error: 'The listing event could not be recorded.' });
  return json(200, { recorded: true });
};
