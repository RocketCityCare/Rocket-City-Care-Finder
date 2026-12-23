import type { APIRoute } from 'astro';
import { getSiteUrl } from '../lib/env';

export const GET: APIRoute = async ({ url }) => {
  const site = getSiteUrl(url.origin);
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /dashboard
Disallow: /auth
Disallow: /api

Sitemap: ${site}/sitemap.xml
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
