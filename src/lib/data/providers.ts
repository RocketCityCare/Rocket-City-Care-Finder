import { getDevSampleBySlug, getDevSampleProviders } from '../dev/sampleProviders';
import { createAnonClient } from '../supabase/server';
import type { CategoryRow, CityRow, DirectoryFilters, PhotoRow, ProviderRecord, ProviderRow } from './types';
import { getCategories, getCities } from './reference';

type ProviderJoinRow = ProviderRow & {
  cities: CityRow | CityRow[] | null;
  provider_categories: { categories: CategoryRow | CategoryRow[] | null }[] | null;
  provider_photos: PhotoRow[] | null;
};

function asCity(value: CityRow | CityRow[] | null): CityRow | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function asCategory(value: CategoryRow | CategoryRow[] | null): CategoryRow | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapProvider(row: ProviderJoinRow): ProviderRecord {
  const categories = (row.provider_categories ?? [])
    .map((join) => asCategory(join.categories))
    .filter((item): item is CategoryRow => Boolean(item));
  const photos = [...(row.provider_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const { cities, provider_categories, provider_photos, ...provider } = row;
  return {
    ...provider,
    city: asCity(cities),
    categories,
    photos,
  };
}

function matchesFilters(provider: ProviderRecord, filters: DirectoryFilters): boolean {
  if (filters.city && provider.city?.slug !== filters.city) return false;
  if (filters.category && !provider.categories.some((category) => category.slug === filters.category)) return false;
  if (filters.age_group && !provider.age_groups.includes(filters.age_group)) return false;
  if (filters.hours && provider.operating_hours_type !== filters.hours) return false;
  if (filters.weekend && provider.offers_weekend_care !== true) return false;
  if (filters.part_time && provider.offers_part_time !== true) return false;
  if (filters.infant_care && provider.offers_infant_care !== true) return false;
  if (filters.subsidy && provider.accepts_subsidy !== true) return false;
  if (filters.special_needs && provider.special_needs_experience !== true) return false;
  if (filters.accepting_inquiries && provider.accepting_inquiries !== true) return false;
  if (filters.q) {
    const haystack = `${provider.name} ${provider.summary ?? ''} ${provider.description ?? ''} ${provider.city?.name ?? ''}`.toLowerCase();
    if (!haystack.includes(filters.q.toLowerCase())) return false;
  }
  return true;
}

const PROVIDER_SELECT = `
  *,
  cities (*),
  provider_categories ( categories (*) ),
  provider_photos (*)
`;

async function activeFeaturedProviderIds(client: NonNullable<ReturnType<typeof createAnonClient>>): Promise<Set<string>> {
  const now = new Date().toISOString();
  const { data, error } = await client
    .from('featured_placements')
    .select('provider_id')
    .eq('is_active', true)
    .lte('starts_at', now)
    .gte('ends_at', now);
  if (error || !data) return new Set();
  return new Set(data.map((row) => row.provider_id));
}

function withFeaturedPriority(providers: ProviderRecord[], featuredIds: Set<string>): ProviderRecord[] {
  return providers
    .map((provider) => ({ ...provider, isFeatured: featuredIds.has(provider.id) }))
    .sort((left, right) => {
      const featuredDelta = Number(Boolean(right.isFeatured)) - Number(Boolean(left.isFeatured));
      if (featuredDelta !== 0) return featuredDelta;
      return left.name.localeCompare(right.name);
    });
}

export async function listApprovedProviders(filters: DirectoryFilters = {}): Promise<{
  providers: ProviderRecord[];
  configured: boolean;
  error: string | null;
}> {
  const samples = getDevSampleProviders().filter((provider) => matchesFilters(provider, filters));
  const client = createAnonClient();
  if (!client) {
    return { providers: samples, configured: false, error: null };
  }

  let query = client
    .from('providers')
    .select(PROVIDER_SELECT)
    .eq('status', 'approved')
    .order('name');

  if (filters.hours) query = query.eq('operating_hours_type', filters.hours);
  if (filters.weekend) query = query.eq('offers_weekend_care', true);
  if (filters.part_time) query = query.eq('offers_part_time', true);
  if (filters.infant_care) query = query.eq('offers_infant_care', true);
  if (filters.subsidy) query = query.eq('accepts_subsidy', true);
  if (filters.special_needs) query = query.eq('special_needs_experience', true);
  if (filters.accepting_inquiries) query = query.eq('accepting_inquiries', true);
  if (filters.age_group) query = query.contains('age_groups', [filters.age_group]);
  if (filters.q) query = query.or(`name.ilike.%${filters.q}%,summary.ilike.%${filters.q}%,description.ilike.%${filters.q}%`);

  const { data, error } = await query;
  if (error || !data) {
    return { providers: samples, configured: true, error: error?.message ?? 'Unable to load providers.' };
  }

  const cities = await getCities();
  const categories = await getCategories();
  let providers = (data as unknown as ProviderJoinRow[]).map(mapProvider);

  if (filters.city) {
    const city = cities.data.find((item) => item.slug === filters.city);
    providers = city ? providers.filter((item) => item.city_id === city.id || item.city?.slug === filters.city) : [];
  }

  if (filters.category) {
    const category = categories.data.find((item) => item.slug === filters.category);
    providers = category
      ? providers.filter((item) => item.categories.some((entry) => entry.id === category.id || entry.slug === filters.category))
      : [];
  }

  const featuredIds = await activeFeaturedProviderIds(client);
  providers = withFeaturedPriority(providers, featuredIds);

  const liveSlugs = new Set(providers.map((item) => item.slug));
  const extraSamples = samples.filter((item) => !liveSlugs.has(item.slug));
  return { providers: [...extraSamples, ...providers], configured: true, error: null };
}

export async function getProviderBySlug(slug: string): Promise<ProviderRecord | null> {
  const sample = getDevSampleBySlug(slug);
  const client = createAnonClient();
  if (!client) return sample;

  const { data, error } = await client
    .from('providers')
    .select(PROVIDER_SELECT)
    .eq('status', 'approved')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) return sample;
  const provider = mapProvider(data as unknown as ProviderJoinRow);
  const featuredIds = await activeFeaturedProviderIds(client);
  return { ...provider, isFeatured: featuredIds.has(provider.id) };
}

export async function listFeaturedProviders(): Promise<ProviderRecord[]> {
  const client = createAnonClient();
  if (!client) return [];

  const now = new Date().toISOString();
  const { data, error } = await client
    .from('featured_placements')
    .select('provider_id, starts_at, ends_at, is_active')
    .eq('is_active', true)
    .lte('starts_at', now)
    .gte('ends_at', now);

  if (error || !data || data.length === 0) return [];
  const ids = [...new Set(data.map((row) => row.provider_id))];
  const { data: providers, error: providerError } = await client
    .from('providers')
    .select(PROVIDER_SELECT)
    .eq('status', 'approved')
    .in('id', ids);

  if (providerError || !providers) return [];
  return (providers as unknown as ProviderJoinRow[]).map((row) => ({ ...mapProvider(row), isFeatured: true }));
}

export async function listApprovedProviderSlugs(): Promise<string[]> {
  const client = createAnonClient();
  const sampleSlugs = getDevSampleProviders().map((item) => item.slug);
  if (!client) return sampleSlugs;
  const { data, error } = await client.from('providers').select('slug').eq('status', 'approved');
  if (error || !data) return sampleSlugs;
  return [...sampleSlugs, ...data.map((row) => row.slug)];
}

export function parseDirectoryFilters(params: URLSearchParams): DirectoryFilters {
  const truthy = (key: string) => params.get(key) === 'true' || params.get(key) === 'on';
  const q = params.get('q')?.trim();
  return {
    q: q || undefined,
    city: params.get('city') || undefined,
    category: params.get('category') || undefined,
    age_group: params.get('age_group') || undefined,
    hours: params.get('hours') || undefined,
    weekend: truthy('weekend') || undefined,
    part_time: truthy('part_time') || undefined,
    infant_care: truthy('infant_care') || undefined,
    subsidy: truthy('subsidy') || undefined,
    special_needs: truthy('special_needs') || undefined,
    accepting_inquiries: truthy('accepting_inquiries') || undefined,
  };
}
