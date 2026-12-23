import { z } from 'zod';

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
  website_url: z.string().trim().url().max(300).optional().or(z.literal('')),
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

export function formDataToObject(formData: FormData): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key === 'category_ids' || key === 'age_groups') {
      const existing = result[key];
      const next = String(value);
      result[key] = Array.isArray(existing) ? [...existing, next] : [next];
      continue;
    }
    result[key] = typeof value === 'string' ? value : '';
  }
  return result;
}

export function honeypotTripped(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}
