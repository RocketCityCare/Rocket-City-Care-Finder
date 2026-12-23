import type { APIRoute } from 'astro';
import { ALL_CITY_SLUGS, CORE_PATHS, isSitemapExcludedPath } from '../lib/constants';
import { listApprovedProviderSlugs } from '../lib/data/providers';
import { getSiteUrl } from '../lib/env';

function xmlEscape(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = async ({ url }) => {
  const site = getSiteUrl(url.origin);
  const providerSlugs = await listApprovedProviderSlugs();
  const paths = [
    ...CORE_PATHS,
    ...ALL_CITY_SLUGS.map((slug) => `/directory/${slug}`),
    ...providerSlugs.map((slug) => `/providers/${slug}`),
  ].filter((path) => !isSitemapExcludedPath(path));

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map((path) => `  <url><loc>${xmlEscape(`${site}${path === '/' ? '' : path}`)}</loc></url>`)
  .join('\n')}
</urlset>
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
