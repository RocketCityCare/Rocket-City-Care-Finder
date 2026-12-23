import type { TypedClient } from './supabase/server';
import type { Tables } from './supabase/types';

export type OwnedListing = Tables<'providers'> & {
  cities: Pick<Tables<'cities'>, 'id' | 'name' | 'slug'> | null;
};

export async function getOwnedListing(
  supabase: TypedClient,
  listingId: string,
  ownerId: string,
): Promise<OwnedListing | null> {
  const { data, error } = await supabase
    .from('providers')
    .select('*, cities ( id, name, slug )')
    .eq('id', listingId)
    .eq('owner_id', ownerId)
    .maybeSingle();

  if (error || !data) return null;
  const cities = Array.isArray(data.cities) ? (data.cities[0] ?? null) : data.cities;
  return { ...data, cities };
}

export function listingStatusLabel(status: Tables<'providers'>['status']): string {
  switch (status) {
    case 'pending':
      return 'Pending review';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'archived':
      return 'Archived';
    default:
      return status;
  }
}

export function claimStatusLabel(status: Tables<'listing_claims'>['status']): string {
  switch (status) {
    case 'pending':
      return 'Pending review';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    default:
      return status;
  }
}

export const PHOTO_MAX_BYTES = 3 * 1024 * 1024;
export const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function photoExtension(mime: string): 'jpg' | 'png' | 'webp' | null {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return null;
}

export function isAllowedPhoto(file: File): boolean {
  return PHOTO_MIME_TYPES.includes(file.type as (typeof PHOTO_MIME_TYPES)[number]) && file.size > 0 && file.size <= PHOTO_MAX_BYTES;
}
