#!/usr/bin/env node
/**
 * Crawl every sitemap URL on a running preview and check technical SEO basics.
 *
 * Usage:
 *   BASE_URL=http://127.0.0.1:8787 node scripts/seo-crawl-check.mjs
 */
const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');
const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://rocket-city-care-finder.rocketcitycare.workers.dev').replace(/\/$/, '');

const failures = [];
const titles = new Map();
const descriptions = new Map();

function fail(message) {
  failures.push(message);
  console.error(`FAIL  ${message}`);
}

function pass(message) {
  console.log(`PASS  ${message}`);
}

function attr(html, pattern) {
  const match = html.match(pattern);
  return match?.[1]?.trim() ?? '';
}

function all(html, pattern) {
  return [...html.matchAll(pattern)].map((match) => match[1]);
}

function expectedCanonical(pathname) {
  if (!pathname || pathname === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${pathname.replace(/\/$/, '')}`;
}

function pathFromLoc(loc) {
  try {
    const url = new URL(loc);
    return url.pathname === '/' ? '/' : url.pathname.replace(/\/$/, '');
  } catch {
    return loc;
  }
}

async function fetchText(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    redirect: 'manual',
    ...options,
  });
  const text = await response.text();
  return { response, text };
}

async function checkPage(pathname, html, status) {
  if (status !== 200) {
    fail(`${pathname} returned HTTP ${status}`);
    return [];
  }

  const title = attr(html, /<title>([^<]*)<\/title>/i);
  const description = attr(html, /<meta\s+name="description"\s+content="([^"]*)"/i);
  const canonical = attr(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const robots = attr(html, /<meta\s+name="robots"\s+content="([^"]*)"/i);
  const h1s = all(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi);
  const jsonLdBlocks = all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi);
  const hrefs = all(html, /href="(\/[^"]*)"/gi);

  if (!title) fail(`${pathname} is missing a <title>`);
  if (!description) fail(`${pathname} is missing a meta description`);
  if (title) {
    if (titles.has(title)) fail(`Duplicate title "${title}" on ${pathname} and ${titles.get(title)}`);
    else titles.set(title, pathname);
  }
  if (description) {
    if (descriptions.has(description)) {
      fail(`Duplicate description on ${pathname} and ${descriptions.get(description)}`);
    } else {
      descriptions.set(description, pathname);
    }
  }

  const expected = expectedCanonical(pathname);
  if (canonical !== expected) {
    fail(`${pathname} canonical is "${canonical}", expected "${expected}"`);
  }
  if (robots && robots.includes('noindex') && pathname !== '/404') {
    fail(`${pathname} is in the sitemap but robots is "${robots}"`);
  }
  if (h1s.length !== 1) fail(`${pathname} has ${h1s.length} <h1> tags`);

  if (jsonLdBlocks.length === 0) fail(`${pathname} has no JSON-LD`);
  for (const [index, block] of jsonLdBlocks.entries()) {
    try {
      JSON.parse(block);
    } catch (error) {
      fail(`${pathname} JSON-LD block ${index + 1} is invalid: ${error.message}`);
    }
  }

  return hrefs;
}

async function checkOverflow() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    try {
      playwright = await import('playwright-core');
    } catch {
      fail('Playwright is required for desktop and mobile overflowX checks');
      return;
    }
  }

  const launchOptions = { headless: true };
  if (process.env.CHROME_PATH) launchOptions.executablePath = process.env.CHROME_PATH;
  else launchOptions.channel = 'chrome';

  const browser = await playwright.chromium.launch(launchOptions);
  const paths = ['/', '/directory/huntsville', '/directory/madison', '/infant-childcare', '/affordable-daycare-huntsville', '/home-daycare-madison-al', '/evening-weekend-childcare', '/part-time-childcare', '/preschool-madison-al', '/childcare-subsidy-information'];
  try {
    for (const viewport of [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      const page = await browser.newPage({ viewport });
      for (const path of paths) {
        await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) fail(`${path} ${viewport.name} overflowX=${overflow}`);
        else pass(`${path} ${viewport.name} overflowX=0`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  console.log(`Crawling ${BASE_URL} with canonical host ${SITE_URL}`);

  const robots = await fetchText('/robots.txt');
  if (robots.response.status !== 200) fail(`/robots.txt returned HTTP ${robots.response.status}`);
  for (const rule of ['Disallow: /admin', 'Disallow: /dashboard', 'Disallow: /auth', 'Disallow: /api', `Sitemap: ${SITE_URL}/sitemap.xml`]) {
    if (!robots.text.includes(rule)) fail(`/robots.txt is missing "${rule}"`);
  }
  if (failures.length === 0) pass('/robots.txt is valid');

  const sitemap = await fetchText('/sitemap.xml');
  if (sitemap.response.status !== 200) fail(`/sitemap.xml returned HTTP ${sitemap.response.status}`);
  const locs = all(sitemap.text, /<loc>([^<]+)<\/loc>/g);
  if (locs.length === 0) fail('/sitemap.xml has no URLs');
  for (const banned of ['/auth', '/dashboard', '/admin', '/api']) {
    if (locs.some((loc) => loc.includes(banned))) fail(`/sitemap.xml includes a ${banned} URL`);
  }
  pass(`/sitemap.xml lists ${locs.length} URLs`);

  const internalPaths = new Set();
  for (const loc of locs) {
    const pathname = pathFromLoc(loc);
    const page = await fetchText(pathname);
    const hrefs = await checkPage(pathname, page.text, page.response.status);
    for (const href of hrefs) {
      const clean = href.split('#')[0].split('?')[0] || '/';
      if (clean.startsWith('/')) internalPaths.add(clean);
    }
    if (page.response.status === 200) pass(`${pathname} HTTP 200, unique metadata, canonical, JSON-LD, single h1`);
  }

  for (const path of internalPaths) {
    if (path.startsWith('/api') || path.startsWith('/auth') || path.startsWith('/dashboard') || path.startsWith('/admin')) continue;
    const result = await fetchText(path);
    if (result.response.status === 404) fail(`Broken internal link ${path}`);
  }
  pass('Internal href="/..." links resolved without 404');

  const login = await fetchText('/auth/login');
  const loginRobots = attr(login.text, /<meta\s+name="robots"\s+content="([^"]*)"/i);
  if (login.response.status !== 200) fail(`/auth/login returned HTTP ${login.response.status}`);
  if (loginRobots !== 'noindex, nofollow') fail(`/auth/login robots is "${loginRobots}", expected "noindex, nofollow"`);
  else pass('/auth/login returns noindex, nofollow');

  const filtered = await fetchText('/directory?city=huntsville&infant=true');
  const filteredCanonical = attr(filtered.text, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const filteredRobots = attr(filtered.text, /<meta\s+name="robots"\s+content="([^"]*)"/i);
  if (filteredCanonical !== `${SITE_URL}/directory`) {
    fail(`Filtered directory canonical is "${filteredCanonical}", expected "${SITE_URL}/directory"`);
  } else {
    pass('Filtered /directory?city=huntsville&infant=true canonicalizes to /directory');
  }
  if (filteredRobots !== 'noindex, follow') {
    fail(`Filtered directory robots is "${filteredRobots}", expected "noindex, follow"`);
  } else {
    pass('Filtered directory views are noindex, follow');
  }

  await checkOverflow();

  if (failures.length > 0) {
    console.error(`\n${failures.length} SEO crawl check(s) failed.`);
    process.exit(1);
  }
  console.log('\nAll SEO crawl checks passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
