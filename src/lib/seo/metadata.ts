import { SITE_NAME } from '../constants';
import { getSiteUrl } from '../env';

export type PageMeta = {
  title: string;
  description: string;
  path: string;
  origin?: string;
  image?: string;
  noindex?: boolean;
};

export function absoluteUrl(path: string, origin?: string): string {
  const base = getSiteUrl(origin);
  if (path.startsWith('http')) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildPageMeta(meta: PageMeta) {
  const canonical = absoluteUrl(meta.path, meta.origin);
  const title = meta.title.includes(SITE_NAME) ? meta.title : `${meta.title} | ${SITE_NAME}`;
  return {
    title,
    description: meta.description,
    canonical,
    noindex: Boolean(meta.noindex),
    robots: meta.noindex ? 'noindex, nofollow' : 'index, follow',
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
