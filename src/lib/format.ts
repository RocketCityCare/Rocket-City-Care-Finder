import { AGE_GROUPS, HOURS_TYPES } from './constants';
import type { Database } from './supabase/types';

export type AvailabilityStatus = Database['public']['Enums']['availability_status'];

export function ageGroupLabel(value: string): string {
  return AGE_GROUPS.find((item) => item.value === value)?.label ?? value.replaceAll('_', ' ');
}

export function hoursTypeLabel(value: string | null): string | null {
  if (!value) return null;
  return HOURS_TYPES.find((item) => item.value === value)?.label ?? value;
}

export function formatConfirmedDate(value: string | null): string {
  if (!value) return 'Not yet confirmed';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not yet confirmed';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | null): string {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not recorded';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function toDatetimeLocalValue(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function availabilityLabel(
  availability: AvailabilityStatus,
  confirmedAt: string | null,
): string {
  if (!confirmedAt || availability === 'unknown') {
    return 'Availability not yet confirmed';
  }
  switch (availability) {
    case 'openings_now':
      return 'Openings reported';
    case 'waitlist':
      return 'Waitlist reported';
    case 'full':
      return 'Currently full';
    default:
      return 'Availability not yet confirmed';
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
}

export function yesNoUnknown(value: boolean | null): string {
  if (value === true) return 'Yes, confirmed';
  if (value === false) return 'No';
  return 'Not yet confirmed';
}
