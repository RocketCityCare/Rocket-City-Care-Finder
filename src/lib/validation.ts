import { z } from 'zod';
import { safeHttpUrl } from './security';

const honeypot = z.string().max(0).optional().or(z.literal(''));

export const contactSchema = z.object({
  sender_name: z.string().trim().min(1).max(120),
  sender_email: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(5000),
  company_website: honeypot,
});

export const inquirySchema = z.object({
  provider_id: z.string().uuid(),
  provider_slug: z.string().trim().min(1).max(120),
  parent_name: z.string().trim().min(1).max(120),
  parent_email: z.string().trim().email().max(254),
  parent_phone: z.string().trim().max(40).optional().or(z.literal('')),
  child_age_group: z.enum(['infant', 'toddler', 'preschool', 'school_age']).optional().or(z.literal('')),
  desired_start_date: z.string().optional().or(z.literal('')),
  message: z.string().trim().min(1).max(5000),
  request_type: z.enum(['general', 'availability_update']),
  company_website: honeypot,
});

export const submitProviderSchema = z.object({
  name: z.string().trim().min(2).max(160),
  city_id: z.string().uuid(),
  summary: z.string().trim().max(280).optional().or(z.literal('')),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  address_line1: z.string().trim().max(200).optional().or(z.literal('')),
  zip_code: z.string().trim().max(12).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  email: z.string().trim().email().max(254),
  website_url: z.string().trim().max(300).refine((v) => !v || safeHttpUrl(v) !== null, { message: 'Website must start with http:// or https://.' }).optional().or(z.literal('')),
  hours_text: z.string().trim().max(500).optional().or(z.literal('')),
  submitted_by_email: z.string().trim().email().max(254),
  category_ids: z.array(z.string().uuid()).min(1),
  age_groups: z.array(z.enum(['infant', 'toddler', 'preschool', 'school_age'])).default([]),
  company_website: honeypot,
});

export const claimSchema = z.object({
  provider_id: z.string().uuid(),
  provider_slug: z.string().trim().min(1),
  business_email: z.string().trim().email().max(254),
  business_phone: z.string().trim().max(40).optional().or(z.literal('')),
  verification_notes: z.string().trim().min(10).max(2000),
  company_website: honeypot,
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(200),
});

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(200),
    confirm_password: z.string().min(8).max(200),
  })
  .refine((value) => value.password === value.confirm_password, {
    message: 'Passwords must match.',
    path: ['confirm_password'],
  });

export const resetRequestSchema = z.object({
  email: z.string().trim().email().max(254),
});

export const updatePasswordSchema = z
  .object({
    password: z.string().min(8).max(200),
    confirm_password: z.string().min(8).max(200),
  })
  .refine((value) => value.password === value.confirm_password, {
    message: 'Passwords must match.',
    path: ['confirm_password'],
  });

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(''));
const triState = z.enum(['true', 'false', 'unknown', '']).optional();
const ageGroup = z.enum(['infant', 'toddler', 'preschool', 'school_age']);

export const listingEditSchema = z.object({
  name: z.string().trim().min(2).max(160),
  city_id: z.string().uuid(),
  summary: optionalText(280),
  description: optionalText(5000),
  address_line1: optionalText(200),
  zip_code: optionalText(12),
  phone: optionalText(40),
  email: z.string().trim().email().max(254).optional().or(z.literal('')),
  website_url: z.string().trim().max(300).refine((v) => !v || safeHttpUrl(v) !== null, { message: 'Website must start with http:// or https://.' }).optional().or(z.literal('')),
  hours_text: optionalText(500),
  license_number: optionalText(80),
  operating_hours_type: z.enum(['standard', 'extended', 'evening_weekend', '24_hour', '']).optional(),
  category_ids: z.array(z.string().uuid()).min(1),
  age_groups: z.array(ageGroup).default([]),
  offers_infant_care: triState,
  offers_evening_care: triState,
  offers_weekend_care: triState,
  offers_part_time: triState,
  accepts_subsidy: triState,
  special_needs_experience: triState,
});

export const availabilitySchema = z.object({
  availability: z.enum(['openings_now', 'waitlist', 'full', 'unknown']),
  open_age_groups: z.array(ageGroup).default([]),
  accepting_inquiries: z.enum(['true', 'false']),
});

export const inquiryStatusSchema = z.object({
  inquiry_id: z.string().uuid(),
  is_read: z.enum(['true', 'false']),
});

export const adminListingActionSchema = z.object({
  listing_id: z.string().uuid(),
  action: z.enum(['approve', 'reject', 'archive', 'restore']),
  review_note: z.string().trim().max(2000).optional().or(z.literal('')),
  return_status: z.enum(['pending', 'approved', 'rejected', 'archived', 'all']).optional(),
  return_q: z.string().trim().max(160).optional().or(z.literal('')),
});

export const adminClaimActionSchema = z.object({
  claim_id: z.string().uuid(),
  action: z.enum(['approve', 'reject']),
  review_note: z.string().trim().max(2000).optional().or(z.literal('')),
  return_status: z.enum(['pending', 'approved', 'rejected', 'all']).optional(),
});

export const adminFeaturedCreateSchema = z.object({
  provider_id: z.string().uuid(),
  tier: z.enum(['featured', 'premium']).default('featured'),
  starts_at: z.string().trim().min(1),
  ends_at: z.string().trim().min(1),
  is_active: z.enum(['true', 'false']).default('true'),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const adminFeaturedActionSchema = z.object({
  placement_id: z.string().uuid(),
  action: z.enum(['activate', 'deactivate', 'end']),
});

export const adminMessageActionSchema = z.object({
  message_id: z.string().uuid(),
  is_read: z.enum(['true', 'false']),
});

const MULTI_VALUE_KEYS = new Set(['category_ids', 'age_groups', 'open_age_groups']);

export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (MULTI_VALUE_KEYS.has(key)) {
      const existing = result[key];
      const next = String(value);
      result[key] = Array.isArray(existing) ? [...existing, next] : [next];
      continue;
    }
    result[key] = typeof value === 'string' ? value : '';
  }
  for (const key of MULTI_VALUE_KEYS) {
    if (!(key in result)) result[key] = [];
  }
  return result;
}

export function parseTriState(value: unknown): boolean | null {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}

export function honeypotTripped(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}
