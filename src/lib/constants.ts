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
  '/preschool-madison-al',
  '/licensed-home-daycare',
  '/home-daycare-madison-al',
  '/evening-weekend-childcare',
  '/part-time-childcare',
  '/special-needs-childcare',
  '/childcare-subsidy-information',
  '/affordable-daycare-huntsville',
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
  { href: '/preschool-madison-al', label: 'Preschool in Madison' },
  { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
  { href: '/home-daycare-madison-al', label: 'Home daycare in Madison' },
  { href: '/evening-weekend-childcare', label: 'Evening & weekend care' },
  { href: '/part-time-childcare', label: 'Part-time childcare' },
  { href: '/affordable-daycare-huntsville', label: 'Affordable daycare in Huntsville' },
  { href: '/special-needs-childcare', label: 'Special-needs resources' },
  { href: '/childcare-subsidy-information', label: 'Subsidy information' },
] as const;

export const TARGET_SEARCH_LINKS = [
  { href: '/directory/huntsville', label: 'Daycare in Huntsville, AL' },
  { href: '/directory/madison', label: 'Daycare in Madison, AL' },
  { href: '/infant-childcare', label: 'Infant daycare in Huntsville' },
  { href: '/affordable-daycare-huntsville', label: 'Affordable daycare in Huntsville' },
  { href: '/home-daycare-madison-al', label: 'Home daycare in Madison, AL' },
  { href: '/evening-weekend-childcare#weekend-huntsville', label: 'Weekend childcare in Huntsville' },
  { href: '/evening-weekend-childcare#evening-huntsville', label: 'Evening childcare in Huntsville' },
  { href: '/part-time-childcare', label: 'Part-time daycare in Huntsville' },
  { href: '/preschool-madison-al', label: 'Preschool in Madison, AL' },
  { href: '/childcare-subsidy-information', label: 'Childcare accepting subsidies in Huntsville' },
] as const;

export const RELATED_GUIDE_LINKS = [
  { href: '/directory/huntsville', label: 'Huntsville daycare guide' },
  { href: '/directory/madison', label: 'Madison daycare guide' },
  { href: '/infant-childcare', label: 'Infant childcare' },
  { href: '/affordable-daycare-huntsville', label: 'Affordable daycare options' },
  { href: '/home-daycare-madison-al', label: 'Madison home daycare' },
  { href: '/licensed-home-daycare', label: 'Licensed home daycare' },
  { href: '/evening-weekend-childcare', label: 'Evening and weekend care' },
  { href: '/part-time-childcare', label: 'Part-time childcare' },
  { href: '/preschool-madison-al', label: 'Madison preschool' },
  { href: '/preschool-programs', label: 'Preschool programs' },
  { href: '/childcare-subsidy-information', label: 'Alabama subsidy information' },
  { href: '/toddler-childcare', label: 'Toddler childcare' },
] as const;

export const DHR_CHILD_CARE_URL = 'https://dhr.alabama.gov/child-care/';
export const FIRST_CLASS_PRE_K_URL = 'https://children.alabama.gov/for-families/first-class-pre-k/';

export type AgeGroup = (typeof AGE_GROUPS)[number]['value'];
export type HoursType = (typeof HOURS_TYPES)[number]['value'];
