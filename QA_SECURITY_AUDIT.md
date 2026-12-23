# Rocket City Care Finder — Independent QA & Cybersecurity Audit Report

**Audit Date:** December 23, 2026  
**Audited Scope:** Repository (`main` → remediated on `qa-security-audit-fixes`), Live Cloudflare Worker (`https://rocket-city-care-finder.rocketcitycare.workers.dev`), and Live Supabase Project (`ahgglxrgtrvmqwsoelwf`).  
**Verdict:** All **Critical (2)**, **High (7)**, and code-level **Medium (4)** / **Low (1)** findings have been fixed and verified with automated tests and rolled-back multi-role database RLS checks. Ready for **Free Launch Mode** deployment once PR #8 is merged.

---

## 1. Prioritized Bug Report

### Critical Priority (2 found — 2 fixed)

| ID | Finding | Location | Root Cause & Impact | Fix Applied |
| --- | --- | --- | --- | --- |
| **C-1** | **Stored XSS via Unescaped JSON-LD `<script>` Output** | `src/components/SeoHead.astro` | `JSON.stringify(entry)` was injected into `<script type="application/ld+json" set:html={...}>` without escaping `<`, `>`, `&`, `U+2028`, or `U+2029`. Combined with CSP `script-src 'unsafe-inline'`, a provider field containing `</script><script>...` could break out of JSON-LD and execute JavaScript. | Added `safeJsonLd()` in `src/lib/security.ts` escaping `<`, `>`, `&`, `U+2028`, and `U+2029`; wired into `SeoHead.astro`. |
| **C-2** | **PostgREST Filter Injection in Directory Keyword Search** | `src/lib/data/providers.ts` | `filters.q` was interpolated directly into `query.or(`name.ilike.%${filters.q}%,...`) `. Passing PostgREST metacharacters (`,`, `(`, `)`, `*`, `.`) injected arbitrary filter predicates or triggered PostgREST 400 parse errors. | Added `sanitizeSearchQuery()` in `src/lib/security.ts` (strips metacharacters & LIKE wildcards, caps at 100 chars) and whitelisted `age_group` and `hours` in `parseDirectoryFilters()`. |

### High Priority (7 found — 7 fixed)

| ID | Finding | Location | Root Cause & Impact | Fix Applied |
| --- | --- | --- | --- | --- |
| **H-1** | **Open Redirect / Unsanitized Path Interpolation in Inquiry Redirect** | `src/pages/api/inquiries.ts` | Untrusted `provider_slug` form input was interpolated directly into `redirect(`/providers/${slug}`)` without slug validation or `safeInternalPath()`. | Strictly validated `provider_slug` via `safeSlug()` + `safeInternalPath(..., '/directory')`. |
| **H-2** | **Missing `http:`/`https:` Scheme Guard on `website_url` (XSS Defense in Depth)** | `src/lib/validation.ts`, `src/pages/providers/[slug].astro`, `src/lib/seo/jsonld.ts` | Zod's `.url()` permits `javascript:` and `data:` schemes, and `website_url` was rendered directly into `<a href={...}>` and JSON-LD `sameAs`. | Added `safeHttpUrl()` in `src/lib/security.ts` and enforced it in Zod validation, provider profile links, and JSON-LD output. |
| **H-3** | **Auth Session Cookies Missing Explicit `HttpOnly`, `SameSite=Lax`, and `Secure` Flags** | `src/lib/supabase/server.ts` | `createCookieClient` forwarded `@supabase/ssr` defaults (where `httpOnly` defaults to `false`) even though the app is 100% SSR with zero client-side Supabase usage. | Explicitly enforced `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, and `secure: isHttps` on all auth cookies. |
| **H-4** | **No Server-Side Rate Limiting on Public Forms & Auth Endpoints** | `src/pages/api/contact.ts`, `inquiries.ts`, `providers/submit.ts`, `providers/claim.ts`, `analytics/event.ts`, `auth/login.ts`, `auth/register.ts`, `auth/reset-password.ts` | Public endpoints relied only on a hidden honeypot field, leaving them vulnerable to automated spam or brute-force attempts. | Added `src/lib/rateLimit.ts` (zero-cost per-isolate sliding-window limiter keyed by `CF-Connecting-IP`) across all public form, analytics, and auth POST endpoints. |
| **H-5** | **Duplicate Listings & Duplicate/Invalid Claims Allowed** | `supabase/migrations/009_qa_security_hardening.sql`, `src/pages/api/providers/submit.ts`, `claim.ts`, `submit.astro`, `claim.astro` | Submitting the same business name + city twice created duplicate pending listings; `listing_claims` RLS allowed claiming already-owned or pending listings and submitting unlimited duplicate pending claims. | Applied migration `009_qa_security_hardening` live (unique partial indexes `uq_providers_active_name_city` and `uq_listing_claims_pending_per_user` + hardened `listing_claims` INSERT RLS policy) and added clear duplicate/rate-limit error messages in the UI. |
| **H-6** | **CSP `form-action 'self'` Blocks Stripe Checkout/Portal Redirects & Missing HSTS** | `src/middleware.ts` | `form-action 'self'` causes browsers to block POST form submissions that `303` redirect to `https://checkout.stripe.com` or `https://billing.stripe.com`. `Strict-Transport-Security` was also not set on HTTPS responses. | Updated CSP `form-action` to `'self' https://checkout.stripe.com https://billing.stripe.com` and added `Strict-Transport-Security: max-age=31536000; includeSubDomains` on HTTPS responses. |
| **H-7** | **Stripe Webhook Missing Test-Mode `livemode` Guard & Drops Failed-Event Retries** | `src/pages/api/webhooks/stripe.ts` | Live webhook events (`event.livemode === true`) were not rejected in Test Mode, and a transiently failed event recorded as `status: 'failed'` was later treated as `duplicate: true` (HTTP 200) on Stripe retry, permanently dropping subscription activation. | Added `livemode` guard when `STRIPE_MODE !== 'live'`; only short-circuit duplicates when `existing.status !== 'failed'`; update the failed row on retry. |

### Medium Priority (5 found — 4 fixed in code, 1 external dashboard note)

| ID | Finding | Status | Details |
| --- | --- | --- | --- |
| **M-1** | Broken redirect URL (`/claim&error=1` → 404) when `provider_slug` is omitted on `/api/providers/claim` | **Fixed** | Built redirect URLs safely with `URLSearchParams` + `safeSlug()`. |
| **M-2** | `/api/analytics/event` returned JSON body with HTTP `204` for dev-sample IDs (throws `TypeError` in Workers) | **Fixed** | Returned `new Response(null, { status: 204 })`. |
| **M-3** | Photo upload cleared `is_primary` before checking plan `photoLimit` and trusted client MIME header without magic-byte verification | **Fixed** | Added `matchesImageMagicBytes()` (JPEG/PNG/WebP) and enforced `photoLimit` check before uploading or clearing `is_primary`. |
| **M-4** | `/api/analytics/event` JSON endpoint lacked explicit same-origin check | **Fixed** | Added `isSameOriginRequest(request)` check (returns HTTP `403` for cross-origin POSTs). |
| **M-5** | Supabase Auth Leaked Password Protection disabled (`auth_leaked_password_protection` Security Advisor warning) | **External Setting** | Optional HaveIBeenPwned check in Supabase Dashboard → Authentication → Password Security (note: requires Supabase Pro; stays off on the $0 Free plan). |

### Low Priority (2 found — 1 fixed, 1 informational)

| ID | Finding | Status | Details |
| --- | --- | --- | --- |
| **L-1** | `scripts/billing-check.mjs` hardcoded `/usr/local/bin/google-chrome` | **Fixed** | Auto-detects `/usr/bin/google-chrome`, `/usr/local/bin/google-chrome`, or `/usr/bin/chromium` when `CHROME_PATH` is unset. |
| **L-2** | Supabase Performance Advisor reports 26 `unused_index` `INFO` notices | **Expected (No Change)** | Database currently has 0 provider rows pre-launch; indexes are intentionally in place for directory filters, trigram/FTS search, and foreign keys once real listings are added. |

---

## 2. Verification Summary

All automated suites passed with **0 errors**:

- `npm run build` (`astro check && astro build`): **0 errors, 0 warnings** across 110 files.
- `npm run test:audit`: **17/17 checks passed** (JSON-LD XSS escaping, PostgREST query sanitization, filter whitelisting, URL scheme validation, open-redirect & slug traversal blocking, image magic bytes, rate limiting, availability honesty, `dist/client` secret scan, CSP/security headers, cross-origin analytics 403, sample analytics 204, unauthenticated admin 302, malformed inquiry/claim redirects, 404 handling).
- `npm run test:billing`: **All checks passed** (3-tier plan limits, MRR math, HMAC-SHA256 webhook verification, replay/tamper checks, live-key guard, Free Launch Mode 503, protected routes 302, desktop 1280px & mobile 390px zero horizontal overflow).
- `npm run seo:crawl`: **31/31 sitemap URLs returned HTTP 200** with unique titles & descriptions, matching canonicals, valid JSON-LD, single `<h1>`, 0 broken internal links, `noindex` on `/auth/login` and filtered directory URLs, and 0px overflow across desktop & mobile.
- **Live Supabase Multi-Role RLS Test (rolled-back transaction)**: Passed all checks across `anon`, `Provider A`, `Provider B`, and `Admin` (duplicate listing blocked, duplicate pending claim blocked, claiming owned/pending listing blocked, availability without confirmation date blocked, `javascript:` URL blocked, cross-provider isolation verified, role escalation blocked, 0 test rows left behind).

---

## 3. Beginner-Friendly Final Deployment Instructions

Your database hardening (**migration `009_qa_security_hardening`**) is **already live** in Supabase. To publish all code fixes live:

1. **Merge PR #8 on GitHub**: Open PR #8 in your `RocketCityCare/Rocket-City-Care-Finder` repository, verify the green Cloudflare Workers preview check, and click **Merge pull request** → **Confirm merge**.
2. **Wait ~1 minute for Cloudflare auto-deploy**: Cloudflare Workers automatically builds `main` and deploys to `https://rocket-city-care-finder.rocketcitycare.workers.dev` on your $0 free tier.
3. **Spot-check your live site**:
   - Visit `https://rocket-city-care-finder.rocketcitycare.workers.dev/` and `/directory/huntsville`.
   - Sign in at `/auth/login` with `ladarius.price@icloud.com` and confirm `/admin` loads cleanly.
4. **Optional free launch extras (when ready)**:
   - **Google Search Console (free)**: Verify your site with `PUBLIC_GSC_VERIFICATION` in Cloudflare Workers Variables and submit `sitemap.xml`.
   - **Cloudflare Web Analytics (free)**: Add your site in Cloudflare → Web Analytics and set `PUBLIC_CF_ANALYTICS_TOKEN`.
   - **Paid Subscriptions (later)**: Your site launches safely in **Free Launch Mode** (`PUBLIC_BILLING_ENABLED=false`, `STRIPE_MODE=test`). When ready to charge providers, follow `BILLING_SETUP.md` to test with Stripe Test Mode cards before ever switching to live mode.
