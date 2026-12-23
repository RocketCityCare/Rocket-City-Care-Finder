import { SITE_NAME, SITE_TAGLINE } from '../constants';
import { absoluteUrl } from './metadata';
import type { ProviderRecord } from '../data/types';
import { safeHttpUrl } from '../security';

export type FaqItem = {
  question: string;
  answer: string;
};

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
        areaServed: [
          { '@type': 'City', name: 'Huntsville', containedInPlace: { '@type': 'State', name: 'Alabama' } },
          { '@type': 'City', name: 'Madison', containedInPlace: { '@type': 'State', name: 'Alabama' } },
          { '@type': 'AdministrativeArea', name: 'North Alabama' },
        ],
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

export function faqJsonLd(faqs: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function publicPageJsonLd(
  breadcrumbs: { name: string; path: string }[],
  origin?: string,
  faqs: FaqItem[] = [],
) {
  const blocks: unknown[] = [websiteJsonLd(origin), breadcrumbJsonLd(breadcrumbs, origin)];
  if (faqs.length > 0) blocks.push(faqJsonLd(faqs));
  return blocks;
}

export function providerJsonLd(provider: ProviderRecord, origin?: string) {
  const url = absoluteUrl(`/providers/${provider.slug}`, origin);
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['ChildCare', 'LocalBusiness'],
    name: provider.name,
    url,
  };

  const description = provider.summary ?? provider.description;
  if (description) data.description = description;

  if (provider.address_line1 || provider.city?.name) {
    data.address = {
      '@type': 'PostalAddress',
      ...(provider.address_line1 ? { streetAddress: provider.address_line1 } : {}),
      ...(provider.city?.name ? { addressLocality: provider.city.name } : {}),
      addressRegion: provider.city?.state ?? 'AL',
      ...(provider.zip_code ? { postalCode: provider.zip_code } : {}),
      addressCountry: 'US',
    };
  }
  if (provider.phone) data.telephone = provider.phone;
  if (provider.email) data.email = provider.email;
  const safeWebsite = safeHttpUrl(provider.website_url);
  if (safeWebsite && provider.publicWebsite) data.sameAs = safeWebsite;
  if (provider.hours_text) data.openingHours = provider.hours_text;

  return data;
}
