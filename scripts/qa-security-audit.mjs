#!/usr/bin/env node
/**
 * Automated QA & Cybersecurity Audit Verification Suite for Rocket City Care Finder.
 * Verifies XSS escaping, PostgREST filter sanitization, URL scheme validation,
 * open-redirect blocking, image magic-byte checks, rate limiting, availability honesty,
 * client bundle secret scanning, and live HTTP security headers / routes on wrangler dev.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import {
  matchesImageMagicBytes,
  safeHttpUrl,
  safeJsonLd,
  safeSlug,
  sanitizeSearchQuery,
} from '../src/lib/security.ts';
import { safeInternalPath } from '../src/lib/auth/redirect.ts';
import { checkRateLimit } from '../src/lib/rateLimit.ts';
import { parseDirectoryFilters } from '../src/lib/data/providers.ts';
import { availabilityLabel } from '../src/lib/format.ts';
import { submitProviderSchema, listingEditSchema } from '../src/lib/validation.ts';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}

// 1. Stored XSS in JSON-LD
test('safeJsonLd escapes </script> and HTML metacharacters', () => {
  const out = safeJsonLd({ name: '</script><script>alert(1)</script>&test' });
  assert.equal(out.includes('</script>'), false);
  assert.equal(out.includes('<'), false);
  assert.equal(out.includes('>'), false);
  assert.equal(out.includes('&'), false);
  assert.deepEqual(JSON.parse(out), { name: '</script><script>alert(1)</script>&test' });
});

// 2. PostgREST filter injection sanitization
test('sanitizeSearchQuery strips PostgREST metacharacters and SQL LIKE wildcards', () => {
  assert.equal(
    sanitizeSearchQuery('test,id.neq.00000000-0000-0000-0000-000000000000'),
    'test id neq 00000000-0000-0000-0000-000000000000',
  );
  assert.equal(sanitizeSearchQuery('a(b)c*d.e%f_g;h'), 'a b c d efg h');
  assert.equal(sanitizeSearchQuery('   ,,,()***   '), undefined);
  assert.equal(sanitizeSearchQuery('Huntsville Infant Care'), 'Huntsville Infant Care');
});

// 3. Directory filter whitelisting
test('parseDirectoryFilters ignores invalid age_group and hours values', () => {
  const f = parseDirectoryFilters(
    new URLSearchParams('q=care,id.neq.1&age_group=bogus&hours=evil&weekend=true'),
  );
  assert.equal(f.q, 'care id neq 1');
  assert.equal(f.age_group, undefined);
  assert.equal(f.hours, undefined);
  assert.equal(f.weekend, true);
});

// 4. URL scheme validation (XSS via javascript: / data:)
test('safeHttpUrl allows http/https and rejects javascript:/data:', () => {
  assert.equal(safeHttpUrl('https://example.org/care'), 'https://example.org/care');
  assert.equal(safeHttpUrl('http://example.org'), 'http://example.org/');
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeHttpUrl('vbscript:msgbox(1)'), null);
});

test('Zod provider schemas reject javascript: website_url', () => {
  const base = {
    name: 'Rocket City Program',
    city_id: '11111111-1111-4111-8111-111111111111',
    email: 'info@example.org',
    submitted_by_email: 'owner@example.org',
    category_ids: ['22222222-2222-4222-8222-222222222222'],
    website_url: 'javascript:alert(1)',
  };
  assert.equal(submitProviderSchema.safeParse(base).success, false);
  assert.equal(listingEditSchema.safeParse(base).success, false);
  assert.equal(
    submitProviderSchema.safeParse({ ...base, website_url: 'https://example.org' }).success,
    true,
  );
});

// 5. Open redirect & slug validation
test('safeSlug and safeInternalPath reject traversal and external URLs', () => {
  assert.equal(safeSlug('little-stars-huntsville'), 'little-stars-huntsville');
  assert.equal(safeSlug('../../evil'), null);
  assert.equal(safeSlug('a/b'), null);
  assert.equal(safeSlug('foo?bar=1'), null);
  assert.equal(safeInternalPath('//evil.com'), '/dashboard');
  assert.equal(safeInternalPath('https://evil.com'), '/dashboard');
  assert.equal(safeInternalPath('/\\evil.com'), '/dashboard');
  assert.equal(safeInternalPath('/admin/listings?status=pending'), '/admin/listings?status=pending');
});

// 6. Image magic-byte validation
test('matchesImageMagicBytes validates JPEG, PNG, WebP and rejects spoofed text', () => {
  assert.equal(
    matchesImageMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), 'image/jpeg'),
    true,
  );
  assert.equal(
    matchesImageMagicBytes(
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]),
      'image/png',
    ),
    true,
  );
  assert.equal(
    matchesImageMagicBytes(
      new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]),
      'image/webp',
    ),
    true,
  );
  assert.equal(
    matchesImageMagicBytes(new TextEncoder().encode('<svg onload=alert(1)>'), 'image/png'),
    false,
  );
});

// 7. Rate limiting
test('checkRateLimit enforces sliding window limit per IP', () => {
  const req = new Request('https://example.org/api/contact', {
    headers: { 'cf-connecting-ip': '203.0.113.42' },
  });
  assert.equal(checkRateLimit(req, 'qa-test', { limit: 2, windowMs: 60_000 }).allowed, true);
  assert.equal(checkRateLimit(req, 'qa-test', { limit: 2, windowMs: 60_000 }).allowed, true);
  assert.equal(checkRateLimit(req, 'qa-test', { limit: 2, windowMs: 60_000 }).allowed, false);
});

// 8. Availability honesty
test('availabilityLabel never fabricates openings without a confirmed date', () => {
  assert.equal(availabilityLabel('openings_now', null), 'Availability not yet confirmed');
  assert.equal(availabilityLabel('waitlist', null), 'Availability not yet confirmed');
  assert.equal(availabilityLabel('unknown', '2026-12-23T00:00:00Z'), 'Availability not yet confirmed');
  assert.equal(availabilityLabel('openings_now', '2026-12-23T00:00:00Z'), 'Openings reported');
});

// 9. Client bundle secret scan
test('dist/client contains zero secret keys or service_role tokens', () => {
  const secretRe = /SUPABASE_SERVICE_ROLE_KEY|STRIPE_SECRET_KEY|STRIPE_WEBHOOK_SECRET|sk_live_|sk_test_|whsec_/;
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else if (/\.(js|mjs|css|html|json|txt)$/.test(entry)) {
        const text = readFileSync(full, 'utf8');
        assert.equal(secretRe.test(text), false, `Secret pattern found in ${full}`);
      }
    }
  };
  walk(join(process.cwd(), 'dist', 'client'));
});

// 10. Local Wrangler server integration checks
const PORT = Number(process.env.AUDIT_PORT || 8799);
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.status === 200) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Wrangler dev server did not become ready in time');
}

const server = spawn('npx', ['wrangler', 'dev', '--ip', '127.0.0.1', '--port', String(PORT)], {
  stdio: 'ignore',
  env: { ...process.env, CI: '1' },
});

try {
  await waitForServer(`${BASE}/`);

  const homeRes = await fetch(`${BASE}/`);
  test('Security headers include CSP with Stripe form-action, X-Frame-Options, nosniff', () => {
    assert.equal(homeRes.status, 200);
    const csp = homeRes.headers.get('content-security-policy') ?? '';
    assert.equal(csp.includes('https://checkout.stripe.com'), true);
    assert.equal(csp.includes('https://billing.stripe.com'), true);
    assert.equal(homeRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(homeRes.headers.get('x-content-type-options'), 'nosniff');
  });

  // Cross-origin POST to analytics event must be 403
  const crossOriginAnalytics = await fetch(`${BASE}/api/analytics/event`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
    body: JSON.stringify({ provider_id: '00000000-0000-4000-8000-000000000001', event_type: 'profile_view' }),
  });
  test('Cross-origin POST to /api/analytics/event is blocked (403)', () => {
    assert.equal(crossOriginAnalytics.status, 403);
  });

  // Same-origin sample provider analytics returns 204 without crashing
  const sampleAnalytics = await fetch(`${BASE}/api/analytics/event`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ provider_id: '00000000-0000-4000-8000-000000000001', event_type: 'profile_view' }),
  });
  test('Same-origin sample POST to /api/analytics/event returns 204 cleanly', () => {
    assert.equal(sampleAnalytics.status, 204);
  });

  // Unauthenticated admin API returns 302 to login
  const adminApi = await fetch(`${BASE}/api/admin/listings`, { redirect: 'manual' });
  test('Unauthenticated /api/admin/listings redirects to login (302)', () => {
    assert.equal(adminApi.status, 302);
    assert.equal((adminApi.headers.get('location') ?? '').startsWith('/auth/login'), true);
  });

  // Malformed provider_slug on /api/inquiries cannot cause open redirect
  const badInquiry = await fetch(`${BASE}/api/inquiries`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: BASE },
    body: new URLSearchParams({ provider_slug: '../../evil.com' }).toString(),
  });
  test('Malformed provider_slug on /api/inquiries safely falls back to /directory', () => {
    assert.equal(badInquiry.status, 302);
    assert.equal(badInquiry.headers.get('location'), '/directory?error=1');
  });

  // Missing provider_slug on /api/providers/claim produces valid /claim?error=1 (not /claim&error=1)
  const badClaim = await fetch(`${BASE}/api/providers/claim`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: BASE },
    body: new URLSearchParams({}).toString(),
  });
  test('Missing provider_slug on /api/providers/claim redirects to /claim?error=1', () => {
    assert.equal(badClaim.status, 302);
    assert.equal(badClaim.headers.get('location'), '/claim?error=1');
  });

  // Unknown provider slug returns 404
  const badProvider = await fetch(`${BASE}/providers/nonexistent-qa-slug`);
  test('Unknown /providers/[slug] returns 404', () => {
    assert.equal(badProvider.status, 404);
  });
} finally {
  server.kill('SIGTERM');
}

if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log(`\nAll ${passed} QA & security audit checks passed.`);
