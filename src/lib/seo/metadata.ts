import { SITE_NAME } from '../constants';
import { getSiteUrl } from '../env';

export type PageMeta = {
  title: string;
  description: string;
  path: string;
  origin?: string;
  image?: string;
  noindex?: boolean;
  /** When true with noindex, emit `noindex, follow` instead of `noindex, nofollow`. */
  followWhenNoindex?: boolean;
};

export function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const withoutQuery = path.split('?')[0]?.split('#')[0] ?? path;
  const withSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return withSlash.length > 1 && withSlash.endsWith('/') ? withSlash.slice(0, -1) : withSlash;
}

export function absoluteUrl(path: string, origin?: string): string {
  const base = getSiteUrl(origin);
  if (path.startsWith('http')) return path.replace(/\/$/, '') || path;
  const normalized = normalizePath(path);
  return normalized === '/' ? `${base}/` : `${base}${normalized}`;
}

export function robotsContent(meta: Pick<PageMeta, 'noindex' | 'followWhenNoindex'>): string {
  if (!meta.noindex) return 'index, follow';
  return meta.followWhenNoindex ? 'noindex, follow' : 'noindex, nofollow';
}

export function buildPageMeta(meta: PageMeta) {
  const canonical = absoluteUrl(meta.path, meta.origin);
  const title = meta.title.includes(SITE_NAME) ? meta.title : `${meta.title} | ${SITE_NAME}`;
  return {
    title,
    description: meta.description,
    canonical,
    noindex: Boolean(meta.noindex),
    robots: robotsContent(meta),
    og: {
      title,
      description: meta.description,
      url: canonical,
      type: 'website',
      siteName: SITE_NAME,
      image: meta.image ?? absoluteUrl('/og-default.svg', meta.origin),
    },
  };
}
