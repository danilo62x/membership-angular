import { Injectable, effect, signal } from '@angular/core';
import { CONTENT, INVOICES, PLANS, SUBSCRIBERS, SUBSCRIPTIONS, planMrr } from '../../data/mock';
import {
  EMPTY_INVOICE_FILTERS,
  EMPTY_SUBSCRIBER_FILTERS,
  type InvoiceFilters,
  type SubscriberFilters,
} from '../../data/query';
import type {
  ContentItem,
  Invoice,
  Plan,
  PlanTier,
  Subscriber,
  SubscriberStatus,
  Subscription,
} from '../../data/types';

const STORAGE_KEY = 'mb-sub';

interface Persisted {
  plans: Plan[];
  subscribers: Subscriber[];
  subscriptions: Subscription[];
  invoices: Invoice[];
  content: ContentItem[];
  subscriberFilters: SubscriberFilters;
  invoiceFilters: InvoiceFilters;
}

function load(): Persisted {
  const fallback: Persisted = {
    plans: PLANS,
    subscribers: SUBSCRIBERS,
    subscriptions: SUBSCRIPTIONS,
    invoices: INVOICES,
    content: CONTENT,
    subscriberFilters: EMPTY_SUBSCRIBER_FILTERS,
    invoiceFilters: EMPTY_INVOICE_FILTERS,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

let seq = 0;
const nextId = (p: string) => `${p}-${Date.now()}-${++seq}`;

/** Keep a subscription's MRR consistent with its subscriber's plan/cycle/status. */
function syncSubscription(sub: Subscriber, prev?: Subscription): Subscription {
  return {
    id: prev?.id ?? `subscription-${sub.id}`,
    subscriberId: sub.id,
    plan: sub.plan,
    cycle: sub.cycle,
    status: sub.status,
    mrr: sub.status === 'ativo' ? planMrr(sub.plan, sub.cycle) : 0,
    renewsAt: sub.nextCharge,
  };
}

@Injectable({ providedIn: 'root' })
export class SubService {
  private initial = load();

  readonly plans = signal<Plan[]>(this.initial.plans);
  readonly subscribers = signal<Subscriber[]>(this.initial.subscribers);
  readonly subscriptions = signal<Subscription[]>(this.initial.subscriptions);
  readonly invoices = signal<Invoice[]>(this.initial.invoices);
  readonly content = signal<ContentItem[]>(this.initial.content);

  /** persisted UI filters */
  readonly subscriberFilters = signal<SubscriberFilters>(this.initial.subscriberFilters);
  readonly invoiceFilters = signal<InvoiceFilters>(this.initial.invoiceFilters);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            plans: this.plans(),
            subscribers: this.subscribers(),
            subscriptions: this.subscriptions(),
            invoices: this.invoices(),
            content: this.content(),
            // persist filters per SPEC
            subscriberFilters: this.subscriberFilters(),
            invoiceFilters: this.invoiceFilters(),
          })
        );
      } catch {}
    });
  }

  // ---- plans ----
  addPlan(plan: Omit<Plan, 'active'>) {
    if (this.plans().some((p) => p.id === plan.id)) {
      this.updatePlan(plan.id, plan);
      return;
    }
    this.plans.update((arr) => [...arr, { ...plan, active: true }]);
  }

  updatePlan(id: PlanTier, patch: Partial<Plan>) {
    this.plans.update((arr) => arr.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  archivePlan(id: PlanTier) {
    this.plans.update((arr) => arr.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
  }

  // ---- subscribers / subscriptions ----
  setSubscriberStatus(id: string, status: SubscriberStatus) {
    const subscribers = this.subscribers().map((s) => (s.id === id ? { ...s, status } : s));
    const target = subscribers.find((s) => s.id === id);
    const subscriptions = this.subscriptions().map((sub) =>
      sub.subscriberId === id && target ? syncSubscription(target, sub) : sub
    );
    this.subscribers.set(subscribers);
    this.subscriptions.set(subscriptions);
  }

  // ---- invoices ----
  retryInvoice(id: string) {
    this.invoices.update((arr) =>
      arr.map((inv) => (inv.id === id && inv.status !== 'paga' ? { ...inv, status: 'paga' } : inv))
    );
    // a successful retry reactivates a past-due subscriber
    const inv = this.invoices().find((i) => i.id === id);
    if (inv) {
      const sub = this.subscribers().find((s) => s.id === inv.subscriberId);
      if (sub && sub.status === 'inadimplente') this.setSubscriberStatus(sub.id, 'ativo');
    }
  }

  // ---- content ----
  addContent(item: Omit<ContentItem, 'id'>): ContentItem {
    const content: ContentItem = { ...item, id: nextId('c') };
    this.content.update((arr) => [content, ...arr]);
    return content;
  }

  toggleContentPublished(id: string) {
    this.content.update((arr) => arr.map((c) => (c.id === id ? { ...c, published: !c.published } : c)));
  }

  // ---- filters ----
  setSubscriberFilters(patch: Partial<SubscriberFilters>) {
    this.subscriberFilters.update((f) => ({ ...f, ...patch }));
  }
  resetSubscriberFilters() {
    this.subscriberFilters.set(EMPTY_SUBSCRIBER_FILTERS);
  }
  setInvoiceFilters(patch: Partial<InvoiceFilters>) {
    this.invoiceFilters.update((f) => ({ ...f, ...patch }));
  }
  resetInvoiceFilters() {
    this.invoiceFilters.set(EMPTY_INVOICE_FILTERS);
  }

  reset() {
    this.plans.set(PLANS);
    this.subscribers.set(SUBSCRIBERS);
    this.subscriptions.set(SUBSCRIPTIONS);
    this.invoices.set(INVOICES);
    this.content.set(CONTENT);
    this.subscriberFilters.set(EMPTY_SUBSCRIBER_FILTERS);
    this.invoiceFilters.set(EMPTY_INVOICE_FILTERS);
  }
}
