import { ALL_CITY_SLUGS } from '../constants';
import { createAnonClient } from '../supabase/server';
import type { CategoryRow, CityRow, DataResult } from './types';

const FALLBACK_CITIES: CityRow[] = [
  { id: 'fallback-huntsville', name: 'Huntsville', slug: 'huntsville', county: 'Madison County', state: 'AL', description: null, sort_order: 1 },
  { id: 'fallback-madison', name: 'Madison', slug: 'madison', county: 'Madison County', state: 'AL', description: null, sort_order: 2 },
  { id: 'fallback-athens', name: 'Athens', slug: 'athens', county: 'Limestone County', state: 'AL', description: null, sort_order: 3 },
  { id: 'fallback-decatur', name: 'Decatur', slug: 'decatur', county: 'Morgan County', state: 'AL', description: null, sort_order: 4 },
  { id: 'fallback-harvest', name: 'Harvest', slug: 'harvest', county: 'Madison County', state: 'AL', description: null, sort_order: 5 },
  { id: 'fallback-meridianville', name: 'Meridianville', slug: 'meridianville', county: 'Madison County', state: 'AL', description: null, sort_order: 6 },
  { id: 'fallback-new-market', name: 'New Market', slug: 'new-market', county: 'Madison County', state: 'AL', description: null, sort_order: 7 },
  { id: 'fallback-owens-cross-roads', name: 'Owens Cross Roads', slug: 'owens-cross-roads', county: 'Madison County', state: 'AL', description: null, sort_order: 8 },
  { id: 'fallback-hazel-green', name: 'Hazel Green', slug: 'hazel-green', county: 'Madison County', state: 'AL', description: null, sort_order: 9 },
  { id: 'fallback-scottsboro', name: 'Scottsboro', slug: 'scottsboro', county: 'Jackson County', state: 'AL', description: null, sort_order: 10 },
  { id: 'fallback-cullman', name: 'Cullman', slug: 'cullman', county: 'Cullman County', state: 'AL', description: null, sort_order: 11 },
  { id: 'fallback-gurley', name: 'Gurley', slug: 'gurley', county: 'Madison County', state: 'AL', description: null, sort_order: 12 },
  { id: 'fallback-toney', name: 'Toney', slug: 'toney', county: 'Madison County', state: 'AL', description: null, sort_order: 13 },
  { id: 'fallback-triana', name: 'Triana', slug: 'triana', county: 'Madison County', state: 'AL', description: null, sort_order: 14 },
];

const FALLBACK_CATEGORIES: CategoryRow[] = [
  { id: 'fallback-daycare-centers', name: 'Daycare Centers', slug: 'daycare-centers', description: null, sort_order: 1 },
  { id: 'fallback-preschools', name: 'Preschools', slug: 'preschools', description: null, sort_order: 2 },
  { id: 'fallback-in-home-care', name: 'In-Home Care', slug: 'in-home-care', description: null, sort_order: 3 },
  { id: 'fallback-montessori', name: 'Montessori', slug: 'montessori', description: null, sort_order: 4 },
  { id: 'fallback-after-school-care', name: 'After-School Care', slug: 'after-school-care', description: null, sort_order: 5 },
  { id: 'fallback-summer-camps', name: 'Summer Camps', slug: 'summer-camps', description: null, sort_order: 6 },
  { id: 'fallback-faith-based-care', name: 'Faith-Based Care', slug: 'faith-based-care', description: null, sort_order: 7 },
  { id: 'fallback-drop-in-care', name: 'Drop-In Care', slug: 'drop-in-care', description: null, sort_order: 8 },
  { id: 'fallback-licensed-home-daycare', name: 'Licensed Home Daycare', slug: 'licensed-home-daycare', description: null, sort_order: 9 },
];

export async function getCities(): Promise<DataResult<CityRow[]>> {
  const client = createAnonClient();
  if (!client) {
    return { data: FALLBACK_CITIES, configured: false, error: null };
  }
  const { data, error } = await client.from('cities').select('*').order('sort_order');
  if (error || !data) {
    return { data: FALLBACK_CITIES, configured: true, error: error?.message ?? 'Unable to load cities.' };
  }
  return { data, configured: true, error: null };
}

export async function getCategories(): Promise<DataResult<CategoryRow[]>> {
  const client = createAnonClient();
  if (!client) {
    return { data: FALLBACK_CATEGORIES, configured: false, error: null };
  }
  const { data, error } = await client.from('categories').select('*').order('sort_order');
  if (error || !data) {
    return { data: FALLBACK_CATEGORIES, configured: true, error: error?.message ?? 'Unable to load categories.' };
  }
  return { data, configured: true, error: null };
}

export async function getCityBySlug(slug: string): Promise<CityRow | null> {
  const cities = await getCities();
  return cities.data.find((city) => city.slug === slug) ?? FALLBACK_CITIES.find((city) => city.slug === slug) ?? null;
}

export function isKnownCitySlug(slug: string): boolean {
  return (ALL_CITY_SLUGS as readonly string[]).includes(slug);
}
