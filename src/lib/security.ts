/**
 * Defensive security helpers for Rocket City Care Finder.
 */

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Safely serialize JSON for embedding inside a <script type="application/ld+json"> tag.
 * Escapes HTML/script-breaking characters (<, >, &, U+2028, U+2029) to prevent stored XSS.
 */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Sanitize free-text directory search input before using it in PostgREST .or()/.ilike() filters.
 * Strips PostgREST filter metacharacters (, ( ) * . \ " ' ;) and escapes SQL LIKE wildcards.
 */
export function sanitizeSearchQuery(input: string | null | undefined): string | undefined {
  if (!input) return undefined;
  const cleaned = input
    .trim()
    .slice(0, 100)
    .replace(/[,()*."';\\]/g, ' ')
    .replace(/[%_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Allow only http: and https: URLs. Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validate a URL slug so untrusted form values cannot inject path traversal or query characters.
 */
export function safeSlug(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.length > 200) return null;
  return SLUG_RE.test(trimmed) ? trimmed : null;
}

/**
 * Verify uploaded image file magic bytes match the declared MIME type.
 */
export function matchesImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 && // R
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x46 && // F
      bytes[8] === 0x57 && // W
      bytes[9] === 0x45 && // E
      bytes[10] === 0x42 && // B
      bytes[11] === 0x50 // P
    );
  }
  return false;
}
