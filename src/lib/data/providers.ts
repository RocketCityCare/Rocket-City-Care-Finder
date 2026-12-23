import { getDevSampleBySlug, getDevSampleProviders } from '../dev/sampleProviders';
import { sanitizeSearchQuery } from '../security';
import { getPlan, publicBadgeLabel } from '../plans';
import { createAnonClient } from '../supabase/server';
import type { CategoryRow, CityRow, DirectoryFilters, PhotoRow, ProviderRecord, ProviderRow } from './types';
import { getCategories, getCities } from './reference';

type ProviderJoinRow = ProviderRow & {
  cities: CityRow | CityRow[] | null;
  provider_categories: { categories: CategoryRow | CategoryRow[] | null }[] | null;
  provider_photos: PhotoRow[] | null;
};

type PlacementInfo = {
  provider_id: string;
  tier: string;
  priority_rank: number;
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

async function activePlacements(
  client: NonNullable<ReturnType<typeof createAnonClient>>,
): Promise<Map<string, PlacementInfo>> {
  const now = new Date().toISOString();
  const { data, error } = await client
    .from('featured_placements')
    .select('provider_id, tier, priority_rank')
    .eq('is_active', true)
    .lte('starts_at', now)
    .gte('ends_at', now);
  const map = new Map<string, PlacementInfo>();
  if (error || !data) return map;
  for (const row of data) {
    const current = map.get(row.provider_id);
    const rank = row.priority_rank ?? (row.tier === 'premium' ? 2 : 1);
    if (!current || rank > current.priority_rank) {
      map.set(row.provider_id, { provider_id: row.provider_id, tier: row.tier, priority_rank: rank });
    }
  }
  return map;
}

function applyPlacement(provider: ProviderRecord, placement: PlacementInfo | undefined): ProviderRecord {
  const rank = placement?.priority_rank ?? 0;
  const plan = rank >= 2 ? getPlan('premium') : rank === 1 ? getPlan('featured') : getPlan('free');
  return {
    ...provider,
    isFeatured: rank >= 1,
    isPremium: rank >= 2,
    placementTier: rank >= 2 ? 'premium' : rank === 1 ? 'featured' : 'free',
    priorityRank: rank,
    publicWebsite: plan.publicWebsite,
    photoLimit: plan.photoLimit,
    badgeLabel: publicBadgeLabel(placement?.tier, rank),
    photos: provider.photos.slice(0, plan.photoLimit),
  };
}

function withPlacementPriority(providers: ProviderRecord[], placements: Map<string, PlacementInfo>): ProviderRecord[] {
  return providers
    .map((provider) => applyPlacement(provider, placements.get(provider.id)))
    .sort((left, right) => {
      const rankDelta = (right.priorityRank ?? 0) - (left.priorityRank ?? 0);
      if (rankDelta !== 0) return rankDelta;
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
  const safeQ = sanitizeSearchQuery(filters.q);
  if (safeQ) query = query.or(`name.ilike.%${safeQ}%,summary.ilike.%${safeQ}%,description.ilike.%${safeQ}%`);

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

  const placements = await activePlacements(client);
  providers = withPlacementPriority(providers, placements);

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
  const placements = await activePlacements(client);
  return applyPlacement(provider, placements.get(provider.id));
}

export async function listFeaturedProviders(): Promise<ProviderRecord[]> {
  const client = createAnonClient();
  if (!client) return [];

  const placements = await activePlacements(client);
  const ids = [...placements.keys()];
  if (ids.length === 0) return [];

  const { data: providers, error: providerError } = await client
    .from('providers')
    .select(PROVIDER_SELECT)
    .eq('status', 'approved')
    .in('id', ids);

  if (providerError || !providers) return [];
  return withPlacementPriority(
    (providers as unknown as ProviderJoinRow[]).map(mapProvider),
    placements,
  );
}

export async function listPremiumProviders(citySlug?: string): Promise<ProviderRecord[]> {
  const featured = await listFeaturedProviders();
  return featured.filter((provider) => provider.isPremium && (!citySlug || provider.city?.slug === citySlug));
}

export async function listApprovedProviderSlugs(): Promise<string[]> {
  const client = createAnonClient();
  const sampleSlugs = getDevSampleProviders().map((item) => item.slug);
  if (!client) return sampleSlugs;
  const { data, error } = await client.from('providers').select('slug').eq('status', 'approved');
  if (error || !data) return sampleSlugs;
  return [...sampleSlugs, ...data.map((row) => row.slug)];
}

const ALLOWED_AGE_GROUPS = new Set(['infant', 'toddler', 'preschool', 'school_age']);
const ALLOWED_HOURS_TYPES = new Set(['standard', 'extended', 'evening_weekend', '24_hour']);

export function parseDirectoryFilters(params: URLSearchParams): DirectoryFilters {
  const truthy = (key: string) => params.get(key) === 'true' || params.get(key) === 'on';
  const q = sanitizeSearchQuery(params.get('q'));
  const rawAge = params.get('age_group')?.trim() ?? '';
  const rawHours = params.get('hours')?.trim() ?? '';
  return {
    q,
    city: params.get('city')?.trim() || undefined,
    category: params.get('category')?.trim() || undefined,
    age_group: ALLOWED_AGE_GROUPS.has(rawAge) ? rawAge : undefined,
    hours: ALLOWED_HOURS_TYPES.has(rawHours) ? rawHours : undefined,
    weekend: truthy('weekend') || undefined,
    part_time: truthy('part_time') || undefined,
    infant_care: truthy('infant_care') || undefined,
    subsidy: truthy('subsidy') || undefined,
    special_needs: truthy('special_needs') || undefined,
    accepting_inquiries: truthy('accepting_inquiries') || undefined,
  };
}
