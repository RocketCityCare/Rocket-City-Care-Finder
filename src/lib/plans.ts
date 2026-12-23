export const PLAN_TIERS = ['free', 'featured', 'premium'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const SUBSCRIPTION_STATUSES = [
  'inactive',
  'trialing',
  'active',
  'past_due',
  'unpaid',
  'canceled',
  'incomplete',
  'expired',
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export type PlanDefinition = {
  tier: PlanTier;
  name: string;
  monthlyAmountCents: number;
  photoLimit: number;
  priorityRank: 0 | 1 | 2;
  publicWebsite: boolean;
  featuredPlacement: boolean;
  premiumSpotlight: boolean;
  basicAnalytics: boolean;
  enhancedAnalytics: boolean;
  monthlySummary: boolean;
  badgeLabel: string | null;
};

export const PLANS: Record<PlanTier, PlanDefinition> = {
  free: {
    tier: 'free',
    name: 'Free Listing',
    monthlyAmountCents: 0,
    photoLimit: 2,
    priorityRank: 0,
    publicWebsite: false,
    featuredPlacement: false,
    premiumSpotlight: false,
    basicAnalytics: false,
    enhancedAnalytics: false,
    monthlySummary: false,
    badgeLabel: null,
  },
  featured: {
    tier: 'featured',
    name: 'Featured',
    monthlyAmountCents: 1900,
    photoLimit: 8,
    priorityRank: 1,
    publicWebsite: true,
    featuredPlacement: true,
    premiumSpotlight: false,
    basicAnalytics: true,
    enhancedAnalytics: false,
    monthlySummary: false,
    badgeLabel: 'Featured',
  },
  premium: {
    tier: 'premium',
    name: 'Premium',
    monthlyAmountCents: 3900,
    photoLimit: 15,
    priorityRank: 2,
    publicWebsite: true,
    featuredPlacement: true,
    premiumSpotlight: true,
    basicAnalytics: true,
    enhancedAnalytics: true,
    monthlySummary: true,
    badgeLabel: 'Premium Sponsored',
  },
};

export function isPlanTier(value: unknown): value is PlanTier {
  return value === 'free' || value === 'featured' || value === 'premium';
}

export function getPlan(tier: unknown): PlanDefinition {
  return isPlanTier(tier) ? PLANS[tier] : PLANS.free;
}

export function formatUsdFromCents(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.max(0, Math.round(cents)) : 0;
  return `$${(safe / 100).toFixed(2)}`;
}

export function planPriceLabel(tier: PlanTier): string {
  const plan = getPlan(tier);
  if (plan.monthlyAmountCents === 0) return `${plan.name} ($0/month)`;
  return `${plan.name} — ${formatUsdFromCents(plan.monthlyAmountCents).replace('.00', '')}/month`;
}

export type EntitlementInput = {
  plan_tier?: string | null;
  status?: string | null;
  billing_mode?: string | null;
  verified_payment_at?: string | null;
};

const PAID_STATUSES = new Set(['active', 'trialing']);

export function paidBenefitsActive(subscription: EntitlementInput | null | undefined): boolean {
  if (!subscription) return false;
  const tier = subscription.plan_tier;
  if (tier !== 'featured' && tier !== 'premium') return false;
  if (!subscription.status || !PAID_STATUSES.has(subscription.status)) return false;
  if (subscription.billing_mode === 'admin_comp') return true;
  if (subscription.status === 'trialing') return true;
  return Boolean(subscription.verified_payment_at);
}

export function entitlementsForSubscription(subscription: EntitlementInput | null | undefined): PlanDefinition {
  if (!paidBenefitsActive(subscription)) return PLANS.free;
  return getPlan(subscription?.plan_tier);
}

export function placementFromTier(tier: PlanTier): { tier: 'featured' | 'premium'; priorityRank: 1 | 2 } | null {
  if (tier === 'premium') return { tier: 'premium', priorityRank: 2 };
  if (tier === 'featured') return { tier: 'featured', priorityRank: 1 };
  return null;
}

export type MrrSubscription = {
  plan_tier: string;
  status: string;
  billing_mode?: string | null;
  monthly_amount_cents?: number | null;
};

export type MrrReport = {
  activeMrrCents: number;
  pastDueMrrCents: number;
  activeFeaturedCount: number;
  activePremiumCount: number;
  pastDueCount: number;
  canceledCount: number;
};

function payingAmountCents(row: MrrSubscription): number {
  if (typeof row.monthly_amount_cents === 'number' && row.monthly_amount_cents > 0) {
    return row.monthly_amount_cents;
  }
  return getPlan(row.plan_tier).monthlyAmountCents;
}

function isPayingMode(mode: string | null | undefined): boolean {
  return mode !== 'admin_comp';
}

export function computeMrr(rows: MrrSubscription[]): MrrReport {
  const report: MrrReport = {
    activeMrrCents: 0,
    pastDueMrrCents: 0,
    activeFeaturedCount: 0,
    activePremiumCount: 0,
    pastDueCount: 0,
    canceledCount: 0,
  };

  for (const row of rows) {
    if (row.status === 'canceled') report.canceledCount += 1;
    if (!isPayingMode(row.billing_mode)) continue;
    if (row.plan_tier !== 'featured' && row.plan_tier !== 'premium') continue;

    if (row.status === 'active') {
      report.activeMrrCents += payingAmountCents(row);
      if (row.plan_tier === 'featured') report.activeFeaturedCount += 1;
      if (row.plan_tier === 'premium') report.activePremiumCount += 1;
    } else if (row.status === 'past_due') {
      report.pastDueMrrCents += payingAmountCents(row);
      report.pastDueCount += 1;
    }
  }

  return report;
}

export function publicBadgeLabel(tier: string | null | undefined, priorityRank?: number | null): string | null {
  if (tier === 'premium' || priorityRank === 2) return PLANS.premium.badgeLabel;
  if (tier === 'featured' || priorityRank === 1) return PLANS.featured.badgeLabel;
  return null;
}
