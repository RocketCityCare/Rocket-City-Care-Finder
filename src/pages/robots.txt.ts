import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/seo/metadata';

export const GET: APIRoute = async ({ url }) => {
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /dashboard
Disallow: /auth
Disallow: /api

Sitemap: ${absoluteUrl('/sitemap.xml', url.origin)}
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
