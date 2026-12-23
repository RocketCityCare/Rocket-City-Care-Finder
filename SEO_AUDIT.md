# Technical SEO Audit and Local SEO Report

This report covers Rocket City Care Finder at `https://rocket-city-care-finder.rocketcitycare.workers.dev`.

The site stays free to run. It does not use paid SEO APIs, invented reviews, invented rankings, invented availability, or hundreds of thin city pages.

## Target search → primary URL

| Target search | Primary URL | Why this URL |
| --- | --- | --- |
| Daycare in Huntsville AL | `/directory/huntsville` | Existing city hub, upgraded with Huntsville commute, DHR, and checklist content plus live Huntsville listings. |
| Daycare in Madison AL | `/directory/madison` | Existing city hub, upgraded with Madison corridor, Madison City Schools, and DHR content plus live Madison listings. |
| Infant daycare Huntsville | `/infant-childcare` | Existing infant page, retargeted to Huntsville and Madison County infant care, safe-sleep and ratio questions, and a live infant filter. |
| Affordable daycare Huntsville | `/affordable-daycare-huntsville` | New dedicated page. No existing URL owned this intent without inventing prices. |
| Home daycare Madison AL | `/home-daycare-madison-al` | New dedicated page. `/licensed-home-daycare` remains the North Alabama home-care guide; Madison needed its own neighborhood and listing page. |
| Weekend childcare Huntsville | `/evening-weekend-childcare#weekend-huntsville` | Same primary page as evening care, with a distinct weekend section. |
| Evening childcare Huntsville | `/evening-weekend-childcare#evening-huntsville` | Same primary page as weekend care, with a distinct evening section. |
| Part-time daycare Huntsville | `/part-time-childcare` | Existing part-time page, upgraded for Huntsville and Madison County 2–3 day, half-day, and Mother’s Day Out questions. |
| Preschool Madison AL | `/preschool-madison-al` | New dedicated page. `/preschool-programs` remains the North Alabama preschool hub. |
| Childcare accepting subsidies Huntsville | `/childcare-subsidy-information` | Existing subsidy page, retargeted to Huntsville and Madison County verification steps and a live subsidy filter. |

## Evening and weekend architecture decision

Weekend childcare and evening childcare stay on **one** indexable URL: `/evening-weekend-childcare`.

Those searches share the same Huntsville problem: care outside standard weekday hours for hospital, Redstone, Research Park, and other shift schedules. Two extra URLs would repeat the same advice and create near-duplicate pages. The page now has separate H2 sections and anchors for weekend and evening intent, plus live results from confirmed evening-weekend hours or confirmed weekend care.

Canonical URL: `https://rocket-city-care-finder.rocketcitycare.workers.dev/evening-weekend-childcare`

## Issues found before launch

1. City pages used the same thin template with only the city name swapped in.
2. Target searches for affordable daycare, Madison home daycare, and Madison preschool had no strong dedicated page.
3. Care-type pages were short North Alabama blurbs without local Huntsville or Madison questions, FAQs, or live filters.
4. Homepage and footer did not link every target search with descriptive anchors.
5. Filtered `/directory?...` URLs could be crawled as duplicate directory views.
6. Homepage canonical and sitemap homepage URL used different trailing-slash forms.
7. Provider JSON-LD invented a fallback description when the listing had none.
8. Google Search Console HTML-tag verification was not supported.
9. Static asset `Cache-Control` headers were missing.
10. Dashboard photo thumbnails lacked lazy loading and dimensions.
11. Search Console setup was not documented for a first-time owner.

## Fixes applied

1. Added unique local guides for every curated city page, with richer Huntsville and Madison hubs.
2. Added only three new indexable landing pages: `/affordable-daycare-huntsville`, `/home-daycare-madison-al`, and `/preschool-madison-al`.
3. Upgraded infant, home daycare, evening/weekend, part-time, preschool, and subsidy pages with unique local content, FAQs, and live approved-listing results.
4. Added FAQPage JSON-LD that matches visible FAQ text.
5. Added Organization and WebSite JSON-LD on public pages, BreadcrumbList JSON-LD on city, care-type, and provider pages, and ChildCare/LocalBusiness JSON-LD on provider profiles using real database fields only.
6. Canonical URLs now use the configured `PUBLIC_SITE_URL`, strip query strings, and keep a consistent homepage slash.
7. Filtered directory views canonicalize to `/directory` and emit `noindex, follow`.
8. `/sitemap.xml` includes core pages, the new landing pages, curated city pages, and approved provider profiles only.
9. `/robots.txt` still disallows `/admin`, `/dashboard`, `/auth`, and `/api`, and points to `/sitemap.xml`.
10. Homepage, footer, city hubs, and “Related North Alabama childcare guides” blocks now link every target page within one or two clicks.
11. Content images keep descriptive alt text. Decorative brand marks stay `aria-hidden`.
12. Fonts remain self-hosted with `font-display: swap`. Provider photos use lazy loading, async decoding, and explicit dimensions.
13. `/_astro/*` assets send long-lived cache headers.
14. `PUBLIC_GSC_VERIFICATION` can emit a Google Search Console verification tag.
15. Search Console and Cloudflare Web Analytics instructions are written for a first-time owner.

## What this site still will not do

- It will not invent businesses, reviews, ratings, rankings, prices, or openings.
- It will not create a page for every neighborhood or ZIP code.
- Empty approved-listing results stay empty.

## Google Search Console setup

1. Open [Google Search Console](https://search.google.com/search-console) and sign in.
2. Click **Add property**.
3. Choose **URL prefix** and enter `https://rocket-city-care-finder.rocketcitycare.workers.dev`.
4. Choose the **HTML tag** verification method.
5. Copy only the `content` value from the tag Google shows you.
6. In Cloudflare, add a Worker variable named `PUBLIC_GSC_VERIFICATION` with that value.
7. Redeploy the site.
8. Return to Search Console and click **Verify**.
9. Open **Sitemaps**, submit `sitemap.xml`, and wait for Google to read it.
10. Use **URL inspection** on `/`, `/directory/huntsville`, and `/directory/madison`. Test the live URL, then request indexing if needed.

The verification tag appears only when `PUBLIC_GSC_VERIFICATION` is set.

## Cloudflare Web Analytics setup

1. In the Cloudflare dashboard, open **Analytics & logs → Web Analytics**.
2. Add a site for `rocket-city-care-finder.rocketcitycare.workers.dev`.
3. Copy the site token.
4. Add it as a Worker variable named `PUBLIC_CF_ANALYTICS_TOKEN`.
5. Redeploy.

When the token is unset, the site loads no analytics script. The token is public and is not the Supabase service role key.

## Crawl and indexing checks

Run these after a production build and Wrangler preview:

```bash
npm run build
npx wrangler dev
```

In a second terminal:

```bash
npm run seo:crawl
```

The crawl script checks:

- every `/sitemap.xml` URL returns HTTP 200
- titles and meta descriptions are unique
- canonical URLs match the normalized page URL
- JSON-LD parses
- each page has a single `<h1>`
- internal `href="/..."` links do not 404
- `/robots.txt` is valid
- `/auth/login` returns `noindex, nofollow`
- `/directory?city=huntsville&infant=true` canonicalizes to `/directory`
- desktop 1280px and mobile 390px pages have `overflowX === 0` when Playwright is available

Live verification results are recorded below after the preview crawl.

## Live verification results

Verified against Wrangler preview at `http://127.0.0.1:8787` after `npm run build` completed with 0 errors.

- `npm run seo:crawl` passed.
- `/sitemap.xml` listed 31 public URLs: homepage, directory, care-type and search-intent pages, curated city pages. No approved provider profiles were present in the live database at crawl time, so none were added.
- Every sitemap URL returned HTTP 200, a unique title, a unique meta description, a matching canonical URL, valid JSON-LD, and a single `<h1>`.
- Internal `href="/..."` links resolved without 404.
- `/robots.txt` disallowed `/admin`, `/dashboard`, `/auth`, and `/api`, and pointed to the live sitemap.
- `/auth/login` returned `noindex, nofollow`.
- `/directory?city=huntsville&infant=true` canonicalized to `/directory` and returned `noindex, follow`.
- Desktop 1280px and mobile 390px checks on the homepage and every target landing page reported `overflowX === 0`.
- `/_astro/*` assets returned `Cache-Control: public, max-age=31536000, immutable`.
