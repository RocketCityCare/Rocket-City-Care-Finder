import { SITE_NAME, SITE_TAGLINE } from '../constants';
import { absoluteUrl } from './metadata';
import type { ProviderRecord } from '../data/types';

export function websiteJsonLd(origin?: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: absoluteUrl('/', origin),
        description: SITE_TAGLINE,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${absoluteUrl('/directory', origin)}?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        name: SITE_NAME,
        url: absoluteUrl('/', origin),
        areaServed: 'North Alabama',
        description:
          'A local directory helping Huntsville, Madison, and North Alabama families find childcare using confirmed listing details only.',
      },
    ],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[], origin?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path, origin),
    })),
  };
}

export function publicPageJsonLd(
  breadcrumbs: { name: string; path: string }[],
  origin?: string,
) {
  return [websiteJsonLd(origin), breadcrumbJsonLd(breadcrumbs, origin)];
}

export function providerJsonLd(provider: ProviderRecord, origin?: string) {
  const url = absoluteUrl(`/providers/${provider.slug}`, origin);
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['ChildCare', 'LocalBusiness'],
    name: provider.name,
    url,
    description: provider.summary ?? provider.description ?? `${provider.name} listing on ${SITE_NAME}.`,
  };

  if (provider.address_line1) {
    data.address = {
      '@type': 'PostalAddress',
      streetAddress: provider.address_line1,
      addressLocality: provider.city?.name,
      addressRegion: provider.city?.state ?? 'AL',
      postalCode: provider.zip_code ?? undefined,
      addressCountry: 'US',
    };
  }
  if (provider.phone) data.telephone = provider.phone;
  if (provider.email) data.email = provider.email;
  if (provider.website_url) data.sameAs = provider.website_url;
  if (provider.hours_text) data.openingHours = provider.hours_text;

  return data;
}
