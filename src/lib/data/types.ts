import type { Database } from '../supabase/types';

export type CityRow = Database['public']['Tables']['cities']['Row'];
export type CategoryRow = Database['public']['Tables']['categories']['Row'];
export type ProviderRow = Database['public']['Tables']['providers']['Row'];
export type PhotoRow = Database['public']['Tables']['provider_photos']['Row'];

export type ProviderRecord = ProviderRow & {
  city: CityRow | null;
  categories: CategoryRow[];
  photos: PhotoRow[];
  isDevSample?: boolean;
  sampleBanner?: string;
  isFeatured?: boolean;
  isPremium?: boolean;
  placementTier?: 'free' | 'featured' | 'premium';
  priorityRank?: number;
  publicWebsite?: boolean;
  photoLimit?: number;
  badgeLabel?: string | null;
};

export type DirectoryFilters = {
  q?: string;
  city?: string;
  category?: string;
  age_group?: string;
  hours?: string;
  weekend?: boolean;
  part_time?: boolean;
  infant_care?: boolean;
  subsidy?: boolean;
  special_needs?: boolean;
  accepting_inquiries?: boolean;
};

export type DataResult<T> = {
  data: T;
  configured: boolean;
  error: string | null;
};
