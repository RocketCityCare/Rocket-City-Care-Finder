import { isDevSampleMode } from '../env';
import type { ProviderRecord } from '../data/types';

const SAMPLE_BANNER = 'Development Sample — Not a Real Business';

const samples: ProviderRecord[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    owner_id: null,
    city_id: 'dev-city-huntsville',
    name: 'Sample Maple Street Home Program',
    slug: 'dev-sample-maple-street-home-program',
    summary: 'Development-only sample used to preview a filled home-daycare card. This is not a real business.',
    description:
      'This profile exists only in local development sample mode so the site owner can preview layout, badges, and inquiry forms. It is not a real childcare business, has no license, and must never appear in production.',
    address_line1: '100 Sample Lane',
    zip_code: '35801',
    phone: '256-555-0100',
    email: 'sample@example.invalid',
    website_url: null,
    hours_text: 'Sample hours: Monday–Friday, 7:30 a.m. to 5:30 p.m.',
    age_groups: ['infant', 'toddler', 'preschool'],
    availability: 'unknown',
    availability_updated_at: null,
    accepts_subsidy: true,
    license_number: null,
    license_verified: false,
    status: 'approved',
    submitted_by_email: null,
    rejection_reason: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    offers_evening_care: false,
    offers_weekend_care: false,
    offers_part_time: true,
    offers_infant_care: true,
    special_needs_experience: null,
    accepting_inquiries: false,
    open_age_groups: [],
    availability_confirmed_at: null,
    latitude: null,
    longitude: null,
    operating_hours_type: 'standard',
    city: {
      id: 'dev-city-huntsville',
      name: 'Huntsville',
      slug: 'huntsville',
      county: 'Madison County',
      state: 'AL',
      description: null,
      sort_order: 1,
    },
    categories: [
      {
        id: 'dev-cat-home',
        name: 'Licensed Home Daycare',
        slug: 'licensed-home-daycare',
        description: null,
        sort_order: 9,
      },
    ],
    photos: [],
    isDevSample: true,
    sampleBanner: SAMPLE_BANNER,
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    owner_id: null,
    city_id: 'dev-city-madison',
    name: 'Sample Evening Care Studio',
    slug: 'dev-sample-evening-care-studio',
    summary: 'Development-only sample for evening and weekend filter previews. This is not a real business.',
    description:
      'This sample listing is fictional and exists only so filled directory cards and profile pages can be reviewed locally. Production builds never include this record.',
    address_line1: '200 Sample Avenue',
    zip_code: '35758',
    phone: '256-555-0101',
    email: 'sample-evening@example.invalid',
    website_url: null,
    hours_text: 'Sample hours: evenings and Saturdays.',
    age_groups: ['preschool', 'school_age'],
    availability: 'waitlist',
    availability_updated_at: '2026-01-15T00:00:00.000Z',
    accepts_subsidy: null,
    license_number: null,
    license_verified: false,
    status: 'approved',
    submitted_by_email: null,
    rejection_reason: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    offers_evening_care: true,
    offers_weekend_care: true,
    offers_part_time: true,
    offers_infant_care: false,
    special_needs_experience: true,
    accepting_inquiries: false,
    open_age_groups: [],
    availability_confirmed_at: '2026-01-15T00:00:00.000Z',
    latitude: null,
    longitude: null,
    operating_hours_type: 'evening_weekend',
    city: {
      id: 'dev-city-madison',
      name: 'Madison',
      slug: 'madison',
      county: 'Madison County',
      state: 'AL',
      description: null,
      sort_order: 2,
    },
    categories: [
      {
        id: 'dev-cat-center',
        name: 'Daycare Centers',
        slug: 'daycare-centers',
        description: null,
        sort_order: 1,
      },
    ],
    photos: [],
    isDevSample: true,
    sampleBanner: SAMPLE_BANNER,
  },
];

export function getDevSampleProviders(): ProviderRecord[] {
  if (!isDevSampleMode()) return [];
  return samples;
}

export function getDevSampleBySlug(slug: string): ProviderRecord | null {
  if (!isDevSampleMode()) return null;
  return samples.find((item) => item.slug === slug) ?? null;
}

export { SAMPLE_BANNER };
