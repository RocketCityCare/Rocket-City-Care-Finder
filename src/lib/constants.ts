export const SITE_NAME = 'Rocket City Care Finder';
export const SITE_TAGLINE = 'Honest childcare search for Huntsville, Madison, and North Alabama families';

export const AGE_GROUPS = [
  { value: 'infant', label: 'Infant' },
  { value: 'toddler', label: 'Toddler' },
  { value: 'preschool', label: 'Preschool' },
  { value: 'school_age', label: 'School age' },
] as const;

export const HOURS_TYPES = [
  { value: 'standard', label: 'Standard daytime hours' },
  { value: 'extended', label: 'Extended hours' },
  { value: 'evening_weekend', label: 'Evening and weekend' },
  { value: '24_hour', label: '24-hour care' },
] as const;

export const FEATURED_CITY_SLUGS = [
  'huntsville',
  'madison',
  'harvest',
  'meridianville',
  'toney',
  'new-market',
  'owens-cross-roads',
  'triana',
] as const;

export const ALL_CITY_SLUGS = [
  'huntsville',
  'madison',
  'athens',
  'decatur',
  'harvest',
  'meridianville',
  'new-market',
  'owens-cross-roads',
  'hazel-green',
  'scottsboro',
  'cullman',
  'gurley',
  'toney',
  'triana',
] as const;

export const CORE_PATHS = [
  '/',
  '/directory',
  '/infant-childcare',
  '/toddler-childcare',
  '/preschool-programs',
  '/licensed-home-daycare',
  '/evening-weekend-childcare',
  '/part-time-childcare',
  '/special-needs-childcare',
  '/childcare-subsidy-information',
  '/about',
  '/contact',
  '/submit',
  '/claim',
] as const;

export function isPrivateNoindexPath(pathname: string): boolean {
  return (
    pathname === '/auth' ||
    pathname.startsWith('/auth/') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/access-restricted'
  );
}

export function isSitemapExcludedPath(pathname: string): boolean {
  return (
    isPrivateNoindexPath(pathname) ||
    pathname === '/api' ||
    pathname.startsWith('/api/') ||
    pathname === '/404' ||
    pathname === '/500'
  );
}

export const CARE_TYPE_LINKS = [
  { href: '/infant-childcare', label: 'Infant childcare' },
  { href: '/toddler-childcare', label: 'Toddler childcare' },
  { href: '/preschool-programs', label: 'Preschool programs' },
  { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
  { href: '/evening-weekend-childcare', label: 'Evening & weekend care' },
  { href: '/part-time-childcare', label: 'Part-time childcare' },
  { href: '/special-needs-childcare', label: 'Special-needs resources' },
  { href: '/childcare-subsidy-information', label: 'Subsidy information' },
] as const;

export type AgeGroup = (typeof AGE_GROUPS)[number]['value'];
export type HoursType = (typeof HOURS_TYPES)[number]['value'];
