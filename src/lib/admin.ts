import type { Json, Tables } from './supabase/types';
import type { TypedClient } from './supabase/server';

export type AdminProfile = Pick<Tables<'profiles'>, 'id' | 'email' | 'full_name' | 'phone' | 'role'>;

export function asSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function isSameOriginRequest(request: Request): boolean {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get('origin');
  if (origin) return origin === requestOrigin;
  const referer = request.headers.get('referer');
  if (!referer) return false;
  try {
    return new URL(referer).origin === requestOrigin;
  } catch {
    return false;
  }
}

export async function writeAuditLog(
  supabase: TypedClient,
  adminId: string,
  entry: {
    action: string;
    target_table: string;
    target_id: string;
    details?: Json;
  },
): Promise<string | null> {
  const { error } = await supabase.from('admin_audit_log').insert({
    admin_id: adminId,
    action: entry.action,
    target_table: entry.target_table,
    target_id: entry.target_id,
    details: entry.details ?? {},
  });
  return error?.message ?? null;
}

export function listingStatusFilter(value: string | null): Tables<'providers'>['status'] | 'all' {
  if (value === 'approved' || value === 'rejected' || value === 'archived' || value === 'all') return value;
  return 'pending';
}

export function claimStatusFilter(value: string | null): Tables<'listing_claims'>['status'] | 'all' {
  if (value === 'approved' || value === 'rejected' || value === 'all') return value;
  return 'pending';
}

export function featuredPlacementState(placement: {
  is_active: boolean;
  starts_at: string;
  ends_at: string;
}): 'active' | 'scheduled' | 'expired' | 'inactive' {
  const now = Date.now();
  const starts = new Date(placement.starts_at).getTime();
  const ends = new Date(placement.ends_at).getTime();
  if (!placement.is_active || Number.isNaN(starts) || Number.isNaN(ends) || ends <= now) {
    return ends <= now ? 'expired' : 'inactive';
  }
  if (starts > now) return 'scheduled';
  return 'active';
}

export function featuredPlacementLabel(state: ReturnType<typeof featuredPlacementState>): string {
  switch (state) {
    case 'active':
      return 'Active';
    case 'scheduled':
      return 'Scheduled';
    case 'expired':
      return 'Expired';
    default:
      return 'Inactive';
  }
}

export function flagLabel(value: boolean | null): string {
  if (value === true) return 'Yes, confirmed';
  if (value === false) return 'No';
  return 'Not yet confirmed';
}

export function parseDatetimeLocal(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function actorLabel(profile: AdminProfile | null, fallbackId: string): string {
  if (profile?.full_name?.trim()) return profile.full_name.trim();
  if (profile?.email) return profile.email;
  return fallbackId;
}
