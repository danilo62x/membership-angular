// Domain model for the Subscription / Membership template. Human-readable labels
// render via i18n keys (statuses, plan tiers, content kinds); raw values (names,
// emails, amounts, dates) live in the mock data and stores directly.

export type BillingCycle = 'monthly' | 'annual';

/** Plan tier identifier — also drives content gating (ordinal: basico < pro < premium). */
export type PlanTier = 'basico' | 'pro' | 'premium';

export const PLAN_RANK: Record<PlanTier, number> = {
  basico: 1,
  pro: 2,
  premium: 3,
};

export interface Plan {
  id: PlanTier;
  /** display name, e.g. "Pro" */
  name: string;
  /** price billed monthly (per month) */
  priceMonthly: number;
  /** price billed annually (total for 12 months) */
  priceAnnual: number;
  /** i18n benefit keys rendered as a checklist */
  benefitKeys: string[];
  /** highlighted "popular" card */
  popular: boolean;
  active: boolean;
  /** brand accent hue for the card header */
  accent: 'brand' | 'success' | 'warning';
}

export type SubscriberStatus = 'ativo' | 'trial' | 'cancelado' | 'inadimplente';

export interface Subscriber {
  id: string;
  name: string;
  email: string;
  /** avatar image url (optional — falls back to initials) */
  avatar?: string;
  plan: PlanTier;
  cycle: BillingCycle;
  status: SubscriberStatus;
  /** ISO date the subscription started */
  startedAt: string;
  /** ISO date of the next scheduled charge */
  nextCharge: string;
  /** lifetime value to date (BRL) */
  ltv: number;
  /** ISO month the subscriber first joined, e.g. "2025-03" (for cohorts) */
  cohort: string;
}

export interface Subscription {
  id: string;
  subscriberId: string;
  plan: PlanTier;
  cycle: BillingCycle;
  status: SubscriberStatus;
  /** normalized monthly recurring revenue contribution (BRL) */
  mrr: number;
  /** ISO date of next renewal */
  renewsAt: string;
}

export type InvoiceStatus = 'paga' | 'falhou' | 'pendente';
export type PaymentMethod = 'credit-card' | 'pix' | 'boleto';

export interface Invoice {
  id: string;
  /** human-friendly invoice number, e.g. "INV-2026-0042" */
  number: string;
  subscriberId: string;
  plan: PlanTier;
  amount: number;
  /** ISO date the invoice was issued */
  date: string;
  status: InvoiceStatus;
  method: PaymentMethod;
}

export type ContentKind = 'article' | 'lesson' | 'download';

export interface ContentItem {
  id: string;
  title: string;
  excerpt: string;
  kind: ContentKind;
  /** minimum plan tier required to access */
  requiredPlan: PlanTier;
  /** ISO publish date */
  publishedAt: string;
  /** reading/watching minutes (or file size label for downloads) */
  duration: string;
  /** thumbnail gradient classes */
  gradient: string;
  published: boolean;
}

export interface SeriesPoint {
  /** label (month abbreviation) */
  label: string;
  value: number;
}

export interface RevenueByPlan {
  plan: PlanTier;
  value: number;
}

export interface CohortRow {
  /** cohort month, e.g. "Jan" */
  cohort: string;
  /** size of the cohort at month 0 */
  size: number;
  /** retention percent for months 0..5 (index = months since join) */
  retention: number[];
}

export interface DashboardMetrics {
  mrr: number;
  mrrTrend: number;
  activeSubscribers: number;
  activeTrend: number;
  churnRate: number;
  churnTrend: number;
  newThisMonth: number;
  trials: number;
  avgLtv: number;
  arr: number;
}
