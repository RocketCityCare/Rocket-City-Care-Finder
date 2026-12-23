#!/usr/bin/env node
import { existsSync } from 'node:fs';
/**
 * Billing architecture checks for Free Launch Mode, plan math, and Stripe signatures.
 *
 * Usage:
 *   npm run test:billing
 *   BASE_URL=http://127.0.0.1:8787 npm run test:billing
 */
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const failures = [];

function fail(message) {
  failures.push(message);
  console.error(`FAIL  ${message}`);
}

function pass(message) {
  console.log(`PASS  ${message}`);
}

function assert(condition, message) {
  if (condition) pass(message);
  else fail(message);
}

const { PLANS, computeMrr, entitlementsForSubscription, getPlan } = await import('../src/lib/plans.ts');
const {
  assertSafeStripeKey,
  getBillingConfig,
  signStripePayload,
  verifyStripeWebhookSignature,
} = await import('../src/lib/stripe.ts');

assert(getPlan('free').photoLimit === 2, 'Free photo limit is 2');
assert(getPlan('featured').photoLimit === 8, 'Featured photo limit is 8');
assert(getPlan('premium').photoLimit === 15, 'Premium photo limit is 15');
assert(PLANS.featured.monthlyAmountCents === 1900, 'Featured is 1900 cents');
assert(PLANS.premium.monthlyAmountCents === 3900, 'Premium is 3900 cents');
assert(getPlan('free').publicWebsite === false, 'Free listings hide the public website link');
assert(getPlan('featured').publicWebsite === true, 'Featured listings show the public website link');
assert(getPlan('premium').priorityRank === 2, 'Premium priority rank is 2');
assert(getPlan('featured').priorityRank === 1, 'Featured priority rank is 1');

const emptyMrr = computeMrr([]);
assert(emptyMrr.activeMrrCents === 0, 'MRR is 0 when there are no subscriptions');

const mixedMrr = computeMrr([
  { plan_tier: 'featured', status: 'active', billing_mode: 'test', monthly_amount_cents: 1900 },
  { plan_tier: 'premium', status: 'active', billing_mode: 'live', monthly_amount_cents: 3900 },
  { plan_tier: 'premium', status: 'active', billing_mode: 'admin_comp', monthly_amount_cents: 0 },
  { plan_tier: 'featured', status: 'past_due', billing_mode: 'test', monthly_amount_cents: 1900 },
  { plan_tier: 'featured', status: 'canceled', billing_mode: 'test', monthly_amount_cents: 1900 },
]);
assert(mixedMrr.activeMrrCents === 5800, 'Active MRR counts paying Featured and Premium only');
assert(mixedMrr.activeFeaturedCount === 1, 'Active Featured count ignores complimentary grants');
assert(mixedMrr.activePremiumCount === 1, 'Active Premium count ignores complimentary grants');
assert(mixedMrr.pastDueMrrCents === 1900, 'Past-due MRR is reported separately');
assert(mixedMrr.canceledCount === 1, 'Canceled count includes canceled rows');

assert(
  entitlementsForSubscription({ plan_tier: 'featured', status: 'active', billing_mode: 'test' }).tier === 'free',
  'Active Stripe Featured without verified_payment_at does not unlock paid benefits',
);
assert(
  entitlementsForSubscription({
    plan_tier: 'featured',
    status: 'active',
    billing_mode: 'test',
    verified_payment_at: '2026-12-23T00:00:00.000Z',
  }).tier === 'featured',
  'Verified Featured payment unlocks Featured entitlements',
);
assert(
  entitlementsForSubscription({ plan_tier: 'premium', status: 'active', billing_mode: 'admin_comp' }).tier === 'premium',
  'Admin complimentary Premium unlocks Premium entitlements',
);
assert(
  entitlementsForSubscription({ plan_tier: 'premium', status: 'past_due', billing_mode: 'test', verified_payment_at: '2026-12-23T00:00:00.000Z' }).tier === 'free',
  'Past-due subscriptions do not keep paid entitlements',
);

const secret = 'whsec_test_billing_check_secret';
const body = '{"id":"evt_test","type":"invoice.paid"}';
const timestamp = Math.floor(Date.now() / 1000);
const signature = await signStripePayload(secret, `${timestamp}.${body}`);
const header = `t=${timestamp},v1=${signature}`;

assert(await verifyStripeWebhookSignature(body, header, secret), 'Valid Stripe signature passes');
assert(!(await verifyStripeWebhookSignature(`${body} `, header, secret)), 'Tampered body fails signature verification');
assert(
  !(await verifyStripeWebhookSignature(body, `t=${timestamp - 1000},v1=${signature}`, secret, 300, timestamp)),
  'Expired timestamp fails signature verification',
);
assert(!(await verifyStripeWebhookSignature(body, null, secret)), 'Missing Stripe-Signature header fails');

const nodeSig = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
assert(nodeSig === signature, 'Web Crypto HMAC matches Node HMAC for the same payload');

let liveBlocked = false;
try {
  assertSafeStripeKey('sk_live_example', 'test');
} catch {
  liveBlocked = true;
}
assert(liveBlocked, 'Live key guard blocks sk_live_ when STRIPE_MODE is not live');
assertSafeStripeKey('sk_test_example', 'test');
pass('Test keys are allowed in test mode');

const freeLaunch = getBillingConfig({
  PUBLIC_BILLING_ENABLED: 'false',
  STRIPE_MODE: 'test',
});
assert(freeLaunch.billingEnabled === false, 'Free Launch Mode is the default when PUBLIC_BILLING_ENABLED is not true');
assert(freeLaunch.displayMode === 'free_launch', 'Display mode is Free Launch Mode when billing is off');

const blockedLive = getBillingConfig({
  PUBLIC_BILLING_ENABLED: 'true',
  STRIPE_MODE: 'test',
  STRIPE_SECRET_KEY: 'sk_live_should_block',
  STRIPE_WEBHOOK_SECRET: 'whsec_x',
  STRIPE_PRICE_FEATURED_MONTHLY: 'price_featured',
  STRIPE_PRICE_PREMIUM_MONTHLY: 'price_premium',
});
assert(blockedLive.liveKeyBlocked === true, 'Config flags a live key while STRIPE_MODE is test');
assert(blockedLive.stripeConfigured === false, 'Stripe stays unconfigured when a live key is blocked');

async function fetchManual(base, path, options = {}) {
  return fetch(`${base}${path}`, { redirect: 'manual', ...options });
}

async function waitForServer(base, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetchManual(base, '/');
      if (response.status) return true;
    } catch {
      // still starting
    }
    await delay(500);
  }
  return false;
}

async function overflowCheck(base) {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    try {
      const { chromium } = await import('playwright-core');
      playwright = { chromium };
    } catch {
      fail('Playwright is required for desktop and mobile overflow checks');
      return;
    }
  }

  const browser = await playwright.chromium.launch({
    headless: true,
    executablePath:
      process.env.CHROME_PATH ||
      ['/usr/bin/google-chrome', '/usr/local/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p)) ||
      '/usr/local/bin/google-chrome',
  });
  try {
    for (const viewport of [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      const page = await browser.newPage({ viewport });
      for (const path of ['/', '/directory', '/directory/huntsville', '/auth/login']) {
        await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
        const overflowX = await page.evaluate(() => {
          const doc = document.documentElement;
          return Math.max(0, doc.scrollWidth - doc.clientWidth);
        });
        assert(overflowX === 0, `${viewport.name} ${path} overflowX === 0 (got ${overflowX})`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

const requestedBase = (process.env.BASE_URL || '').replace(/\/$/, '');
let base = requestedBase;
let wrangler;

if (!base) {
  base = 'http://127.0.0.1:8787';
  const alreadyUp = await waitForServer(base, 2);
  if (!alreadyUp) {
    wrangler = spawn('npx', ['wrangler', 'dev', '--ip', '127.0.0.1', '--port', '8787'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PUBLIC_BILLING_ENABLED: 'false', STRIPE_MODE: 'test' },
    });
    wrangler.stdout?.on('data', (chunk) => process.stdout.write(chunk));
    wrangler.stderr?.on('data', (chunk) => process.stderr.write(chunk));
    const ready = await waitForServer(base, 60);
    if (!ready) fail('Wrangler preview did not start on http://127.0.0.1:8787');
  }
}

if (base && (await waitForServer(base, 4))) {
  const publicPaths = ['/', '/directory', '/directory/huntsville', '/about', '/auth/login', '/sitemap.xml', '/robots.txt'];
  for (const path of publicPaths) {
    const response = await fetchManual(base, path);
    assert(response.status === 200, `${path} returns 200`);
  }

  const billingPage = await fetchManual(base, '/dashboard/billing');
  assert(billingPage.status === 302, `/dashboard/billing unauthenticated returns 302 (got ${billingPage.status})`);

  const adminPage = await fetchManual(base, '/admin/subscriptions');
  assert(adminPage.status === 302, `/admin/subscriptions unauthenticated returns 302 (got ${adminPage.status})`);

  const checkout = await fetchManual(base, '/api/billing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: base },
    body: 'provider_id=00000000-0000-4000-8000-000000000099&plan_tier=featured',
  });
  assert(checkout.status === 503, `Free Launch Mode checkout returns 503 (got ${checkout.status})`);
  const checkoutBody = await checkout.text();
  assert(!/featured placement|upgraded|payment succeeded/i.test(checkoutBody), 'Checkout 503 does not claim a paid upgrade');

  const webhook = await fetchManual(base, '/api/webhooks/stripe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Stripe-Signature': 't=1,v1=deadbeef' },
    body: '{"id":"evt_bad","type":"invoice.paid"}',
  });
  assert(webhook.status === 400, `Webhook with a bad signature returns 400 (got ${webhook.status})`);

  await overflowCheck(base);
} else if (requestedBase) {
  fail(`Could not reach ${requestedBase}`);
}

if (wrangler?.pid) {
  try {
    process.kill(wrangler.pid, 'SIGTERM');
  } catch {
    // Preview may already have exited.
  }
}

if (failures.length > 0) {
  console.error(`\n${failures.length} billing check(s) failed.`);
  process.exit(1);
}

console.log('\nAll billing checks passed.');
process.exit(0);
