import {
  COHORT_RETENTION,
  CHURN_SERIES,
  MRR_SERIES,
  NEW_SUBS_SERIES,
  planById,
  revenueByPlanFrom,
} from './mock';
import type {
  CohortRow,
  DashboardMetrics,
  Invoice,
  InvoiceStatus,
  PlanTier,
  RevenueByPlan,
  SeriesPoint,
  Subscriber,
  SubscriberStatus,
  Subscription,
} from './types';

// ---- Period helper ----------------------------------------------------------

export type PeriodFilter = 'all' | '30d' | '90d' | '12m';

function withinPeriod(iso: string, period: PeriodFilter): boolean {
  if (period === 'all') return true;
  const days = period === '30d' ? 30 : period === '90d' ? 90 : 365;
  const cutoff = Date.now() - days * 86400000;
  return new Date(iso).getTime() >= cutoff;
}

export function paginate<T>(list: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return list.slice(start, start + pageSize);
}

// ---- Subscriber filtering ---------------------------------------------------

export interface SubscriberFilters {
  query: string;
  plan: PlanTier | '';
  status: SubscriberStatus | '';
}

export const EMPTY_SUBSCRIBER_FILTERS: SubscriberFilters = { query: '', plan: '', status: '' };

export function filterSubscribers(list: Subscriber[], f: SubscriberFilters): Subscriber[] {
  const q = f.query.trim().toLowerCase();
  return list.filter((s) => {
    if (q && !(s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))) return false;
    if (f.plan && s.plan !== f.plan) return false;
    if (f.status && s.status !== f.status) return false;
    return true;
  });
}

export function sortSubscribersByNextCharge(list: Subscriber[]): Subscriber[] {
  return [...list].sort((a, b) => +new Date(a.nextCharge) - +new Date(b.nextCharge));
}

// ---- Invoice filtering ------------------------------------------------------

export interface InvoiceFilters {
  query: string;
  status: InvoiceStatus | '';
  period: PeriodFilter;
}

export const EMPTY_INVOICE_FILTERS: InvoiceFilters = { query: '', status: '', period: 'all' };

export function filterInvoices(list: Invoice[], f: InvoiceFilters, nameOf: (id: string) => string): Invoice[] {
  const q = f.query.trim().toLowerCase();
  return list.filter((inv) => {
    if (q && !(inv.number.toLowerCase().includes(q) || nameOf(inv.subscriberId).toLowerCase().includes(q))) return false;
    if (f.status && inv.status !== f.status) return false;
    if (!withinPeriod(inv.date, f.period)) return false;
    return true;
  });
}

export function sortInvoicesByDateDesc(list: Invoice[]): Invoice[] {
  return [...list].sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

// ---- Core metrics -----------------------------------------------------------

/** Live MRR: sum of the recurring monthly contribution of every active subscription. */
export function totalMrr(subscriptions: Subscription[]): number {
  return Math.round(subscriptions.reduce((sum, s) => sum + s.mrr, 0) * 100) / 100;
}

export function countByStatus(subscribers: Subscriber[], status: SubscriberStatus): number {
  return subscribers.filter((s) => s.status === status).length;
}

function startedThisMonth(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

/**
 * Headline dashboard metrics derived from subscribers + subscriptions.
 * Trends are vs. the previous month, taken from the seeded series so the UI is
 * stable and self-consistent.
 */
export function dashboardMetrics(subscribers: Subscriber[], subscriptions: Subscription[]): DashboardMetrics {
  const mrr = totalMrr(subscriptions);
  const active = countByStatus(subscribers, 'ativo');
  const trials = countByStatus(subscribers, 'trial');
  const churnRate = CHURN_SERIES[CHURN_SERIES.length - 1].value;
  const prevChurn = CHURN_SERIES[CHURN_SERIES.length - 2].value;
  const prevMrr = MRR_SERIES[MRR_SERIES.length - 2].value;
  const newThisMonth = subscribers.filter((s) => startedThisMonth(s.startedAt)).length;
  const withLtv = subscribers.filter((s) => s.ltv > 0);
  const avgLtv = withLtv.length ? withLtv.reduce((sum, s) => sum + s.ltv, 0) / withLtv.length : 0;

  return {
    mrr,
    mrrTrend: prevMrr ? ((mrr - prevMrr) / prevMrr) * 100 : 0,
    activeSubscribers: active,
    activeTrend: 4.2,
    churnRate,
    churnTrend: churnRate - prevChurn,
    newThisMonth: newThisMonth || NEW_SUBS_SERIES[NEW_SUBS_SERIES.length - 1].value,
    trials,
    avgLtv: Math.round(avgLtv * 100) / 100,
    arr: Math.round(mrr * 12 * 100) / 100,
  };
}

// ---- Chart series -----------------------------------------------------------

export function mrrSeries(): SeriesPoint[] {
  return MRR_SERIES;
}

export function churnSeries(): SeriesPoint[] {
  return CHURN_SERIES;
}

export function newSubsSeries(): SeriesPoint[] {
  return NEW_SUBS_SERIES;
}

export function revenueByPlan(subscriptions: Subscription[]): RevenueByPlan[] {
  return revenueByPlanFrom(subscriptions);
}

/** Active subscribers grouped by status (for distribution donut/bars). */
export function subscribersByStatus(subscribers: Subscriber[]): { status: SubscriberStatus; count: number }[] {
  const order: SubscriberStatus[] = ['ativo', 'trial', 'inadimplente', 'cancelado'];
  return order.map((status) => ({ status, count: countByStatus(subscribers, status) }));
}

export function cohortRetention(): CohortRow[] {
  return COHORT_RETENTION;
}

// ---- Per-subscriber helpers -------------------------------------------------

export function invoicesForSubscriber(invoices: Invoice[], subscriberId: string): Invoice[] {
  return sortInvoicesByDateDesc(invoices.filter((i) => i.subscriberId === subscriberId));
}

export function subscriptionForSubscriber(subscriptions: Subscription[], subscriberId: string): Subscription | undefined {
  return subscriptions.find((s) => s.subscriberId === subscriberId);
}

export function planLabel(plan: PlanTier): string {
  return planById(plan).name;
}
